from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import uvicorn
import os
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
    azureopenaiembedding_connected = initialize_azureopenai_embeddings()
    if azureopenaiembedding_connected:
        logger.info("✅ AzureOpenAI embedding service initialized and ready for vector embeddings")
        
        # Initialize AzureOpenAI chat service (for conversational AI)
        azureopenai_service_connected = initialize_azureopenai_service(get_azureopenai_embedding_service())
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

# Shutdown event for cleanup
@app.on_event("shutdown")
async def shutdown_event():
    """Clean up database connections on shutdown"""
    logger.info("Shutting down Contract Management API...")
    await close_mongo_connection()
    postgres_db.disconnect()
    logger.info("✅ Database connections closed")

# CORS middleware to allow frontend connections
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:5173"],  # Support multiple frontend ports including Vite
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers for modular route organization
from routes.healthcare_contracts import router as healthcare_contracts_router
app.include_router(healthcare_contracts_router)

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
    """Handle conversational AI queries about contracts"""
    try:
        if not question.strip():
            raise HTTPException(status_code=400, detail="Question is required")
        
        if not contract_ids:
            raise HTTPException(status_code=400, detail="At least one contract ID is required")
        
        # Get contract details
        db = get_database()
        contract_collection = get_contract_collection(db)
        
        contracts = []
        for contract_id in contract_ids:
            contract = await contract_collection.get_contract_by_id(contract_id)
            if contract:
                contracts.append(contract)
        
        if not contracts:
            raise HTTPException(status_code=404, detail="No valid contracts found")
        
        # Choose AI provider based on preference and availability
        response = ""
        provider_used = ""
        
        # Try Azure OpenAI first
        try:
            azure_openai_service = get_azureopenai_service()
            if azure_openai_service:
                response = await azure_openai_service.generate_response(question)
                provider_used = "azureopenai"
                logger.info(f"✅ Used AzureOpenAI for AI response")
            else:
                raise Exception("AzureOpenAI service not available")
        except Exception as e:
            logger.warning(f"⚠️ AzureOpenAI failed: {e}")
            if provider == "azure_openai":
                raise HTTPException(status_code=500, detail=f"AzureOpenAI service failed: {str(e)}")
            
            # Fallback to other providers
        #             raise HTTPException(status_code=503, detail=f"AzureOpenAI service failed: {str(e)}")
        # print(contract_ids)
        # print(question)
        # Fallback to mock response if no provider worked
        if not response or provider == "mock":
            response = f"""**[SIMULATED AI RESPONSE]**

Based on my analysis of {len(contracts)} contract(s), here's what I found regarding your question: "{question}"

**Contracts Analyzed:**
{chr(10).join([f"• {contract['original_filename']} (Payor: {contract['payor']})" for contract in contracts])}

**Analysis:**
This is a simulated response for testing purposes. The actual AI implementation would:

1. **Extract relevant text** from the contract documents
2. **Use vector embeddings** to find relevant sections  
3. **Apply NLP analysis** to understand your question context
4. **Provide detailed insights** from actual contract content

**Key Areas I Can Help With:**
- Payment terms and reimbursement rates
- Coverage policies and exclusions  
- Contract renewal and termination clauses
- Value-based care arrangements
- Risk-sharing provisions
- Compliance requirements

**To get real AI responses:**
- Install Ollama locally (free): `brew install ollama && ollama pull llama2`
- Configure Gemini API key (free tier): Set GEMINI_API_KEY environment variable
- Configure OpenAI API key: Set OPENAI_API_KEY environment variable"""
            provider_used = "mock"
        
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
        
        # # Check Ollama
        # ollama_service = get_ollama_service()
        # ollama_available = False
        # if ollama_service is not None:
        #     try:
        #         ollama_available = await ollama_service.is_available()
        #     except:
        #         ollama_available = False
        
        # providers["ollama"] = {
        #     "available": ollama_available,
        #     "name": "Ollama (Local)",
        #     "description": "Free local LLM - requires Ollama installation",
        #     "cost": "Free",
        #     "setup": "brew install ollama && ollama pull llama2"
        # }
        
        # if ollama_available:
        #     try:
        #         models = await ollama_service.list_models()
        #         providers["ollama"]["models"] = models
        #     except Exception as e:
        #         logger.warning(f"Failed to get Ollama models: {e}")
        #         providers["ollama"]["models"] = []
        
        # # Check Gemini
        # gemini_service = get_gemini_service()
        # gemini_available = False
        # if gemini_service is not None:
        #     try:
        #         gemini_available = await gemini_service.health_check()
        #     except:
        #         gemini_available = False
        
        # providers["gemini"] = {
        #     "available": gemini_available,
        #     "name": "Google Gemini",
        #     "description": "Google's AI with free tier",
        #     "cost": "Free tier available",
        #     "setup": "Set GEMINI_API_KEY environment variable"
        # }
        
        # Check AzureOpenAI
        azure_openai_available = False
        try:
            # AzureOpenAI service is initialized during startup, check if key exists
            azure_openai_available = os.getenv("AZURE_OPENAI_API_KEY") is not None
        except:
            azure_openai_available = False
            
        providers["azureopenai"] = {
            "available": azure_openai_available,
            "name": "AzureOpenAI GPT",
            "description": "Premium AI service",
            "cost": "Paid service",
            "setup": "Set AZURE_OPENAI_API_KEY environment variable"
        }
        
        # # Mock is always available
        # providers["mock"] = {
        #     "available": True,
        #     "name": "Mock AI",
        #     "description": "Simulated responses for testing",
        #     "cost": "Free",
        #     "setup": "No setup required"
        # }
        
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
    try:
        # Validate file type
        if file.content_type != "application/pdf":
            raise HTTPException(status_code=400, detail="Only PDF files are allowed")
        
        # Read file content
        file_content = await file.read()
        file_size = len(file_content)
        
        # Validate file size (5MB limit)
        if file_size > 5 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File size must be less than 5MB")
        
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
        
        # Parse JSON strings first
        try:
            financial_classes_list = json.loads(financialClasses)
        except json.JSONDecodeError:
            financial_classes_list = []
            
        try:
            taxonomies_list = json.loads(taxonomies)
        except json.JSONDecodeError:
            taxonomies_list = []
            
        # Initialize embedding variables
        embedding_stored = False
        embedding_error = None
        document_id = f"contract_{base_name}_{timestamp}"

        # Extract text from file
        logger.info(f"📄 Extracting text from file: {file.filename}")
        text_splitter = SentenceSplitter(
            chunk_size=int(os.getenv("EMBD_DIM", 1024)),  # default chunk size
        )
                
        text_chunks = []
        documents = SimpleDirectoryReader(input_files=[file_path]).load_data()
        logger.info(f"there are {len(documents)} documents")
        if len(documents) == 0:
            logger.warning(f"⚠️ Text extraction failed for {file.filename}, skipping embeddings")
            embedding_error = "Text extraction failed"
        else:
            # maintain relationship with source doc index, to help inject doc metadata in (3)
            doc_idxs = []
            for doc_idx, doc in enumerate(documents):
                clean_doc = re.sub(r"\s+", " ", doc.text)
                clean_doc = clean_doc.replace('\x00', " ")
                cur_text_chunks = text_splitter.split_text(clean_doc)
                text_chunks.extend(cur_text_chunks)
                doc_idxs.extend([doc_idx] * len(cur_text_chunks))
            nodes = []
            character_count = 0
            word_count = 0
            for idx, text_chunk in enumerate(text_chunks):
                node = TextNode(
                    text=text_chunk,
                )
                character_count += len(text_chunk)
                word_count += len(text_chunk.split())
                src_doc = documents[doc_idxs[idx]]
                f_name = src_doc.metadata["file_name"]
                node.metadata["file_name"] = f_name
                nodes.append(node)
                
            text_extraction = {
                "character_count": character_count,
                "word_count": word_count,
                "success": True
            }

            # TODO: Blocking AzureOpenAI for now, as it requires API key setup
            # try:
            #     # Get AzureOpenAI embedding service
            #     azureopenaiembedding_service = get_azureopenai_embedding_service()                
                
            #     for node in nodes:
            #         # Generate embedding for the full text
            #         node_embedding = azureopenaiembedding_service.generate_embedding(node.get_content(metadata_mode="all"))
            #         node.embedding = node_embedding
                    
            #     # Store in PostgreSQL
            #     vector_store = PGVectorStore.from_params(
            #         host=os.getenv("POSTGRES_HOST"),
            #         port=int(os.getenv("POSTGRES_PORT")),
            #         database=os.getenv("POSTGRES_DB"),
            #         user=os.getenv("POSTGRES_USERNAME"),
            #         password=os.getenv("POSTGRES_PASSWORD"),
            #         table_name=os.getenv("POSTGRES_EMD_TABLE_NAME"),
            #         schema_name=os.getenv("POSTGRES_EMD_SCHEMA_NAME"),
            #         embed_dim=int(os.getenv("EMBD_DIM")),  # openai embedding dimension
            #     )
            #     vector_store.add(nodes)
            #     embedding_stored = True
            #     logger.info(f"✅ Contract embeddings stored in PostgreSQL: {document_id}")
            # except Exception as e:
            #     embedding_error = str(e)
            #     logger.error(f"❌ Embedding generation failed for {file.filename}: {e}")
        
        # Generate embeddings if Azure OpenAI is available and text extraction was successful
        if azureopenai_embedding_service and text_extraction["success"]:
            try:
                logger.info(f"🦙 Generating embeddings for contract: {file.filename}")
                
                # Generate embedding for the full text
                full_text = " ".join([chunk for chunk in text_chunks])
                embedding = azureopenai_embedding_service.generate_embedding(full_text)
                
                # Create content hash for deduplication
                import hashlib
                content_hash = hashlib.sha256(full_text.encode()).hexdigest()[:16]
                
                # Store in PostgreSQL
                embedding_stored = postgres_db.store_embedding(
                    document_id=document_id,
                    content_hash=content_hash,
                    embedding=embedding,
                    metadata={
                        "contract_filename": file.filename,
                        "contract_id": document_id,
                        "payor": payor,
                        "financial_classes": financial_classes_list,
                        "taxonomies": taxonomies_list,
                        "upload_date": datetime.now().isoformat(),
                        "file_size": file_size,
                        "character_count": text_extraction["character_count"],
                        "word_count": text_extraction["word_count"],
                        "text_preview": full_text[:200] if full_text else ""
                    }
                )
            
                if embedding_stored:
                    logger.info(f"✅ Contract embeddings stored in PostgreSQL: {document_id}")
                else:
                    logger.warning(f"⚠️ Failed to store embeddings for: {document_id}")
                
            except Exception as e:
                embedding_error = str(e)
                logger.error(f"❌ Embedding generation failed for {file.filename}: {e}")
        else:
            if not azureopenai_embedding_service:
                logger.warning(f"⚠️ Azure OpenAI service not available, skipping embeddings for {file.filename}")
            elif not text_extraction["success"]:
                logger.warning(f"⚠️ Text extraction failed for {file.filename}, skipping embeddings")
        
        # Create metadata (including text extraction and embedding info)
        metadata = {
            "originalName": file.filename,
            "fileName": new_filename,
            "payor": payor,
            "financialClasses": financial_classes_list,
            "taxonomies": taxonomies_list,
            "uploadDate": datetime.now().isoformat(),
            "fileSize": file_size,
            "filePath": str(file_path),
            "textExtraction": {
                "success": text_extraction["success"],
                "characterCount": text_extraction["character_count"],
                "wordCount": text_extraction["word_count"],
                "textPreview": "Preview text"  # pdf_extractor.get_text_preview(text_extraction["text"], 300)
            },
            "embeddings": {
                "generated": embedding_stored,
                "documentId": document_id if embedding_stored else None,
                "error": embedding_error
            }
        }

        # Save metadata
        metadata_filename = f"{base_name}_{timestamp}_metadata.json"
        metadata_path = UPLOAD_DIR / metadata_filename

        async with aiofiles.open(metadata_path, 'w') as f:
            await f.write(json.dumps(metadata, indent=2))
        
        # Store contract metadata in MongoDB
        try:
            db = get_database()
            contract_collection = get_contract_collection(db)
            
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
                "text_extraction": {
                    "success": text_extraction["success"],
                    "character_count": text_extraction["character_count"],
                    "word_count": text_extraction["word_count"],
                },
                "embeddings": {
                    "generated": embedding_stored,
                    "document_id": document_id if embedding_stored else None,
                    "error": embedding_error
                }
            }
            
            await contract_collection.add_contract(contract_data)
            logger.info(f"✅ Contract metadata stored in MongoDB: {document_id}")
            
        except Exception as e:
            logger.error(f"❌ Failed to store contract metadata in MongoDB: {e}")
            # Don't fail the upload if MongoDB storage fails
        
        return JSONResponse(content={
            "message": "File uploaded successfully",
            "fileName": new_filename,
            "filePath": str(file_path),
            "metadata": metadata,
            "processing": {
                "textExtracted": text_extraction["success"],
                "embeddingsGenerated": embedding_stored,
                "documentId": document_id if embedding_stored else None,
                "searchable": embedding_stored
            }
        })
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Upload error: {e}")
        raise HTTPException(status_code=500, detail="Failed to upload file")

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
    uvicorn.run(app, host="0.0.0.0", port=8001)
