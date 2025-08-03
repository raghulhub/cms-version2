# Models module

# Legacy contract models
from .contract import Contract, ContractCreate, ContractUpdate

# Healthcare contract models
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

# Master data models
from .master_data import (
    # Base classes
    BaseMasterData,
    BaseStatus,
    
    # Contract Types
    ContractType,
    ContractTypeCreate,
    ContractTypeUpdate,
    ContractTypeResponse,
    ContractTypeCategory,
    
    # Contract Sites
    ContractSite,
    ContractSiteCreate,
    ContractSiteUpdate,
    ContractSiteResponse,
    SiteCategory,
    
    # Contract Specialists
    ContractSpecialist,
    ContractSpecialistCreate,
    ContractSpecialistUpdate,
    ContractSpecialistResponse,
    SpecialistRole,
    
    # Negotiators
    Negotiator,
    NegotiatorCreate,
    NegotiatorUpdate,
    NegotiatorResponse,
    
    # Common response
    MasterDataResponse
)

__all__ = [
    # Legacy contracts
    "Contract",
    "ContractCreate", 
    "ContractUpdate",
    
    # Healthcare contracts
    "HealthcareContract",
    "HealthcareContractCreate",
    "HealthcareContractUpdate", 
    "HealthcareContractResponse",
    "ContractStatus",
    "FileType",
    "ContractFile",
    "AuditLogEntry",
    
    # Master data base
    "BaseMasterData",
    "BaseStatus",
    "MasterDataResponse",
    
    # Contract types
    "ContractType",
    "ContractTypeCreate",
    "ContractTypeUpdate",
    "ContractTypeResponse",
    "ContractTypeCategory",
    
    # Contract sites
    "ContractSite",
    "ContractSiteCreate",
    "ContractSiteUpdate",
    "ContractSiteResponse",
    "SiteCategory",
    
    # Contract specialists
    "ContractSpecialist",
    "ContractSpecialistCreate",
    "ContractSpecialistUpdate",
    "ContractSpecialistResponse",
    "SpecialistRole",
    
    # Negotiators
    "Negotiator",
    "NegotiatorCreate",
    "NegotiatorUpdate",
    "NegotiatorResponse"
]
