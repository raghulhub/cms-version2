"""
Enhanced contract upload endpoint with AI-powered workflow
Combines document upload, embedding generation, and metadata extraction
"""

from fastapi import APIRouter, File, UploadFile, HTTPException, Form, BackgroundTasks
from typing import List, Dict, Any, Optional
import json
import os
import hashlib
from datetime import datetime
from pathlib import Path
import aiofiles
import logging

from database.contract_collection import get_contract_collection
from database.mongodb import get_database
from services.azureopenai_embedding_service import get_azureopenai_embedding_service
from services.azureopenai_service import get_azureopenai_service
from database.simple_postgres import postgres_db

# Load environment variables
from dotenv import load_dotenv
load_dotenv()

# Setup logging
logger = logging.getLogger(__name__)

# Initialize router
router = APIRouter(prefix="/api/enhanced", tags=["enhanced-upload"])

# Upload directory
UPLOAD_DIR = Path("uploads/contracts")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

@router.post("/upload-with-ai")
async def enhanced_upload_with_ai(
    files: List[UploadFile] = File(...),
    background_tasks: BackgroundTasks = None
) -> Dict[str, Any]:
    """
    Enhanced upload endpoint that:
    1. Uploads documents
    2. Generates embeddings using Azure OpenAI
    3. Extracts metadata using AI
    4. Returns comprehensive processing results
    """
    try:
        results = {
            "success": True,
            "uploaded_documents": [],
            "failed_uploads": [],
            "processing_summary": {
                "total_files": len(files),
                "successful_uploads": 0,
                "failed_uploads": 0,
                "embeddings_generated": 0,
                "metadata_extracted": 0
            }
        }
        
        # Get services
        azureopenai_embedding_service = get_azureopenai_embedding_service()
        azureopenai_service = get_azureopenai_service()
        
        for file in files:
            try:
                # Validate file
                if file.content_type != "application/pdf":
                    results["failed_uploads"].append({
                        "filename": file.filename,
                        "error": "Only PDF files are supported"
                    })
                    continue
                
                # Read file content
                file_content = await file.read()
                file_size = len(file_content)
                
                if file_size > 10 * 1024 * 1024:  # 10MB limit
                    results["failed_uploads"].append({
                        "filename": file.filename,
                        "error": "File size exceeds 10MB limit"
                    })
                    continue
                
                # Generate unique filename
                timestamp = datetime.now().isoformat().replace(":", "-").replace(".", "-")
                file_extension = Path(file.filename).suffix
                base_name = Path(file.filename).stem
                new_filename = f"{base_name}_{timestamp}{file_extension}"
                document_id = f"contract_{base_name}_{timestamp}"
                
                # Save file
                file_path = UPLOAD_DIR / new_filename
                async with aiofiles.open(file_path, 'wb') as f:
                    await f.write(file_content)
                
                # Process document through AI pipeline
                processing_result = await process_document_with_ai(
                    file_path=file_path,
                    filename=file.filename,
                    document_id=document_id,
                    file_size=file_size,
                    azureopenai_embedding_service=azureopenai_embedding_service,
                    azureopenai_service=azureopenai_service
                )
                
                if processing_result["success"]:
                    results["uploaded_documents"].append({
                        "filename": file.filename,
                        "document_id": document_id,
                        "file_size": file_size,
                        "processing_results": processing_result
                    })
                    results["processing_summary"]["successful_uploads"] += 1
                    
                    if processing_result.get("embeddings_generated"):
                        results["processing_summary"]["embeddings_generated"] += 1
                    
                    if processing_result.get("metadata_extracted"):
                        results["processing_summary"]["metadata_extracted"] += 1
                        
                else:
                    results["failed_uploads"].append({
                        "filename": file.filename,
                        "error": processing_result.get("error", "Processing failed")
                    })
                    
            except Exception as e:
                logger.error(f"Error processing file {file.filename}: {e}")
                results["failed_uploads"].append({
                    "filename": file.filename,
                    "error": str(e)
                })
        
        # Update summary
        results["processing_summary"]["failed_uploads"] = len(results["failed_uploads"])
        
        return results
        
    except Exception as e:
        logger.error(f"Enhanced upload failed: {e}")
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")


async def process_document_with_ai(
    file_path: Path,
    filename: str,
    document_id: str,
    file_size: int,
    azureopenai_embedding_service,
    azureopenai_service
) -> Dict[str, Any]:
    """
    Process a single document through the AI pipeline
    """
    try:
        from llama_index.core import SimpleDirectoryReader
        from llama_index.core.text_splitter import SentenceSplitter
        import re
        
        logger.info(f"🤖 Starting AI processing for: {filename}")
        
        # Step 1: Text Extraction
        text_extraction_result = await extract_text_from_document(file_path)
        
        if not text_extraction_result["success"]:
            return {
                "success": False,
                "error": "Text extraction failed",
                "text_extraction": text_extraction_result
            }
        
        extracted_text = text_extraction_result["text"]
        text_metadata = text_extraction_result["metadata"]
        
        # Step 2: Generate Embeddings
        embeddings_result = await generate_document_embeddings(
            text=extracted_text,
            document_id=document_id,
            filename=filename,
            embedding_service=azureopenai_embedding_service
        )
        
        # Step 3: Extract Metadata using AI
        metadata_result = await extract_ai_metadata(
            text=extracted_text,
            ai_service=azureopenai_service
        )
        
        # Step 4: Store in MongoDB
        storage_result = await store_document_metadata(
            document_id=document_id,
            filename=filename,
            file_size=file_size,
            text_metadata=text_metadata,
            embeddings_result=embeddings_result,
            metadata_result=metadata_result
        )
        
        return {
            "success": True,
            "document_id": document_id,
            "text_extraction": text_extraction_result,
            "embeddings_generated": embeddings_result["success"],
            "metadata_extracted": metadata_result["success"],
            "embeddings_count": embeddings_result.get("count", 0),
            "metadata_fields": list(metadata_result.get("metadata", {}).keys()),
            "ai_metadata": metadata_result.get("metadata", {}),
            "comprehensive_analysis": text_metadata,
            "storage_result": storage_result
        }
        
    except Exception as e:
        logger.error(f"AI processing failed for {filename}: {e}")
        return {
            "success": False,
            "error": str(e)
        }


async def extract_text_from_document(file_path: Path) -> Dict[str, Any]:
    """Extract text and analyze document structure"""
    try:
        from llama_index.core import SimpleDirectoryReader
        from llama_index.core.text_splitter import SentenceSplitter
        import re
        
        # Load document
        documents = SimpleDirectoryReader(input_files=[str(file_path)]).load_data()
        
        if not documents or len(documents) == 0:
            return {
                "success": False,
                "error": "No text content extracted",
                "text": "",
                "metadata": {}
            }
        
        # Extract and clean text
        doc = documents[0]
        clean_text = re.sub(r"\s+", " ", doc.text).replace('\x00', " ")
        
        # Create text chunks for analysis
        text_splitter = SentenceSplitter(chunk_size=1024, chunk_overlap=50)
        text_chunks = text_splitter.split_text(clean_text)
        
        # Analyze document structure and content
        metadata = {
            "document_structure": {
                "total_pages": len(documents),
                "total_chunks": len(text_chunks),
                "character_count": len(clean_text),
                "word_count": len(clean_text.split()),
                "sentence_count": len([s for s in clean_text.split('.') if s.strip()]),
                "paragraph_count": len([p for p in clean_text.split('\n\n') if p.strip()])
            },
            "content_indicators": {
                "has_payment_terms": bool(re.search(r'payment|reimbursement|compensation', clean_text, re.IGNORECASE)),
                "has_termination_clause": bool(re.search(r'terminat|cancel|expir', clean_text, re.IGNORECASE)),
                "has_renewal_terms": bool(re.search(r'renew|extend|automatic', clean_text, re.IGNORECASE)),
                "has_compliance_requirements": bool(re.search(r'comply|regulat|standard', clean_text, re.IGNORECASE)),
                "mentions_hipaa": bool(re.search(r'hipaa|privacy|confidential', clean_text, re.IGNORECASE)),
                "value_based_care": bool(re.search(r'value.based|quality|outcome', clean_text, re.IGNORECASE))
            },
            "entity_extraction": {
                "dates_found": len(re.findall(r'\d{1,2}[/-]\d{1,2}[/-]\d{2,4}', clean_text)),
                "dollar_amounts": len(re.findall(r'\$[\d,]+(?:\.\d{2})?', clean_text)),
                "percentages": len(re.findall(r'\d+(?:\.\d+)?%', clean_text)),
                "phone_numbers": len(re.findall(r'\(\d{3}\)\s*\d{3}-\d{4}', clean_text)),
                "email_addresses": len(re.findall(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', clean_text))
            },
            "text_quality": {
                "extraction_method": "SimpleDirectoryReader",
                "quality_score": "high" if len(clean_text) > 1000 else "medium" if len(clean_text) > 100 else "low",
                "processing_timestamp": datetime.now().isoformat()
            }
        }
        
        return {
            "success": True,
            "text": clean_text,
            "chunks": text_chunks,
            "metadata": metadata
        }
        
    except Exception as e:
        logger.error(f"Text extraction failed: {e}")
        return {
            "success": False,
            "error": str(e),
            "text": "",
            "metadata": {}
        }


async def generate_document_embeddings(
    text: str,
    document_id: str,
    filename: str,
    embedding_service
) -> Dict[str, Any]:
    """Generate embeddings for document text"""
    try:
        if not embedding_service:
            return {
                "success": False,
                "error": "Embedding service not available",
                "count": 0
            }
        
        # Generate embedding for full text
        embedding = embedding_service.generate_embedding(text)
        
        if not embedding:
            return {
                "success": False,
                "error": "Failed to generate embedding",
                "count": 0
            }
        
        # Create content hash for deduplication
        content_hash = hashlib.sha256(text.encode()).hexdigest()[:16]
        
        # Enhanced metadata for embedding storage
        embedding_metadata = {
            "contract_filename": filename,
            "contract_id": document_id,
            "upload_date": datetime.now().isoformat(),
            "content_hash": content_hash,
            "text_preview": text[:500] if text else "",
            "embedding_model": os.getenv("EMBEDDING_MODEL", "text-embedding-ada-002"),
            "embedding_dimension": len(embedding)
        }
        
        # Store in PostgreSQL
        stored = postgres_db.store_embedding(
            document_id=document_id,
            content_hash=content_hash,
            embedding=embedding,
            metadata=embedding_metadata
        )
        
        if stored:
            logger.info(f"✅ Embeddings stored for: {filename}")
            return {
                "success": True,
                "count": 1,
                "embedding_dimension": len(embedding),
                "content_hash": content_hash
            }
        else:
            return {
                "success": False,
                "error": "Failed to store embedding in PostgreSQL",
                "count": 0
            }
            
    except Exception as e:
        logger.error(f"Embedding generation failed: {e}")
        return {
            "success": False,
            "error": str(e),
            "count": 0
        }


async def extract_ai_metadata(text: str, ai_service) -> Dict[str, Any]:
    """Extract metadata using Azure OpenAI"""
    try:
        if not ai_service:
            return {
                "success": False,
                "error": "AI service not available",
                "metadata": {}
            }
        
        # Build metadata extraction prompt
        max_text_length = 6000
        truncated_text = text[:max_text_length] + "..." if len(text) > max_text_length else text
        
        prompt = f"""
You are an AI assistant specialized in extracting metadata from contract documents. 
Analyze the following contract text and extract key information.

Contract Text:
{truncated_text}

Please extract the following information and return as JSON:
{{
    "contract_name": "The title or name of the contract",
    "contracting_parties": "List of all parties to the contract (comma-separated)",
    "effective_date": "Contract effective date (YYYY-MM-DD format if found)",
    "expiration_date": "Contract expiration date (YYYY-MM-DD format if found)", 
    "renewal_terms": "Information about contract renewal",
    "termination_notice": "Required notice period for termination",
    "governing_law": "Governing law or jurisdiction",
    "contract_value": "Monetary value of the contract",
    "payment_terms": "Payment terms and schedule",
    "key_obligations": "Key obligations or deliverables (comma-separated)"
}}

Return only the JSON object with extracted values. If a field cannot be determined, use null.
"""
        
        # Call Azure OpenAI
        response = await ai_service.generate_response(prompt)
        
        if not response:
            return {
                "success": False,
                "error": "No response from AI service",
                "metadata": {}
            }
        
        # Parse response
        try:
            # Try to extract JSON from response
            response_text = str(response)
            start_idx = response_text.find('{')
            end_idx = response_text.rfind('}')
            
            if start_idx >= 0 and end_idx >= 0:
                json_str = response_text[start_idx:end_idx + 1]
                parsed_metadata = json.loads(json_str)
            else:
                # Fallback: try to parse entire response
                parsed_metadata = json.loads(response_text)
                
            # Convert to our metadata format
            formatted_metadata = {}
            for field_name, field_value in parsed_metadata.items():
                if field_value and field_value != "null":
                    formatted_metadata[field_name] = {
                        "field_name": field_name,
                        "field_value": str(field_value),
                        "confidence_score": 0.8,  # Default confidence
                        "extraction_method": "azure_openai",
                        "is_verified": False
                    }
            
            logger.info(f"✅ AI metadata extraction completed: {len(formatted_metadata)} fields")
            return {
                "success": True,
                "metadata": formatted_metadata,
                "raw_response": response_text
            }
            
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse AI response as JSON: {e}")
            return {
                "success": False,
                "error": f"Failed to parse AI response: {e}",
                "metadata": {},
                "raw_response": str(response)
            }
            
    except Exception as e:
        logger.error(f"AI metadata extraction failed: {e}")
        return {
            "success": False,
            "error": str(e),
            "metadata": {}
        }


async def store_document_metadata(
    document_id: str,
    filename: str,
    file_size: int,
    text_metadata: Dict,
    embeddings_result: Dict,
    metadata_result: Dict
) -> Dict[str, Any]:
    """Store comprehensive document metadata in MongoDB"""
    try:
        db = get_database()
        contract_collection = get_contract_collection(db)
        
        # Create comprehensive contract document
        contract_data = {
            "document_id": document_id,
            "original_filename": filename,
            "upload_date": datetime.now(),
            "file_size": file_size,
            "status": "active",
            
            # Text extraction results
            "text_extraction": {
                "success": text_metadata.get("success", False),
                "character_count": text_metadata.get("metadata", {}).get("document_structure", {}).get("character_count", 0),
                "word_count": text_metadata.get("metadata", {}).get("document_structure", {}).get("word_count", 0)
            },
            
            # Embedding results
            "embeddings": {
                "generated": embeddings_result.get("success", False),
                "count": embeddings_result.get("count", 0),
                "dimension": embeddings_result.get("embedding_dimension", 0)
            },
            
            # AI-extracted metadata
            "ai_metadata": metadata_result.get("metadata", {}),
            
            # Comprehensive analysis
            "comprehensive_analysis": text_metadata.get("metadata", {}),
            
            # Processing status
            "processing_status": {
                "completed": True,
                "processing_timestamp": datetime.now(),
                "stages_completed": [
                    "text_extraction",
                    "embedding_generation" if embeddings_result.get("success") else "embedding_failed",
                    "metadata_extraction" if metadata_result.get("success") else "metadata_failed"
                ]
            }
        }
        
        # Store in MongoDB
        result = await contract_collection.add_contract(contract_data)
        
        if result:
            logger.info(f"✅ Document metadata stored in MongoDB: {document_id}")
            return {"success": True, "mongodb_id": result}
        else:
            return {"success": False, "error": "Failed to store in MongoDB"}
            
    except Exception as e:
        logger.error(f"Failed to store document metadata: {e}")
        return {"success": False, "error": str(e)}


@router.get("/processing-status/{document_id}")
async def get_processing_status(document_id: str) -> Dict[str, Any]:
    """Get processing status for a document"""
    try:
        db = get_database()
        contract_collection = get_contract_collection(db)
        
        contract = await contract_collection.get_contract_by_id(document_id)
        
        if not contract:
            raise HTTPException(status_code=404, detail="Document not found")
        
        return {
            "document_id": document_id,
            "processing_status": contract.get("processing_status", {}),
            "text_extraction": contract.get("text_extraction", {}),
            "embeddings": contract.get("embeddings", {}),
            "ai_metadata": contract.get("ai_metadata", {}),
            "comprehensive_analysis": contract.get("comprehensive_analysis", {})
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get processing status: {e}")
        raise HTTPException(status_code=500, detail=str(e))
