"""
Document processing service for AI-powered metadata extraction and embeddings

This module provides:
- Text extraction from various document formats
- Azure OpenAI embedding generation
- AI-powered metadata extraction from contract documents
- Document processing pipeline management
"""

import json
import asyncio
from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime
import mimetypes

# PDF and document processing
try:
    import fitz  # PyMuPDF
    PYMUPDF_AVAILABLE = True
except ImportError:
    PYMUPDF_AVAILABLE = False

try:
    from docx import Document as DocxDocument
    PYTHON_DOCX_AVAILABLE = True
except ImportError:
    PYTHON_DOCX_AVAILABLE = False

# AI services
from services.azureopenai_service import get_azureopenai_service
from services.azureopenai_embedding_service import get_azureopenai_embedding_service
from models.document import (
    DocumentEmbedding, DocumentMetadataField, ContractMetadataSchema,
    DocumentProcessingStatus
)
from database.document_collection import get_document_collection

class DocumentTextExtractor:
    """Extract text from various document formats"""
    
    @staticmethod
    def extract_from_pdf(file_data: bytes) -> Tuple[str, Dict[str, Any]]:
        """Extract text from PDF"""
        if not PYMUPDF_AVAILABLE:
            raise ImportError("PyMuPDF not available. Install with: pip install PyMuPDF")
        
        try:
            doc = fitz.open(stream=file_data, filetype="pdf")
            text_content = ""
            metadata = {
                "page_count": len(doc),
                "title": doc.metadata.get("title", ""),
                "author": doc.metadata.get("author", ""),
                "creator": doc.metadata.get("creator", ""),
                "creation_date": doc.metadata.get("creationDate", ""),
                "modification_date": doc.metadata.get("modDate", "")
            }
            
            for page_num in range(len(doc)):
                page = doc.load_page(page_num)
                text_content += f"\\n--- Page {page_num + 1} ---\\n"
                text_content += page.get_text()
            
            doc.close()
            return text_content.strip(), metadata
            
        except Exception as e:
            raise Exception(f"PDF text extraction failed: {str(e)}")
    
    @staticmethod
    def extract_from_docx(file_data: bytes) -> Tuple[str, Dict[str, Any]]:
        """Extract text from DOCX"""
        if not PYTHON_DOCX_AVAILABLE:
            raise ImportError("python-docx not available. Install with: pip install python-docx")
        
        try:
            from io import BytesIO
            doc = DocxDocument(BytesIO(file_data))
            
            text_content = ""
            for paragraph in doc.paragraphs:
                text_content += paragraph.text + "\\n"
            
            # Extract tables
            for table in doc.tables:
                for row in table.rows:
                    row_text = " | ".join([cell.text for cell in row.cells])
                    text_content += row_text + "\\n"
            
            metadata = {
                "paragraph_count": len(doc.paragraphs),
                "table_count": len(doc.tables)
            }
            
            # Extract document properties if available
            try:
                core_props = doc.core_properties
                metadata.update({
                    "title": core_props.title or "",
                    "author": core_props.author or "",
                    "created": core_props.created.isoformat() if core_props.created else "",
                    "modified": core_props.modified.isoformat() if core_props.modified else ""
                })
            except:
                pass
            
            return text_content.strip(), metadata
            
        except Exception as e:
            raise Exception(f"DOCX text extraction failed: {str(e)}")
    
    @staticmethod
    def extract_from_text(file_data: bytes) -> Tuple[str, Dict[str, Any]]:
        """Extract text from plain text files"""
        try:
            # Try different encodings
            encodings = ['utf-8', 'utf-16', 'latin-1', 'cp1252']
            
            for encoding in encodings:
                try:
                    text_content = file_data.decode(encoding)
                    metadata = {
                        "encoding": encoding,
                        "character_count": len(text_content),
                        "line_count": len(text_content.splitlines())
                    }
                    return text_content, metadata
                except UnicodeDecodeError:
                    continue
            
            raise Exception("Could not decode text file with any supported encoding")
            
        except Exception as e:
            raise Exception(f"Text extraction failed: {str(e)}")
    
    @classmethod
    def extract_text(cls, file_data: bytes, filename: str, mime_type: Optional[str] = None) -> Tuple[str, Dict[str, Any]]:
        """Extract text from any supported document format"""
        if not mime_type:
            mime_type, _ = mimetypes.guess_type(filename)
        
        # Determine extraction method based on MIME type or file extension
        if mime_type == "application/pdf" or filename.lower().endswith('.pdf'):
            return cls.extract_from_pdf(file_data)
        elif mime_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document" or filename.lower().endswith('.docx'):
            return cls.extract_from_docx(file_data)
        elif mime_type and mime_type.startswith('text/') or filename.lower().endswith(('.txt', '.md', '.csv')):
            return cls.extract_from_text(file_data)
        else:
            # Attempt text extraction for unknown types
            try:
                return cls.extract_from_text(file_data)
            except:
                return "", {"error": "Unsupported file format for text extraction"}

class DocumentProcessingService:
    """Main service for document processing with AI capabilities"""
    
    def __init__(self):
        self.text_extractor = DocumentTextExtractor()
    
    def get_openai_service(self):
        """Get OpenAI service instance lazily"""
        return get_azureopenai_service()
    
    def get_embedding_service(self):
        """Get embedding service instance lazily"""
        return get_azureopenai_embedding_service()
    
    async def process_document(self, document_id: str, file_data: bytes, filename: str, mime_type: Optional[str] = None) -> Dict[str, Any]:
        """
        Complete document processing pipeline:
        1. Extract text
        2. Generate embeddings
        3. Extract metadata
        4. Update document in database
        """
        try:
            # Update processing status
            await get_document_collection().update_processing_status(
                document_id, DocumentProcessingStatus.PROCESSING
            )
            
            # Step 1: Extract text
            extracted_text, file_metadata = self.text_extractor.extract_text(file_data, filename, mime_type)
            
            if not extracted_text:
                await get_document_collection().update_processing_status(
                    document_id, DocumentProcessingStatus.FAILED, "No text could be extracted from document"
                )
                return {"success": False, "error": "No text extracted"}
            
            # Step 2: Generate embeddings
            embeddings = await self.generate_embeddings(extracted_text, filename)
            
            # Step 3: Extract metadata
            extracted_metadata = await self.extract_contract_metadata(extracted_text)
            
            # Step 4: Update document in database
            await get_document_collection().update_document(document_id, {
                "extracted_text": extracted_text,
                "embeddings": [embedding.dict() for embedding in embeddings],
                "extracted_metadata": {k: v.dict() for k, v in extracted_metadata.items()},
                "processing_status": DocumentProcessingStatus.PROCESSED
            })
            
            await get_document_collection().update_processing_status(
                document_id, DocumentProcessingStatus.PROCESSED
            )
            
            return {
                "success": True,
                "document_id": document_id,
                "extracted_text_length": len(extracted_text),
                "embedding_count": len(embeddings),
                "metadata_fields": len(extracted_metadata),
                "file_metadata": file_metadata
            }
            
        except Exception as e:
            error_message = f"Document processing failed: {str(e)}"
            await get_document_collection().update_processing_status(
                document_id, DocumentProcessingStatus.FAILED, error_message
            )
            return {"success": False, "error": error_message}
    
    async def generate_embeddings(self, text: str, filename: str) -> List[DocumentEmbedding]:
        """Generate embeddings for document text"""
        try:
            # Split text into chunks if it's too long
            chunks = self._split_text_into_chunks(text, max_chunk_size=8000)
            
            embeddings = []
            for i, chunk in enumerate(chunks):
                # Generate embedding for chunk
                embedding_response = await self.get_embedding_service().get_embeddings(chunk)
                
                if embedding_response.get("success") and embedding_response.get("embeddings"):
                    embedding_vector = embedding_response["embeddings"][0]
                    
                    embedding = DocumentEmbedding(
                        vector=embedding_vector,
                        model_name="text-embedding-ada-002",  # Azure OpenAI default
                        chunk_index=i,
                        chunk_text=chunk[:500] + "..." if len(chunk) > 500 else chunk  # Store first 500 chars
                    )
                    embeddings.append(embedding)
            
            return embeddings
            
        except Exception as e:
            print(f"Embedding generation failed for {filename}: {e}")
            return []
    
    async def extract_contract_metadata(self, text: str) -> Dict[str, DocumentMetadataField]:
        """Extract contract metadata using AI"""
        try:
            # Prepare prompt for metadata extraction
            extraction_prompt = self._build_metadata_extraction_prompt(text)
            
            # Call Azure OpenAI for metadata extraction
            response = await self.get_openai_service().generate_response(
                messages=[{"role": "user", "content": extraction_prompt}],
                temperature=0.1,  # Low temperature for consistent extraction
                max_tokens=2000
            )
            
            if not response.get("success"):
                return {}
            
            # Parse the AI response
            ai_response = response.get("response", "")
            parsed_metadata = self._parse_metadata_response(ai_response)
            
            # Convert to DocumentMetadataField objects
            metadata_fields = {}
            for field_name, field_value in parsed_metadata.items():
                if field_value:  # Only include non-empty values
                    metadata_fields[field_name] = DocumentMetadataField(
                        field_name=field_name,
                        field_value=str(field_value),
                        confidence_score=0.8,  # Default confidence
                        extraction_method="azure_openai"
                    )
            
            return metadata_fields
            
        except Exception as e:
            print(f"Metadata extraction failed: {e}")
            return {}
    
    def _split_text_into_chunks(self, text: str, max_chunk_size: int = 8000) -> List[str]:
        """Split text into chunks for embedding generation"""
        if len(text) <= max_chunk_size:
            return [text]
        
        chunks = []
        current_chunk = ""
        
        # Split by paragraphs first
        paragraphs = text.split('\\n\\n')
        
        for paragraph in paragraphs:
            if len(current_chunk) + len(paragraph) <= max_chunk_size:
                current_chunk += paragraph + '\\n\\n'
            else:
                if current_chunk:
                    chunks.append(current_chunk.strip())
                    current_chunk = paragraph + '\\n\\n'
                else:
                    # Paragraph is too long, split by sentences
                    sentences = paragraph.split('. ')
                    for sentence in sentences:
                        if len(current_chunk) + len(sentence) <= max_chunk_size:
                            current_chunk += sentence + '. '
                        else:
                            if current_chunk:
                                chunks.append(current_chunk.strip())
                            current_chunk = sentence + '. '
        
        if current_chunk:
            chunks.append(current_chunk.strip())
        
        return chunks
    
    def _build_metadata_extraction_prompt(self, text: str) -> str:
        """Build prompt for AI metadata extraction"""
        # Truncate text if too long
        max_text_length = 6000
        truncated_text = text[:max_text_length] + "..." if len(text) > max_text_length else text
        
        return f"""
You are an AI assistant specialized in extracting metadata from contract documents. 
Analyze the following contract text and extract the specified information.
Return the response as a JSON object with the following fields. If a field cannot be determined, use null.

Contract Text:
{truncated_text}

Please extract the following information and return as JSON:
{{
    "contract_name": "The title or name of the contract",
    "contracting_parties": ["List of all parties to the contract"],
    "effective_date": "Contract effective date (YYYY-MM-DD format if possible)",
    "expiration_date": "Contract expiration date (YYYY-MM-DD format if possible)",
    "renewal_terms": "Information about contract renewal",
    "termination_notice": "Required notice period for termination",
    "governing_law": "Governing law or jurisdiction",
    "contract_value": "Monetary value of the contract",
    "payment_terms": "Payment terms and schedule",
    "key_obligations": ["List of key obligations or deliverables"]
}}

Respond only with the JSON object, no additional text.
"""
    
    def _parse_metadata_response(self, ai_response: str) -> Dict[str, Any]:
        """Parse AI response to extract metadata"""
        try:
            # Try to find JSON in the response
            start_idx = ai_response.find('{')
            end_idx = ai_response.rfind('}')
            
            if start_idx >= 0 and end_idx >= 0:
                json_str = ai_response[start_idx:end_idx + 1]
                return json.loads(json_str)
            else:
                # Fallback: try to parse the entire response as JSON
                return json.loads(ai_response)
                
        except json.JSONDecodeError as e:
            print(f"Failed to parse AI metadata response: {e}")
            print(f"Response was: {ai_response}")
            return {}
    
    async def reprocess_document(self, document_id: str) -> Dict[str, Any]:
        """Reprocess an existing document (re-extract metadata and embeddings)"""
        try:
            # Get document from database
            document = await get_document_collection().get_document(document_id)
            if not document:
                return {"success": False, "error": "Document not found"}
            
            # Check if we have extracted text
            if not document.extracted_text:
                return {"success": False, "error": "No extracted text available for reprocessing"}
            
            # Update processing status
            await get_document_collection().update_processing_status(
                document_id, DocumentProcessingStatus.PROCESSING
            )
            
            # Generate new embeddings
            embeddings = await self.generate_embeddings(document.extracted_text, document.filename)
            
            # Extract new metadata
            extracted_metadata = await self.extract_contract_metadata(document.extracted_text)
            
            # Update document in database
            await get_document_collection().update_document(document_id, {
                "embeddings": [embedding.dict() for embedding in embeddings],
                "extracted_metadata": {k: v.dict() for k, v in extracted_metadata.items()},
                "processing_status": DocumentProcessingStatus.PROCESSED
            })
            
            return {
                "success": True,
                "document_id": document_id,
                "embedding_count": len(embeddings),
                "metadata_fields": len(extracted_metadata)
            }
            
        except Exception as e:
            error_message = f"Document reprocessing failed: {str(e)}"
            await get_document_collection().update_processing_status(
                document_id, DocumentProcessingStatus.FAILED, error_message
            )
            return {"success": False, "error": error_message}

# Global instance
document_processing_service = DocumentProcessingService()
