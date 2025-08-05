"""
Master Data Models
Pydantic models for contract metadata reference fields that need master list management
"""

from datetime import datetime
from typing import List, Optional, Dict, Any
from enum import Enum
from pydantic import BaseModel, Field, field_validator, ConfigDict
from bson import ObjectId
from pydantic.types import StrictStr
from pydantic.json_schema import JsonSchemaValue
from pydantic_core import core_schema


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


class BaseStatus(str, Enum):
    """Base status enumeration for master data"""
    ACTIVE = "Active"
    INACTIVE = "Inactive"
    ARCHIVED = "Archived"


class ContractTypeCategory(str, Enum):
    """Categories for contract types"""
    COMMERCIAL = "Commercial"
    GOVERNMENT = "Government"
    MANAGED_CARE = "Managed Care"
    DIRECT_PAY = "Direct Pay"
    CAPITATION = "Capitation"
    VALUE_BASED = "Value Based"
    OTHER = "Other"


class SiteCategory(str, Enum):
    """Categories for contract sites"""
    HOSPITAL = "Hospital"
    CLINIC = "Clinic"
    URGENT_CARE = "Urgent Care"
    AMBULATORY = "Ambulatory"
    SPECIALTY = "Specialty"
    LABORATORY = "Laboratory"
    IMAGING = "Imaging"
    PHARMACY = "Pharmacy"
    OTHER = "Other"


class SpecialistRole(str, Enum):
    """Roles for contract specialists"""
    CONTRACT_MANAGER = "Contract Manager"
    LEGAL_COUNSEL = "Legal Counsel"
    FINANCIAL_ANALYST = "Financial Analyst"
    COMPLIANCE_OFFICER = "Compliance Officer"
    CLINICAL_DIRECTOR = "Clinical Director"
    REVENUE_CYCLE = "Revenue Cycle"
    BUSINESS_DEVELOPMENT = "Business Development"
    OTHER = "Other"


# Base Master Data Model
class BaseMasterData(BaseModel):
    """
    Base model for all master data entities with common fields
    """
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    code: StrictStr = Field(..., min_length=1, max_length=50, description="Unique code identifier")
    name: StrictStr = Field(..., min_length=1, max_length=200, description="Human-readable name")
    description: Optional[StrictStr] = Field(None, max_length=1000, description="Detailed description")
    status: BaseStatus = Field(default=BaseStatus.ACTIVE, description="Current status")
    sort_order: int = Field(default=0, description="Display sort order")
    
    # Audit fields
    created_by: Optional[PyObjectId] = Field(None, description="User who created this record")
    created_at: datetime = Field(default_factory=datetime.utcnow, description="Creation timestamp")
    updated_by: Optional[PyObjectId] = Field(None, description="User who last updated this record")
    updated_at: datetime = Field(default_factory=datetime.utcnow, description="Last update timestamp")
    
    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

    @field_validator('code')
    @classmethod
    def validate_code(cls, v):
        """Validate code is alphanumeric with underscores/hyphens"""
        if not v.replace('_', '').replace('-', '').replace(' ', '').isalnum():
            raise ValueError('Code must contain only alphanumeric characters, underscores, hyphens, or spaces')
        return v.strip().upper()

    @field_validator('updated_at')
    @classmethod
    def set_updated_at(cls, v):
        """Automatically update the updated_at timestamp"""
        return datetime.utcnow()


class ContractType(BaseMasterData):
    """
    Master list of contract types
    
    Represents different types of contracts (e.g., Commercial, Government, Managed Care)
    Used in healthcare contracts to categorize agreement types.
    """
    category: ContractTypeCategory = Field(..., description="Contract type category")
    is_evergreen_allowed: bool = Field(default=True, description="Whether this type allows evergreen contracts")
    requires_renewal_notice: bool = Field(default=True, description="Whether this type requires renewal notice")
    default_notice_days: Optional[int] = Field(None, ge=0, le=365, description="Default notice days for this type")
    
    # Additional metadata
    regulatory_requirements: Optional[StrictStr] = Field(None, description="Specific regulatory requirements")
    typical_duration_months: Optional[int] = Field(None, ge=1, le=120, description="Typical contract duration in months")
    
    class Config:
        json_schema_extra = {
            "example": {
                "code": "COMM_INPATIENT",
                "name": "Commercial Inpatient",
                "description": "Commercial insurance contracts for inpatient services",
                "category": "Commercial",
                "is_evergreen_allowed": True,
                "requires_renewal_notice": True,
                "default_notice_days": 90,
                "typical_duration_months": 12
            }
        }


class ContractSite(BaseMasterData):
    """
    Master list of contract sites
    
    Represents physical locations or facilities where contracts apply
    (e.g., Main Hospital, Outpatient Clinic, Surgery Center)
    """
    category: SiteCategory = Field(..., description="Site category")
    facility_id: Optional[StrictStr] = Field(None, description="External facility identifier")
    address_line1: Optional[StrictStr] = Field(None, max_length=200, description="Primary address line")
    address_line2: Optional[StrictStr] = Field(None, max_length=200, description="Secondary address line")
    city: Optional[StrictStr] = Field(None, max_length=100, description="City")
    state: Optional[StrictStr] = Field(None, min_length=2, max_length=50, description="State or province")
    postal_code: Optional[StrictStr] = Field(None, max_length=20, description="Postal/ZIP code")
    country: Optional[StrictStr] = Field(None, max_length=100, description="Country")
    
    # Operational details
    license_number: Optional[StrictStr] = Field(None, description="Facility license number")
    bed_count: Optional[int] = Field(None, ge=0, description="Number of beds (for hospitals)")
    is_trauma_center: bool = Field(default=False, description="Whether this is a trauma center")
    specialty_services: List[StrictStr] = Field(default_factory=list, description="List of specialty services offered")
    
    class Config:
        json_schema_extra = {
            "example": {
                "code": "MAIN_HOSP",
                "name": "Main Hospital Campus",
                "description": "Primary hospital facility with full service capabilities",
                "category": "Hospital",
                "facility_id": "FAC-001",
                "address_line1": "123 Medical Center Drive",
                "city": "Healthcare City",
                "state": "CA",
                "postal_code": "90210",
                "bed_count": 350,
                "is_trauma_center": True,
                "specialty_services": ["Cardiology", "Oncology", "Emergency Medicine"]
            }
        }


class ContractSpecialist(BaseMasterData):
    """
    Master list of contract specialists
    
    Represents individuals who can be assigned to manage contracts
    (e.g., Contract Managers, Legal Counsel, Financial Analysts)
    """
    role: SpecialistRole = Field(..., description="Primary role of the specialist")
    email: Optional[StrictStr] = Field(None, description="Email address")
    phone: Optional[StrictStr] = Field(None, description="Phone number")
    department: Optional[StrictStr] = Field(None, max_length=100, description="Department or division")
    supervisor_id: Optional[PyObjectId] = Field(None, description="Reference to supervisor")
    
    # Professional details
    employee_id: Optional[StrictStr] = Field(None, description="Employee ID")
    title: Optional[StrictStr] = Field(None, max_length=100, description="Job title")
    certifications: List[StrictStr] = Field(default_factory=list, description="Professional certifications")
    specialties: List[StrictStr] = Field(default_factory=list, description="Areas of specialization")
    
    # Workload management
    max_contracts: Optional[int] = Field(None, ge=1, description="Maximum number of contracts this specialist can manage")
    current_workload: int = Field(default=0, ge=0, description="Current number of assigned contracts")
    availability_status: BaseStatus = Field(default=BaseStatus.ACTIVE, description="Current availability status")
    
    class Config:
        json_schema_extra = {
            "example": {
                "code": "CM_JDOE",
                "name": "John Doe",
                "description": "Senior Contract Manager specializing in commercial agreements",
                "role": "Contract Manager",
                "email": "john.doe@hospital.com",
                "phone": "+1-555-123-4567",
                "department": "Revenue Cycle",
                "title": "Senior Contract Manager",
                "certifications": ["CHFP", "CHAM"],
                "specialties": ["Commercial Contracts", "Value-Based Care"],
                "max_contracts": 25,
                "current_workload": 18
            }
        }


class Negotiator(BaseMasterData):
    """
    Master list of contract negotiators
    
    Represents individuals who negotiate contracts (may be different from specialists)
    Used for tracking who negotiated specific contract terms.
    """
    negotiator_type: StrictStr = Field(..., description="Type of negotiator (Internal, External, Legal)")
    organization: Optional[StrictStr] = Field(None, description="Organization they represent")
    email: Optional[StrictStr] = Field(None, description="Email address")
    phone: Optional[StrictStr] = Field(None, description="Phone number")
    
    # Professional credentials
    bar_admission: Optional[StrictStr] = Field(None, description="Bar admission details (for legal negotiators)")
    certifications: List[StrictStr] = Field(default_factory=list, description="Professional certifications")
    specialization_areas: List[StrictStr] = Field(default_factory=list, description="Areas of negotiation expertise")
    
    # Performance tracking
    contracts_negotiated: int = Field(default=0, ge=0, description="Total contracts negotiated")
    success_rate: Optional[float] = Field(None, ge=0.0, le=1.0, description="Success rate (0.0 to 1.0)")
    average_negotiation_days: Optional[int] = Field(None, ge=0, description="Average days to complete negotiation")
    
    class Config:
        json_schema_extra = {
            "example": {
                "code": "NEG_LEGAL_01",
                "name": "Jane Smith, JD",
                "description": "External legal counsel specializing in healthcare contracts",
                "negotiator_type": "External",
                "organization": "Healthcare Legal Partners",
                "email": "jane.smith@healthlegal.com",
                "phone": "+1-555-987-6543",
                "bar_admission": "CA State Bar #123456",
                "specialization_areas": ["Healthcare Law", "Contract Negotiation", "Compliance"],
                "contracts_negotiated": 150,
                "success_rate": 0.92
            }
        }


# Request/Response Models for API endpoints

class ContractTypeCreate(BaseModel):
    """Model for creating a new contract type"""
    code: StrictStr = Field(..., min_length=1, max_length=50)
    name: StrictStr = Field(..., min_length=1, max_length=200)
    description: Optional[StrictStr] = Field(None, max_length=1000)
    category: ContractTypeCategory
    is_evergreen_allowed: bool = Field(default=True)
    requires_renewal_notice: bool = Field(default=True)
    default_notice_days: Optional[int] = Field(None, ge=0, le=365)
    regulatory_requirements: Optional[StrictStr] = None
    typical_duration_months: Optional[int] = Field(None, ge=1, le=120)
    sort_order: int = Field(default=0)


class ContractTypeUpdate(BaseModel):
    """Model for updating an existing contract type"""
    code: Optional[StrictStr] = Field(None, min_length=1, max_length=50)
    name: Optional[StrictStr] = Field(None, min_length=1, max_length=200)
    description: Optional[StrictStr] = Field(None, max_length=1000)
    category: Optional[ContractTypeCategory] = None
    is_evergreen_allowed: Optional[bool] = None
    requires_renewal_notice: Optional[bool] = None
    default_notice_days: Optional[int] = Field(None, ge=0, le=365)
    regulatory_requirements: Optional[StrictStr] = None
    typical_duration_months: Optional[int] = Field(None, ge=1, le=120)
    status: Optional[BaseStatus] = None
    sort_order: Optional[int] = None


class ContractSiteCreate(BaseModel):
    """Model for creating a new contract site"""
    code: StrictStr = Field(..., min_length=1, max_length=50)
    name: StrictStr = Field(..., min_length=1, max_length=200)
    description: Optional[StrictStr] = Field(None, max_length=1000)
    category: SiteCategory
    facility_id: Optional[StrictStr] = None
    address_line1: Optional[StrictStr] = Field(None, max_length=200)
    address_line2: Optional[StrictStr] = Field(None, max_length=200)
    city: Optional[StrictStr] = Field(None, max_length=100)
    state: Optional[StrictStr] = Field(None, min_length=2, max_length=50)
    postal_code: Optional[StrictStr] = Field(None, max_length=20)
    country: Optional[StrictStr] = Field(None, max_length=100)
    license_number: Optional[StrictStr] = None
    bed_count: Optional[int] = Field(None, ge=0)
    is_trauma_center: bool = Field(default=False)
    specialty_services: List[StrictStr] = Field(default_factory=list)
    sort_order: int = Field(default=0)


class ContractSiteUpdate(BaseModel):
    """Model for updating an existing contract site"""
    code: Optional[StrictStr] = Field(None, min_length=1, max_length=50)
    name: Optional[StrictStr] = Field(None, min_length=1, max_length=200)
    description: Optional[StrictStr] = Field(None, max_length=1000)
    category: Optional[SiteCategory] = None
    facility_id: Optional[StrictStr] = None
    address_line1: Optional[StrictStr] = Field(None, max_length=200)
    address_line2: Optional[StrictStr] = Field(None, max_length=200)
    city: Optional[StrictStr] = Field(None, max_length=100)
    state: Optional[StrictStr] = Field(None, min_length=2, max_length=50)
    postal_code: Optional[StrictStr] = Field(None, max_length=20)
    country: Optional[StrictStr] = Field(None, max_length=100)
    license_number: Optional[StrictStr] = None
    bed_count: Optional[int] = Field(None, ge=0)
    is_trauma_center: Optional[bool] = None
    specialty_services: Optional[List[StrictStr]] = None
    status: Optional[BaseStatus] = None
    sort_order: Optional[int] = None


class ContractSpecialistCreate(BaseModel):
    """Model for creating a new contract specialist"""
    code: StrictStr = Field(..., min_length=1, max_length=50)
    name: StrictStr = Field(..., min_length=1, max_length=200)
    description: Optional[StrictStr] = Field(None, max_length=1000)
    role: SpecialistRole
    email: Optional[StrictStr] = None
    phone: Optional[StrictStr] = None
    department: Optional[StrictStr] = Field(None, max_length=100)
    supervisor_id: Optional[PyObjectId] = None
    employee_id: Optional[StrictStr] = None
    title: Optional[StrictStr] = Field(None, max_length=100)
    certifications: List[StrictStr] = Field(default_factory=list)
    specialties: List[StrictStr] = Field(default_factory=list)
    max_contracts: Optional[int] = Field(None, ge=1)
    sort_order: int = Field(default=0)


class ContractSpecialistUpdate(BaseModel):
    """Model for updating an existing contract specialist"""
    code: Optional[StrictStr] = Field(None, min_length=1, max_length=50)
    name: Optional[StrictStr] = Field(None, min_length=1, max_length=200)
    description: Optional[StrictStr] = Field(None, max_length=1000)
    role: Optional[SpecialistRole] = None
    email: Optional[StrictStr] = None
    phone: Optional[StrictStr] = None
    department: Optional[StrictStr] = Field(None, max_length=100)
    supervisor_id: Optional[PyObjectId] = None
    employee_id: Optional[StrictStr] = None
    title: Optional[StrictStr] = Field(None, max_length=100)
    certifications: Optional[List[StrictStr]] = None
    specialties: Optional[List[StrictStr]] = None
    max_contracts: Optional[int] = Field(None, ge=1)
    current_workload: Optional[int] = Field(None, ge=0)
    availability_status: Optional[BaseStatus] = None
    status: Optional[BaseStatus] = None
    sort_order: Optional[int] = None


class NegotiatorCreate(BaseModel):
    """Model for creating a new negotiator"""
    code: StrictStr = Field(..., min_length=1, max_length=50)
    name: StrictStr = Field(..., min_length=1, max_length=200)
    description: Optional[StrictStr] = Field(None, max_length=1000)
    negotiator_type: StrictStr
    organization: Optional[StrictStr] = None
    email: Optional[StrictStr] = None
    phone: Optional[StrictStr] = None
    bar_admission: Optional[StrictStr] = None
    certifications: List[StrictStr] = Field(default_factory=list)
    specialization_areas: List[StrictStr] = Field(default_factory=list)
    sort_order: int = Field(default=0)


class NegotiatorUpdate(BaseModel):
    """Model for updating an existing negotiator"""
    code: Optional[StrictStr] = Field(None, min_length=1, max_length=50)
    name: Optional[StrictStr] = Field(None, min_length=1, max_length=200)
    description: Optional[StrictStr] = Field(None, max_length=1000)
    negotiator_type: Optional[StrictStr] = None
    organization: Optional[StrictStr] = None
    email: Optional[StrictStr] = None
    phone: Optional[StrictStr] = None
    bar_admission: Optional[StrictStr] = None
    certifications: Optional[List[StrictStr]] = None
    specialization_areas: Optional[List[StrictStr]] = None
    contracts_negotiated: Optional[int] = Field(None, ge=0)
    success_rate: Optional[float] = Field(None, ge=0.0, le=1.0)
    average_negotiation_days: Optional[int] = Field(None, ge=0)
    status: Optional[BaseStatus] = None
    sort_order: Optional[int] = None


# Response Models
class MasterDataResponse(BaseModel):
    """Base response model for master data"""
    id: str
    code: str
    name: str
    description: Optional[str]
    status: BaseStatus
    sort_order: int
    created_by: Optional[str]
    created_at: datetime
    updated_by: Optional[str]
    updated_at: datetime

    class Config:
        json_encoders = {ObjectId: str}


class ContractTypeResponse(MasterDataResponse):
    """Response model for contract types"""
    category: ContractTypeCategory
    is_evergreen_allowed: bool
    requires_renewal_notice: bool
    default_notice_days: Optional[int]
    regulatory_requirements: Optional[str]
    typical_duration_months: Optional[int]


class ContractSiteResponse(MasterDataResponse):
    """Response model for contract sites"""
    category: SiteCategory
    facility_id: Optional[str]
    address_line1: Optional[str]
    address_line2: Optional[str]
    city: Optional[str]
    state: Optional[str]
    postal_code: Optional[str]
    country: Optional[str]
    license_number: Optional[str]
    bed_count: Optional[int]
    is_trauma_center: bool
    specialty_services: List[str]


class ContractSpecialistResponse(MasterDataResponse):
    """Response model for contract specialists"""
    role: SpecialistRole
    email: Optional[str]
    phone: Optional[str]
    department: Optional[str]
    supervisor_id: Optional[str]
    employee_id: Optional[str]
    title: Optional[str]
    certifications: List[str]
    specialties: List[str]
    max_contracts: Optional[int]
    current_workload: int
    availability_status: BaseStatus


class NegotiatorResponse(MasterDataResponse):
    """Response model for negotiators"""
    negotiator_type: str
    organization: Optional[str]
    email: Optional[str]
    phone: Optional[str]
    bar_admission: Optional[str]
    certifications: List[str]
    specialization_areas: List[str]
    contracts_negotiated: int
    success_rate: Optional[float]
    average_negotiation_days: Optional[int]
