"""
Healthcare Contract Model
Pydantic model for healthcare provider-payor contracts with comprehensive validation
"""

from datetime import datetime, date
from typing import List, Optional, Dict, Any, Union, Annotated
from enum import Enum
from pydantic import BaseModel, Field, field_validator, model_validator, ConfigDict
from bson import ObjectId
from pydantic.types import StrictStr
from pydantic.json_schema import JsonSchemaValue
from pydantic_core import core_schema
from typing_extensions import Any


class PyObjectId(ObjectId):
    """Custom ObjectId type for Pydantic v2 models"""
    
    @classmethod
    def __get_pydantic_core_schema__(
        cls, source_type: Any, handler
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
            raise ValueError("Invalid ObjectId")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_json_schema__(
        cls, schema: core_schema.CoreSchema, handler
    ) -> JsonSchemaValue:
        return {"type": "string"}


class ContractStatus(str, Enum):
    """Contract status enumeration with healthcare-specific states"""
    DRAFT = "Draft"
    PENDING = "Pending"
    ACTIVE = "Active"
    EXPIRED = "Expired"
    TERMINATED = "Terminated"


class FileType(str, Enum):
    """Contract file type enumeration"""
    BASE = "base"
    AMENDMENT = "amendment"
    RENEGOTIATION = "renegotiation"
    SUPPORT = "support"


class ContractFile(BaseModel):
    """Subdocument for contract files with version control"""
    file_id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    type: FileType = Field(..., description="Type of contract file")
    filename: StrictStr = Field(..., description="Original filename")
    upload_date: datetime = Field(default_factory=datetime.utcnow, description="File upload timestamp")
    storage_path: StrictStr = Field(..., description="Storage path or URL for the file")
    version: int = Field(default=1, ge=1, description="File version number")
    file_size: Optional[int] = Field(None, description="File size in bytes")
    content_type: Optional[StrictStr] = Field(None, description="MIME type of the file")
    checksum: Optional[StrictStr] = Field(None, description="File checksum for integrity verification")
    uploaded_by: Optional[PyObjectId] = Field(None, description="User ID who uploaded the file")

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}
        json_schema_extra = {
            "example": {
                "type": "base",
                "filename": "payor_contract_2024.pdf",
                "storage_path": "/uploads/contracts/payor_contract_2024.pdf",
                "version": 1,
                "file_size": 2048576,
                "content_type": "application/pdf"
            }
        }


class AuditLogEntry(BaseModel):
    """Audit log entry for tracking contract changes"""
    timestamp: datetime = Field(default_factory=datetime.utcnow, description="Timestamp of the change")
    user_id: Optional[PyObjectId] = Field(None, description="User who made the change")
    action: StrictStr = Field(..., description="Action performed (e.g., 'created', 'updated', 'status_changed')")
    field_changed: Optional[StrictStr] = Field(None, description="Specific field that was changed")
    old_value: Optional[Union[str, int, bool, Dict[str, Any]]] = Field(None, description="Previous value")
    new_value: Optional[Union[str, int, bool, Dict[str, Any]]] = Field(None, description="New value")
    notes: Optional[StrictStr] = Field(None, description="Additional notes about the change")

    class Config:
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}
        json_schema_extra = {
            "example": {
                "action": "status_changed",
                "field_changed": "status",
                "old_value": "Draft",
                "new_value": "Active",
                "notes": "Contract activated after final review"
            }
        }


class HealthcareContract(BaseModel):
    """
    Healthcare Contract Model
    
    Comprehensive model for provider-payor contracts with validation,
    audit trails, and healthcare-specific attributes.
    """
    
    # Primary identification
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    name: StrictStr = Field(..., min_length=1, max_length=200, description="Contract name or identifier")
    description: Optional[StrictStr] = Field(None, max_length=1000, description="Contract description")
    
    # Master data references
    contract_type_id: Optional[PyObjectId] = Field(None, description="Reference to contract type master data")
    contract_sites: List[PyObjectId] = Field(default_factory=list, description="Array of contract site IDs from master data")
    assigned_specialist_id: Optional[PyObjectId] = Field(None, description="Reference to assigned contract specialist")
    negotiator_id: Optional[PyObjectId] = Field(None, description="Reference to contract negotiator")
    
    # Organizational relationships
    payor_organization_id: PyObjectId = Field(..., description="Reference to payor organization")
    contracting_entity: Optional[StrictStr] = Field(None, description="Name of the contracting healthcare entity")
    hospitals: List[PyObjectId] = Field(default_factory=list, description="Array of hospital/facility IDs")
    financial_classes: List[PyObjectId] = Field(default_factory=list, description="Array of financial class IDs")
    
    # Contract state and location
    contract_state: Optional[StrictStr] = Field(None, description="State/jurisdiction where contract is governed")
    
    # Contract timeline
    start_date: date = Field(..., description="Contract start date")
    end_date: Optional[date] = Field(None, description="Contract end date (null for evergreen contracts)")
    is_evergreen: bool = Field(default=False, description="True when contract has no end date")
    
    # Classification and metadata
    tags: List[StrictStr] = Field(default_factory=list, description="Searchable tags for organization")
    status: ContractStatus = Field(default=ContractStatus.DRAFT, description="Current contract status")
    
    # File management
    files: List[ContractFile] = Field(default_factory=list, description="Contract documents and amendments")
    
    # Audit and tracking
    created_by: Optional[PyObjectId] = Field(None, description="User ID who created the contract")
    created_at: datetime = Field(default_factory=datetime.utcnow, description="Contract creation timestamp")
    updated_by: Optional[PyObjectId] = Field(None, description="User ID who last updated the contract")
    updated_at: datetime = Field(default_factory=datetime.utcnow, description="Last update timestamp")
    audit_log: List[AuditLogEntry] = Field(default_factory=list, description="Audit trail of all changes")
    
    # Additional healthcare-specific fields
    contract_number: Optional[StrictStr] = Field(None, description="Official contract number from payor")
    renewal_terms: Optional[StrictStr] = Field(None, description="Contract renewal terms and conditions")
    termination_notice_days: Optional[int] = Field(None, ge=0, description="Required notice days for termination")
    auto_renewal: bool = Field(default=False, description="Whether contract auto-renews")
    
    # Intelligence and search features
    in_intelligence_search: bool = Field(default=False, description="Whether contract is included in intelligence search features")
    
    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}
        json_schema_extra = {
            "example": {
                "name": "Blue Cross Blue Shield - General Hospital Contract 2024",
                "description": "Primary payor contract covering inpatient and outpatient services",
                "contract_type_id": "60f4b2b5b8f1c72a8c8b4565",
                "contract_sites": ["60f4b2b5b8f1c72a8c8b4566"],
                "assigned_specialist_id": "60f4b2b5b8f1c72a8c8b4564",
                "negotiator_id": "60f4b2b5b8f1c72a8c8b4563",
                "payor_organization_id": "60f4b2b5b8f1c72a8c8b4567",
                "hospitals": ["60f4b2b5b8f1c72a8c8b4568", "60f4b2b5b8f1c72a8c8b4569"],
                "financial_classes": ["60f4b2b5b8f1c72a8c8b456a"],
                "start_date": "2024-01-01",
                "end_date": "2024-12-31",
                "is_evergreen": False,
                "tags": ["BCBS", "commercial", "inpatient", "outpatient"],
                "status": "Active",
                "contract_number": "BCBS-2024-001",
                "termination_notice_days": 90,
                "auto_renewal": True
            }
        }

    @model_validator(mode='after')
    def validate_evergreen_logic(self):
        """
        Validate evergreen contract logic:
        - If is_evergreen is True, end_date should be None
        - If is_evergreen is False, end_date should be provided
        - end_date must be after start_date when provided
        """
        if self.is_evergreen and self.end_date is not None:
            raise ValueError('Evergreen contracts cannot have an end_date')
        
        if not self.is_evergreen and self.end_date is None:
            raise ValueError('Non-evergreen contracts must have an end_date')
        
        if self.start_date and self.end_date and self.end_date <= self.start_date:
            raise ValueError('end_date must be after start_date')
        
        return self

    @field_validator('tags')
    @classmethod
    def validate_tags(cls, v):
        """Validate tags are non-empty strings and remove duplicates"""
        if not isinstance(v, list):
            raise ValueError('tags must be a list')
        
        # Remove empty strings and duplicates while preserving order
        seen = set()
        validated_tags = []
        for tag in v:
            if isinstance(tag, str) and tag.strip() and tag.strip() not in seen:
                clean_tag = tag.strip().lower()
                validated_tags.append(clean_tag)
                seen.add(clean_tag)
        
        return validated_tags

    @field_validator('hospitals', 'financial_classes', 'contract_sites')
    @classmethod
    def validate_id_arrays(cls, v):
        """Validate ID arrays contain valid ObjectIds and remove duplicates"""
        if not isinstance(v, list):
            raise ValueError('must be a list of ObjectIds')
        
        # Remove duplicates while preserving order
        seen = set()
        validated_ids = []
        for id_val in v:
            if not ObjectId.is_valid(id_val):
                raise ValueError(f'Invalid ObjectId: {id_val}')
            if id_val not in seen:
                validated_ids.append(PyObjectId(id_val))
                seen.add(id_val)
        
        return validated_ids

    @field_validator('updated_at')
    @classmethod
    def set_updated_at(cls, v):
        """Automatically update the updated_at timestamp"""
        return datetime.utcnow()

    def add_audit_entry(self, action: str, user_id: Optional[PyObjectId] = None, 
                       field_changed: Optional[str] = None, 
                       old_value: Optional[Any] = None, 
                       new_value: Optional[Any] = None, 
                       notes: Optional[str] = None):
        """
        Add an entry to the audit log
        
        Args:
            action: Action performed (e.g., 'created', 'updated', 'status_changed')
            user_id: User who made the change
            field_changed: Specific field that was changed
            old_value: Previous value
            new_value: New value
            notes: Additional notes about the change
        """
        audit_entry = AuditLogEntry(
            user_id=user_id,
            action=action,
            field_changed=field_changed,
            old_value=old_value,
            new_value=new_value,
            notes=notes
        )
        self.audit_log.append(audit_entry)
        self.updated_at = datetime.utcnow()
        if user_id:
            self.updated_by = user_id

    def add_file(self, file_type: FileType, filename: str, storage_path: str, 
                 uploaded_by: Optional[PyObjectId] = None, **kwargs) -> ContractFile:
        """
        Add a new file to the contract
        
        Args:
            file_type: Type of file being added
            filename: Original filename
            storage_path: Storage path or URL
            uploaded_by: User who uploaded the file
            **kwargs: Additional file metadata
            
        Returns:
            ContractFile: The created file object
        """
        # Determine version number for this file type
        existing_versions = [f.version for f in self.files if f.type == file_type]
        next_version = max(existing_versions, default=0) + 1
        
        contract_file = ContractFile(
            type=file_type,
            filename=filename,
            storage_path=storage_path,
            version=next_version,
            uploaded_by=uploaded_by,
            **kwargs
        )
        
        self.files.append(contract_file)
        self.add_audit_entry(
            action="file_added",
            user_id=uploaded_by,
            notes=f"Added {file_type.value} file: {filename} (v{next_version})"
        )
        
        return contract_file

    def update_status(self, new_status: ContractStatus, user_id: Optional[PyObjectId] = None, 
                     notes: Optional[str] = None):
        """
        Update contract status with audit trail
        
        Args:
            new_status: New status to set
            user_id: User making the change
            notes: Optional notes about the status change
        """
        old_status = self.status
        self.status = new_status
        
        self.add_audit_entry(
            action="status_changed",
            user_id=user_id,
            field_changed="status",
            old_value=old_status.value,
            new_value=new_status.value,
            notes=notes
        )

    def is_active(self) -> bool:
        """Check if contract is currently active"""
        if self.status != ContractStatus.ACTIVE:
            return False
        
        today = date.today()
        if today < self.start_date:
            return False
        
        if not self.is_evergreen and self.end_date and today > self.end_date:
            return False
        
        return True

    def days_until_expiration(self) -> Optional[int]:
        """
        Calculate days until contract expiration
        
        Returns:
            int: Days until expiration, None for evergreen contracts
        """
        if self.is_evergreen or not self.end_date:
            return None
        
        today = date.today()
        if today > self.end_date:
            return 0  # Already expired
        
        return (self.end_date - today).days

    def get_latest_file(self, file_type: Optional[FileType] = None) -> Optional[ContractFile]:
        """
        Get the latest version of a file
        
        Args:
            file_type: Specific file type to search for, None for any type
            
        Returns:
            ContractFile: Latest file or None if not found
        """
        if not self.files:
            return None
        
        filtered_files = self.files
        if file_type:
            filtered_files = [f for f in self.files if f.type == file_type]
        
        if not filtered_files:
            return None
        
        return max(filtered_files, key=lambda f: (f.upload_date, f.version))


# Request/Response Models for API endpoints

class HealthcareContractCreate(BaseModel):
    """Model for creating a new healthcare contract"""
    name: StrictStr = Field(..., min_length=1, max_length=200)
    description: Optional[StrictStr] = Field(None, max_length=1000)
    
    # Master data references
    contract_type_id: Optional[PyObjectId] = Field(None, description="Reference to contract type master data")
    contract_sites: List[PyObjectId] = Field(default_factory=list, description="Array of contract site IDs")
    assigned_specialist_id: Optional[PyObjectId] = Field(None, description="Reference to assigned contract specialist")
    negotiator_id: Optional[PyObjectId] = Field(None, description="Reference to contract negotiator")
    
    # Organizational relationships
    payor_organization_id: PyObjectId
    contracting_entity: Optional[StrictStr] = Field(None, description="Name of the contracting healthcare entity")
    hospitals: List[PyObjectId] = Field(default_factory=list)
    financial_classes: List[PyObjectId] = Field(default_factory=list)
    
    # Contract state and location
    contract_state: Optional[StrictStr] = Field(None, description="State/jurisdiction where contract is governed")
    
    # Contract timeline
    start_date: date
    end_date: Optional[date] = None
    is_evergreen: bool = Field(default=False)
    
    # Additional fields
    tags: List[StrictStr] = Field(default_factory=list)
    contract_number: Optional[StrictStr] = None
    renewal_terms: Optional[StrictStr] = None
    termination_notice_days: Optional[int] = Field(None, ge=0)
    auto_renewal: bool = Field(default=False)
    
    # Intelligence search feature
    in_intelligence_search: bool = Field(default=False)

    @model_validator(mode='after')
    def validate_evergreen_logic(self):
        """Apply same evergreen validation as main model"""
        if self.is_evergreen and self.end_date is not None:
            raise ValueError('Evergreen contracts cannot have an end_date')
        
        if not self.is_evergreen and self.end_date is None:
            raise ValueError('Non-evergreen contracts must have an end_date')
        
        return self


class HealthcareContractUpdate(BaseModel):
    """Model for updating an existing healthcare contract"""
    name: Optional[StrictStr] = Field(None, min_length=1, max_length=200)
    description: Optional[StrictStr] = Field(None, max_length=1000)
    
    # Master data references
    contract_type_id: Optional[PyObjectId] = Field(None, description="Reference to contract type master data")
    contract_sites: Optional[List[PyObjectId]] = Field(None, description="Array of contract site IDs")
    assigned_specialist_id: Optional[PyObjectId] = Field(None, description="Reference to assigned contract specialist")
    negotiator_id: Optional[PyObjectId] = Field(None, description="Reference to contract negotiator")
    
    # Organizational relationships
    payor_organization_id: Optional[PyObjectId] = None
    contracting_entity: Optional[StrictStr] = None
    hospitals: Optional[List[PyObjectId]] = None
    financial_classes: Optional[List[PyObjectId]] = None
    
    # Contract state and location
    contract_state: Optional[StrictStr] = None
    
    # Contract timeline
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    is_evergreen: Optional[bool] = None
    tags: Optional[List[StrictStr]] = None
    status: Optional[ContractStatus] = None
    contract_number: Optional[StrictStr] = None
    renewal_terms: Optional[StrictStr] = None
    termination_notice_days: Optional[int] = Field(None, ge=0)
    auto_renewal: Optional[bool] = None
    
    # Intelligence search feature
    in_intelligence_search: Optional[bool] = None


class HealthcareContractResponse(BaseModel):
    """Model for healthcare contract API responses"""
    id: str
    name: str
    description: Optional[str]
    
    # Master data references (as strings for JSON response)
    contract_type_id: Optional[str] = None
    contract_sites: List[str] = Field(default_factory=list)
    assigned_specialist_id: Optional[str] = None
    negotiator_id: Optional[str] = None
    
    # Organizational relationships
    payor_organization_id: str
    contracting_entity: Optional[str] = None
    hospitals: List[str]
    financial_classes: List[str]
    
    # Contract state and location
    contract_state: Optional[str] = None
    
    # Contract timeline and metadata
    start_date: date
    end_date: Optional[date]
    is_evergreen: bool
    tags: List[str]
    status: ContractStatus
    files: List[ContractFile]
    
    # Audit fields
    created_by: Optional[str]
    created_at: datetime
    updated_by: Optional[str]
    updated_at: datetime
    contract_number: Optional[str]
    renewal_terms: Optional[str]
    termination_notice_days: Optional[int]
    auto_renewal: bool
    in_intelligence_search: bool
    is_active: bool
    days_until_expiration: Optional[int]

    class Config:
        json_encoders = {ObjectId: str}
