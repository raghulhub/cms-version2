"""
Enhanced Contract Schema - Hierarchical Design
Contract as parent entity with multiple documents and comprehensive metadata
"""

from datetime import datetime, date
from typing import List, Optional, Dict, Any, Union
from enum import Enum
from pydantic import BaseModel, Field, field_validator, model_validator
from bson import ObjectId
from pydantic.json_schema import JsonSchemaValue
from pydantic_core import core_schema


class PyObjectId(ObjectId):
    """Custom ObjectId type for Pydantic v2 models"""
    
    @classmethod
    def __get_pydantic_core_schema__(
        cls, source_type, handler
    ) -> core_schema.CoreSchema:
        return core_schema.json_or_python_schema(
            json_schema=core_schema.str_schema(),
            python_schema=core_schema.union_schema([
                core_schema.is_instance_schema(ObjectId),
                core_schema.chain_schema([
                    core_schema.str_schema(),
                    core_schema.no_info_plain_validator_function(cls.validate),
                ])
            ]),
            serialization=core_schema.plain_serializer_function_ser_schema(
                lambda x: str(x)
            ),
        )

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid objectid")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_json_schema__(
        cls, schema: core_schema.CoreSchema, handler
    ) -> JsonSchemaValue:
        return {"type": "string"}


class ContractStatus(str, Enum):
    """Contract status enumeration"""
    DRAFT = "draft"
    ACTIVE = "active"
    PENDING_RENEWAL = "pending_renewal"
    EXPIRED = "expired"
    TERMINATED = "terminated"
    UNDER_NEGOTIATION = "under_negotiation"


class ContractType(str, Enum):
    """Contract type enumeration - using master data codes"""
    COMM_INPATIENT = "COMM_INPATIENT"
    COMM_OUTPATIENT = "COMM_OUTPATIENT"
    MEDICARE_ADVANTAGE = "MEDICARE_ADVANTAGE"
    MEDICAID_MCO = "MEDICAID_MCO"
    CAPITATION = "CAPITATION"
    VALUE_BASED = "VALUE_BASED"
    # Legacy values for backwards compatibility
    HEALTHCARE_PROVIDER = "healthcare_provider"
    PAYOR_AGREEMENT = "payor_agreement"
    MASTER_SERVICE_AGREEMENT = "master_service_agreement"
    VENDOR_AGREEMENT = "vendor_agreement"
    EMPLOYMENT_AGREEMENT = "employment_agreement"
    MANAGED_CARE = "managed_care"
    FEE_FOR_SERVICE = "fee_for_service"
    RISK_SHARING = "risk_sharing"
    ANCILLARY_SERVICES = "ancillary_services"
    PROFESSIONAL_SERVICES = "professional_services"
    FACILITY_AGREEMENT = "facility_agreement"
    OTHER = "other"


class DocumentType(str, Enum):
    """Document type enumeration"""
    BASE_CONTRACT = "base_contract"
    AMENDMENT = "amendment"
    ADDENDUM = "addendum"
    EXHIBIT = "exhibit"
    SCHEDULE = "schedule"
    RATE_SHEET = "rate_sheet"
    RENEWAL_NOTICE = "renewal_notice"
    TERMINATION_NOTICE = "termination_notice"
    CORRESPONDENCE = "correspondence"
    SUPPORTING_DOCUMENT = "supporting_document"


class DocumentMetadata(BaseModel):
    """Comprehensive document metadata extracted from uploaded files"""
    # Basic document information
    document_id: str = Field(..., description="Unique document identifier")
    original_filename: str = Field(..., description="Original filename")
    stored_filename: str = Field(..., description="Stored filename with timestamp")
    document_type: DocumentType = Field(..., description="Type of document")
    
    # File properties
    file_size: int = Field(..., description="File size in bytes")
    file_path: str = Field(..., description="Storage path")
    content_type: str = Field(default="application/pdf", description="MIME type")
    upload_date: datetime = Field(default_factory=datetime.utcnow)
    
    # Text extraction results
    text_extraction: Dict[str, Any] = Field(default_factory=dict, description="Text extraction results")
    
    # AI-powered content analysis
    content_analysis: Dict[str, Any] = Field(default_factory=dict, description="Comprehensive content analysis")
    
    # Document structure analysis
    document_structure: Dict[str, Any] = Field(default_factory=dict, description="Document structure information")
    
    # Contract-specific indicators
    contract_indicators: Dict[str, Any] = Field(default_factory=dict, description="Contract-specific content indicators")
    
    # Key entities extracted
    key_entities: Dict[str, Any] = Field(default_factory=dict, description="Extracted entities (dates, amounts, etc.)")
    
    # Quality metrics
    quality_metrics: Dict[str, Any] = Field(default_factory=dict, description="Document quality assessment")
    
    # Embeddings and search
    embeddings_generated: bool = Field(default=False, description="Whether embeddings were generated")
    embedding_model: Optional[str] = Field(None, description="Model used for embeddings")
    searchable: bool = Field(default=True, description="Whether document is searchable")
    
    # Processing status
    processing_status: str = Field(default="completed", description="Processing completion status")
    processing_errors: List[str] = Field(default_factory=list, description="Any processing errors")
    
    # User-provided metadata (from upload form)
    user_metadata: Dict[str, Any] = Field(default_factory=dict, description="User-provided metadata during upload")

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}


class ContractDocument(BaseModel):
    """Individual document within a contract"""
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    contract_id: PyObjectId = Field(..., description="Reference to parent contract")
    
    # Document identification
    document_sequence: int = Field(..., description="Sequence number within contract")
    document_type: DocumentType = Field(..., description="Type of document")
    version: int = Field(default=1, description="Document version number")
    
    # Document metadata
    metadata: DocumentMetadata = Field(..., description="Comprehensive document metadata")
    
    # Document relationships
    parent_document_id: Optional[PyObjectId] = Field(None, description="Parent document if this is an amendment/addendum")
    supersedes_document_id: Optional[PyObjectId] = Field(None, description="Document this one supersedes")
    
    # Status and lifecycle
    status: str = Field(default="active", description="Document status")
    effective_date: Optional[date] = Field(None, description="Date document becomes effective")
    expiration_date: Optional[date] = Field(None, description="Date document expires")
    
    # Audit trail
    uploaded_by: Optional[PyObjectId] = Field(None, description="User who uploaded the document")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}


class EnhancedContract(BaseModel):
    """
    Enhanced Contract Model - Parent entity containing all contract information
    """
    # Primary identification and core fields
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    contract_number: str = Field(..., description="Unique contract identifier/number")
    contract_name: str = Field(..., description="Contract display name")
    description: Optional[str] = Field(None, description="Contract description")
    
    # Core contract information (required for upload page step 1)
    payer: str = Field(..., description="Payer organization name", alias="payor_name")  # Primary field name with alias
    contracting_entity: str = Field(..., description="Healthcare entity entering contract")
    contract_type: ContractType = Field(..., description="Type of contract")
    contract_state: Optional[str] = Field(None, description="State where contract is executed", alias="governing_state")
    
    # Contract dates (base agreement timeline)
    base_agreement_effective_date: date = Field(..., description="Base agreement effective start date", alias="effective_date")
    expiration_date: Optional[date] = Field(None, description="Contract expiration date")
    is_evergreen: bool = Field(default=False, description="Whether contract auto-renews")
    
    # Additional contract classification
    contract_subtype: Optional[str] = Field(None, description="Contract subtype for additional classification")
    
    # Legacy field support (for backward compatibility)
    payor_name: Optional[str] = Field(None, description="Legacy payor name field")
    payor_id: Optional[PyObjectId] = Field(None, description="Reference to payor master data")
    effective_date: Optional[date] = Field(None, description="Legacy effective date field")
    governing_state: Optional[str] = Field(None, description="Legacy governing state field")
    
    # Contract parties and scope
    hospitals_in_scope: List[str] = Field(default_factory=list, description="Hospitals covered by contract")
    financial_classes: List[str] = Field(default_factory=list, description="Financial classes covered")
    service_lines: List[str] = Field(default_factory=list, description="Service lines covered")
    
    # Contract terms
    payment_terms: Optional[str] = Field(None, description="Payment terms and conditions")
    renewal_terms: Optional[str] = Field(None, description="Renewal terms and conditions")
    termination_notice_days: Optional[int] = Field(None, description="Required termination notice period")
    auto_renewal_notice_days: Optional[int] = Field(None, description="Auto-renewal notice period")
    
    # Contract value and financials
    contract_value: Optional[str] = Field(None, description="Estimated contract value")
    currency: str = Field(default="USD", description="Contract currency")
    
    # Status and lifecycle
    status: ContractStatus = Field(default=ContractStatus.DRAFT, description="Current contract status")
    
    # Geographic and regulatory
    governing_state: Optional[str] = Field(None, description="State law governing the contract")
    regulatory_requirements: List[str] = Field(default_factory=list, description="Applicable regulatory requirements")
    
    # Business metadata
    business_owner: Optional[str] = Field(None, description="Business owner responsible for contract")
    contract_manager: Optional[str] = Field(None, description="Contract manager")
    legal_reviewer: Optional[str] = Field(None, description="Legal reviewer")
    
    # Document management
    documents: List[PyObjectId] = Field(default_factory=list, description="Associated document IDs")
    document_count: int = Field(default=0, description="Total number of documents")
    
    # Search and classification
    tags: List[str] = Field(default_factory=list, description="Searchable tags")
    categories: List[str] = Field(default_factory=list, description="Contract categories")
    
    # AI and intelligence features
    ai_extracted_terms: Dict[str, Any] = Field(default_factory=dict, description="AI-extracted contract terms")
    risk_indicators: Dict[str, Any] = Field(default_factory=dict, description="Identified risk indicators")
    compliance_flags: List[str] = Field(default_factory=list, description="Compliance-related flags")
    
    # Audit and tracking
    created_by: Optional[PyObjectId] = Field(None, description="User who created contract")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_by: Optional[PyObjectId] = Field(None, description="User who last updated contract")
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    # System metadata
    version: int = Field(default=1, description="Contract version")
    is_template: bool = Field(default=False, description="Whether this is a contract template")
    source_system: Optional[str] = Field(None, description="Source system for migrated contracts")

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}
        json_schema_extra = {
            "example": {
                "contract_number": "CTR-2025-001",
                "contract_name": "Blue Cross Blue Shield Provider Agreement",
                "contract_type": "healthcare_provider",
                "payer": "Blue Cross Blue Shield",
                "contracting_entity": "General Hospital System",
                "contract_state": "California",
                "base_agreement_effective_date": "2025-01-01",
                "expiration_date": "2025-12-31",
                "hospitals_in_scope": ["General Hospital", "Community Medical Center"],
                "financial_classes": ["Commercial", "Medicare Advantage"],
                "contract_value": "$2.5M annually",
                "status": "active"
            }
        }

    @model_validator(mode='after')
    def validate_contract_dates(self):
        """Validate contract date logic"""
        # Get the effective date (use base_agreement_effective_date as primary, fallback to effective_date)
        effective_date = self.base_agreement_effective_date
        
        if not self.is_evergreen and self.expiration_date is None:
            raise ValueError('Non-evergreen contracts must have an expiration_date')
        
        if self.is_evergreen and self.expiration_date is not None:
            raise ValueError('Evergreen contracts cannot have an expiration_date')
        
        if self.expiration_date and self.expiration_date <= effective_date:
            raise ValueError('expiration_date must be after base_agreement_effective_date')
        
        return self

    @field_validator('tags', 'categories')
    @classmethod
    def validate_string_lists(cls, v):
        """Validate and clean string lists"""
        if not isinstance(v, list):
            raise ValueError('must be a list of strings')
        
        # Remove empty strings and duplicates while preserving order
        seen = set()
        cleaned = []
        for item in v:
            if isinstance(item, str) and item.strip() and item.strip().lower() not in seen:
                clean_item = item.strip()
                cleaned.append(clean_item)
                seen.add(clean_item.lower())
        
        return cleaned

    def add_document(self, document_id: PyObjectId):
        """Add a document to this contract"""
        if document_id not in self.documents:
            self.documents.append(document_id)
            self.document_count = len(self.documents)
            self.updated_at = datetime.utcnow()

    def remove_document(self, document_id: PyObjectId):
        """Remove a document from this contract"""
        if document_id in self.documents:
            self.documents.remove(document_id)
            self.document_count = len(self.documents)
            self.updated_at = datetime.utcnow()

    def is_active(self) -> bool:
        """Check if contract is currently active"""
        if self.status != ContractStatus.ACTIVE:
            return False
        
        today = date.today()
        effective_date = self.base_agreement_effective_date
        
        if today < effective_date:
            return False
        
        if not self.is_evergreen and self.expiration_date and today > self.expiration_date:
            return False
        
        return True

    def days_until_expiration(self) -> Optional[int]:
        """Calculate days until contract expiration"""
        if self.is_evergreen or not self.expiration_date:
            return None
        
        today = date.today()
        if today > self.expiration_date:
            return 0  # Already expired
        
        return (self.expiration_date - today).days


# Request/Response Models for API endpoints

class ContractStep1Request(BaseModel):
    """Request model for Step 1 of contract creation - Upload page first step"""
    payer: str = Field(..., min_length=1, max_length=200, description="Payer organization name")
    contracting_entity: str = Field(..., min_length=1, max_length=200, description="Healthcare entity entering contract")
    contract_number: str = Field(..., min_length=1, max_length=100, description="Unique contract identifier")
    contract_type: ContractType = Field(..., description="Type of contract")


class ContractCreateRequest(BaseModel):
    """Request model for creating a new contract - Complete contract information"""
    # Required fields for upload page step 1
    payer: str = Field(..., min_length=1, max_length=200, description="Payer organization name")
    contracting_entity: str = Field(..., min_length=1, max_length=200, description="Healthcare entity entering contract")
    contract_number: str = Field(..., min_length=1, max_length=100, description="Unique contract identifier")
    contract_type: ContractType = Field(..., description="Type of contract")
    
    # Optional fields that can be filled in step 1 or later
    contract_name: Optional[str] = Field(None, min_length=1, max_length=200, description="Contract display name")
    description: Optional[str] = Field(None, max_length=1000, description="Contract description")
    contract_state: Optional[str] = Field(None, max_length=50, description="State where contract is executed")
    base_agreement_effective_date: Optional[date] = Field(None, description="Base agreement effective start date")
    expiration_date: Optional[date] = Field(None, description="Contract expiration date")
    
    # Additional optional fields
    contract_subtype: Optional[str] = Field(None, max_length=100)
    hospitals_in_scope: List[str] = Field(default_factory=list)
    financial_classes: List[str] = Field(default_factory=list)
    service_lines: List[str] = Field(default_factory=list)
    is_evergreen: bool = Field(default=False)
    payment_terms: Optional[str] = Field(None, max_length=1000)
    renewal_terms: Optional[str] = Field(None, max_length=1000)
    termination_notice_days: Optional[int] = Field(None, ge=0, le=365)
    auto_renewal_notice_days: Optional[int] = Field(None, ge=0, le=365)
    contract_value: Optional[str] = Field(None, max_length=100)
    currency: str = Field(default="USD", max_length=10)
    regulatory_requirements: List[str] = Field(default_factory=list)
    business_owner: Optional[str] = Field(None, max_length=100)
    contract_manager: Optional[str] = Field(None, max_length=100)
    legal_reviewer: Optional[str] = Field(None, max_length=100)
    tags: List[str] = Field(default_factory=list)
    categories: List[str] = Field(default_factory=list)
    
    # Legacy field support (for backward compatibility)
    payor_name: Optional[str] = Field(None, description="Legacy field - use 'payer' instead")
    payor_id: Optional[PyObjectId] = Field(None, description="Reference to payor master data")
    effective_date: Optional[date] = Field(None, description="Legacy field - use 'base_agreement_effective_date' instead")
    governing_state: Optional[str] = Field(None, description="Legacy field - use 'contract_state' instead")


class DocumentUploadRequest(BaseModel):
    """Request model for uploading documents to a contract"""
    contract_id: PyObjectId = Field(..., description="Contract to associate document with")
    document_type: DocumentType = Field(..., description="Type of document being uploaded")
    effective_date: Optional[date] = Field(None, description="Date document becomes effective")
    expiration_date: Optional[date] = Field(None, description="Date document expires")
    parent_document_id: Optional[PyObjectId] = Field(None, description="Parent document if amendment/addendum")
    supersedes_document_id: Optional[PyObjectId] = Field(None, description="Document this supersedes")
    user_metadata: Dict[str, Any] = Field(default_factory=dict, description="Additional user-provided metadata")


class ContractResponse(BaseModel):
    """Response model for contract API endpoints"""
    id: str
    contract_number: str
    contract_name: str
    description: Optional[str]
    contract_type: ContractType
    contract_subtype: Optional[str]
    
    # Core fields with new names
    payer: str  # Primary field name
    contracting_entity: str
    contract_state: Optional[str]
    base_agreement_effective_date: date
    expiration_date: Optional[date]
    
    # Legacy fields for backward compatibility
    payor_name: Optional[str]  # Will be populated with same value as 'payer'
    payor_id: Optional[str]
    effective_date: Optional[date]  # Will be populated with same value as 'base_agreement_effective_date'
    governing_state: Optional[str]  # Will be populated with same value as 'contract_state'
    
    hospitals_in_scope: List[str]
    financial_classes: List[str]
    service_lines: List[str]
    is_evergreen: bool
    payment_terms: Optional[str]
    renewal_terms: Optional[str]
    termination_notice_days: Optional[int]
    auto_renewal_notice_days: Optional[int]
    contract_value: Optional[str]
    currency: str
    status: ContractStatus
    regulatory_requirements: List[str]
    business_owner: Optional[str]
    contract_manager: Optional[str]
    legal_reviewer: Optional[str]
    document_count: int
    tags: List[str]
    categories: List[str]
    ai_extracted_terms: Dict[str, Any]
    risk_indicators: Dict[str, Any]
    compliance_flags: List[str]
    created_at: datetime
    updated_at: datetime
    version: int
    is_active: bool
    days_until_expiration: Optional[int]

    class Config:
        json_encoders = {ObjectId: str}


class DocumentResponse(BaseModel):
    """Response model for document API endpoints"""
    id: str
    contract_id: str
    document_sequence: int
    document_type: DocumentType
    version: int
    metadata: DocumentMetadata
    parent_document_id: Optional[str]
    supersedes_document_id: Optional[str]
    status: str
    effective_date: Optional[date]
    expiration_date: Optional[date]
    uploaded_by: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        json_encoders = {ObjectId: str}
