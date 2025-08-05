"""
Database collections for document management

This module provides MongoDB collections and operations for:
- Document storage and retrieval
- DocumentType master data management
- DocumentDocumentType relationship management
"""

from typing import List, Optional, Dict, Any
from datetime import datetime
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorCollection

from database.mongodb import get_database, connect_to_mongo
from models.document import (
    Document, DocumentType, DocumentDocumentType,
    DocumentResponse, DocumentTypeResponse,
    DocumentSearchRequest, DocumentSearchResponse,
    DocumentProcessingStatus
)

class DocumentCollection:
    """MongoDB collection operations for documents"""
    
    def __init__(self):
        self._db = None
        self._collection = None
    
    @property
    def db(self):
        if self._db is None:
            self._db = get_database()
        return self._db
    
    @property
    def collection(self):
        if self._collection is None:
            self._collection = self.db.documents
        return self._collection
    
    async def ensure_connection(self):
        """Ensure database connection is available"""
        if self.db is None:
            await connect_to_mongo()
            self._db = get_database()
        return self.db is not None
    
    async def ensure_indexes(self):
        """Create necessary indexes for optimal performance"""
        await self.collection.create_index("contract_id")
        await self.collection.create_index("filename")
        await self.collection.create_index("processing_status")
        await self.collection.create_index("upload_date")
        await self.collection.create_index("last_updated")
        await self.collection.create_index([("contract_id", 1), ("is_most_recent", -1)])
        
        # Text index for full-text search
        await self.collection.create_index([
            ("filename", "text"),
            ("extracted_text", "text"),
            ("extracted_metadata", "text")
        ])
    
    async def create_document(self, document: Document) -> str:
        """Create a new document"""
        # Convert string contract_id to ObjectId
        if document.contract_id and ObjectId.is_valid(document.contract_id):
            doc_dict = document.model_dump(by_alias=True, exclude_unset=True)
            doc_dict["contract_id"] = ObjectId(document.contract_id)
            
            # Update most recent flags if this is the newest document for the contract
            if document.is_most_recent:
                await self.update_most_recent_flags(ObjectId(document.contract_id), exclude_id=None)
            
            result = await self.collection.insert_one(doc_dict)
            return str(result.inserted_id)
        else:
            raise ValueError("Invalid contract_id")
    
    async def get_document(self, document_id: str) -> Optional[Document]:
        """Get document by ID"""
        if not ObjectId.is_valid(document_id):
            return None
        
        doc = await self.collection.find_one({"_id": ObjectId(document_id)})
        if doc:
            # Convert ObjectId fields to strings
            doc["_id"] = str(doc["_id"])
            doc["contract_id"] = str(doc["contract_id"])
            if doc.get("uploaded_by") and isinstance(doc["uploaded_by"], ObjectId):
                doc["uploaded_by"] = str(doc["uploaded_by"])
            return Document(**doc)
        return None
    
    async def update_document(self, document_id: str, update_data: Dict[str, Any]) -> bool:
        """Update document"""
        if not ObjectId.is_valid(document_id):
            return False
        
        update_data["updated_at"] = datetime.utcnow()
        
        # Handle most recent flag updates
        if "is_most_recent" in update_data and update_data["is_most_recent"]:
            document = await self.get_document(document_id)
            if document:
                await self.update_most_recent_flags(document.contract_id, exclude_id=document_id)
        
        result = await self.collection.update_one(
            {"_id": ObjectId(document_id)},
            {"$set": update_data}
        )
        return result.modified_count > 0
    
    async def delete_document(self, document_id: str) -> bool:
        """Delete document"""
        if not ObjectId.is_valid(document_id):
            return False
        
        result = await self.collection.delete_one({"_id": ObjectId(document_id)})
        return result.deleted_count > 0
    
    async def get_documents_by_contract(self, contract_id: str) -> List[Document]:
        """Get all documents for a contract"""
        if not ObjectId.is_valid(contract_id):
            return []
        
        cursor = self.collection.find({"contract_id": ObjectId(contract_id)})
        cursor = cursor.sort("upload_date", -1)
        
        documents = []
        async for doc in cursor:
            documents.append(Document(**doc))
        
        return documents
    
    async def search_documents(self, search_request: DocumentSearchRequest) -> DocumentSearchResponse:
        """Search documents with filters and pagination"""
        filters = {}
        
        # Build filters
        if search_request.contract_id:
            if ObjectId.is_valid(search_request.contract_id):
                filters["contract_id"] = ObjectId(search_request.contract_id)
        
        if search_request.filename_contains:
            filters["filename"] = {"$regex": search_request.filename_contains, "$options": "i"}
        
        if search_request.processing_status:
            filters["processing_status"] = search_request.processing_status
        
        if search_request.upload_date_from or search_request.upload_date_to:
            date_filter = {}
            if search_request.upload_date_from:
                date_filter["$gte"] = search_request.upload_date_from
            if search_request.upload_date_to:
                date_filter["$lte"] = search_request.upload_date_to
            filters["upload_date"] = date_filter
        
        # Count total documents
        total_count = await self.collection.count_documents(filters)
        
        # Calculate pagination
        skip = (search_request.page - 1) * search_request.page_size
        total_pages = (total_count + search_request.page_size - 1) // search_request.page_size
        
        # Fetch documents
        cursor = self.collection.find(filters)
        cursor = cursor.sort("upload_date", -1).skip(skip).limit(search_request.page_size)
        
        documents = []
        async for doc in cursor:
            documents.append(Document(**doc))
        
        return DocumentSearchResponse(
            documents=[await self.convert_to_response(doc) for doc in documents],
            total_count=total_count,
            page=search_request.page,
            page_size=search_request.page_size,
            total_pages=total_pages,
            has_next=search_request.page < total_pages,
            has_prev=search_request.page > 1
        )
    
    async def update_processing_status(self, document_id: str, status: DocumentProcessingStatus, error: Optional[str] = None) -> bool:
        """Update document processing status"""
        update_data = {
            "processing_status": status,
            "updated_at": datetime.utcnow()
        }
        
        if error:
            update_data["processing_error"] = error
        elif status == DocumentProcessingStatus.PROCESSED:
            update_data["processing_error"] = None
        
        return await self.update_document(document_id, update_data)
    
    async def update_embeddings(self, document_id: str, embeddings: List[Dict[str, Any]]) -> bool:
        """Update document embeddings"""
        return await self.update_document(document_id, {"embeddings": embeddings})
    
    async def update_extracted_metadata(self, document_id: str, metadata: Dict[str, Any]) -> bool:
        """Update extracted metadata"""
        return await self.update_document(document_id, {"extracted_metadata": metadata})
    
    async def update_most_recent_flags(self, contract_id: ObjectId, exclude_id: Optional[str] = None):
        """Update most recent flags for all documents in a contract"""
        filters = {"contract_id": contract_id}
        if exclude_id:
            filters["_id"] = {"$ne": ObjectId(exclude_id)}
        
        await self.collection.update_many(
            filters,
            {"$set": {"is_most_recent": False, "updated_at": datetime.utcnow()}}
        )
    
    async def convert_to_response(self, document: Document) -> DocumentResponse:
        """Convert document to response model with populated relations"""
        # Get document types
        doc_doc_type_collection = get_document_document_type_collection()
        
        document_types = await doc_doc_type_collection.get_document_types_for_document(str(document.id))
        
        return DocumentResponse(
            id=str(document.id),
            contract_id=str(document.contract_id),
            filename=document.filename,
            file_size=document.file_size,
            mime_type=document.mime_type,
            file_url=document.file_url,
            upload_date=document.upload_date,
            last_updated=document.last_updated,
            set_date=document.set_date,
            version=document.version,
            is_most_recent=document.is_most_recent,
            processing_status=document.processing_status,
            processing_error=document.processing_error,
            document_types=document_types,
            extracted_metadata=document.extracted_metadata,
            uploaded_by=str(document.uploaded_by) if document.uploaded_by else None
        )

class DocumentTypeCollection:
    """MongoDB collection operations for document types"""
    
    def __init__(self):
        self._db = None
        self._collection = None
    
    @property
    def db(self):
        if self._db is None:
            self._db = get_database()
        return self._db
    
    @property
    def collection(self):
        if self._collection is None:
            self._collection = self.db.document_types
        return self._collection
    
    async def ensure_connection(self):
        """Ensure database connection is available"""
        if self.db is None:
            await connect_to_mongo()
            self._db = get_database()
        return self.db is not None
    
    async def ensure_indexes(self):
        """Create necessary indexes"""
        await self.collection.create_index("code", unique=True)
        await self.collection.create_index("name")
        await self.collection.create_index("category")
        await self.collection.create_index("is_active")
        await self.collection.create_index("sort_order")
    
    async def create_document_type(self, document_type: DocumentType) -> str:
        """Create a new document type"""
        doc_dict = document_type.model_dump(by_alias=True, exclude_unset=True)
        result = await self.collection.insert_one(doc_dict)
        return str(result.inserted_id)
    
    async def get_document_type(self, type_id: str) -> Optional[DocumentType]:
        """Get document type by ID"""
        if not ObjectId.is_valid(type_id):
            return None
        
        doc = await self.collection.find_one({"_id": ObjectId(type_id)})
        if doc:
            # Convert ObjectId to string
            doc["_id"] = str(doc["_id"])
            return DocumentType(**doc)
        return None
    
    async def get_document_type_by_code(self, code: str) -> Optional[DocumentType]:
        """Get document type by code"""
        doc = await self.collection.find_one({"code": code})
        if doc:
            return DocumentType(**doc)
        return None
    
    async def get_all_document_types(self, include_inactive: bool = False) -> List[DocumentTypeResponse]:
        """Get all document types"""
        await self.ensure_connection()
        if self.db is None:
            return []
            
        if include_inactive:
            filters = {}
        else:
            # Handle documents that don't have is_active field (default to True) or have is_active = True
            filters = {"$or": [{"is_active": {"$ne": False}}, {"is_active": {"$exists": False}}]}
        
        cursor = self.collection.find(filters).sort([("sort_order", 1), ("name", 1)])
        
        types = []
        async for doc in cursor:
            # Convert ObjectId to string
            doc["_id"] = str(doc["_id"])
            types.append(self.convert_to_response(DocumentType(**doc)))
        
        return types
    
    async def update_document_type(self, type_id: str, update_data: Dict[str, Any]) -> bool:
        """Update document type"""
        if not ObjectId.is_valid(type_id):
            return False
        
        update_data["updated_at"] = datetime.utcnow()
        
        result = await self.collection.update_one(
            {"_id": ObjectId(type_id)},
            {"$set": update_data}
        )
        return result.modified_count > 0
    
    async def delete_document_type(self, type_id: str) -> bool:
        """Delete document type"""
        if not ObjectId.is_valid(type_id):
            return False
        
        result = await self.collection.delete_one({"_id": ObjectId(type_id)})
        return result.deleted_count > 0
    
    def convert_to_response(self, document_type: DocumentType) -> DocumentTypeResponse:
        """Convert document type to response model"""
        return DocumentTypeResponse(
            id=str(document_type.id),
            code=document_type.code,
            name=document_type.name,
            description=document_type.description,
            category=document_type.category,
            required_metadata_fields=document_type.required_metadata_fields,
            is_active=document_type.is_active,
            sort_order=document_type.sort_order
        )

class DocumentDocumentTypeCollection:
    """MongoDB collection operations for document-documenttype relationships"""
    
    def __init__(self):
        self._db = None
        self._collection = None
    
    @property
    def db(self):
        if self._db is None:
            self._db = get_database()
        return self._db
    
    @property
    def collection(self):
        if self._collection is None:
            self._collection = self.db.document_document_types
        return self._collection
    
    async def ensure_connection(self):
        """Ensure database connection is available"""
        if self.db is None:
            await connect_to_mongo()
            self._db = get_database()
        return self.db is not None
    
    async def ensure_indexes(self):
        """Create necessary indexes"""
        await self.collection.create_index([("document_id", 1), ("document_type_id", 1)], unique=True)
        await self.collection.create_index("document_id")
        await self.collection.create_index("document_type_id")
    
    async def assign_types_to_document(self, document_id: str, type_ids: List[str], primary_type_id: Optional[str] = None, assigned_by: Optional[str] = None) -> bool:
        """Assign document types to a document"""
        if not ObjectId.is_valid(document_id):
            return False
        
        # Remove existing assignments
        await self.collection.delete_many({"document_id": ObjectId(document_id)})
        
        # Create new assignments
        assignments = []
        for type_id in type_ids:
            if ObjectId.is_valid(type_id):
                assignment = DocumentDocumentType(
                    document_id=ObjectId(document_id),
                    document_type_id=ObjectId(type_id),
                    assigned_by=ObjectId(assigned_by) if assigned_by and ObjectId.is_valid(assigned_by) else None,
                    is_primary=(type_id == primary_type_id)
                )
                assignments.append(assignment.dict(by_alias=True, exclude_unset=True))
        
        if assignments:
            await self.collection.insert_many(assignments)
        
        return True
    
    async def get_document_types_for_document(self, document_id: str) -> List[DocumentTypeResponse]:
        """Get all document types assigned to a document"""
        if not ObjectId.is_valid(document_id):
            return []
        
        # Join with document_types collection
        pipeline = [
            {"$match": {"document_id": ObjectId(document_id)}},
            {"$lookup": {
                "from": "document_types",
                "localField": "document_type_id",
                "foreignField": "_id",
                "as": "document_type"
            }},
            {"$unwind": "$document_type"},
            {"$sort": {"is_primary": -1, "document_type.sort_order": 1}}
        ]
        
        cursor = self.collection.aggregate(pipeline)
        doc_type_collection = get_document_type_collection()
        
        types = []
        async for doc in cursor:
            if doc.get("document_type"):
                doc_type = DocumentType(**doc["document_type"])
                types.append(doc_type_collection.convert_to_response(doc_type))
        
        return types
    
    async def get_documents_by_type(self, type_id: str) -> List[str]:
        """Get all document IDs assigned to a document type"""
        if not ObjectId.is_valid(type_id):
            return []
        
        cursor = self.collection.find({"document_type_id": ObjectId(type_id)})
        
        document_ids = []
        async for doc in cursor:
            document_ids.append(str(doc["document_id"]))
        
        return document_ids

# Initialize collections lazily
_document_collection = None
_document_type_collection = None
_document_document_type_collection = None

def get_document_collection():
    """Get document collection instance (lazy initialization)"""
    global _document_collection
    if _document_collection is None:
        _document_collection = DocumentCollection()
    return _document_collection

def get_document_type_collection():
    """Get document type collection instance (lazy initialization)"""
    global _document_type_collection
    if _document_type_collection is None:
        _document_type_collection = DocumentTypeCollection()
    return _document_type_collection

def get_document_document_type_collection():
    """Get document-documenttype collection instance (lazy initialization)"""
    global _document_document_type_collection
    if _document_document_type_collection is None:
        _document_document_type_collection = DocumentDocumentTypeCollection()
    return _document_document_type_collection
