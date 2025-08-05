"""
Contract Models - Legacy and Healthcare-specific
Maintains backward compatibility while introducing comprehensive healthcare contract model
"""

from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from bson import ObjectId
from pydantic.json_schema import JsonSchemaValue
from pydantic_core import core_schema

# Import the new comprehensive healthcare contract model
from .healthcare_contract import (
    HealthcareContract, 
    HealthcareContractCreate, 
    HealthcareContractUpdate, 
    HealthcareContractResponse,
    ContractStatus,
    FileType,
    ContractFile,
    AuditLogEntry
)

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


class Contract(BaseModel):
    """
    Legacy Contract Model - Maintained for backward compatibility
    
    This model is kept for existing API endpoints and will gradually
    be migrated to use HealthcareContract for enhanced functionality.
    """
    id: Optional[PyObjectId] = Field(default_factory=PyObjectId, alias="_id")
    contractId: str = Field(..., description="Legacy contract identifier")
    payor: str = Field(..., description="Payor organization name")
    hospitalsInScope: List[str] = Field(default_factory=list, description="Hospitals covered by contract")
    contractBeganDate: str = Field(..., description="Contract start date (ISO string)")
    lastRenewalDate: str = Field(..., description="Last renewal date (ISO string)")
    renewalDueDate: str = Field(..., description="Next renewal due date (ISO string)")
    daysToExpiry: int = Field(..., description="Days until contract expires")
    status: str = Field(..., description="Contract status: 'critical', 'warning', 'upcoming'")
    value: Optional[str] = Field(None, description="Contract value or description (optional)")
    type: str = Field(..., description="Contract type")
    created_at: Optional[datetime] = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}
        json_schema_extra = {
            "example": {
                "contractId": "LEGACY-001",
                "payor": "Blue Cross Blue Shield",
                "hospitalsInScope": ["General Hospital", "Community Medical"],
                "contractBeganDate": "2024-01-01T00:00:00Z",
                "lastRenewalDate": "2024-01-01T00:00:00Z",
                "renewalDueDate": "2024-12-31T00:00:00Z",
                "daysToExpiry": 120,
                "status": "warning",
                "value": "$2.5M annually",
                "type": "Commercial"
            }
        }


class ContractCreate(BaseModel):
    """Legacy contract creation model"""
    contractId: str
    payor: str
    hospitalsInScope: List[str]
    contractBeganDate: str
    lastRenewalDate: str
    renewalDueDate: str
    daysToExpiry: int
    status: str
    value: Optional[str] = None
    type: str


class ContractUpdate(BaseModel):
    """Legacy contract update model"""
    contractId: Optional[str] = None
    payor: Optional[str] = None
    hospitalsInScope: Optional[List[str]] = None
    contractBeganDate: Optional[str] = None
    lastRenewalDate: Optional[str] = None
    renewalDueDate: Optional[str] = None
    daysToExpiry: Optional[int] = None
    status: Optional[str] = None
    value: Optional[str] = None
    type: Optional[str] = None


class FileMetadata(BaseModel):
    """File metadata model for document management"""
    id: Optional[PyObjectId] = Field(default_factory=PyObjectId, alias="_id")
    originalName: str = Field(..., description="Original filename")
    fileName: str = Field(..., description="Stored filename")
    payor: str = Field(..., description="Associated payor")
    financialClasses: List[str] = Field(default_factory=list, description="Financial class identifiers")
    uploadDate: datetime = Field(default_factory=datetime.utcnow, description="Upload timestamp")
    fileSize: int = Field(..., description="File size in bytes")
    filePath: str = Field(..., description="Storage path")
    contract_id: Optional[str] = Field(None, description="Associated contract ID")

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}
        json_schema_extra = {
            "example": {
                "originalName": "contract_amendment.pdf",
                "fileName": "contract_amendment_20240801_001.pdf",
                "payor": "Blue Cross Blue Shield",
                "financialClasses": ["COMMERCIAL", "MEDICARE_ADVANTAGE"],
                "fileSize": 2048576,
                "filePath": "/uploads/contracts/contract_amendment_20240801_001.pdf",
                "contract_id": "LEGACY-001"
            }
        }


# Migration utility functions for converting between models

def legacy_to_healthcare_contract(legacy_contract: Contract) -> HealthcareContract:
    """
    Convert a legacy contract to the new healthcare contract model
    
    Args:
        legacy_contract: Legacy contract instance
        
    Returns:
        HealthcareContract: Converted healthcare contract
    """
    from datetime import datetime, date
    
    # Parse dates from string format
    try:
        start_date = datetime.fromisoformat(legacy_contract.contractBeganDate.replace('Z', '+00:00')).date()
    except:
        start_date = date.today()
    
    try:
        end_date = datetime.fromisoformat(legacy_contract.renewalDueDate.replace('Z', '+00:00')).date()
    except:
        end_date = None
    
    # Map legacy status to new enum
    status_mapping = {
        'critical': ContractStatus.EXPIRED,
        'warning': ContractStatus.ACTIVE,
        'upcoming': ContractStatus.ACTIVE
    }
    
    return HealthcareContract(
        id=legacy_contract.id,
        name=f"{legacy_contract.payor} - {legacy_contract.contractId}",
        description=f"Legacy contract - Value: {legacy_contract.value}, Type: {legacy_contract.type}",
        payor_organization_id=PyObjectId(),  # Would need to resolve from payor name
        hospitals=[],  # Would need to resolve hospital names to IDs
        financial_classes=[],  # Not available in legacy model
        start_date=start_date,
        end_date=end_date,
        is_evergreen=end_date is None,
        taxonomies=[],  # Not available in legacy model
        tags=[legacy_contract.type.lower(), legacy_contract.status],
        status=status_mapping.get(legacy_contract.status, ContractStatus.ACTIVE),
        files=[],  # Files would need to be migrated separately
        created_at=legacy_contract.created_at or datetime.utcnow(),
        updated_at=legacy_contract.updated_at or datetime.utcnow(),
        contract_number=legacy_contract.contractId,
        audit_log=[
            AuditLogEntry(
                action="migrated_from_legacy",
                notes=f"Migrated from legacy contract {legacy_contract.contractId}"
            )
        ]
    )


def healthcare_to_legacy_contract(healthcare_contract: HealthcareContract) -> Contract:
    """
    Convert a healthcare contract to legacy format for backward compatibility
    
    Args:
        healthcare_contract: Healthcare contract instance
        
    Returns:
        Contract: Converted legacy contract
    """
    # Calculate days to expiry
    days_to_expiry = 0
    status = "active"
    
    if healthcare_contract.end_date:
        days_to_expiry = healthcare_contract.days_until_expiration() or 0
        if days_to_expiry <= 30:
            status = "critical"
        elif days_to_expiry <= 90:
            status = "warning"
        else:
            status = "upcoming"
    
    return Contract(
        id=healthcare_contract.id,
        contractId=healthcare_contract.contract_number or str(healthcare_contract.id),
        payor=str(healthcare_contract.payor_organization_id),  # Would need to resolve to name
        hospitalsInScope=[str(h) for h in healthcare_contract.hospitals],  # Would need to resolve to names
        contractBeganDate=healthcare_contract.start_date.isoformat() + "T00:00:00Z",
        lastRenewalDate=healthcare_contract.start_date.isoformat() + "T00:00:00Z",
        renewalDueDate=(healthcare_contract.end_date.isoformat() + "T00:00:00Z") if healthcare_contract.end_date else "",
        daysToExpiry=days_to_expiry,
        status=status,
        value=healthcare_contract.description or "Contract value not specified",
        type=", ".join(healthcare_contract.tags) if healthcare_contract.tags else "Standard",
        created_at=healthcare_contract.created_at,
        updated_at=healthcare_contract.updated_at
    )
