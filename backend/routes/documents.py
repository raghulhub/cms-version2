"""
FastAPI routes for document management

Provides en        type_id = await get_document_type_collection().create_document_type(doc_type)
        
        # Return the created document type
        created_type = await get_document_type_collection().get_document_type(type_id)
        return get_document_type_collection().convert_to_response(created_type)ts for:
- Document upload and management
- Document type master data
- Document processing and metadata extraction
- File download and access
"""

import os
import logging
import mimetypes
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends, BackgroundTasks, Response
from fastapi.responses import StreamingResponse
from bson import ObjectId

from models.document import (
    Document, DocumentType, DocumentResponse, DocumentTypeResponse,
    DocumentTypeCreate, DocumentTypeUpdate,
    DocumentUploadRequest, DocumentBulkUploadRequest, DocumentBulkUploadResponse,
    DocumentSearchRequest, DocumentSearchResponse,
    DocumentMetadataUpdate, DocumentProcessingStatus,
    MetadataExtractionRequest, MetadataExtractionResponse
)
from database.document_collection import (
    get_document_collection, get_document_type_collection, get_document_document_type_collection
)
from services.blob_storage_service import blob_storage_service
from services.document_processing_service import document_processing_service

router = APIRouter(prefix="/api/v1/documents", tags=["documents"])
logger = logging.getLogger(__name__)

# ===== DOCUMENT TYPE ENDPOINTS =====

@router.get("/types", response_model=List[DocumentTypeResponse])
async def get_document_types(include_inactive: bool = False):
    """Get all document types"""
    try:
        return await get_document_type_collection().get_all_document_types(include_inactive)
    except Exception as e:
        logger.error(f"Failed to fetch document types: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch document types: {str(e)}")

@router.post("/types", response_model=DocumentTypeResponse)
async def create_document_type(document_type: DocumentTypeCreate):
    """Create a new document type"""
    try:
        # Check if code already exists
        existing = await get_document_type_collection().get_document_type_by_code(document_type.code)
        if existing:
            raise HTTPException(status_code=400, detail="Document type code already exists")
        
        # Create new document type
        doc_type = DocumentType(**document_type.dict())
        type_id = await get_document_type_collection().create_document_type(doc_type)
        
        # Return created document type
        created_type = await get_document_type_collection().get_document_type(type_id)
        return get_document_type_collection().convert_to_response(created_type)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create document type: {str(e)}")

@router.get("/types/{type_id}", response_model=DocumentTypeResponse)
async def get_document_type(type_id: str):
    """Get a specific document type"""
    try:
        doc_type = await get_document_type_collection().get_document_type(type_id)
        if not doc_type:
            raise HTTPException(status_code=404, detail="Document type not found")
        
        return get_document_type_collection().convert_to_response(doc_type)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch document type: {str(e)}")

@router.put("/types/{type_id}", response_model=DocumentTypeResponse)
async def update_document_type(type_id: str, update_data: DocumentTypeUpdate):
    """Update a document type"""
    try:
        # Check if document type exists
        doc_type = await get_document_type_collection().get_document_type(type_id)
        if not doc_type:
            raise HTTPException(status_code=404, detail="Document type not found")
        
        # Check if new code conflicts with existing
        if update_data.code and update_data.code != doc_type.code:
            existing = await get_document_type_collection().get_document_type_by_code(update_data.code)
            if existing:
                raise HTTPException(status_code=400, detail="Document type code already exists")
        
        # Update document type
        success = await get_document_type_collection().update_document_type(
            type_id, update_data.dict(exclude_unset=True)
        )
        
        if not success:
            raise HTTPException(status_code=500, detail="Failed to update document type")
        
        # Return updated document type
        updated_type = await get_document_type_collection().get_document_type(type_id)
        return get_document_type_collection().convert_to_response(updated_type)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update document type: {str(e)}")

@router.delete("/types/{type_id}")
async def delete_document_type(type_id: str):
    """Delete a document type"""
    try:
        # Check if document type exists
        doc_type = await get_document_type_collection().get_document_type(type_id)
        if not doc_type:
            raise HTTPException(status_code=404, detail="Document type not found")
        
        # Check if type is being used by any documents
        document_ids = await get_document_document_type_collection().get_documents_by_type(type_id)
        if document_ids:
            raise HTTPException(
                status_code=400, 
                detail=f"Cannot delete document type. It is used by {len(document_ids)} documents."
            )
        
        # Delete document type
        success = await get_document_type_collection().delete_document_type(type_id)
        if not success:
            raise HTTPException(status_code=500, detail="Failed to delete document type")
        
        return {"message": "Document type deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete document type: {str(e)}")

# ===== DOCUMENT UPLOAD ENDPOINTS =====

@router.post("/upload/{contract_id}", response_model=DocumentResponse)
async def upload_single_document(
    contract_id: str,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    document_type_ids: str = Form(...),  # JSON string of type IDs
    primary_type_id: Optional[str] = Form(None),
    set_date: Optional[str] = Form(None)
):
    """Upload a single document for a contract"""
    try:
        # Validate contract_id
        if not ObjectId.is_valid(contract_id):
            raise HTTPException(status_code=400, detail="Invalid contract ID")
        
        # Parse document type IDs
        import json
        try:
            type_ids = json.loads(document_type_ids)
            if not isinstance(type_ids, list) or not type_ids:
                raise ValueError("Must provide at least one document type")
        except (json.JSONDecodeError, ValueError) as e:
            raise HTTPException(status_code=400, detail=f"Invalid document_type_ids format: {str(e)}")
        
        # Parse set_date if provided
        parsed_set_date = None
        if set_date:
            try:
                parsed_set_date = datetime.fromisoformat(set_date.replace('Z', '+00:00'))
            except ValueError:
                raise HTTPException(status_code=400, detail="Invalid set_date format. Use ISO format.")
        
        # Read file data
        file_data = await file.read()
        if len(file_data) == 0:
            raise HTTPException(status_code=400, detail="Empty file uploaded")
        
        # Create document object
        document = Document(
            contract_id=ObjectId(contract_id),
            filename=file.filename,
            file_size=len(file_data),
            mime_type=file.content_type or "application/octet-stream",
            set_date=parsed_set_date,
            storage_path="",  # Will be set after upload
            processing_status=DocumentProcessingStatus.UPLOADED
        )
        
        # Save document to database first to get ID
        document_id = await get_document_collection().create_document(document)
        
        # Upload file to blob storage
        upload_result = await blob_storage_service.upload_document(
            contract_id=contract_id,
            filename=file.filename,
            file_data=file_data,
            mime_type=file.content_type,
            document_id=document_id
        )
        
        if not upload_result.get("success"):
            # Cleanup: delete document from database
            await get_document_collection().delete_document(document_id)
            raise HTTPException(status_code=500, detail=f"File upload failed: {upload_result.get('error')}")
        
        # Update document with storage information
        await get_document_collection().update_document(document_id, {
            "storage_path": upload_result["blob_path"],
            "file_url": upload_result["file_url"],
            "checksum": upload_result["checksum"]
        })
        
        # Assign document types
        await get_document_document_type_collection().assign_types_to_document(
            document_id, type_ids, primary_type_id
        )
        
        # Schedule background processing
        background_tasks.add_task(
            document_processing_service.process_document,
            document_id, file_data, file.filename, file.content_type
        )
        
        # Return document response
        document = await get_document_collection().get_document(document_id)
        return await get_document_collection().convert_to_response(document)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Document upload failed: {str(e)}")

@router.post("/upload-bulk/{contract_id}", response_model=DocumentBulkUploadResponse)
async def upload_bulk_documents(
    contract_id: str,
    background_tasks: BackgroundTasks,
    files: List[UploadFile] = File(...),
    documents_metadata: str = Form(...)  # JSON string with metadata for each file
):
    """Upload multiple documents for a contract"""
    try:
        # Validate contract_id
        if not ObjectId.is_valid(contract_id):
            raise HTTPException(status_code=400, detail="Invalid contract ID")
        
        # Parse documents metadata
        import json
        try:
            metadata_list = json.loads(documents_metadata)
            if not isinstance(metadata_list, list):
                raise ValueError("documents_metadata must be a list")
        except (json.JSONDecodeError, ValueError) as e:
            raise HTTPException(status_code=400, detail=f"Invalid documents_metadata format: {str(e)}")
        
        if len(files) != len(metadata_list):
            raise HTTPException(
                status_code=400, 
                detail="Number of files must match number of metadata entries"
            )
        
        uploaded_documents = []
        failed_uploads = []
        
        for i, (file, metadata) in enumerate(zip(files, metadata_list)):
            try:
                # Parse metadata for this file
                type_ids = metadata.get("document_type_ids", [])
                primary_type_id = metadata.get("primary_type_id")
                set_date_str = metadata.get("set_date")
                
                if not type_ids:
                    failed_uploads.append({
                        "filename": file.filename,
                        "error": "No document types specified"
                    })
                    continue
                
                # Parse set_date if provided
                parsed_set_date = None
                if set_date_str:
                    try:
                        parsed_set_date = datetime.fromisoformat(set_date_str.replace('Z', '+00:00'))
                    except ValueError:
                        pass
                
                # Read file data
                file_data = await file.read()
                if len(file_data) == 0:
                    failed_uploads.append({
                        "filename": file.filename,
                        "error": "Empty file"
                    })
                    continue
                
                # Create document
                document = Document(
                    contract_id=ObjectId(contract_id),
                    filename=file.filename,
                    file_size=len(file_data),
                    mime_type=file.content_type or "application/octet-stream",
                    set_date=parsed_set_date,
                    storage_path="",
                    processing_status=DocumentProcessingStatus.UPLOADED
                )
                
                # Save to database
                document_id = await get_document_collection().create_document(document)
                
                # Upload to blob storage
                upload_result = await blob_storage_service.upload_document(
                    contract_id=contract_id,
                    filename=file.filename,
                    file_data=file_data,
                    mime_type=file.content_type,
                    document_id=document_id
                )
                
                if not upload_result.get("success"):
                    await get_document_collection().delete_document(document_id)
                    failed_uploads.append({
                        "filename": file.filename,
                        "error": upload_result.get("error", "Upload failed")
                    })
                    continue
                
                # Update document with storage information
                await get_document_collection().update_document(document_id, {
                    "storage_path": upload_result["blob_path"],
                    "file_url": upload_result["file_url"],
                    "checksum": upload_result["checksum"]
                })
                
                # Assign document types
                await get_document_document_type_collection().assign_types_to_document(
                    document_id, type_ids, primary_type_id
                )
                
                # Schedule background processing
                background_tasks.add_task(
                    document_processing_service.process_document,
                    document_id, file_data, file.filename, file.content_type
                )
                
                # Add to successful uploads
                document = await get_document_collection().get_document(document_id)
                uploaded_documents.append(await get_document_collection().convert_to_response(document))
                
            except Exception as e:
                failed_uploads.append({
                    "filename": file.filename,
                    "error": str(e)
                })
        
        return DocumentBulkUploadResponse(
            contract_id=contract_id,
            uploaded_documents=uploaded_documents,
            failed_uploads=failed_uploads,
            total_uploaded=len(uploaded_documents),
            total_failed=len(failed_uploads)
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Bulk upload failed: {str(e)}")

# ===== DOCUMENT MANAGEMENT ENDPOINTS =====

@router.get("/search", response_model=DocumentSearchResponse)
async def search_documents(
    contract_id: Optional[str] = None,
    document_types: Optional[str] = None,  # Comma-separated type IDs
    filename_contains: Optional[str] = None,
    processing_status: Optional[DocumentProcessingStatus] = None,
    upload_date_from: Optional[str] = None,
    upload_date_to: Optional[str] = None,
    page: int = 1,
    page_size: int = 20
):
    """Search documents with filters and pagination"""
    try:
        # Parse document_types
        type_list = None
        if document_types:
            type_list = [t.strip() for t in document_types.split(',') if t.strip()]
        
        # Parse dates
        parsed_date_from = None
        parsed_date_to = None
        
        if upload_date_from:
            try:
                parsed_date_from = datetime.fromisoformat(upload_date_from.replace('Z', '+00:00'))
            except ValueError:
                raise HTTPException(status_code=400, detail="Invalid upload_date_from format")
        
        if upload_date_to:
            try:
                parsed_date_to = datetime.fromisoformat(upload_date_to.replace('Z', '+00:00'))
            except ValueError:
                raise HTTPException(status_code=400, detail="Invalid upload_date_to format")
        
        # Create search request
        search_request = DocumentSearchRequest(
            contract_id=contract_id,
            document_types=type_list,
            filename_contains=filename_contains,
            processing_status=processing_status,
            upload_date_from=parsed_date_from,
            upload_date_to=parsed_date_to,
            page=page,
            page_size=page_size
        )
        
        return await get_document_collection().search_documents(search_request)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Document search failed: {str(e)}")

@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(document_id: str):
    """Get a specific document"""
    try:
        document = await get_document_collection().get_document(document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        return await get_document_collection().convert_to_response(document)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch document: {str(e)}")

@router.get("/contract/{contract_id}", response_model=List[DocumentResponse])
async def get_documents_by_contract(contract_id: str):
    """Get all documents for a specific contract"""
    try:
        documents = await get_document_collection().get_documents_by_contract(contract_id)
        
        responses = []
        for doc in documents:
            responses.append(await get_document_collection().convert_to_response(doc))
        
        return responses
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch contract documents: {str(e)}")

@router.put("/{document_id}/metadata", response_model=DocumentResponse)
async def update_document_metadata(document_id: str, metadata_update: DocumentMetadataUpdate):
    """Update document metadata"""
    try:
        document = await get_document_collection().get_document(document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Update metadata
        update_data = {
            "extracted_metadata": {k: v.dict() for k, v in metadata_update.extracted_metadata.items()}
        }
        
        if metadata_update.set_date:
            update_data["set_date"] = metadata_update.set_date
        
        success = await get_document_collection().update_document(document_id, update_data)
        if not success:
            raise HTTPException(status_code=500, detail="Failed to update document metadata")
        
        # Return updated document
        updated_document = await get_document_collection().get_document(document_id)
        return await get_document_collection().convert_to_response(updated_document)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update metadata: {str(e)}")

@router.delete("/{document_id}")
async def delete_document(document_id: str):
    """Delete a document"""
    try:
        document = await get_document_collection().get_document(document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Delete from blob storage
        if document.storage_path:
            await blob_storage_service.delete_document(document.storage_path)
        
        # Delete document type associations
        await get_document_document_type_collection().collection.delete_many(
            {"document_id": ObjectId(document_id)}
        )
        
        # Delete document from database
        success = await get_document_collection().delete_document(document_id)
        if not success:
            raise HTTPException(status_code=500, detail="Failed to delete document")
        
        return {"message": "Document deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete document: {str(e)}")

# ===== DOCUMENT PROCESSING ENDPOINTS =====

@router.post("/{document_id}/reprocess", response_model=MetadataExtractionResponse)
async def reprocess_document(document_id: str, background_tasks: BackgroundTasks):
    """Reprocess document for metadata extraction and embeddings"""
    try:
        document = await get_document_collection().get_document(document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Schedule reprocessing
        background_tasks.add_task(
            document_processing_service.reprocess_document,
            document_id
        )
        
        return MetadataExtractionResponse(
            document_id=document_id,
            status="processing",
            extracted_metadata={}
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to start reprocessing: {str(e)}")

@router.get("/{document_id}/download")
async def download_document(document_id: str):
    """Download a document file"""
    try:
        document = await get_document_collection().get_document(document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        if not document.storage_path:
            raise HTTPException(status_code=404, detail="Document file not found")
        
        # Download from blob storage
        download_result = await blob_storage_service.download_document(document.storage_path)
        
        if not download_result.get("success"):
            raise HTTPException(status_code=500, detail="Failed to download document")
        
        # Return file as streaming response
        def generate():
            yield download_result["file_data"]
        
        return StreamingResponse(
            generate(),
            media_type=download_result.get("content_type", "application/octet-stream"),
            headers={
                "Content-Disposition": f"attachment; filename=\"{document.filename}\""
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Download failed: {str(e)}")

@router.get("/{document_id}/download-url")
async def get_download_url(document_id: str, expiry_hours: int = 24):
    """Get a signed download URL for a document"""
    try:
        document = await get_document_collection().get_document(document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        if not document.storage_path:
            raise HTTPException(status_code=404, detail="Document file not found")
        
        # Generate signed URL
        download_url = blob_storage_service.generate_download_url(
            document.storage_path, expiry_hours
        )
        
        return {
            "download_url": download_url,
            "expires_in_hours": expiry_hours,
            "filename": document.filename
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate download URL: {str(e)}")

# ===== UTILITY ENDPOINTS =====

@router.get("/health")
async def health_check():
    """Health check endpoint for document service"""
    try:
        # Test database connection
        await get_document_type_collection().collection.find_one({})
        
        return {
            "status": "healthy",
            "service": "document_management",
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Service unhealthy: {str(e)}")

@router.get("/stats/overview")
async def get_document_stats():
    """Get overview statistics for documents"""
    try:
        # Get counts by status
        pipeline = [
            {"$group": {
                "_id": "$processing_status",
                "count": {"$sum": 1}
            }}
        ]
        
        status_counts = {}
        async for result in get_document_collection().collection.aggregate(pipeline):
            status_counts[result["_id"]] = result["count"]
        
        # Get total document count
        total_documents = await get_document_collection().collection.count_documents({})
        
        # Get total file size
        size_pipeline = [
            {"$group": {
                "_id": None,
                "total_size": {"$sum": "$file_size"}
            }}
        ]
        
        total_size = 0
        async for result in get_document_collection().collection.aggregate(size_pipeline):
            total_size = result["total_size"]
        
        return {
            "total_documents": total_documents,
            "total_size_bytes": total_size,
            "status_breakdown": status_counts,
            "generated_at": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate stats: {str(e)}")
