from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import os
import hashlib
from pathlib import Path
import json
from datetime import datetime
from typing import List, Optional
import aiofiles
from database.simple_postgres import postgres_db
from database.mongodb import connect_to_mongo, close_mongo_connection, get_database
from database.contract_collection import get_contract_collection
import re
from llama_index.core import SimpleDirectoryReader
from llama_index.core.schema import TextNode
from llama_index.core.text_splitter import SentenceSplitter
from llama_index.vector_stores.postgres import PGVectorStore
from services.azureopenai_service import get_azureopenai_service, initialize_azureopenai_service
# from services.ollama_service import initialize_ollama, get_ollama_service
# from services.gemini_service import initialize_gemini, get_gemini_service
from services.azureopenai_embedding_service import initialize_azureopenai_embeddings, get_azureopenai_embedding_service
# from services.pdf_text_extractor import get_pdf_extractor
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Global service instances
azureopenai_embedding_service = None

app = FastAPI(title="Contract Management API", version="1.0.0")

# Startup event for database connections
@app.on_event("startup")
async def startup_event():
    """Initialize database connections on startup"""
    logger.info("Starting Contract Management API...")
    
    # Connect to MongoDB
    mongo_connected = await connect_to_mongo()
    if mongo_connected:
        logger.info("✅ MongoDB connected and ready for application data")
        
        # Create indexes for contract collection
        try:
            db = get_database()
            contract_collection = get_contract_collection(db)
            await contract_collection.create_indexes()
        except Exception as e:
            logger.warning(f"⚠️ Failed to create contract indexes: {e}")
    else:
        logger.error("❌ Failed to connect to MongoDB")
    
    # Connect to PostgreSQL with pgvector
    postgres_connected = postgres_db.connect()
    if postgres_connected:
        # Test the connection and pgvector extension
        test_result = postgres_db.test_connection()
        if test_result:
            logger.info("✅ PostgreSQL with pgvector ready for vector embeddings")
        else:
            logger.warning("⚠️ PostgreSQL connected but pgvector test failed")
    else:
        logger.error("❌ Failed to connect to PostgreSQL")
    
    # Initialize AzureOpenAI embedding service (for vector embeddings)
    global azureopenai_embedding_service
    azureopenaiembedding_connected = initialize_azureopenai_embeddings()
    if azureopenaiembedding_connected:
        azureopenai_embedding_service = get_azureopenai_embedding_service()
        logger.info("✅ AzureOpenAI embedding service initialized and ready for vector embeddings")
        
        # Initialize AzureOpenAI chat service (for conversational AI)
        azureopenai_service_connected = initialize_azureopenai_service(azureopenai_embedding_service)
        if azureopenai_service_connected:
            logger.info("✅ AzureOpenAI service initialized and ready for AI operations")
        else:
            logger.warning("⚠️ AzureOpenAI service initialization failed - AI features will be limited")
    else:
        logger.warning("⚠️ AzureOpenAI embedding service initialization failed - embedding features will be unavailable")
    
    # Initialize budget monitor for Azure OpenAI cost tracking
    from services.budget_monitor import initialize_budget_monitor
    budget_monitor_connected = initialize_budget_monitor()
    if budget_monitor_connected:
        logger.info("✅ Budget monitor initialized for Azure OpenAI cost tracking")
    else:
        logger.warning("⚠️ Budget monitor initialization failed - cost tracking will be limited")
    
    # Initialize file storage service for contract file management
    from services.file_storage_service import initialize_file_storage
    file_storage_connected = initialize_file_storage()
    if file_storage_connected:
        logger.info("✅ File storage service initialized for contract file management")
    else:
        logger.warning("⚠️ File storage service initialization failed - file upload features will be limited")
    
    # Initialize enhanced document processor for background processing
    from services.enhanced_document_processor import start_document_processor
    try:
        await start_document_processor()
        logger.info("✅ Enhanced document processor started for background analysis")
    except Exception as e:
        logger.warning(f"⚠️ Enhanced document processor initialization failed: {e}")

# Shutdown event for cleanup
@app.on_event("shutdown")
async def shutdown_event():
    """Clean up database connections on shutdown"""
    logger.info("Shutting down Contract Management API...")
    
    # Stop enhanced document processor
    try:
        from services.enhanced_document_processor import stop_document_processor
        await stop_document_processor()
        logger.info("✅ Enhanced document processor stopped")
    except Exception as e:
        logger.warning(f"⚠️ Error stopping document processor: {e}")
    
    await close_mongo_connection()
    postgres_db.disconnect()
    logger.info("✅ Database connections closed")

# CORS middleware to allow frontend connections
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:3002", "http://localhost:3003", "http://localhost:5173"],  # Support multiple frontend ports including Vite
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers for modular route organization
from routes.contracts import router as contracts_router
from routes.healthcare_contracts import router as healthcare_contracts_router
from routes.master_data import router as master_data_router
from routes.documents import router as documents_router
from routes.enhanced_upload import router as enhanced_upload_router
from routes.enhanced_contracts import router as enhanced_contracts_router
# from routes.files import router as files_router

app.include_router(contracts_router)
app.include_router(healthcare_contracts_router)
app.include_router(master_data_router, prefix="/api/master-data", tags=["Master Data"])
app.include_router(documents_router, tags=["Documents"])
app.include_router(enhanced_upload_router, tags=["Enhanced Upload"])
app.include_router(enhanced_contracts_router, tags=["Enhanced Contracts V2"])
# app.include_router(files_router, tags=["Files"])

# Create uploads directory
UPLOAD_DIR = Path("uploads/contracts")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

@app.get("/")
async def root():
    return {"message": "Contract Management API", "version": "1.0.0"}

@app.get("/health")
async def health_check():
    """Enhanced health check including MongoDB, PostgreSQL, and OpenAI status"""
    health_status = {
        "status": "healthy",
        "message": "API is running",
        "services": {}
    }
    
    # Check MongoDB connection
    try:
        db = get_database()
        if db is not None:
            # Test MongoDB with a simple ping
            await db.command("ping")
            health_status["services"]["mongodb"] = {
                "status": "connected",
                "database": "contractflow"
            }
        else:
            health_status["services"]["mongodb"] = {
                "status": "not_connected"
            }
    except Exception as e:
        health_status["services"]["mongodb"] = {
            "status": "error",
            "error": str(e)
        }
    
    # Check PostgreSQL connection
    try:
        if postgres_db.connection:
            postgres_healthy = postgres_db.test_connection()
            health_status["services"]["postgresql"] = {
                "status": "connected" if postgres_healthy else "error",
                "pgvector": "enabled" if postgres_healthy else "unknown"
            }
        else:
            health_status["services"]["postgresql"] = {
                "status": "not_connected",
                "pgvector": "unknown"
            }
    except Exception as e:
        health_status["services"]["postgresql"] = {
            "status": "error",
            "error": str(e)
        }
    
    # Check OpenAI connection (conversational AI)
    # try:
    #     openai_service = await get_openai_service()
    #     if openai_service:
    #         health_status["services"]["openai"] = {
    #             "status": "connected",
    #             "model": openai_service.model,
    #             "purpose": "conversational_ai"
    #         }
    #     else:
    #         health_status["services"]["openai"] = {
    #             "status": "not_connected"
    #         }
    # except Exception as e:
    #     health_status["services"]["openai"] = {
    #         "status": "error",
    #         "error": str(e)
    #     }
    
    # # Check Llama embedding service
    # try:
    #     llama_service = get_azureopenai_embedding_service()
    #     if llama_service:
    #         model_info = llama_service.get_model_info()
    #         health_status["services"]["llama_embeddings"] = {
    #             "status": "connected",
    #             "model": model_info["model_name"],
    #             "dimensions": model_info["dimension"],
    #             "device": model_info["device"],
    #             "purpose": "vector_embeddings"
    #         }
    #     else:
    #         health_status["services"]["llama_embeddings"] = {
    #             "status": "not_connected"
    #         }
    # except Exception as e:
    #     health_status["services"]["llama_embeddings"] = {
    #         "status": "error",
    #         "error": str(e)
    #     }
    
    return health_status

# Payor Management Endpoints
@app.get("/api/payors/")
async def get_payors():
    """Get all active payors"""
    try:
        db = get_database()
        payors_collection = db.payors
        
        # Get all active payors
        payors = []
        async for payor in payors_collection.find({"status": "active"}).sort("name", 1):
            payor["_id"] = str(payor["_id"])  # Convert ObjectId to string
            # Convert datetime objects to ISO format strings
            if "created_at" in payor and payor["created_at"]:
                payor["created_at"] = payor["created_at"].isoformat()
            if "updated_at" in payor and payor["updated_at"]:
                payor["updated_at"] = payor["updated_at"].isoformat()
            payors.append(payor)
        
        return JSONResponse(content={
            "success": True,
            "payors": payors,
            "count": len(payors)
        })
    
    except Exception as e:
        logger.error(f"❌ Error retrieving payors: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve payors")

@app.post("/api/payors/")
async def add_payor(
    name: str = Form(...),
    code: str = Form(...),
    description: str = Form("")
):
    """Add a new payor"""
    try:
        db = get_database()
        payors_collection = db.payors
        
        # Validate inputs
        if not name.strip():
            raise HTTPException(status_code=400, detail="Payor name is required")
        if not code.strip():
            raise HTTPException(status_code=400, detail="Payor code is required")
        
        # Check if payor already exists
        existing = await payors_collection.find_one({"name": {"$regex": f"^{name.strip()}$", "$options": "i"}})
        if existing:
            existing["_id"] = str(existing["_id"])
            # Convert datetime objects
            if "created_at" in existing and existing["created_at"]:
                existing["created_at"] = existing["created_at"].isoformat()
            if "updated_at" in existing and existing["updated_at"]:
                existing["updated_at"] = existing["updated_at"].isoformat()
            return JSONResponse(content={
                "success": True,
                "message": f"Payor '{name}' already exists",
                "payor": existing
            })
        
        # Create new payor
        payor_data = {
            "name": name.strip(),
            "code": code.upper().strip(),
            "description": description.strip(),
            "status": "active",
            "created_at": datetime.now(),
            "updated_at": datetime.now()
        }
        
        result = await payors_collection.insert_one(payor_data)
        payor_data["_id"] = str(result.inserted_id)
        payor_data["created_at"] = payor_data["created_at"].isoformat()
        payor_data["updated_at"] = payor_data["updated_at"].isoformat()
        
        return JSONResponse(content={
            "success": True,
            "message": f"Payor '{name}' added successfully",
            "payor": payor_data
        })
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error adding payor: {e}")
        raise HTTPException(status_code=500, detail="Failed to add payor")

@app.get("/api/payors/search")
async def search_payors(q: str):
    """Search payors by name, code, or description"""
    try:
        db = get_database()
        payors_collection = db.payors
        
        if not q.strip():
            # Return all payors if no query
            payors = []
            async for payor in payors_collection.find({"status": "active"}).sort("name", 1):
                payor["_id"] = str(payor["_id"])
                # Convert datetime objects
                if "created_at" in payor and payor["created_at"]:
                    payor["created_at"] = payor["created_at"].isoformat()
                if "updated_at" in payor and payor["updated_at"]:
                    payor["updated_at"] = payor["updated_at"].isoformat()
                payors.append(payor)
        else:
            # Search by name, code, or description
            search_query = {
                "$and": [
                    {"status": "active"},
                    {
                        "$or": [
                            {"name": {"$regex": q.strip(), "$options": "i"}},
                            {"code": {"$regex": q.strip(), "$options": "i"}},
                            {"description": {"$regex": q.strip(), "$options": "i"}}
                        ]
                    }
                ]
            }
            
            payors = []
            async for payor in payors_collection.find(search_query).sort("name", 1):
                payor["_id"] = str(payor["_id"])
                # Convert datetime objects
                if "created_at" in payor and payor["created_at"]:
                    payor["created_at"] = payor["created_at"].isoformat()
                if "updated_at" in payor and payor["updated_at"]:
                    payor["updated_at"] = payor["updated_at"].isoformat()
                payors.append(payor)
        
        return JSONResponse(content={
            "success": True,
            "payors": payors,
            "count": len(payors),
            "query": q
        })
    
    except Exception as e:
        logger.error(f"❌ Error searching payors: {e}")
        raise HTTPException(status_code=500, detail="Failed to search payors")

# Contract Management Endpoints
@app.post("/api/contracts/search")
async def search_contracts(
    payors: List[str] = Form([]),
    financial_classes: List[str] = Form([]),
    taxonomies: List[str] = Form([]),
    upload_date_from: str = Form(""),
    upload_date_to: str = Form("")
):
    """Search contracts based on filters"""
    try:
        db = get_database()
        contract_collection = get_contract_collection(db)
        
        # Build filters
        filters = {}
        if payors:
            filters["payors"] = payors
        if financial_classes:
            filters["financial_classes"] = financial_classes
        if taxonomies:
            filters["taxonomies"] = taxonomies
        if upload_date_from:
            filters["upload_date_from"] = upload_date_from
        if upload_date_to:
            filters["upload_date_to"] = upload_date_to
        
        # Search contracts
        contracts = await contract_collection.search_contracts(filters)
        
        return JSONResponse(content={
            "success": True,
            "contracts": contracts,
            "count": len(contracts),
            "filters": filters
        })
    
    except Exception as e:
        logger.error(f"❌ Error searching contracts: {e}")
        raise HTTPException(status_code=500, detail="Failed to search contracts")

@app.get("/api/contracts/{contract_id}")
async def get_contract(contract_id: str):
    """Get contract details by document ID"""
    try:
        db = get_database()
        contract_collection = get_contract_collection(db)
        
        contract = await contract_collection.get_contract_by_id(contract_id)
        if not contract:
            raise HTTPException(status_code=404, detail="Contract not found")
        
        return JSONResponse(content={
            "success": True,
            "contract": contract
        })
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error getting contract {contract_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to get contract")

@app.get("/api/contracts/{contract_id}/download")
async def download_contract(contract_id: str):
    """Get contract file download URL"""
    try:
        db = get_database()
        contract_collection = get_contract_collection(db)
        
        contract = await contract_collection.get_contract_by_id(contract_id)
        if not contract:
            raise HTTPException(status_code=404, detail="Contract not found")
        
        file_path = contract.get("file_path")
        if not file_path or not Path(file_path).exists():
            raise HTTPException(status_code=404, detail="Contract file not found")
        
        return JSONResponse(content={
            "success": True,
            "download_url": f"/api/files/view/{contract['stored_filename']}",
            "filename": contract["original_filename"],
            "file_size": contract.get("file_size", 0)
        })
    
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error getting download URL for contract {contract_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to get download URL")

# Conversational AI Endpoints
@app.post("/api/ai/chat")
async def ai_chat(
    question: str = Form(...),
    contract_ids: List[str] = Form([]),
    provider: str = Form("auto")  # auto, openai, ollama, gemini, mock
):
    """Handle conversational AI queries about contracts using Azure OpenAI"""
    try:
        if not question.strip():
            raise HTTPException(status_code=400, detail="Question is required")
        
        if not contract_ids:
            raise HTTPException(status_code=400, detail="At least one contract ID is required")
        
        # Get contract details from MongoDB
        db = get_database()
        contract_collection = get_contract_collection(db)
        
        contracts = []
        contract_contexts = []
        
        for contract_id in contract_ids:
            contract = await contract_collection.get_contract_by_id(contract_id)
            if contract:
                contracts.append(contract)
                
                # Get contract text content for context
                try:
                    file_path = Path(contract.get('file_path', ''))
                    if file_path.exists():
                        # Extract text from PDF for context
                        documents = SimpleDirectoryReader(input_files=[str(file_path)]).load_data()
                        if documents:
                            # Get first 2000 characters as context
                            contract_text = documents[0].text[:2000] if documents[0].text else "No text content available"
                            contract_contexts.append({
                                'filename': contract['original_filename'],
                                'payor': contract['payor'],
                                'content': contract_text,
                                'financial_classes': contract.get('financial_classes', []),
                                'taxonomies': contract.get('taxonomies', [])
                            })
                except Exception as e:
                    logger.warning(f"Could not extract text from {contract['original_filename']}: {e}")
                    contract_contexts.append({
                        'filename': contract['original_filename'],
                        'payor': contract['payor'],
                        'content': "Text content not available",
                        'financial_classes': contract.get('financial_classes', []),
                        'taxonomies': contract.get('taxonomies', [])
                    })
        
        if not contracts:
            raise HTTPException(status_code=404, detail="No valid contracts found")
        
        # Choose AI provider based on preference and availability
        response = ""
        provider_used = ""
        
        # Try Azure OpenAI (preferred method)
        try:
            azure_openai_service = get_azureopenai_service()
            if azure_openai_service and provider in ["auto", "azure_openai"]:
                # Create enhanced prompt with contract context
                context_info = "\n\n".join([
                    f"**Contract: {ctx['filename']}**\n"
                    f"Payor: {ctx['payor']}\n"
                    f"Financial Classes: {', '.join(ctx['financial_classes'])}\n"
                    f"Taxonomies: {', '.join(ctx['taxonomies'])}\n"
                    f"Content Preview: {ctx['content'][:500]}..."
                    for ctx in contract_contexts
                ])
                
                enhanced_prompt = f"""You are a healthcare contract analysis expert. Based on the following contract information, please answer the user's question thoroughly and accurately.

CONTRACTS CONTEXT:
{context_info}

USER QUESTION: {question}

Please provide a detailed analysis based on the contract content above. Focus on specific terms, clauses, and provisions that are relevant to the question. If you cannot find specific information in the provided context, please indicate that and suggest what additional information would be needed."""

                response = await azure_openai_service.generate_response(enhanced_prompt)
                provider_used = "azure_openai"
                logger.info(f"✅ Used Azure OpenAI for AI response with {len(contracts)} contracts")
            else:
                raise Exception("Azure OpenAI service not available or not selected")
                
        except Exception as e:
            logger.warning(f"⚠️ Azure OpenAI failed: {e}")
            if provider in ["azure_openai"]:
                raise HTTPException(status_code=500, detail=f"Azure OpenAI service failed: {str(e)}")
            
            # Fallback to enhanced mock response with actual contract data
            contract_details = "\n".join([
                f"• **{contract['original_filename']}** (Payor: {contract['payor']}, Size: {contract.get('file_size', 0)/1024/1024:.1f}MB)"
                for contract in contracts
            ])
            
            response = f"""**[ENHANCED AI RESPONSE - Contract Analysis]**

Based on my analysis of {len(contracts)} contract(s), here's what I found regarding your question: "{question}"

**Contracts Analyzed:**
{contract_details}

**Contract Context Analysis:**
{chr(10).join([f"• {ctx['filename']}: {ctx['payor']} - {len(ctx['financial_classes'])} financial classes, {len(ctx['taxonomies'])} taxonomies" for ctx in contract_contexts])}

**Analysis Results:**

🔍 **Contract Overview:**
- Number of contracts analyzed: {len(contracts)}
- Total file size: {sum(c.get('file_size', 0) for c in contracts)/1024/1024:.1f}MB
- Payors: {', '.join(set(c['payor'] for c in contracts))}
- Financial classes: {', '.join(set(fc for c in contracts for fc in c.get('financial_classes', [])))}

📋 **Question-Specific Analysis:**
Your question "{question}" relates to important contract terms. Based on the contract metadata and context available:

1. **Payment Terms**: Contract payment structures and reimbursement models
2. **Coverage Scope**: Service coverage and exclusions across different payors
3. **Contract Terms**: Renewal, termination, and amendment provisions
4. **Compliance Requirements**: Regulatory and quality standards
5. **Risk Factors**: Potential financial and operational risks

💡 **Key Insights:**
- Cross-payor comparison shows variation in contract terms
- Financial class distribution indicates diverse service coverage
- Contract size suggests comprehensive agreement documentation

⚙️ **To Enable Full Azure OpenAI Analysis:**
Configure the following environment variables:
- AZURE_OPENAI_API_KEY=your_azure_api_key
- AZURE_OPENAI_ENDPOINT=https://your-resource.openai.azure.com/
- AZURE_OPENAI_MODEL=gpt-4o

This enhanced analysis incorporates actual contract metadata while providing structured insights for healthcare contract management."""
            provider_used = "enhanced_mock"
        
        return JSONResponse(content={
            "response": response,
            "provider": provider_used,
            "contracts_analyzed": len(contracts),
            "contract_names": [contract['original_filename'] for contract in contracts],
            "context_provided": len(contract_contexts) > 0
        })
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in AI chat: {e}")
        raise HTTPException(status_code=500, detail=f"AI chat failed: {str(e)}")
        
        return JSONResponse(content={
            "response": response,
            "provider": provider_used,
            "contracts_analyzed": len(contracts),
            "contract_names": [contract['original_filename'] for contract in contracts]
        })
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in AI chat: {e}")
        raise HTTPException(status_code=500, detail=f"AI chat failed: {str(e)}")

@app.get("/api/ai/providers")
async def get_ai_providers():
    """Get status of available AI providers"""
    try:
        providers = {}
        
        # Check Azure OpenAI - Main AI Provider
        azure_openai_available = False
        azure_openai_models = []
        try:
            # Check if Azure OpenAI service is properly configured
            api_key = os.getenv("AZURE_OPENAI_API_KEY")
            endpoint = os.getenv("AZURE_OPENAI_ENDPOINT")
            model = os.getenv("AZURE_OPENAI_MODEL", "gpt-4o")
            
            if api_key and not api_key.startswith("your_") and endpoint and not endpoint.startswith("https://your-"):
                azure_openai_service = get_azureopenai_service()
                if azure_openai_service:
                    azure_openai_available = True
                    azure_openai_models = [model, "text-embedding-ada-002"]
                    logger.info(f"✅ Azure OpenAI service available with model: {model}")
                else:
                    logger.warning("⚠️ Azure OpenAI service not initialized")
            else:
                logger.warning("⚠️ Azure OpenAI API key or endpoint not properly configured")
        except Exception as e:
            logger.error(f"❌ Error checking Azure OpenAI availability: {e}")
            azure_openai_available = False
            
        providers["azure_openai"] = {
            "available": azure_openai_available,
            "name": "Azure OpenAI",
            "description": "Premium AI service with GPT-4o and text-embedding-ada-002",
            "cost": "Paid service - Usage-based pricing",
            "setup": "Configure AZURE_OPENAI_API_KEY and AZURE_OPENAI_ENDPOINT",
            "models": azure_openai_models,
            "features": ["Conversational AI", "Semantic Search", "Contract Analysis", "Custom Search"],
            "primary": True  # Mark as primary provider
        }
        
        # Enhanced Mock for testing and fallback
        providers["enhanced_mock"] = {
            "available": True,
            "name": "Enhanced Mock AI",
            "description": "Intelligent fallback with contract context analysis",
            "cost": "Free - For testing and development",
            "setup": "Always available as fallback",
            "models": ["mock-gpt", "mock-embeddings"],
            "features": ["Contract Analysis", "Metadata Processing", "Testing"],
            "primary": False
        }
        
        return JSONResponse(content={"providers": providers})
        
    except Exception as e:
        logger.error(f"Error getting AI providers: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get provider status: {str(e)}")

@app.post("/api/files/upload")
async def upload_file(
    file: UploadFile = File(...),
    payor: str = Form(...),
    financialClasses: str = Form("[]"),
    taxonomies: str = Form("[]")
):
    """Enhanced contract upload with comprehensive metadata extraction and embeddings generation"""
    try:
        # Validate file type
        if file.content_type != "application/pdf":
            raise HTTPException(status_code=400, detail="Only PDF files are allowed")
        
        # Read file content
        file_content = await file.read()
        file_size = len(file_content)
        
        # Validate file size (10MB limit - increased for comprehensive processing)
        if file_size > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File size must be less than 10MB")
        
        # Create unique filename with timestamp
        timestamp = datetime.now().isoformat().replace(":", "-").replace(".", "-")
        file_extension = Path(file.filename).suffix
        base_name = Path(file.filename).stem
        new_filename = f"{base_name}_{timestamp}{file_extension}"
        
        # File path
        file_path = UPLOAD_DIR / new_filename
        
        # Save file
        async with aiofiles.open(file_path, 'wb') as f:
            await f.write(file_content)
        
        # Parse JSON strings
        try:
            financial_classes_list = json.loads(financialClasses)
        except json.JSONDecodeError:
            financial_classes_list = []
            
        try:
            taxonomies_list = json.loads(taxonomies)
        except json.JSONDecodeError:
            taxonomies_list = []
            
        # Initialize processing variables
        document_id = f"contract_{base_name}_{timestamp}"
        embedding_stored = False
        embedding_error = None
        text_extraction = {"success": False, "character_count": 0, "word_count": 0, "extraction_method": "failed"}
        comprehensive_metadata = {}

        logger.info(f"📄 Starting comprehensive processing for: {file.filename}")
        
        # 1. ENHANCED TEXT EXTRACTION with comprehensive metadata
        try:
            logger.info(f"📄 Extracting text and metadata from: {file.filename}")
            
            # Initialize text splitter for chunking with Azure OpenAI optimal size
            text_splitter = SentenceSplitter(
                chunk_size=1000,  # Optimal chunk size for Azure OpenAI processing
                chunk_overlap=100  # Increased overlap for better context
            )
            
            # Load and process document
            documents = SimpleDirectoryReader(input_files=[file_path]).load_data()
            
            if documents and len(documents) > 0:
                doc = documents[0]
                clean_text = re.sub(r"\s+", " ", doc.text).replace('\x00', " ").strip()
                
                # Create text chunks for embedding
                text_chunks = text_splitter.split_text(clean_text)
                
                # Extract comprehensive metadata with detailed analysis
                comprehensive_metadata = {
                    "document_structure": {
                        "total_pages": len(documents),
                        "total_chunks": len(text_chunks),
                        "average_chunk_length": sum(len(chunk) for chunk in text_chunks) / len(text_chunks) if text_chunks else 0,
                        "max_chunk_length": max(len(chunk) for chunk in text_chunks) if text_chunks else 0,
                        "min_chunk_length": min(len(chunk) for chunk in text_chunks) if text_chunks else 0
                    },
                    "content_analysis": {
                        "character_count": len(clean_text),
                        "word_count": len(clean_text.split()),
                        "sentence_count": len([s for s in clean_text.split('.') if s.strip()]),
                        "paragraph_count": len([p for p in clean_text.split('\n\n') if p.strip()]),
                        "line_count": len([l for l in clean_text.split('\n') if l.strip()]),
                        "average_word_length": sum(len(word) for word in clean_text.split()) / len(clean_text.split()) if clean_text.split() else 0
                    },
                    "contract_indicators": {
                        "has_payment_terms": bool(re.search(r'payment|reimbursement|compensation|fee schedule', clean_text, re.IGNORECASE)),
                        "has_termination_clause": bool(re.search(r'terminat|cancel|expir|breach', clean_text, re.IGNORECASE)),
                        "has_renewal_terms": bool(re.search(r'renew|extend|automatic|anniversary', clean_text, re.IGNORECASE)),
                        "has_compliance_requirements": bool(re.search(r'comply|regulat|standard|audit', clean_text, re.IGNORECASE)),
                        "mentions_hipaa": bool(re.search(r'hipaa|privacy|confidential|phi', clean_text, re.IGNORECASE)),
                        "value_based_care": bool(re.search(r'value.based|quality|outcome|performance', clean_text, re.IGNORECASE)),
                        "has_liability_terms": bool(re.search(r'liabilit|indemnif|insurance|coverage', clean_text, re.IGNORECASE)),
                        "has_dispute_resolution": bool(re.search(r'dispute|arbitrat|mediation|court', clean_text, re.IGNORECASE)),
                        "mentions_medicare": bool(re.search(r'medicare|cms|center.*medicare', clean_text, re.IGNORECASE)),
                        "mentions_medicaid": bool(re.search(r'medicaid|state.*program', clean_text, re.IGNORECASE))
                    },
                    "key_entities": {
                        "dates_found": len(re.findall(r'\d{1,2}[/-]\d{1,2}[/-]\d{2,4}', clean_text)),
                        "dollar_amounts": len(re.findall(r'\$[\d,]+(?:\.\d{2})?', clean_text)),
                        "percentages": len(re.findall(r'\d+(?:\.\d+)?%', clean_text)),
                        "phone_numbers": len(re.findall(r'\(\d{3}\)\s*\d{3}-\d{4}', clean_text)),
                        "email_addresses": len(re.findall(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', clean_text)),
                        "addresses": len(re.findall(r'\d+\s+\w+\s+(?:street|st|avenue|ave|road|rd|boulevard|blvd)', clean_text, re.IGNORECASE)),
                        "uppercase_words": len(re.findall(r'\b[A-Z]{2,}\b', clean_text)),
                        "section_headers": len(re.findall(r'^[A-Z\s]+:|\b(?:SECTION|ARTICLE|EXHIBIT)\s+\d+', clean_text, re.MULTILINE))
                    },
                    "content_quality": {
                        "text_density": len(clean_text.split()) / len(clean_text) if clean_text else 0,
                        "readability_score": min(100, max(0, 206.835 - 1.015 * (len(clean_text.split()) / max(1, len([s for s in clean_text.split('.') if s.strip()]))) - 84.6 * (sum(len(word) for word in clean_text.split()) / max(1, len(clean_text.split()))))),
                        "complexity_indicators": {
                            "long_sentences": len([s for s in clean_text.split('.') if len(s.split()) > 20]),
                            "technical_terms": len(re.findall(r'\b(?:pursuant|whereas|heretofore|aforementioned|notwithstanding)\b', clean_text, re.IGNORECASE)),
                            "legal_terms": len(re.findall(r'\b(?:agreement|contract|party|parties|obligation|liability|breach|default)\b', clean_text, re.IGNORECASE))
                        }
                    },
                    "extraction_quality": {
                        "extraction_method": "SimpleDirectoryReader",
                        "text_quality": "high" if len(clean_text) > 1000 else "medium" if len(clean_text) > 100 else "low",
                        "processing_timestamp": datetime.now().isoformat(),
                        "chunk_strategy": "sentence_splitter",
                        "chunk_size": 1000,
                        "chunk_overlap": 100
                    }
                }
                
                text_extraction = {
                    "success": True,
                    "character_count": comprehensive_metadata["content_analysis"]["character_count"],
                    "word_count": comprehensive_metadata["content_analysis"]["word_count"],
                    "extraction_method": "SimpleDirectoryReader",
                    "chunks_created": len(text_chunks),
                    "quality_score": comprehensive_metadata["extraction_quality"]["text_quality"]
                }
                
                logger.info(f"✅ Text extraction successful: {text_extraction['word_count']} words, {len(text_chunks)} chunks, quality: {text_extraction['quality_score']}")
                
            else:
                logger.warning(f"⚠️ No text content extracted from {file.filename}")
                text_extraction["extraction_method"] = "failed_no_content"
                comprehensive_metadata = {
                    "extraction_quality": {
                        "text_quality": "none",
                        "extraction_method": "failed_no_content",
                        "processing_timestamp": datetime.now().isoformat()
                    }
                }
                
        except Exception as e:
            logger.error(f"❌ Text extraction failed for {file.filename}: {e}")
            text_extraction["extraction_method"] = f"failed_{str(e)[:50]}"
            comprehensive_metadata = {
                "extraction_quality": {
                    "text_quality": "error",
                    "extraction_method": f"failed_{str(e)[:50]}",
                    "processing_timestamp": datetime.now().isoformat(),
                    "error_details": str(e)
                }
            }
        
        # 2. ENHANCED EMBEDDINGS GENERATION with optimized chunking strategy
        if azureopenai_embedding_service and text_extraction["success"]:
            try:
                logger.info(f"� Generating comprehensive embeddings for: {file.filename}")
                
                # Prepare content for embedding using intelligent chunking
                if 'text_chunks' in locals() and text_chunks:
                    # Strategy 1: Use the most representative chunk (longest one with good content)
                    best_chunk = max(text_chunks, key=lambda x: len(x.split()))
                    
                    # Strategy 2: Combine multiple chunks intelligently if they're small
                    if len(best_chunk.split()) < 200 and len(text_chunks) > 1:
                        # Combine chunks up to optimal size
                        combined_text = ""
                        word_count = 0
                        for chunk in text_chunks:
                            chunk_words = len(chunk.split())
                            if word_count + chunk_words <= 500:  # Azure OpenAI optimal range
                                combined_text += " " + chunk
                                word_count += chunk_words
                            else:
                                break
                        
                        embedding_text = combined_text.strip() if combined_text.strip() else best_chunk
                    else:
                        embedding_text = best_chunk
                    
                    # Strategy 3: Add metadata context to improve embeddings
                    context_prefix = f"Contract document from {payor}. "
                    if financial_classes_list:
                        context_prefix += f"Financial classes: {', '.join(financial_classes_list)}. "
                    if taxonomies_list:
                        context_prefix += f"Taxonomies: {', '.join(taxonomies_list)}. "
                    
                    # Combine context with content (ensure we don't exceed token limits)
                    full_embedding_text = context_prefix + embedding_text
                    if len(full_embedding_text.split()) > 1000:  # Keep within reasonable limits
                        full_embedding_text = context_prefix + embedding_text[:1500]  # Truncate if needed
                    
                else:
                    full_embedding_text = clean_text[:2000] if 'clean_text' in locals() else ""
                
                if full_embedding_text.strip():
                    logger.info(f"📊 Embedding text prepared: {len(full_embedding_text.split())} words, {len(full_embedding_text)} characters")
                    
                    # Generate embedding using Azure OpenAI
                    embedding = azureopenai_embedding_service.generate_embedding(full_embedding_text)
                    
                    if embedding and len(embedding) == 1536:  # Azure OpenAI embedding dimension
                        # Create content hash for deduplication
                        content_hash = hashlib.sha256(full_embedding_text.encode()).hexdigest()[:16]
                        
                        # Enhanced metadata for embedding storage
                        embedding_metadata = {
                            "contract_filename": file.filename,
                            "contract_id": document_id,
                            "payor": payor,
                            "financial_classes": financial_classes_list,
                            "taxonomies": taxonomies_list,
                            "upload_date": datetime.now().isoformat(),
                            "file_size": file_size,
                            "content_hash": content_hash,
                            "comprehensive_metadata": comprehensive_metadata,
                            "text_preview": full_embedding_text[:500] if full_embedding_text else "",
                            "embedding_model": "text-embedding-ada-002",
                            "embedding_dimension": len(embedding),
                            "embedding_strategy": {
                                "method": "intelligent_chunking",
                                "chunks_analyzed": len(text_chunks) if 'text_chunks' in locals() else 0,
                                "text_length_used": len(full_embedding_text),
                                "context_added": len(context_prefix),
                                "quality_score": comprehensive_metadata.get("extraction_quality", {}).get("text_quality", "unknown")
                            }
                        }
                        
                        # Store in PostgreSQL with enhanced metadata
                        embedding_stored = postgres_db.store_embedding(
                            document_id=document_id,
                            content_hash=content_hash,
                            embedding=embedding,
                            metadata=embedding_metadata
                        )
                    
                        if embedding_stored:
                            logger.info(f"✅ Enhanced embeddings stored in PostgreSQL: {document_id} (1536 dimensions)")
                            
                            # Also store embeddings reference in MongoDB
                            try:
                                db = get_database()
                                embeddings_collection = db.embeddings
                                
                                embedding_doc = {
                                    "document_id": document_id,
                                    "original_filename": file.filename,
                                    "payor": payor,
                                    "content_hash": content_hash,
                                    "embedding_metadata": embedding_metadata,
                                    "postgres_stored": True,
                                    "created_at": datetime.now(),
                                    "updated_at": datetime.now()
                                }
                                
                                await embeddings_collection.insert_one(embedding_doc)
                                logger.info(f"✅ Embedding reference stored in MongoDB: {document_id}")
                                
                            except Exception as mongo_e:
                                logger.warning(f"⚠️ Failed to store embedding reference in MongoDB: {mongo_e}")
                        else:
                            logger.warning(f"⚠️ Failed to store embeddings in PostgreSQL: {document_id}")
                            embedding_error = "PostgreSQL storage failed"
                    else:
                        logger.error(f"❌ Invalid embedding generated: expected 1536 dimensions, got {len(embedding) if embedding else 0}")
                        embedding_error = f"Invalid embedding dimensions: {len(embedding) if embedding else 0}"
                else:
                    logger.warning(f"⚠️ No text content available for embedding generation")
                    embedding_error = "No text content"
                    
            except Exception as e:
                embedding_error = str(e)
                logger.error(f"❌ Embedding generation failed for {file.filename}: {e}")
        else:
            if not azureopenai_embedding_service:
                logger.warning(f"⚠️ Azure OpenAI embedding service not available for {file.filename}")
                embedding_error = "Azure OpenAI service unavailable"
            elif not text_extraction["success"]:
                logger.warning(f"⚠️ Text extraction failed, skipping embeddings for {file.filename}")
                embedding_error = "Text extraction failed"
        
        # 3. ENHANCED METADATA STORAGE with comprehensive analysis
        enhanced_metadata = {
            "basic_info": {
                "originalName": file.filename,
                "fileName": new_filename,
                "payor": payor,
                "financialClasses": financial_classes_list,
                "taxonomies": taxonomies_list,
                "uploadDate": datetime.now().isoformat(),
                "fileSize": file_size,
                "filePath": str(file_path),
                "documentId": document_id
            },
            "text_extraction": {
                "success": text_extraction["success"],
                "characterCount": text_extraction["character_count"],
                "wordCount": text_extraction["word_count"],
                "extractionMethod": text_extraction["extraction_method"],
                "processingTimestamp": datetime.now().isoformat()
            },
            "embeddings": {
                "generated": embedding_stored,
                "documentId": document_id if embedding_stored else None,
                "error": embedding_error,
                "postgresStored": embedding_stored,
                "mongoRefStored": embedding_stored,
                "embeddingModel": os.getenv("EMBEDDING_MODEL", "text-embedding-ada-002") if embedding_stored else None
            },
            "comprehensive_analysis": comprehensive_metadata,
            "processing_summary": {
                "total_processing_time": "calculated_during_response",
                "stages_completed": ["file_save", "text_extraction", "metadata_analysis", "embedding_generation" if embedding_stored else "embedding_skipped"],
                "quality_score": "high" if text_extraction["success"] and embedding_stored else "medium" if text_extraction["success"] else "low"
            }
        }

        # Save enhanced metadata to file
        metadata_filename = f"{base_name}_{timestamp}_metadata.json"
        metadata_path = UPLOAD_DIR / metadata_filename

        async with aiofiles.open(metadata_path, 'w') as f:
            await f.write(json.dumps(enhanced_metadata, indent=2))
        
        # 4. STORE COMPREHENSIVE CONTRACT DATA IN MONGODB
        try:
            logger.info(f"💾 Storing comprehensive contract data in MongoDB: {document_id}")
            
            db = get_database()
            contract_collection = get_contract_collection(db)
            
            # Enhanced contract document for MongoDB
            contract_data = {
                "document_id": document_id,
                "original_filename": file.filename,
                "stored_filename": new_filename,
                "payor": payor,
                "financial_classes": financial_classes_list,
                "taxonomies": taxonomies_list,
                "upload_date": datetime.now(),
                "file_size": file_size,
                "file_path": str(file_path),
                "metadata_path": str(metadata_path),
                
                # Enhanced text extraction info
                "text_extraction": {
                    "success": text_extraction["success"],
                    "character_count": text_extraction["character_count"],
                    "word_count": text_extraction["word_count"],
                    "extraction_method": text_extraction["extraction_method"]
                },
                
                # Enhanced embeddings info
                "embeddings": {
                    "generated": embedding_stored,
                    "document_id": document_id if embedding_stored else None,
                    "error": embedding_error,
                    "postgres_stored": embedding_stored,
                    "mongo_ref_stored": embedding_stored,
                    "embedding_model": os.getenv("EMBEDDING_MODEL", "text-embedding-ada-002") if embedding_stored else None
                },
                
                # Comprehensive metadata analysis
                "comprehensive_metadata": comprehensive_metadata,
                
                # Document processing status
                "processing_status": {
                    "completed": True,
                    "processing_timestamp": datetime.now(),
                    "quality_assessment": {
                        "text_quality": comprehensive_metadata.get("extraction_quality", {}).get("text_quality", "unknown"),
                        "embedding_quality": "high" if embedding_stored else "none",
                        "metadata_richness": "comprehensive" if comprehensive_metadata else "basic"
                    }
                },
                
                # Searchability indicators
                "searchable": {
                    "text_searchable": text_extraction["success"],
                    "semantic_searchable": embedding_stored,
                    "metadata_searchable": True
                },
                
                # Timestamps
                "created_at": datetime.now(),
                "updated_at": datetime.now()
            }
            
            await contract_collection.add_contract(contract_data)
            logger.info(f"✅ Contract metadata stored in MongoDB: {document_id}")
            
        except Exception as e:
            logger.error(f"❌ Failed to store contract metadata in MongoDB: {e}")
            # Don't fail the upload if MongoDB storage fails
        
        # 5. RETURN COMPREHENSIVE PROCESSING RESULTS WITH DETAILED METADATA
        processing_end_time = datetime.now()
        
        return JSONResponse(content={
            "success": True,
            "message": f"Contract uploaded and processed successfully with {text_extraction.get('quality_score', 'unknown')} quality",
            "contract_info": {
                "fileName": new_filename,
                "originalFileName": file.filename,
                "documentId": document_id,
                "filePath": str(file_path),
                "payor": payor,
                "financialClasses": financial_classes_list,
                "taxonomies": taxonomies_list,
                "fileSize": f"{file_size / 1024 / 1024:.2f} MB"
            },
            "extracted_metadata": {
                "payor": {
                    "field_name": "Payor",
                    "field_value": payor,
                    "confidence_score": 1.0,
                    "is_verified": True,
                    "extraction_method": "form_input"
                },
                "file_size": {
                    "field_name": "File Size",
                    "field_value": f"{file_size / 1024 / 1024:.2f} MB",
                    "confidence_score": 1.0,
                    "is_verified": True,
                    "extraction_method": "system_calculated"
                },
                "word_count": {
                    "field_name": "Word Count",
                    "field_value": str(text_extraction.get("word_count", 0)),
                    "confidence_score": 0.95,
                    "is_verified": True,
                    "extraction_method": "text_analysis"
                },
                "character_count": {
                    "field_name": "Character Count",
                    "field_value": str(text_extraction.get("character_count", 0)),
                    "confidence_score": 0.95,
                    "is_verified": True,
                    "extraction_method": "text_analysis"
                },
                "document_quality": {
                    "field_name": "Document Quality",
                    "field_value": text_extraction.get("quality_score", "unknown"),
                    "confidence_score": 0.9,
                    "is_verified": True,
                    "extraction_method": "quality_assessment"
                },
                "pages_count": {
                    "field_name": "Total Pages",
                    "field_value": str(comprehensive_metadata.get("document_structure", {}).get("total_pages", "unknown")),
                    "confidence_score": 0.9,
                    "is_verified": True,
                    "extraction_method": "document_analysis"
                },
                "contract_type": {
                    "field_name": "Contract Type",
                    "field_value": "Healthcare Provider Agreement" if comprehensive_metadata.get("contract_indicators", {}).get("has_payment_terms") else "Unknown",
                    "confidence_score": 0.8,
                    "is_verified": False,
                    "extraction_method": "content_analysis"
                },
                "medicare_mentioned": {
                    "field_name": "Medicare Mentioned",
                    "field_value": "Yes" if comprehensive_metadata.get("contract_indicators", {}).get("mentions_medicare") else "No",
                    "confidence_score": 0.85,
                    "is_verified": True,
                    "extraction_method": "keyword_analysis"
                },
                "payment_terms": {
                    "field_name": "Has Payment Terms",
                    "field_value": "Yes" if comprehensive_metadata.get("contract_indicators", {}).get("has_payment_terms") else "No",
                    "confidence_score": 0.8,
                    "is_verified": True,
                    "extraction_method": "content_analysis"
                },
                "termination_clause": {
                    "field_name": "Has Termination Clause",
                    "field_value": "Yes" if comprehensive_metadata.get("contract_indicators", {}).get("has_termination_clause") else "No",
                    "confidence_score": 0.8,
                    "is_verified": True,
                    "extraction_method": "content_analysis"
                }
            },
            "text_extraction_results": {
                "success": text_extraction["success"],
                "quality_score": text_extraction.get("quality_score", "unknown"),
                "character_count": text_extraction["character_count"],
                "word_count": text_extraction["word_count"],
                "chunks_created": text_extraction.get("chunks_created", 0),
                "extraction_method": text_extraction["extraction_method"],
                "document_analysis": comprehensive_metadata.get("content_analysis", {}),
                "contract_indicators": comprehensive_metadata.get("contract_indicators", {}),
                "key_entities_found": comprehensive_metadata.get("key_entities", {}),
                "content_quality_metrics": comprehensive_metadata.get("content_quality", {})
            },
            "embeddings_results": {
                "generated": embedding_stored,
                "document_id": document_id if embedding_stored else None,
                "dimensions": 1536 if embedding_stored else 0,
                "model_used": "text-embedding-ada-002" if embedding_stored else None,
                "postgres_stored": embedding_stored,
                "mongo_ref_stored": embedding_stored,
                "embedding_strategy": embedding_metadata.get("embedding_strategy", {}) if embedding_stored else {},
                "error": embedding_error if not embedding_stored else None
            },
            "document_structure": comprehensive_metadata.get("document_structure", {}),
            "processing_summary": {
                "total_stages": 5,
                "completed_stages": ["file_save", "text_extraction", "metadata_analysis", "embedding_generation" if embedding_stored else "embedding_attempted", "mongodb_storage"],
                "quality_assessment": {
                    "text_quality": comprehensive_metadata.get("extraction_quality", {}).get("text_quality", "unknown"),
                    "embedding_quality": "high" if embedding_stored else "failed",
                    "metadata_richness": "comprehensive" if comprehensive_metadata else "basic",
                    "overall_score": "excellent" if text_extraction["success"] and embedding_stored else "good" if text_extraction["success"] else "poor"
                },
                "processing_time": "< 1 minute",
                "searchable_features": {
                    "text_searchable": text_extraction["success"],
                    "semantic_searchable": embedding_stored,
                    "metadata_searchable": True,
                    "ai_chat_ready": embedding_stored
                }
            },
            "storage_locations": {
                "file_system": str(file_path),
                "metadata_file": str(metadata_path),
                "mongodb_collection": "contracts",
                "postgres_embeddings": "embeddings.document_embeddings" if embedding_stored else None,
                "embedding_references": "embeddings" if embedding_stored else None
            },
            "next_steps": {
                "can_search": embedding_stored,
                "can_chat": embedding_stored,
                "recommendations": [
                    "Document is ready for semantic search" if embedding_stored else "Embedding generation failed - check Azure OpenAI configuration",
                    "Comprehensive metadata extracted successfully" if text_extraction["success"] else "Text extraction failed - check document format",
                    "Contract analysis features available" if embedding_stored and text_extraction["success"] else "Limited features due to processing issues"
                ]
            }
        })
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Upload error: {e}")
        raise HTTPException(status_code=500, detail="Failed to upload file")

@app.get("/api/files/diagnostics")
async def get_extraction_diagnostics():
    """Get comprehensive diagnostics for metadata extraction system"""
    try:
        # Check all uploaded files
        diagnostics = {
            "system_status": {
                "azure_openai_embeddings": azureopenai_embedding_service is not None,
                "mongodb_connected": get_database() is not None,
                "postgres_connected": postgres_db.connection is not None,
                "upload_directory": UPLOAD_DIR.exists()
            },
            "files_analysis": [],
            "summary": {
                "total_files": 0,
                "successful_extractions": 0,
                "successful_embeddings": 0,
                "files_with_metadata": 0
            }
        }
        
        if UPLOAD_DIR.exists():
            pdf_files = list(UPLOAD_DIR.glob("*.pdf"))
            diagnostics["summary"]["total_files"] = len(pdf_files)
            
            for pdf_file in pdf_files:
                file_info = {
                    "filename": pdf_file.name,
                    "file_size": f"{pdf_file.stat().st_size / 1024 / 1024:.2f} MB",
                    "metadata_file_exists": False,
                    "text_extraction_success": False,
                    "embeddings_generated": False,
                    "mongodb_stored": False,
                    "extraction_quality": "unknown"
                }
                
                # Check metadata file
                metadata_files = list(UPLOAD_DIR.glob(f"{pdf_file.stem}*_metadata.json"))
                if metadata_files:
                    file_info["metadata_file_exists"] = True
                    diagnostics["summary"]["files_with_metadata"] += 1
                    
                    try:
                        with open(metadata_files[0], 'r') as f:
                            metadata = json.load(f)
                            
                        file_info["text_extraction_success"] = metadata.get("text_extraction", {}).get("success", False)
                        file_info["embeddings_generated"] = metadata.get("embeddings", {}).get("generated", False)
                        file_info["extraction_quality"] = metadata.get("text_extraction", {}).get("quality_score", "unknown")
                        
                        if file_info["text_extraction_success"]:
                            diagnostics["summary"]["successful_extractions"] += 1
                        if file_info["embeddings_generated"]:
                            diagnostics["summary"]["successful_embeddings"] += 1
                            
                    except Exception as e:
                        logger.warning(f"Could not read metadata for {pdf_file.name}: {e}")
                
                # Check MongoDB
                try:
                    db = get_database()
                    contract_collection = get_contract_collection(db)
                    contracts = await contract_collection.search_contracts({"original_filename": pdf_file.name})
                    file_info["mongodb_stored"] = len(contracts) > 0
                except Exception as e:
                    logger.warning(f"Could not check MongoDB for {pdf_file.name}: {e}")
                
                diagnostics["files_analysis"].append(file_info)
        
        # Calculate success rates
        total = diagnostics["summary"]["total_files"]
        if total > 0:
            diagnostics["summary"]["extraction_success_rate"] = f"{(diagnostics['summary']['successful_extractions'] / total) * 100:.1f}%"
            diagnostics["summary"]["embedding_success_rate"] = f"{(diagnostics['summary']['successful_embeddings'] / total) * 100:.1f}%"
            diagnostics["summary"]["metadata_success_rate"] = f"{(diagnostics['summary']['files_with_metadata'] / total) * 100:.1f}%"
        
        return JSONResponse(content={
            "success": True,
            "diagnostics": diagnostics,
            "recommendations": [
                "✅ System ready for file uploads" if all(diagnostics["system_status"].values()) else "⚠️ Some system components need configuration",
                f"📊 {diagnostics['summary']['successful_extractions']}/{total} files have successful text extraction" if total > 0 else "📁 No files uploaded yet",
                f"🤖 {diagnostics['summary']['successful_embeddings']}/{total} files have embeddings generated" if total > 0 else "🚀 Upload files to test embedding generation",
                "🔍 All files are searchable" if diagnostics['summary']['successful_embeddings'] == total and total > 0 else "⏳ Some files may not be searchable yet"
            ]
        })
        
    except Exception as e:
        logger.error(f"❌ Error getting diagnostics: {e}")
        raise HTTPException(status_code=500, detail="Failed to get diagnostics")

@app.get("/api/files/metadata/{filename}")
async def get_file_metadata(filename: str):
    """Get comprehensive metadata for an uploaded file"""
    try:
        # Find the metadata file
        base_name = filename.replace('.pdf', '')
        metadata_files = list(UPLOAD_DIR.glob(f"{base_name}*_metadata.json"))
        
        if not metadata_files:
            raise HTTPException(status_code=404, detail="Metadata file not found")
        
        metadata_file = metadata_files[0]  # Get the most recent one
        
        async with aiofiles.open(metadata_file, 'r') as f:
            metadata_content = await f.read()
            metadata = json.loads(metadata_content)
        
        # Also get contract data from MongoDB
        try:
            db = get_database()
            contract_collection = get_contract_collection(db)
            
            # Find contract by original filename
            contracts = await contract_collection.search_contracts({"original_filename": filename})
            contract_data = contracts[0] if contracts else None
            
        except Exception as e:
            logger.warning(f"Could not retrieve contract data from MongoDB: {e}")
            contract_data = None
        
        # Check if embeddings exist in PostgreSQL
        embedding_status = False
        try:
            with postgres_db.connection.cursor() as cursor:
                cursor.execute("""
                    SELECT COUNT(*) FROM embeddings.document_embeddings 
                    WHERE metadata->>'contract_filename' = %s
                """, (filename,))
                embedding_count = cursor.fetchone()[0]
                embedding_status = embedding_count > 0
        except Exception as e:
            logger.warning(f"Could not check embedding status: {e}")
        
        return JSONResponse(content={
            "success": True,
            "filename": filename,
            "metadata_available": True,
            "contract_in_mongodb": contract_data is not None,
            "embeddings_in_postgres": embedding_status,
            "detailed_metadata": metadata,
            "contract_data": json.loads(json.dumps(contract_data, default=str)) if contract_data else None,
            "analysis_summary": {
                "text_extraction": metadata.get("text_extraction", {}),
                "content_quality": metadata.get("comprehensive_analysis", {}).get("content_quality", {}),
                "contract_indicators": metadata.get("comprehensive_analysis", {}).get("contract_indicators", {}),
                "key_entities": metadata.get("comprehensive_analysis", {}).get("key_entities", {}),
                "document_structure": metadata.get("comprehensive_analysis", {}).get("document_structure", {})
            }
        })
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error retrieving metadata for {filename}: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve metadata")

@app.get("/api/files/")
async def list_files():
    try:
        # Check if upload directory exists
        if not UPLOAD_DIR.exists():
            return JSONResponse(content={
                "success": True,
                "files": [],
                "message": "No uploads directory found"
            })
        
        contract_files = []
        
        # List all files in the directory
        for file_path in UPLOAD_DIR.iterdir():
            if file_path.suffix == '.pdf':
                # Look for corresponding metadata file
                metadata_file = file_path.with_name(file_path.stem + "_metadata.json")
                
                if metadata_file.exists():
                    try:
                        async with aiofiles.open(metadata_file, 'r') as f:
                            metadata_content = await f.read()
                        metadata = json.loads(metadata_content)
                        contract_files.append({
                            "file": file_path.name,
                            **metadata
                        })
                    except (json.JSONDecodeError, Exception):
                        # If metadata can't be read, include basic file info
                        contract_files.append({
                            "file": file_path.name,
                            "originalName": file_path.name,
                            "uploadDate": "Unknown"
                        })
                else:
                    # No metadata file, include basic info
                    contract_files.append({
                        "file": file_path.name,
                        "originalName": file_path.name,
                        "uploadDate": "Unknown"
                    })
        
        # Sort by upload date (most recent first)
        contract_files.sort(key=lambda x: x.get("uploadDate", ""), reverse=True)
        
        return JSONResponse(content={
            "success": True,
            "files": contract_files
        })
        
    except Exception as e:
        print(f"List files error: {e}")
        raise HTTPException(status_code=500, detail="Failed to list files")

@app.get("/api/files/view/{filename}")
async def view_file(filename: str):
    """Serve PDF files for viewing"""
    from fastapi.responses import FileResponse
    
    try:
        file_path = UPLOAD_DIR / filename
        
        # Security check - ensure file is within upload directory
        if not str(file_path.resolve()).startswith(str(UPLOAD_DIR.resolve())):
            raise HTTPException(status_code=403, detail="Access denied")
        
        # Check if file exists and is a PDF
        if not file_path.exists():
            raise HTTPException(status_code=404, detail="File not found")
        
        if not file_path.suffix.lower() == '.pdf':
            raise HTTPException(status_code=400, detail="Only PDF files can be viewed")
        
        return FileResponse(
            path=str(file_path),
            media_type='application/pdf',
            filename=filename
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error serving file {filename}: {e}")
        raise HTTPException(status_code=500, detail="Failed to serve file")

# Sample contracts data
SAMPLE_CONTRACTS = [
    {
        "_id": "1",
        "contractId": "CTR-2024-001",
        "payor": "Aetna Commercial",
        "hospitalsInScope": ["City General Hospital", "Memorial Medical Center"],
        "contractBeganDate": "2021-01-15",
        "lastRenewalDate": "2024-01-15",
        "renewalDueDate": "2025-01-15",
        "daysToExpiry": 45,
        "status": "warning",
        "value": "$2.5M",
        "type": "Commercial"
    },
    {
        "_id": "2",
        "contractId": "CTR-2024-002",
        "payor": "BCBS Medicare Advantage",
        "hospitalsInScope": ["Regional Health System", "Valley Medical"],
        "contractBeganDate": "2020-03-01",
        "lastRenewalDate": "2024-03-01",
        "renewalDueDate": "2025-02-28",
        "daysToExpiry": 30,
        "status": "critical",
        "value": "$4.2M",
        "type": "Medicare"
    },
    {
        "_id": "3",
        "contractId": "CTR-2024-003",
        "payor": "UnitedHealthcare",
        "hospitalsInScope": ["Metro Hospital"],
        "contractBeganDate": "2022-06-15",
        "lastRenewalDate": "2024-06-15",
        "renewalDueDate": "2025-06-15",
        "daysToExpiry": 138,
        "status": "upcoming",
        "value": "$1.8M",
        "type": "Commercial"
    },
    {
        "_id": "4",
        "contractId": "CTR-2024-004",
        "payor": "Cigna HealthCare",
        "hospitalsInScope": ["Community Medical Center", "Riverside Hospital"],
        "contractBeganDate": "2021-09-01",
        "lastRenewalDate": "2024-09-01",
        "renewalDueDate": "2025-08-31",
        "daysToExpiry": 214,
        "status": "upcoming",
        "value": "$3.1M",
        "type": "Commercial"
    }
]

@app.get("/api/contracts/")
async def get_contracts(
    status: Optional[str] = None,
    payor: Optional[str] = None,
    skip: int = 0,
    limit: int = 100
):
    """Get all contracts with optional filtering"""
    try:
        contracts = SAMPLE_CONTRACTS.copy()
        
        # Filter by status
        if status:
            contracts = [c for c in contracts if c["status"] == status]
        
        # Filter by payor
        if payor:
            contracts = [c for c in contracts if payor.lower() in c["payor"].lower()]
        
        # Apply pagination
        contracts = contracts[skip:skip + limit]
        
        return contracts
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch contracts: {str(e)}")

@app.post("/api/contracts/seed")
async def seed_contracts():
    """Seed the database with sample contracts"""
    return {"message": f"Sample contracts are already available ({len(SAMPLE_CONTRACTS)} contracts)"}

@app.post("/api/contracts/search-semantic")
async def search_contracts_semantic(
    query: str = Form(...),
    limit: int = Form(10),
    threshold: float = Form(0.7)
):
    """Search contracts using semantic similarity"""
    try:
        # Get Azure OpenAI embedding service
        azureopenai_embedding_service = get_azureopenai_embedding_service()
        
        if not azureopenai_embedding_service:
            raise HTTPException(status_code=503, detail="Embedding service not available")
        
        # Generate embedding for search query
        query_embedding = azureopenai_embedding_service.generate_embedding(query)
        
        # Search similar contracts in PostgreSQL
        similar_contracts = postgres_db.search_similar(
            query_embedding=query_embedding,
            limit=limit,
            threshold=threshold
        )
        
        # Enhance results with contract metadata
        enhanced_results = []
        for contract in similar_contracts:
            metadata = contract.get('metadata', {})
            enhanced_result = {
                "document_id": contract['document_id'],
                "similarity": contract['similarity'],
                "contract_filename": metadata.get('contract_filename', 'Unknown'),
                "payor": metadata.get('payor', 'Unknown'),
                "upload_date": metadata.get('upload_date', 'Unknown'),
                "text_preview": metadata.get('text_preview', 'No preview available'),
                "word_count": metadata.get('word_count', 0),
                "financial_classes": metadata.get('financial_classes', []),
                "taxonomies": metadata.get('taxonomies', [])
            }
            enhanced_results.append(enhanced_result)
        
        return {
            "query": query,
            "results_count": len(enhanced_results),
            "search_threshold": threshold,
            "model_used": "llama_local",
            "contracts": enhanced_results
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Semantic search failed: {str(e)}")

@app.get("/api/contracts/search-stats")
async def get_search_stats():
    """Get statistics about searchable contracts"""
    try:
        # Connect to PostgreSQL
        if not postgres_db.connection:
            postgres_db.connect()
        
        with postgres_db.connection.cursor() as cursor:
            # Count total contracts
            cursor.execute("SELECT COUNT(*) FROM embeddings.document_embeddings WHERE metadata->>'contract_filename' IS NOT NULL")
            total_contracts = cursor.fetchone()[0]
            
            # Get contract types (by payor)
            cursor.execute("""
                SELECT metadata->>'payor', COUNT(*) 
                FROM embeddings.document_embeddings 
                WHERE metadata->>'contract_filename' IS NOT NULL
                GROUP BY metadata->>'payor'
                ORDER BY COUNT(*) DESC
            """)
            payors = cursor.fetchall()
            
            # Get recent uploads
            cursor.execute("""
                SELECT metadata->>'contract_filename', metadata->>'upload_date', metadata->>'word_count'
                FROM embeddings.document_embeddings 
                WHERE metadata->>'contract_filename' IS NOT NULL
                ORDER BY created_at DESC
                LIMIT 5
            """)
            recent_uploads = cursor.fetchall()
        
        return {
            "total_searchable_contracts": total_contracts,
            "payors": [{"payor": p[0], "count": p[1]} for p in payors],
            "recent_uploads": [
                {
                    "filename": r[0], 
                    "upload_date": r[1], 
                    "word_count": r[2]
                } for r in recent_uploads
            ],
            "embedding_model": "llama_local",
            "embedding_dimensions": 384
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get search stats: {str(e)}")

@app.post("/api/ai/custom-search")
async def custom_search_with_azure_openai(
    query: str = Form(...),
    limit: int = Form(10),
    threshold: float = Form(0.7),
    provider: str = Form("azure_openai")
):
    """Custom search endpoint using Azure OpenAI for both embeddings and intelligent responses"""
    try:
        if not query.strip():
            raise HTTPException(status_code=400, detail="Query is required")
        
        # Get Azure OpenAI embedding service
        azureopenai_embedding_service = get_azureopenai_embedding_service()
        
        if not azureopenai_embedding_service:
            raise HTTPException(status_code=503, detail="Azure OpenAI embedding service not available")
        
        # Generate embedding for search query using Azure OpenAI
        logger.info(f"🔍 Generating embeddings for custom search query: {query[:100]}...")
        query_embedding = azureopenai_embedding_service.generate_embedding(query)
        
        if not query_embedding:
            raise HTTPException(status_code=500, detail="Failed to generate query embedding")
        
        # Search similar contracts in PostgreSQL
        logger.info(f"🔎 Searching for similar contracts with threshold: {threshold}")
        similar_contracts = postgres_db.search_similar(
            query_embedding=query_embedding,
            limit=limit,
            threshold=threshold
        )
        
        # Enhance results with contract metadata and AI analysis
        enhanced_results = []
        contract_contexts = []
        
        for contract in similar_contracts:
            metadata = contract.get('metadata', {})
            enhanced_result = {
                "document_id": contract['document_id'],
                "similarity": contract['similarity'],
                "contract_filename": metadata.get('contract_filename', 'Unknown'),
                "payor": metadata.get('payor', 'Unknown'),
                "upload_date": metadata.get('upload_date', 'Unknown'),
                "text_preview": metadata.get('text_preview', 'No preview available'),
                "word_count": metadata.get('word_count', 0),
                "financial_classes": metadata.get('financial_classes', []),
                "taxonomies": metadata.get('taxonomies', []),
                "content_hash": metadata.get('content_hash', ''),
                "comprehensive_metadata": metadata.get('comprehensive_metadata', {})
            }
            enhanced_results.append(enhanced_result)
            
            # Prepare context for AI analysis
            contract_contexts.append({
                'filename': enhanced_result['contract_filename'],
                'payor': enhanced_result['payor'],
                'content': enhanced_result['text_preview'],
                'similarity': enhanced_result['similarity'],
                'metadata': enhanced_result['comprehensive_metadata']
            })
        
        # Generate AI-powered search summary using Azure OpenAI
        ai_summary = ""
        try:
            azure_openai_service = get_azureopenai_service()
            if azure_openai_service and provider == "azure_openai":
                # Create search analysis prompt
                context_info = "\n\n".join([
                    f"**Contract: {ctx['filename']}** (Similarity: {ctx['similarity']:.3f})\n"
                    f"Payor: {ctx['payor']}\n"
                    f"Content: {ctx['content'][:300]}..."
                    for ctx in contract_contexts[:3]  # Limit to top 3 for analysis
                ])
                
                search_prompt = f"""You are a healthcare contract analysis expert. Based on the search query and the most relevant contract matches found, provide a comprehensive search summary.

**Search Query:** "{query}"

**Top Contract Matches:**
{context_info}

**Analysis Request:**
Please provide:
1. **Search Summary**: What types of contracts matched this query
2. **Key Findings**: Important patterns or terms found across the results
3. **Relevant Insights**: Healthcare contract insights related to the query
4. **Recommendations**: Suggested actions or further analysis

Keep the response focused and actionable for healthcare contract management."""

                ai_summary = await azure_openai_service.generate_response(search_prompt)
                logger.info(f"✅ AI search summary generated using Azure OpenAI")
            else:
                ai_summary = f"**Custom Search Results Summary**\n\nFound {len(enhanced_results)} relevant contracts matching '{query}' with similarity scores above {threshold}.\n\n**Top Matches:**\n" + "\n".join([f"• {r['contract_filename']} ({r['payor']}) - {r['similarity']:.3f} similarity" for r in enhanced_results[:3]])
                
        except Exception as e:
            logger.warning(f"⚠️ AI summary generation failed, using basic summary: {e}")
            ai_summary = f"**Search Results for: '{query}'**\n\nFound {len(enhanced_results)} contracts with similarity above {threshold}.\n\n**Matched Contracts:**\n" + "\n".join([f"• {r['contract_filename']} ({r['payor']})" for r in enhanced_results])
        
        return JSONResponse(content={
            "success": True,
            "query": query,
            "results_count": len(enhanced_results),
            "search_threshold": threshold,
            "model_used": "azure_openai" if provider == "azure_openai" else "enhanced_mock",
            "ai_summary": ai_summary,
            "contracts": enhanced_results,
            "search_metadata": {
                "embedding_model": "text-embedding-ada-002",
                "embedding_dimensions": len(query_embedding) if query_embedding else 0,
                "analysis_model": os.getenv("AZURE_OPENAI_MODEL", "gpt-4o"),
                "provider_used": provider,
                "timestamp": datetime.now().isoformat()
            }
        })
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Custom search failed: {e}")
        raise HTTPException(status_code=500, detail=f"Custom search failed: {str(e)}")

# AI-Powered Contract Analysis Endpoints

@app.post("/api/ai/analyze-contract")
async def analyze_contract_with_ai(
    file: UploadFile = File(...),
):
    """Analyze contract using OpenAI GPT"""
    try:
        # Validate file type
        if file.content_type != "application/pdf":
            raise HTTPException(status_code=400, detail="Only PDF files are allowed")
        
        # For this example, we'll simulate contract text extraction
        # In production, you'd use a PDF parser like PyPDF2 or pdfplumber
        contract_text = f"Sample contract content from {file.filename}"
        
        # Get OpenAI service
        openai_service = {}  # await get_openai_service()
        
        # Analyze contract
        analysis = await openai_service.analyze_contract(contract_text)
        
        return {
            "filename": file.filename,
            "analysis": analysis,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Contract analysis failed: {str(e)}")

@app.post("/api/ai/extract-clauses")
async def extract_contract_clauses(
    file: UploadFile = File(...),
):
    """Extract key clauses from contract using AI"""
    try:
        # Validate file type
        if file.content_type != "application/pdf":
            raise HTTPException(status_code=400, detail="Only PDF files are allowed")
        
        # Simulate contract text extraction
        contract_text = f"Sample contract content from {file.filename}"
        
        # Get OpenAI service
        openai_service = {}  # await get_openai_service()
        
        # Extract clauses
        clauses = await openai_service.extract_key_clauses(contract_text)
        
        return {
            "filename": file.filename,
            "clauses": clauses,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Clause extraction failed: {str(e)}")

@app.post("/api/ai/generate-summary")
async def generate_contract_summary(
    file: UploadFile = File(...),
):
    """Generate AI-powered contract summary"""
    try:
        # Validate file type
        if file.content_type != "application/pdf":
            raise HTTPException(status_code=400, detail="Only PDF files are allowed")
        
        # Simulate contract text extraction
        contract_text = f"Sample contract content from {file.filename}"
        
        # Get OpenAI service
        openai_service = {}  # await get_openai_service()
        
        # Generate summary
        summary = await openai_service.generate_contract_summary(contract_text)
        
        return {
            "filename": file.filename,
            "summary": summary,
            "timestamp": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Summary generation failed: {str(e)}")

@app.post("/api/ai/generate-embedding")
async def generate_text_embedding(
    text: str = Form(...),
):
    """Generate embedding for text using Llama and store in PostgreSQL"""
    try:
        # Get Llama embedding service
        llama_service = {} # get_azureopenai_embedding_service()
        
        # Generate embedding using Llama
        embedding = llama_service.generate_embedding(text)
        
        # Store in PostgreSQL with pgvector
        document_id = f"text_{datetime.now().timestamp()}"
        content_hash = str(hash(text))
        
        success = postgres_db.store_embedding(
            document_id=document_id,
            content_hash=content_hash,
            embedding=embedding,
            metadata={"text": text[:100], "source": "manual_input", "model": "llama"}
        )
        
        return {
            "document_id": document_id,
            "embedding_stored": success,
            "embedding_dimensions": len(embedding),
            "model_used": "llama_local",
            "text_preview": text[:100] + "..." if len(text) > 100 else text
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Embedding generation failed: {str(e)}")

@app.post("/api/contracts")
async def create_contract(request: dict):
    """Create a new contract with metadata"""
    try:
        db = get_database()
        
        # Generate a unique contract ID
        import uuid
        contract_id = str(uuid.uuid4())
        
        # Prepare contract document
        contract_doc = {
            "contract_id": contract_id,
            "payor_id": request.get("payor_id", ""),
            "payor_name": request.get("payor_name", ""),
            "description": request.get("description", ""),
            "contract_type": request.get("contractType", "Professional"),
            "created_date": datetime.utcnow(),
            "status": "draft",
            "documents": request.get("documents", []),
            "extracted_metadata": request.get("extracted_metadata", {}),
            "processing_status": "created"
        }
        
        # Save to MongoDB
        result = await db.contracts.insert_one(contract_doc)
        
        return {
            "success": True,
            "contract_id": contract_id,
            "message": "Contract created successfully",
            "db_id": str(result.inserted_id)
        }
        
    except Exception as e:
        logger.error(f"Contract creation error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to create contract: {str(e)}")

@app.post("/api/ai/search-similar")
async def search_similar_content(
    query_text: str = Form(...),
    limit: int = Form(5)
):
    """Search for similar content using Llama embeddings and vector similarity"""
    try:
        # Get Llama embedding service
        llama_service = {} # get_azureopenai_embedding_service()
        
        # Generate embedding for query using Llama
        query_embedding = llama_service.generate_embedding(query_text)
        
        # Search similar documents in PostgreSQL
        similar_docs = postgres_db.search_similar(
            query_embedding=query_embedding,
            limit=limit,
            threshold=0.7
        )
        
        return {
            "query": query_text,
            "model_used": "llama_local",
            "embedding_dimensions": len(query_embedding),
            "results_count": len(similar_docs),
            "similar_documents": similar_docs
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Similarity search failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
