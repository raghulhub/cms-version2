"""
Document management models for contract document upload and processing

This module defines the database models for:
- Document: Core document entity with file metadata and embeddings
- DocumentType: Master data for document categories
- DocumentDocumentType: Many-to-many mapping between documents and types
"""

from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from bson import ObjectId
from enum import Enum

class DocumentProcessingStatus(str, Enum):
    """Document processing status enumeration"""
    UPLOADED = "uploaded"
    PROCESSING = "processing"
    PROCESSED = "processed"
    FAILED = "failed"
    ARCHIVED = "archived"

class DocumentMetadataField(BaseModel):
    """Individual metadata field extracted from document"""
    field_name: str = Field(..., description="Name of the metadata field")
    field_value: Optional[str] = Field(None, description="Extracted value")
    confidence_score: Optional[float] = Field(None, ge=0.0, le=1.0, description="AI extraction confidence")
    is_verified: bool = Field(False, description="Whether user has verified this field")
    extraction_method: Optional[str] = Field(None, description="Method used for extraction (e.g., 'azure_openai', 'manual')")

class DocumentEmbedding(BaseModel):
    """Document embedding vector and metadata"""
    vector: List[float] = Field(..., description="Document embedding vector")
    model_name: str = Field(..., description="Embedding model used")
    chunk_index: Optional[int] = Field(None, description="Chunk index for large documents")
    chunk_text: Optional[str] = Field(None, description="Text chunk that was embedded")
    generated_at: datetime = Field(default_factory=datetime.utcnow)

# ===== MASTER DATA MODELS =====

class DocumentType(BaseModel):
    """Document type master data"""
    id: Optional[str] = Field(None, alias="_id")
    code: str = Field(..., max_length=50, description="Unique code for document type")
    name: str = Field(..., max_length=200, description="Display name for document type")
    description: Optional[str] = Field(None, description="Detailed description of document type")
    category: Optional[str] = Field(None, description="Document category (e.g., 'legal', 'financial', 'operational')")
    required_metadata_fields: List[str] = Field(default_factory=list, description="Required metadata fields for this type")
    is_active: bool = Field(True, description="Whether this document type is active")
    sort_order: int = Field(0, description="Display sort order")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {"populate_by_name": True}

class DocumentTypeResponse(BaseModel):
    """Document type response model"""
    id: str
    code: str
    name: str
    description: Optional[str]
    category: Optional[str]
    required_metadata_fields: List[str]
    is_active: bool
    sort_order: int

class DocumentTypeCreate(BaseModel):
    """Document type creation model"""
    code: str = Field(..., max_length=50)
    name: str = Field(..., max_length=200)
    description: Optional[str] = None
    category: Optional[str] = None
    required_metadata_fields: List[str] = Field(default_factory=list)
    is_active: bool = True
    sort_order: int = 0

class DocumentTypeUpdate(BaseModel):
    """Document type update model"""
    code: Optional[str] = Field(None, max_length=50)
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    category: Optional[str] = None
    required_metadata_fields: Optional[List[str]] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None

# ===== DOCUMENT MODELS =====

class Document(BaseModel):
    """Core document model with file metadata and processing info"""
    id: Optional[str] = Field(None, alias="_id")
    
    # Contract association
    contract_id: str = Field(..., description="Associated contract ID")
    
    # File information
    filename: str = Field(..., description="Original filename")
    file_size: int = Field(..., ge=0, description="File size in bytes")
    mime_type: str = Field(..., description="MIME type of the file")
    file_url: Optional[str] = Field(None, description="URL to access the file")
    storage_path: str = Field(..., description="Path in storage system")
    checksum: Optional[str] = Field(None, description="File checksum for integrity")
    
    # Document metadata
    upload_date: datetime = Field(default_factory=datetime.utcnow, description="When document was uploaded")
    last_updated: datetime = Field(default_factory=datetime.utcnow, description="Last modification date")
    set_date: Optional[datetime] = Field(None, description="User-specified document date")
    version: int = Field(1, ge=1, description="Document version number")
    is_most_recent: bool = Field(False, description="Whether this is the most recent document")
    
    # Processing status
    processing_status: DocumentProcessingStatus = Field(DocumentProcessingStatus.UPLOADED)
    processing_error: Optional[str] = Field(None, description="Error message if processing failed")
    
    # AI-generated content
    embeddings: List[DocumentEmbedding] = Field(default_factory=list, description="Document embedding vectors")
    extracted_metadata: Dict[str, DocumentMetadataField] = Field(default_factory=dict, description="AI-extracted metadata")
    extracted_text: Optional[str] = Field(None, description="Full extracted text content")
    
    # Audit trail
    uploaded_by: Optional[str] = Field(None, description="User who uploaded the document")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    model_config = {"populate_by_name": True}

class DocumentDocumentType(BaseModel):
    """Many-to-many mapping between documents and document types"""
    id: Optional[str] = Field(None, alias="_id")
    document_id: str = Field(..., description="Document ID")
    document_type_id: str = Field(..., description="Document type ID")
    assigned_by: Optional[str] = Field(None, description="User who assigned this type")
    assigned_at: datetime = Field(default_factory=datetime.utcnow)
    is_primary: bool = Field(False, description="Whether this is the primary type for the document")

    model_config = {"populate_by_name": True}

# ===== REQUEST/RESPONSE MODELS =====

class DocumentUploadRequest(BaseModel):
    """Document upload request with type assignments"""
    filename: str
    file_size: int
    mime_type: str
    set_date: Optional[datetime] = None
    document_type_ids: List[str] = Field(..., min_items=1, description="At least one document type required")
    primary_type_id: Optional[str] = Field(None, description="Primary document type ID")

class DocumentResponse(BaseModel):
    """Document response model for API"""
    id: str
    contract_id: str
    filename: str
    file_size: int
    mime_type: str
    file_url: Optional[str]
    upload_date: datetime
    last_updated: datetime
    set_date: Optional[datetime]
    version: int
    is_most_recent: bool
    processing_status: DocumentProcessingStatus
    processing_error: Optional[str]
    document_types: List[DocumentTypeResponse] = Field(default_factory=list)
    extracted_metadata: Dict[str, DocumentMetadataField]
    uploaded_by: Optional[str]

class DocumentMetadataUpdate(BaseModel):
    """Model for updating document metadata"""
    extracted_metadata: Dict[str, DocumentMetadataField]
    set_date: Optional[datetime] = None

class DocumentBulkUploadRequest(BaseModel):
    """Bulk document upload request"""
    contract_id: str
    documents: List[DocumentUploadRequest]

class DocumentBulkUploadResponse(BaseModel):
    """Bulk document upload response"""
    contract_id: str
    uploaded_documents: List[DocumentResponse]
    failed_uploads: List[Dict[str, str]] = Field(default_factory=list)
    total_uploaded: int
    total_failed: int

class DocumentSearchRequest(BaseModel):
    """Document search request"""
    contract_id: Optional[str] = None
    document_types: Optional[List[str]] = None
    filename_contains: Optional[str] = None
    processing_status: Optional[DocumentProcessingStatus] = None
    upload_date_from: Optional[datetime] = None
    upload_date_to: Optional[datetime] = None
    page: int = Field(1, ge=1)
    page_size: int = Field(20, ge=1, le=100)

class DocumentSearchResponse(BaseModel):
    """Document search response with pagination"""
    documents: List[DocumentResponse]
    total_count: int
    page: int
    page_size: int
    total_pages: int
    has_next: bool
    has_prev: bool

# ===== METADATA EXTRACTION MODELS =====

class ContractMetadataSchema(BaseModel):
    """Schema for contract metadata extraction from documents"""
    contract_name: Optional[str] = Field(None, description="Contract title/name")
    contracting_parties: List[str] = Field(default_factory=list, description="List of contracting parties")
    effective_date: Optional[str] = Field(None, description="Contract effective date")
    expiration_date: Optional[str] = Field(None, description="Contract expiration date")
    renewal_terms: Optional[str] = Field(None, description="Contract renewal terms")
    termination_notice: Optional[str] = Field(None, description="Termination notice requirements")
    governing_law: Optional[str] = Field(None, description="Governing law/jurisdiction")
    contract_value: Optional[str] = Field(None, description="Contract monetary value")
    payment_terms: Optional[str] = Field(None, description="Payment terms and conditions")
    key_obligations: List[str] = Field(default_factory=list, description="Key contractual obligations")
    
class MetadataExtractionRequest(BaseModel):
    """Request for metadata extraction from document"""
    document_id: str
    force_reprocess: bool = Field(False, description="Force reprocessing even if already processed")

class MetadataExtractionResponse(BaseModel):
    """Response from metadata extraction"""
    document_id: str
    status: str
    extracted_metadata: Dict[str, DocumentMetadataField]
    processing_time_seconds: Optional[float] = None
    error_message: Optional[str] = None
