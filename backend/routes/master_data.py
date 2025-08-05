"""
Master Data API Routes
FastAPI routes for managing contract master data entities
Provides CRUD operations for contract types, sites, specialists, and negotiators
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from typing import List, Optional
import logging

from models.master_data import (
    # Contract Types
    ContractType, ContractTypeCreate, ContractTypeUpdate, ContractTypeResponse,
    # Contract Sites
    ContractSite, ContractSiteCreate, ContractSiteUpdate, ContractSiteResponse,
    # Contract Specialists
    ContractSpecialist, ContractSpecialistCreate, ContractSpecialistUpdate, ContractSpecialistResponse,
    # Negotiators
    Negotiator, NegotiatorCreate, NegotiatorUpdate, NegotiatorResponse,
    # Base
    BaseStatus
)
from database.master_data_collection import MasterDataManager
from database.mongodb import get_database

logger = logging.getLogger(__name__)
router = APIRouter()


# Dependency to get master data manager
async def get_master_data_manager():
    """Get master data manager instance"""
    db = get_database()
    return MasterDataManager(db)


# Helper function to get current user (placeholder for actual auth)
async def get_current_user():
    """Get current user ID - placeholder for actual authentication"""
    # TODO: Implement actual user authentication
    return None  # Return None for system operations until authentication is implemented


# Contract Types Routes
@router.get("/contract-types", response_model=List[ContractTypeResponse])
async def get_contract_types(
    status: Optional[BaseStatus] = Query(None, description="Filter by status"),
    category: Optional[str] = Query(None, description="Filter by category"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Maximum number of records to return"),
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Get all contract types with optional filtering"""
    try:
        if category:
            docs = await manager.contract_types.get_by_category(category, status or BaseStatus.ACTIVE)
        else:
            docs = await manager.contract_types.get_all(status=status, skip=skip, limit=limit)
        
        # Convert to response models
        return [ContractTypeResponse(**{**doc, "id": str(doc["_id"])}) for doc in docs]
        
    except Exception as e:
        logger.error(f"Error retrieving contract types: {e}")
        raise HTTPException(status_code=500, detail=f"Error retrieving contract types: {str(e)}")


@router.get("/contract-types/{type_id}", response_model=ContractTypeResponse)
async def get_contract_type(
    type_id: str,
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Get a specific contract type by ID"""
    try:
        doc = await manager.contract_types.get_by_id(type_id)
        if not doc:
            raise HTTPException(status_code=404, detail="Contract type not found")
        
        return ContractTypeResponse(**{**doc, "id": str(doc["_id"])})
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error retrieving contract type {type_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Error retrieving contract type: {str(e)}")


@router.post("/contract-types", response_model=ContractTypeResponse)
async def create_contract_type(
    contract_type_data: ContractTypeCreate,
    manager: MasterDataManager = Depends(get_master_data_manager),
    current_user: str = Depends(get_current_user)
):
    """Create a new contract type"""
    try:
        # Check if code already exists
        existing = await manager.contract_types.get_by_code(contract_type_data.code)
        if existing:
            raise HTTPException(status_code=400, detail=f"Contract type with code '{contract_type_data.code}' already exists")
        
        doc = await manager.contract_types.create(
            contract_type_data.model_dump(exclude_none=True),
            user_id=current_user
        )
        
        return ContractTypeResponse(**{**doc, "id": str(doc["_id"])})
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating contract type: {e}")
        raise HTTPException(status_code=500, detail=f"Error creating contract type: {str(e)}")


@router.put("/contract-types/{type_id}", response_model=ContractTypeResponse)
async def update_contract_type(
    type_id: str,
    contract_type_data: ContractTypeUpdate,
    manager: MasterDataManager = Depends(get_master_data_manager),
    current_user: str = Depends(get_current_user)
):
    """Update an existing contract type"""
    try:
        # Check if record exists
        existing = await manager.contract_types.get_by_id(type_id)
        if not existing:
            raise HTTPException(status_code=404, detail="Contract type not found")
        
        # Check if code conflicts with another record
        if contract_type_data.code and contract_type_data.code != existing.get("code"):
            code_conflict = await manager.contract_types.get_by_code(contract_type_data.code)
            if code_conflict and str(code_conflict["_id"]) != type_id:
                raise HTTPException(status_code=400, detail=f"Contract type with code '{contract_type_data.code}' already exists")
        
        doc = await manager.contract_types.update(
            type_id,
            contract_type_data.model_dump(exclude_none=True),
            user_id=current_user
        )
        
        if not doc:
            raise HTTPException(status_code=404, detail="Contract type not found")
        
        return ContractTypeResponse(**{**doc, "id": str(doc["_id"])})
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating contract type {type_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Error updating contract type: {str(e)}")


@router.delete("/contract-types/{type_id}")
async def delete_contract_type(
    type_id: str,
    hard_delete: bool = Query(False, description="Permanently delete the record"),
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Delete a contract type (soft delete by default)"""
    try:
        if hard_delete:
            success = await manager.contract_types.hard_delete(type_id)
        else:
            success = await manager.contract_types.delete(type_id)
        
        if not success:
            raise HTTPException(status_code=404, detail="Contract type not found")
        
        return {"message": f"Contract type {'permanently deleted' if hard_delete else 'archived'} successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting contract type {type_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Error deleting contract type: {str(e)}")


# Contract Sites Routes
@router.get("/contract-sites", response_model=List[ContractSiteResponse])
async def get_contract_sites(
    status: Optional[BaseStatus] = Query(None, description="Filter by status"),
    category: Optional[str] = Query(None, description="Filter by category"),
    city: Optional[str] = Query(None, description="Filter by city"),
    state: Optional[str] = Query(None, description="Filter by state"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Maximum number of records to return"),
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Get all contract sites with optional filtering"""
    try:
        if city or state:
            docs = await manager.contract_sites.get_by_location(city=city, state=state)
        elif category:
            docs = await manager.contract_sites.get_by_category(category, status or BaseStatus.ACTIVE)
        else:
            docs = await manager.contract_sites.get_all(status=status, skip=skip, limit=limit)
        
        return [ContractSiteResponse(**{**doc, "id": str(doc["_id"])}) for doc in docs]
        
    except Exception as e:
        logger.error(f"Error retrieving contract sites: {e}")
        raise HTTPException(status_code=500, detail=f"Error retrieving contract sites: {str(e)}")


@router.get("/contract-sites/{site_id}", response_model=ContractSiteResponse)
async def get_contract_site(
    site_id: str,
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Get a specific contract site by ID"""
    try:
        doc = await manager.contract_sites.get_by_id(site_id)
        if not doc:
            raise HTTPException(status_code=404, detail="Contract site not found")
        
        return ContractSiteResponse(**{**doc, "id": str(doc["_id"])})
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error retrieving contract site {site_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Error retrieving contract site: {str(e)}")


@router.post("/contract-sites", response_model=ContractSiteResponse)
async def create_contract_site(
    site_data: ContractSiteCreate,
    manager: MasterDataManager = Depends(get_master_data_manager),
    current_user: str = Depends(get_current_user)
):
    """Create a new contract site"""
    try:
        # Check if code already exists
        existing = await manager.contract_sites.get_by_code(site_data.code)
        if existing:
            raise HTTPException(status_code=400, detail=f"Contract site with code '{site_data.code}' already exists")
        
        doc = await manager.contract_sites.create(
            site_data.model_dump(exclude_none=True),
            user_id=current_user
        )
        
        return ContractSiteResponse(**{**doc, "id": str(doc["_id"])})
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating contract site: {e}")
        raise HTTPException(status_code=500, detail=f"Error creating contract site: {str(e)}")


@router.put("/contract-sites/{site_id}", response_model=ContractSiteResponse)
async def update_contract_site(
    site_id: str,
    site_data: ContractSiteUpdate,
    manager: MasterDataManager = Depends(get_master_data_manager),
    current_user: str = Depends(get_current_user)
):
    """Update an existing contract site"""
    try:
        # Check if record exists
        existing = await manager.contract_sites.get_by_id(site_id)
        if not existing:
            raise HTTPException(status_code=404, detail="Contract site not found")
        
        # Check if code conflicts with another record
        if site_data.code and site_data.code != existing.get("code"):
            code_conflict = await manager.contract_sites.get_by_code(site_data.code)
            if code_conflict and str(code_conflict["_id"]) != site_id:
                raise HTTPException(status_code=400, detail=f"Contract site with code '{site_data.code}' already exists")
        
        doc = await manager.contract_sites.update(
            site_id,
            site_data.model_dump(exclude_none=True),
            user_id=current_user
        )
        
        if not doc:
            raise HTTPException(status_code=404, detail="Contract site not found")
        
        return ContractSiteResponse(**{**doc, "id": str(doc["_id"])})
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating contract site {site_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Error updating contract site: {str(e)}")


@router.delete("/contract-sites/{site_id}")
async def delete_contract_site(
    site_id: str,
    hard_delete: bool = Query(False, description="Permanently delete the record"),
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Delete a contract site (soft delete by default)"""
    try:
        if hard_delete:
            success = await manager.contract_sites.hard_delete(site_id)
        else:
            success = await manager.contract_sites.delete(site_id)
        
        if not success:
            raise HTTPException(status_code=404, detail="Contract site not found")
        
        return {"message": f"Contract site {'permanently deleted' if hard_delete else 'archived'} successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting contract site {site_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Error deleting contract site: {str(e)}")


# Contract Specialists Routes
@router.get("/contract-specialists", response_model=List[ContractSpecialistResponse])
async def get_contract_specialists(
    status: Optional[BaseStatus] = Query(None, description="Filter by status"),
    role: Optional[str] = Query(None, description="Filter by role"),
    department: Optional[str] = Query(None, description="Filter by department"),
    available_only: bool = Query(False, description="Show only available specialists"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Maximum number of records to return"),
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Get all contract specialists with optional filtering"""
    try:
        if available_only:
            docs = await manager.contract_specialists.get_available_specialists()
        elif role:
            docs = await manager.contract_specialists.get_by_role(role, status or BaseStatus.ACTIVE)
        else:
            docs = await manager.contract_specialists.get_all(status=status, skip=skip, limit=limit)
        
        # Additional filtering by department if specified
        if department and docs:
            docs = [doc for doc in docs if doc.get("department", "").lower() == department.lower()]
        
        return [ContractSpecialistResponse(**{**doc, "id": str(doc["_id"])}) for doc in docs]
        
    except Exception as e:
        logger.error(f"Error retrieving contract specialists: {e}")
        raise HTTPException(status_code=500, detail=f"Error retrieving contract specialists: {str(e)}")


@router.get("/contract-specialists/{specialist_id}", response_model=ContractSpecialistResponse)
async def get_contract_specialist(
    specialist_id: str,
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Get a specific contract specialist by ID"""
    try:
        doc = await manager.contract_specialists.get_by_id(specialist_id)
        if not doc:
            raise HTTPException(status_code=404, detail="Contract specialist not found")
        
        return ContractSpecialistResponse(**{**doc, "id": str(doc["_id"])})
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error retrieving contract specialist {specialist_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Error retrieving contract specialist: {str(e)}")


@router.post("/contract-specialists", response_model=ContractSpecialistResponse)
async def create_contract_specialist(
    specialist_data: ContractSpecialistCreate,
    manager: MasterDataManager = Depends(get_master_data_manager),
    current_user: str = Depends(get_current_user)
):
    """Create a new contract specialist"""
    try:
        # Check if code already exists
        existing = await manager.contract_specialists.get_by_code(specialist_data.code)
        if existing:
            raise HTTPException(status_code=400, detail=f"Contract specialist with code '{specialist_data.code}' already exists")
        
        doc = await manager.contract_specialists.create(
            specialist_data.model_dump(exclude_none=True),
            user_id=current_user
        )
        
        return ContractSpecialistResponse(**{**doc, "id": str(doc["_id"])})
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating contract specialist: {e}")
        raise HTTPException(status_code=500, detail=f"Error creating contract specialist: {str(e)}")


@router.put("/contract-specialists/{specialist_id}", response_model=ContractSpecialistResponse)
async def update_contract_specialist(
    specialist_id: str,
    specialist_data: ContractSpecialistUpdate,
    manager: MasterDataManager = Depends(get_master_data_manager),
    current_user: str = Depends(get_current_user)
):
    """Update an existing contract specialist"""
    try:
        # Check if record exists
        existing = await manager.contract_specialists.get_by_id(specialist_id)
        if not existing:
            raise HTTPException(status_code=404, detail="Contract specialist not found")
        
        # Check if code conflicts with another record
        if specialist_data.code and specialist_data.code != existing.get("code"):
            code_conflict = await manager.contract_specialists.get_by_code(specialist_data.code)
            if code_conflict and str(code_conflict["_id"]) != specialist_id:
                raise HTTPException(status_code=400, detail=f"Contract specialist with code '{specialist_data.code}' already exists")
        
        doc = await manager.contract_specialists.update(
            specialist_id,
            specialist_data.model_dump(exclude_none=True),
            user_id=current_user
        )
        
        if not doc:
            raise HTTPException(status_code=404, detail="Contract specialist not found")
        
        return ContractSpecialistResponse(**{**doc, "id": str(doc["_id"])})
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating contract specialist {specialist_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Error updating contract specialist: {str(e)}")


@router.delete("/contract-specialists/{specialist_id}")
async def delete_contract_specialist(
    specialist_id: str,
    hard_delete: bool = Query(False, description="Permanently delete the record"),
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Delete a contract specialist (soft delete by default)"""
    try:
        if hard_delete:
            success = await manager.contract_specialists.hard_delete(specialist_id)
        else:
            success = await manager.contract_specialists.delete(specialist_id)
        
        if not success:
            raise HTTPException(status_code=404, detail="Contract specialist not found")
        
        return {"message": f"Contract specialist {'permanently deleted' if hard_delete else 'archived'} successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting contract specialist {specialist_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Error deleting contract specialist: {str(e)}")


# Negotiators Routes
@router.get("/negotiators", response_model=List[NegotiatorResponse])
async def get_negotiators(
    status: Optional[BaseStatus] = Query(None, description="Filter by status"),
    negotiator_type: Optional[str] = Query(None, description="Filter by negotiator type"),
    top_performers: bool = Query(False, description="Show top performers only"),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Maximum number of records to return"),
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Get all negotiators with optional filtering"""
    try:
        if top_performers:
            docs = await manager.negotiators.get_top_performers(limit=limit)
        elif negotiator_type:
            docs = await manager.negotiators.get_by_type(negotiator_type, status or BaseStatus.ACTIVE)
        else:
            docs = await manager.negotiators.get_all(status=status, skip=skip, limit=limit)
        
        return [NegotiatorResponse(**{**doc, "id": str(doc["_id"])}) for doc in docs]
        
    except Exception as e:
        logger.error(f"Error retrieving negotiators: {e}")
        raise HTTPException(status_code=500, detail=f"Error retrieving negotiators: {str(e)}")


@router.get("/negotiators/{negotiator_id}", response_model=NegotiatorResponse)
async def get_negotiator(
    negotiator_id: str,
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Get a specific negotiator by ID"""
    try:
        doc = await manager.negotiators.get_by_id(negotiator_id)
        if not doc:
            raise HTTPException(status_code=404, detail="Negotiator not found")
        
        return NegotiatorResponse(**{**doc, "id": str(doc["_id"])})
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error retrieving negotiator {negotiator_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Error retrieving negotiator: {str(e)}")


@router.post("/negotiators", response_model=NegotiatorResponse)
async def create_negotiator(
    negotiator_data: NegotiatorCreate,
    manager: MasterDataManager = Depends(get_master_data_manager),
    current_user: str = Depends(get_current_user)
):
    """Create a new negotiator"""
    try:
        # Check if code already exists
        existing = await manager.negotiators.get_by_code(negotiator_data.code)
        if existing:
            raise HTTPException(status_code=400, detail=f"Negotiator with code '{negotiator_data.code}' already exists")
        
        doc = await manager.negotiators.create(
            negotiator_data.model_dump(exclude_none=True),
            user_id=current_user
        )
        
        return NegotiatorResponse(**{**doc, "id": str(doc["_id"])})
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error creating negotiator: {e}")
        raise HTTPException(status_code=500, detail=f"Error creating negotiator: {str(e)}")


@router.put("/negotiators/{negotiator_id}", response_model=NegotiatorResponse)
async def update_negotiator(
    negotiator_id: str,
    negotiator_data: NegotiatorUpdate,
    manager: MasterDataManager = Depends(get_master_data_manager),
    current_user: str = Depends(get_current_user)
):
    """Update an existing negotiator"""
    try:
        # Check if record exists
        existing = await manager.negotiators.get_by_id(negotiator_id)
        if not existing:
            raise HTTPException(status_code=404, detail="Negotiator not found")
        
        # Check if code conflicts with another record
        if negotiator_data.code and negotiator_data.code != existing.get("code"):
            code_conflict = await manager.negotiators.get_by_code(negotiator_data.code)
            if code_conflict and str(code_conflict["_id"]) != negotiator_id:
                raise HTTPException(status_code=400, detail=f"Negotiator with code '{negotiator_data.code}' already exists")
        
        doc = await manager.negotiators.update(
            negotiator_id,
            negotiator_data.model_dump(exclude_none=True),
            user_id=current_user
        )
        
        if not doc:
            raise HTTPException(status_code=404, detail="Negotiator not found")
        
        return NegotiatorResponse(**{**doc, "id": str(doc["_id"])})
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating negotiator {negotiator_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Error updating negotiator: {str(e)}")


@router.delete("/negotiators/{negotiator_id}")
async def delete_negotiator(
    negotiator_id: str,
    hard_delete: bool = Query(False, description="Permanently delete the record"),
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Delete a negotiator (soft delete by default)"""
    try:
        if hard_delete:
            success = await manager.negotiators.hard_delete(negotiator_id)
        else:
            success = await manager.negotiators.delete(negotiator_id)
        
        if not success:
            raise HTTPException(status_code=404, detail="Negotiator not found")
        
        return {"message": f"Negotiator {'permanently deleted' if hard_delete else 'archived'} successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting negotiator {negotiator_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Error deleting negotiator: {str(e)}")


# Utility Routes
@router.get("/master-data/all")
async def get_all_master_data(
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Get all master data for dropdown population"""
    try:
        data = await manager.get_all_master_data()
        
        # Convert ObjectIds to strings for JSON serialization
        for category, records in data.items():
            for record in records:
                record["id"] = str(record["_id"])
                del record["_id"]
        
        return data
        
    except Exception as e:
        logger.error(f"Error retrieving all master data: {e}")
        raise HTTPException(status_code=500, detail=f"Error retrieving master data: {str(e)}")


@router.post("/master-data/search")
async def search_master_data(
    query: str = Query(..., min_length=1, description="Search query"),
    categories: List[str] = Query(default=["contract_types", "contract_sites", "contract_specialists", "negotiators"], 
                                 description="Categories to search in"),
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Search across all master data categories"""
    try:
        results = {}
        
        if "contract_types" in categories:
            results["contract_types"] = await manager.contract_types.search(query, BaseStatus.ACTIVE)
        
        if "contract_sites" in categories:
            results["contract_sites"] = await manager.contract_sites.search(query, BaseStatus.ACTIVE)
        
        if "contract_specialists" in categories:
            results["contract_specialists"] = await manager.contract_specialists.search(query, BaseStatus.ACTIVE)
        
        if "negotiators" in categories:
            results["negotiators"] = await manager.negotiators.search(query, BaseStatus.ACTIVE)
        
        # Convert ObjectIds to strings
        for category, records in results.items():
            for record in records:
                record["id"] = str(record["_id"])
                del record["_id"]
        
        return results
        
    except Exception as e:
        logger.error(f"Error searching master data: {e}")
        raise HTTPException(status_code=500, detail=f"Error searching master data: {str(e)}")


# Statistics Routes
@router.get("/master-data/statistics")
async def get_master_data_statistics(
    manager: MasterDataManager = Depends(get_master_data_manager)
):
    """Get statistics for all master data categories"""
    try:
        stats = {}
        
        # Contract Types
        stats["contract_types"] = {
            "total": await manager.contract_types.count(),
            "active": await manager.contract_types.count(BaseStatus.ACTIVE),
            "inactive": await manager.contract_types.count(BaseStatus.INACTIVE),
            "archived": await manager.contract_types.count(BaseStatus.ARCHIVED)
        }
        
        # Contract Sites
        stats["contract_sites"] = {
            "total": await manager.contract_sites.count(),
            "active": await manager.contract_sites.count(BaseStatus.ACTIVE),
            "inactive": await manager.contract_sites.count(BaseStatus.INACTIVE),
            "archived": await manager.contract_sites.count(BaseStatus.ARCHIVED)
        }
        
        # Contract Specialists
        stats["contract_specialists"] = {
            "total": await manager.contract_specialists.count(),
            "active": await manager.contract_specialists.count(BaseStatus.ACTIVE),
            "inactive": await manager.contract_specialists.count(BaseStatus.INACTIVE),
            "archived": await manager.contract_specialists.count(BaseStatus.ARCHIVED)
        }
        
        # Negotiators
        stats["negotiators"] = {
            "total": await manager.negotiators.count(),
            "active": await manager.negotiators.count(BaseStatus.ACTIVE),
            "inactive": await manager.negotiators.count(BaseStatus.INACTIVE),
            "archived": await manager.negotiators.count(BaseStatus.ARCHIVED)
        }
        
        return stats
        
    except Exception as e:
        logger.error(f"Error retrieving master data statistics: {e}")
        raise HTTPException(status_code=500, detail=f"Error retrieving statistics: {str(e)}")
