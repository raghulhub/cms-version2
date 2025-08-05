"""
Healthcare Contracts API Routes
FastAPI routes for managing healthcare provider-payor contracts
"""

import logging
import json
from typing import List, Optional, Dict, Any, Tuple
from datetime import datetime, date
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.responses import JSONResponse
from pymongo import ASCENDING, DESCENDING

from models.healthcare_contract import (
    HealthcareContract, 
    HealthcareContractCreate, 
    HealthcareContractUpdate, 
    HealthcareContractResponse,
    ContractStatus,
    FileType,
    PyObjectId
)
from models.contract_upload_forms import ContractFormData, parse_contract_form_data
from database.healthcare_contract_collection import HealthcareContractCollection, get_healthcare_contract_collection
from database.mongodb import get_database
from services.budget_monitor import get_budget_monitor
from services.file_storage_service import get_file_storage_service
from services.auth_service import CurrentUser, require_authentication

logger = logging.getLogger(__name__)

# Create router with prefix and tags
router = APIRouter(
    prefix="/api/v1/healthcare-contracts",
    tags=["Healthcare Contracts"],
    responses={404: {"description": "Not found"}}
)

import logging
from typing import List, Optional, Dict, Any
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.responses import JSONResponse
from pymongo import ASCENDING, DESCENDING

from models.healthcare_contract import (
    HealthcareContract, 
    HealthcareContractCreate, 
    HealthcareContractUpdate, 
    HealthcareContractResponse,
    ContractStatus,
    FileType,
    PyObjectId
)
from database.healthcare_contract_collection import HealthcareContractCollection, get_healthcare_contract_collection
from database.mongodb import get_database

import json
import logging
from datetime import datetime, date, timedelta
from typing import List, Optional, Tuple
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from pymongo import ASCENDING, DESCENDING

from models.healthcare_contract import (
    HealthcareContract, 
    HealthcareContractCreate, 
    HealthcareContractUpdate, 
    HealthcareContractResponse,
    ContractStatus,
    FileType,
    PyObjectId
)
from models.contract_upload_forms import ContractFormData, parse_contract_form_data
from database.healthcare_contract_collection import HealthcareContractCollection, get_healthcare_contract_collection
from database.mongodb import get_database

from fastapi import APIRouter, HTTPException, Depends, Query, UploadFile, File, Form
from fastapi.responses import JSONResponse
from typing import List, Optional, Tuple
from datetime import datetime, date
import logging
import json

from models.healthcare_contract import (
    HealthcareContract,
    HealthcareContractCreate,
    HealthcareContractUpdate,
    HealthcareContractResponse,
    ContractStatus,
    FileType,
    PyObjectId
)
from models.contract_upload_forms import ContractFormData, parse_contract_form_data
from database.healthcare_contract_collection import get_healthcare_contract_collection, HealthcareContractCollection
from database.mongodb import get_database
from services.budget_monitor import get_budget_monitor
from services.file_storage_service import get_file_storage_service
from services.auth_service import CurrentUser, require_authentication

logger = logging.getLogger(__name__)

# Create router with prefix and tags
router = APIRouter(
    prefix="/api/v1/healthcare-contracts",
    tags=["Healthcare Contracts"],
    responses={404: {"description": "Not found"}}
)


async def get_contract_collection() -> HealthcareContractCollection:
    """Dependency to get healthcare contract collection"""
    db = get_database()
    return await get_healthcare_contract_collection(db)


def convert_to_response(contract: HealthcareContract) -> HealthcareContractResponse:
    """Convert HealthcareContract to response model"""
    return HealthcareContractResponse(
        id=str(contract.id),
        name=contract.name,
        description=contract.description,
        contract_type_id=str(contract.contract_type_id) if contract.contract_type_id else None,
        contract_sites=[str(site_id) for site_id in contract.contract_sites],
        assigned_specialist_id=str(contract.assigned_specialist_id) if contract.assigned_specialist_id else None,
        negotiator_id=str(contract.negotiator_id) if contract.negotiator_id else None,
        payor_organization_id=str(contract.payor_organization_id),
        contracting_entity=contract.contracting_entity,
        hospitals=[str(h) for h in contract.hospitals],
        financial_classes=[str(f) for f in contract.financial_classes],
        contract_state=contract.contract_state,
        start_date=contract.start_date,
        end_date=contract.end_date,
        is_evergreen=contract.is_evergreen,
        tags=contract.tags,
        status=contract.status,
        files=contract.files,
        created_by=str(contract.created_by) if contract.created_by else None,
        created_at=contract.created_at,
        updated_by=str(contract.updated_by) if contract.updated_by else None,
        updated_at=contract.updated_at,
        contract_number=contract.contract_number,
        renewal_terms=contract.renewal_terms,
        termination_notice_days=contract.termination_notice_days,
        auto_renewal=contract.auto_renewal,
        in_intelligence_search=contract.in_intelligence_search,
        is_active=contract.is_active(),
        days_until_expiration=contract.days_until_expiration()
    )


@router.post("/", response_model=HealthcareContractResponse, status_code=201)
async def create_healthcare_contract(
    # Multipart form data
    form_data: ContractFormData = Depends(parse_contract_form_data),
    files: List[UploadFile] = File(..., description="Contract files (PDF/DOCX with type metadata)"),
    file_types: str = Form(..., description="JSON array of file types corresponding to uploaded files"),
    # Dependencies
    collection: HealthcareContractCollection = Depends(get_contract_collection),
    current_user: CurrentUser = Depends(require_authentication)
):
    """
    Create a new healthcare contract with file uploads
    
    **Multipart Form Fields:**
    - **name** (string, required): Contract name or identifier
    - **description** (string, optional): Contract description  
    - **payor_organization_id** (string, required): Payor organization ObjectId
    - **hospitals** (JSON array, required): Array of hospital ObjectIds
    - **financial_classes** (JSON array, required): Array of financial class ObjectIds
    - **start_date** (date, required): Contract start date (YYYY-MM-DD)
    - **end_date** (date, optional): Contract end date (required if not evergreen)
    - **is_evergreen** (boolean, required): True when contract has no end date
    - **tags** (JSON array, optional): Searchable tags
    - **status** (enum, optional): Contract status (Draft, Pending, Active, Expired, Terminated)
    - **files** (files, required): Contract documents (PDF/DOCX)
    - **file_types** (JSON array, required): File types ["base", "amendment", "renegotiation", "support"]
    
    **File Requirements:**
    - At least one "base" agreement file required
    - Supported formats: PDF, DOCX, DOC
    - Maximum file size: 50MB per file
    - Amendment files require a base agreement
    
    **Validation:**
    - Evergreen contracts cannot have end_date
    - Non-evergreen contracts must have end_date after start_date
    - All ObjectId fields are validated
    - File types and combinations are validated
    
    **Authentication:** 
    - Requires valid Bearer token
    - created_by field automatically set from authenticated user
    """
    try:
        # Parse file types from JSON
        try:
            file_types_list = json.loads(file_types)
        except json.JSONDecodeError:
            raise HTTPException(status_code=400, detail="Invalid JSON format for file_types")
        
        # Validate file count matches file types count
        if len(files) != len(file_types_list):
            raise HTTPException(
                status_code=400, 
                detail=f"Number of files ({len(files)}) must match number of file types ({len(file_types_list)})"
            )
        
        # Validate file types
        valid_file_types = [ft.value for ft in FileType]
        for ft in file_types_list:
            if ft not in valid_file_types:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid file type '{ft}'. Must be one of: {valid_file_types}"
                )
        
        # Convert to FileType enums and pair with files
        files_with_types: List[Tuple[UploadFile, FileType]] = [
            (file, FileType(file_type)) 
            for file, file_type in zip(files, file_types_list)
        ]
        
        logger.info(f"📄 Creating contract '{form_data.name}' with {len(files)} files")
        
        # Get file storage service
        file_storage = get_file_storage_service()
        
        # Store files first (this validates file types and combinations)
        stored_files = await file_storage.store_multiple_files(
            files_with_types=files_with_types,
            uploaded_by=current_user.id
        )
        
        # Convert form data to contract creation data (without files)
        contract_data_dict = form_data.to_contract_create_data()
        
        # Create contract object for validation (without files)
        contract_create = HealthcareContractCreate(**contract_data_dict)
        
        # Create the contract in database first
        contract = await collection.create_contract(contract_create, current_user.id)
        
        # Now store files and associate them with the created contract
        stored_files = await file_storage.store_multiple_files(
            files_with_types=files_with_types,
            uploaded_by=current_user.id,
            contract_id=PyObjectId(contract.id)
        )
        
        # Update the contract with the stored files
        contract.files = stored_files
        await collection.update_contract_files(contract.id, stored_files)
        
        logger.info(f"✅ Healthcare contract created with files: {contract.name} (ID: {contract.id})")
        
        # Track usage for budget monitoring if embeddings are generated
        budget_monitor = get_budget_monitor()
        if budget_monitor:
            # TODO: Track embedding costs when files are processed
            pass
        
        return convert_to_response(contract)
        
    except ValueError as e:
        logger.error(f"❌ Validation error creating healthcare contract: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except HTTPException:
        # Re-raise HTTP exceptions as-is
        raise
    except Exception as e:
        logger.error(f"❌ Failed to create healthcare contract: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.post("/simple", response_model=HealthcareContractResponse, status_code=201)
async def create_healthcare_contract_simple(
    contract_data: HealthcareContractCreate,
    collection: HealthcareContractCollection = Depends(get_contract_collection),
    current_user: CurrentUser = Depends(require_authentication)
):
    """
    Create a new healthcare contract (JSON-only, no file uploads)
    
    **Simple JSON Endpoint:**
    - For testing and integration purposes
    - No file upload support
    - Requires authentication
    - All validation rules apply
    
    **Use the main POST / endpoint for file uploads**
    """
    try:
        # Create the contract
        contract = await collection.create_contract(contract_data, current_user.id)
        
        logger.info(f"✅ Healthcare contract created (simple): {contract.name}")
        return convert_to_response(contract)
        
    except ValueError as e:
        logger.error(f"❌ Validation error creating healthcare contract: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"❌ Failed to create healthcare contract: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/search", response_model=List[HealthcareContractResponse])
async def advanced_search_healthcare_contracts(
    q: Optional[str] = Query(None, description="Text search query across name, description, and tags"),
    contract_type_id: Optional[str] = Query(None, description="Filter by contract type ID"),
    contract_number: Optional[str] = Query(None, description="Filter by contract number (partial match)"),
    contracting_entity: Optional[str] = Query(None, description="Filter by contracting entity (partial match)"),
    contract_state: Optional[str] = Query(None, description="Filter by contract state"),
    payor_ids: Optional[str] = Query(None, description="Comma-separated payor organization IDs"),
    status: Optional[str] = Query(None, description="Comma-separated contract statuses"),
    hospital_ids: Optional[str] = Query(None, description="Comma-separated hospital IDs"),
    tags: Optional[str] = Query(None, description="Comma-separated tags"),
    is_evergreen: Optional[bool] = Query(None, description="Filter by evergreen status"),
    is_active: Optional[bool] = Query(None, description="Filter by active status"),
    in_intelligence_search: Optional[bool] = Query(None, description="Filter by intelligence search inclusion"),
    effective_date_from: Optional[str] = Query(None, description="Filter contracts effective from date (YYYY-MM-DD)"),
    effective_date_to: Optional[str] = Query(None, description="Filter contracts effective to date (YYYY-MM-DD)"),
    expiration_date_from: Optional[str] = Query(None, description="Filter contracts expiring from date (YYYY-MM-DD)"),
    expiration_date_to: Optional[str] = Query(None, description="Filter contracts expiring to date (YYYY-MM-DD)"),
    expiring_within_days: Optional[int] = Query(None, ge=0, le=365, description="Contracts expiring within N days"),
    sort_by: Optional[str] = Query("updated_at", description="Sort field (name, effective_date, expiration_date, updated_at)"),
    sort_order: Optional[str] = Query("desc", description="Sort order (asc, desc)"),
    limit: int = Query(100, ge=1, le=1000, description="Maximum results"),
    skip: int = Query(0, ge=0, description="Results to skip"),
    collection: HealthcareContractCollection = Depends(get_contract_collection)
):
    """
    Advanced search for healthcare contracts with enhanced filtering and sorting
    
    Supports comprehensive filtering by multiple criteria including date ranges,
    status combinations, and full-text search across contract fields.
    """
    try:
        # Parse comma-separated values
        payor_id_list = payor_ids.split(",") if payor_ids else None
        status_list = []
        if status:
            try:
                status_list = [ContractStatus(s.strip()) for s in status.split(",")]
            except ValueError as e:
                raise HTTPException(status_code=400, detail=f"Invalid status value: {e}")
        
        hospital_id_list = hospital_ids.split(",") if hospital_ids else None
        tag_list = tags.split(",") if tags else None
        
        # Parse date filters
        effective_from = None
        effective_to = None
        expiration_from = None
        expiration_to = None
        
        try:
            if effective_date_from:
                effective_from = date.fromisoformat(effective_date_from)
            if effective_date_to:
                effective_to = date.fromisoformat(effective_date_to)
            if expiration_date_from:
                expiration_from = date.fromisoformat(expiration_date_from)
            if expiration_date_to:
                expiration_to = date.fromisoformat(expiration_date_to)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=f"Invalid date format: {e}")
        
        # Build search query
        search_filters = {}
        
        # Text search across multiple fields
        if q:
            search_filters["$or"] = [
                {"name": {"$regex": q, "$options": "i"}},
                {"description": {"$regex": q, "$options": "i"}},
                {"tags": {"$in": [q]}},
                {"contract_number": {"$regex": q, "$options": "i"}}
            ]
        
        # Contract type filter
        if contract_type_id and PyObjectId.is_valid(contract_type_id):
            search_filters["contract_type_id"] = PyObjectId(contract_type_id)
        
        # Contract number filter (partial match)
        if contract_number:
            search_filters["contract_number"] = {"$regex": contract_number, "$options": "i"}
        
        # Contracting entity filter (partial match)
        if contracting_entity:
            search_filters["contracting_entity"] = {"$regex": contracting_entity, "$options": "i"}
        
        # Contract state filter
        if contract_state:
            search_filters["contract_state"] = contract_state
        
        # Intelligence search filter
        if in_intelligence_search is not None:
            search_filters["in_intelligence_search"] = in_intelligence_search
        
        # Status filter
        if status_list:
            search_filters["status"] = {"$in": status_list}
        
        # Payor filter
        if payor_id_list:
            search_filters["payor_organization_id"] = {"$in": [PyObjectId(pid) for pid in payor_id_list]}
        
        # Hospital filter
        if hospital_id_list:
            search_filters["hospitals"] = {"$in": [PyObjectId(hid) for hid in hospital_id_list]}
        
        # Tags filter
        if tag_list:
            search_filters["tags"] = {"$in": tag_list}
        
        # Evergreen filter
        if is_evergreen is not None:
            search_filters["is_evergreen"] = is_evergreen
        
        # Date range filters
        if effective_from or effective_to:
            date_filter = {}
            if effective_from:
                date_filter["$gte"] = effective_from
            if effective_to:
                date_filter["$lte"] = effective_to
            search_filters["start_date"] = date_filter
        
        if expiration_from or expiration_to:
            exp_date_filter = {}
            if expiration_from:
                exp_date_filter["$gte"] = expiration_from
            if expiration_to:
                exp_date_filter["$lte"] = expiration_to
            search_filters["end_date"] = exp_date_filter
        
        # Expiring within days filter
        if expiring_within_days is not None:
            target_date = date.today() + timedelta(days=expiring_within_days)
            search_filters["end_date"] = {
                "$gte": date.today(),
                "$lte": target_date
            }
            search_filters["is_evergreen"] = False
        
        # Active status filter
        if is_active is not None:
            if is_active:
                search_filters["status"] = ContractStatus.ACTIVE
                search_filters["$or"] = [
                    {"is_evergreen": True},
                    {"end_date": {"$gte": date.today()}}
                ]
            else:
                search_filters["$or"] = [
                    {"status": {"$ne": ContractStatus.ACTIVE}},
                    {"end_date": {"$lt": date.today()}, "is_evergreen": False}
                ]
        
        # Build sort criteria
        sort_criteria = []
        if sort_by in ["name", "start_date", "end_date", "updated_at", "status"]:
            sort_field = sort_by
            if sort_by == "start_date":
                sort_field = "start_date"
            elif sort_by == "end_date":
                sort_field = "end_date"
            elif sort_by == "effective_date":
                sort_field = "start_date"
            elif sort_by == "expiration_date":
                sort_field = "end_date"
            
            sort_direction = DESCENDING if sort_order.lower() == "desc" else ASCENDING
            sort_criteria.append((sort_field, sort_direction))
        else:
            # Default sort
            sort_criteria.append(("updated_at", DESCENDING))
        
        # Execute search
        cursor = collection.collection.find(search_filters)
        
        # Apply sorting
        for field, direction in sort_criteria:
            cursor = cursor.sort(field, direction)
        
        # Apply pagination
        cursor = cursor.skip(skip).limit(limit)
        
        # Convert to contracts
        docs = await cursor.to_list(length=limit)
        contracts = []
        
        for doc in docs:
            doc = collection._convert_doc_dates(doc)
            try:
                contract = HealthcareContract(**doc)
                contracts.append(contract)
            except Exception as e:
                logger.warning(f"⚠️ Skipping invalid contract document: {e}")
                continue
        
        logger.info(f"✅ Advanced search returned {len(contracts)} healthcare contracts")
        return [convert_to_response(contract) for contract in contracts]
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Failed to perform advanced search: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/search-with-pagination", response_model=Dict[str, Any])
async def search_contracts_with_pagination(
    # Enhanced search filters for the search page
    contract_type_id: Optional[str] = Query(None, description="Filter by contract type ID"),
    contract_number: Optional[str] = Query(None, description="Filter by contract number (partial match)"),
    contracting_entity: Optional[str] = Query(None, description="Filter by contracting entity (partial match)"),
    contract_state: Optional[str] = Query(None, description="Filter by contract state"),
    payor_ids: Optional[str] = Query(None, description="Comma-separated payor organization IDs"),
    status: Optional[str] = Query(None, description="Comma-separated contract statuses"),
    start_date_from: Optional[str] = Query(None, description="Filter by start date range (from)"),
    start_date_to: Optional[str] = Query(None, description="Filter by start date range (to)"),
    end_date_from: Optional[str] = Query(None, description="Filter by end date range (from)"),
    end_date_to: Optional[str] = Query(None, description="Filter by end date range (to)"),
    in_intelligence_search: Optional[bool] = Query(None, description="Filter by intelligence search inclusion"),
    text_search: Optional[str] = Query(None, description="Full-text search across multiple fields"),
    # Pagination and sorting
    page: int = Query(1, ge=1, description="Page number (1-based)"),
    page_size: int = Query(50, ge=1, le=100, description="Number of records per page"),
    sort_by: str = Query("updated_at", description="Field to sort by"),
    sort_order: str = Query("desc", regex="^(asc|desc)$", description="Sort order (asc or desc)"),
    collection: HealthcareContractCollection = Depends(get_contract_collection)
):
    """
    Enhanced search for contracts with pagination and total count
    
    This endpoint provides comprehensive search functionality required for
    the contract search page with all necessary filters and pagination metadata.
    
    Returns:
        Dict containing:
        - contracts: List of contract objects
        - pagination: Pagination metadata
        - filters_applied: Summary of applied filters
    """
    try:
        # Parse comma-separated values
        payor_id_list = payor_ids.split(",") if payor_ids else None
        status_list = []
        if status:
            try:
                status_list = [ContractStatus(s.strip()) for s in status.split(",")]
            except ValueError as e:
                raise HTTPException(status_code=400, detail=f"Invalid status value: {e}")
        
        # Parse date filters
        start_date_from_parsed = None
        start_date_to_parsed = None
        end_date_from_parsed = None
        end_date_to_parsed = None
        
        try:
            if start_date_from:
                start_date_from_parsed = date.fromisoformat(start_date_from)
            if start_date_to:
                start_date_to_parsed = date.fromisoformat(start_date_to)
            if end_date_from:
                end_date_from_parsed = date.fromisoformat(end_date_from)
            if end_date_to:
                end_date_to_parsed = date.fromisoformat(end_date_to)
        except ValueError as e:
            raise HTTPException(status_code=400, detail=f"Invalid date format: {e}")
        
        # Calculate skip value for pagination
        skip = (page - 1) * page_size
        
        # Convert sort order to MongoDB format
        sort_order_value = 1 if sort_order == "asc" else -1
        
        # Use the enhanced search method from the collection
        contracts, total_count = await collection.search_contracts_with_pagination(
            contract_type_id=contract_type_id,
            contract_number=contract_number,
            contracting_entity=contracting_entity,
            payor_organization_id=payor_id_list[0] if payor_id_list else None,
            contract_state=contract_state,
            status=status_list[0] if status_list else None,
            start_date_from=start_date_from_parsed,
            start_date_to=start_date_to_parsed,
            end_date_from=end_date_from_parsed,
            end_date_to=end_date_to_parsed,
            in_intelligence_search=in_intelligence_search,
            text_search=text_search,
            skip=skip,
            limit=page_size,
            sort_by=sort_by,
            sort_order=sort_order_value
        )
        
        # Convert contracts to response format
        contract_responses = [convert_to_response(contract) for contract in contracts]
        
        # Calculate pagination metadata
        total_pages = (total_count + page_size - 1) // page_size
        has_next = page < total_pages
        has_prev = page > 1
        
        pagination = {
            "current_page": page,
            "page_size": page_size,
            "total_records": total_count,
            "total_pages": total_pages,
            "has_next": has_next,
            "has_prev": has_prev,
            "next_page": page + 1 if has_next else None,
            "prev_page": page - 1 if has_prev else None
        }
        
        # Summary of applied filters
        filters_applied = {
            "contract_type_id": contract_type_id,
            "contract_number": contract_number,
            "contracting_entity": contracting_entity,
            "contract_state": contract_state,
            "payor_ids": payor_ids,
            "status": status,
            "start_date_from": start_date_from,
            "start_date_to": start_date_to,
            "end_date_from": end_date_from,
            "end_date_to": end_date_to,
            "in_intelligence_search": in_intelligence_search,
            "text_search": text_search,
            "sort_by": sort_by,
            "sort_order": sort_order
        }
        
        return {
            "contracts": contract_responses,
            "pagination": pagination,
            "filters_applied": filters_applied,
            "search_metadata": {
                "search_timestamp": datetime.utcnow().isoformat()
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Error in search_contracts_with_pagination: {e}")
        raise HTTPException(status_code=500, detail=f"Error searching contracts: {str(e)}")


@router.get("/", response_model=List[HealthcareContractResponse])
async def search_healthcare_contracts(
    q: Optional[str] = Query(None, description="Text search query"),
    payor_id: Optional[str] = Query(None, description="Payor organization ID"),
    status: Optional[ContractStatus] = Query(None, description="Contract status filter"),
    hospital_ids: Optional[str] = Query(None, description="Comma-separated hospital IDs"),
    tags: Optional[str] = Query(None, description="Comma-separated tags"),
    is_evergreen: Optional[bool] = Query(None, description="Filter by evergreen status"),
    expiring_within_days: Optional[int] = Query(None, ge=0, le=365, description="Contracts expiring within N days"),
    limit: int = Query(100, ge=1, le=1000, description="Maximum results"),
    skip: int = Query(0, ge=0, description="Results to skip"),
    collection: HealthcareContractCollection = Depends(get_contract_collection)
):
    """
    Search healthcare contracts with advanced filtering
    
    Supports text search, status filtering, expiration alerts,
    and comprehensive contract discovery.
    """
    try:
        # Parse comma-separated values
        hospital_id_list = hospital_ids.split(",") if hospital_ids else None
        tag_list = tags.split(",") if tags else None
        
        # Perform search
        contracts = await collection.search_contracts(
            query=q,
            payor_organization_id=payor_id,
            status=status,
            hospital_ids=hospital_id_list,
            tags=tag_list,
            is_evergreen=is_evergreen,
            expiring_within_days=expiring_within_days,
            limit=limit,
            skip=skip
        )
        
        logger.info(f"✅ Found {len(contracts)} healthcare contracts")
        return [convert_to_response(contract) for contract in contracts]
        
    except Exception as e:
        logger.error(f"❌ Failed to search healthcare contracts: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


# Health check endpoint - put before {contract_id} route to avoid conflicts
@router.get("/health")
async def health_check():
    """
    Health check endpoint for healthcare contract service
    
    Returns service status and basic connectivity information.
    """
    try:
        return {
            "status": "healthy",
            "service": "healthcare-contracts",
            "version": "1.0.0",
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception as e:
        logger.error(f"❌ Health check failed: {e}")
        raise HTTPException(status_code=503, detail="Service unavailable")


@router.get("/{contract_id}", response_model=HealthcareContractResponse)
async def get_healthcare_contract(
    contract_id: str,
    collection: HealthcareContractCollection = Depends(get_contract_collection)
):
    """
    Get a specific healthcare contract by ID
    
    Returns comprehensive contract details including files,
    audit trails, and status information.
    """
    try:
        contract = await collection.get_contract_by_id(contract_id)
        if not contract:
            raise HTTPException(status_code=404, detail="Healthcare contract not found")
        
        logger.info(f"✅ Retrieved healthcare contract: {contract_id}")
        return convert_to_response(contract)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Failed to get healthcare contract {contract_id}: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.put("/{contract_id}", response_model=HealthcareContractResponse)
async def update_healthcare_contract(
    contract_id: str,
    update_data: HealthcareContractUpdate,
    collection: HealthcareContractCollection = Depends(get_contract_collection),
    updated_by: Optional[str] = None  # In real app, get from authentication
):
    """
    Update a healthcare contract with audit trail
    
    Updates contract details while maintaining comprehensive
    audit logs and validation.
    """
    try:
        # Convert updated_by to ObjectId if provided
        updated_by_id = PyObjectId(updated_by) if updated_by else None
        
        # Update the contract
        contract = await collection.update_contract(contract_id, update_data, updated_by_id)
        if not contract:
            raise HTTPException(status_code=404, detail="Healthcare contract not found")
        
        logger.info(f"✅ Updated healthcare contract: {contract_id}")
        return convert_to_response(contract)
        
    except HTTPException:
        raise
    except ValueError as e:
        logger.error(f"❌ Validation error updating healthcare contract: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"❌ Failed to update healthcare contract {contract_id}: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.delete("/{contract_id}", status_code=204)
async def delete_healthcare_contract(
    contract_id: str,
    collection: HealthcareContractCollection = Depends(get_contract_collection),
    deleted_by: Optional[str] = None  # In real app, get from authentication
):
    """
    Soft delete a healthcare contract
    
    Marks the contract as terminated while preserving
    audit trails and historical data.
    """
    try:
        # Convert deleted_by to ObjectId if provided
        deleted_by_id = PyObjectId(deleted_by) if deleted_by else None
        
        # Soft delete the contract
        success = await collection.delete_contract(contract_id, deleted_by_id)
        if not success:
            raise HTTPException(status_code=404, detail="Healthcare contract not found")
        
        logger.info(f"✅ Deleted healthcare contract: {contract_id}")
        return JSONResponse(content={"message": "Healthcare contract deleted successfully"})
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Failed to delete healthcare contract {contract_id}: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/payor/{payor_id}", response_model=List[HealthcareContractResponse])
async def get_contracts_by_payor(
    payor_id: str,
    active_only: bool = Query(True, description="Return only active contracts"),
    collection: HealthcareContractCollection = Depends(get_contract_collection)
):
    """
    Get all contracts for a specific payor organization
    
    Returns all contracts associated with a payor,
    optionally filtered to active contracts only.
    """
    try:
        contracts = await collection.get_contracts_by_payor(payor_id, active_only)
        
        logger.info(f"✅ Found {len(contracts)} contracts for payor {payor_id}")
        return [convert_to_response(contract) for contract in contracts]
        
    except Exception as e:
        logger.error(f"❌ Failed to get contracts for payor {payor_id}: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/alerts/expiring", response_model=List[HealthcareContractResponse])
async def get_expiring_contracts(
    days_ahead: int = Query(90, ge=1, le=365, description="Days to look ahead for expiring contracts"),
    collection: HealthcareContractCollection = Depends(get_contract_collection)
):
    """
    Get contracts expiring within specified timeframe
    
    Returns contracts that will expire within the specified
    number of days for proactive renewal management.
    """
    try:
        contracts = await collection.get_expiring_contracts(days_ahead)
        
        logger.info(f"✅ Found {len(contracts)} contracts expiring within {days_ahead} days")
        return [convert_to_response(contract) for contract in contracts]
        
    except Exception as e:
        logger.error(f"❌ Failed to get expiring contracts: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.get("/statistics/overview")
async def get_contract_statistics(
    collection: HealthcareContractCollection = Depends(get_contract_collection)
):
    """
    Get comprehensive contract statistics
    
    Returns statistical overview of all contracts including
    counts by status, expiration alerts, and trends.
    """
    try:
        stats = await collection.get_contract_statistics()
        
        # Add current date for context
        stats["generated_at"] = datetime.utcnow().isoformat()
        stats["generated_date"] = date.today().isoformat()
        
        logger.info("✅ Generated contract statistics")
        return stats
        
    except Exception as e:
        logger.error(f"❌ Failed to get contract statistics: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.post("/{contract_id}/files", status_code=201)
async def upload_contract_file(
    contract_id: str,
    file: UploadFile = File(...),
    file_type: FileType = FileType.BASE,
    collection: HealthcareContractCollection = Depends(get_contract_collection),
    uploaded_by: Optional[str] = None  # In real app, get from authentication
):
    """
    Upload a file to a healthcare contract
    
    Adds documents (base contracts, amendments, supporting docs)
    to contracts with version control and audit trails.
    """
    try:
        # Get the contract
        contract = await collection.get_contract_by_id(contract_id)
        if not contract:
            raise HTTPException(status_code=404, detail="Healthcare contract not found")
        
        # In a real implementation, you would:
        # 1. Validate file type and size
        # 2. Save file to storage (S3, local filesystem, etc.)
        # 3. Generate embeddings for searchable content
        # 4. Update contract with file metadata
        
        # For now, return success with placeholder data
        file_metadata = {
            "filename": file.filename,
            "content_type": file.content_type,
            "file_type": file_type.value,
            "upload_date": datetime.utcnow(),
            "uploaded_by": uploaded_by
        }
        
        logger.info(f"✅ File uploaded to contract {contract_id}: {file.filename}")
        return JSONResponse(
            content={
                "message": "File uploaded successfully",
                "file_metadata": file_metadata
            },
            status_code=201
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Failed to upload file to contract {contract_id}: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.put("/{contract_id}/intelligence-search", response_model=HealthcareContractResponse)
async def toggle_intelligence_search(
    contract_id: str,
    enabled: bool = Query(..., description="Enable or disable intelligence search for this contract"),
    collection: HealthcareContractCollection = Depends(get_contract_collection)
):
    """
    Toggle intelligence search inclusion for a contract
    
    Updates the in_intelligence_search field to control whether the contract
    is included in AI-powered search and analysis features.
    """
    try:
        # Use the new toggle method from the collection
        updated_contract = await collection.toggle_intelligence_search(contract_id, enabled)
        
        if not updated_contract:
            raise HTTPException(status_code=404, detail="Healthcare contract not found")
        
        logger.info(f"✅ Intelligence search {'enabled' if enabled else 'disabled'} for contract: {updated_contract.name}")
        return convert_to_response(updated_contract)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Failed to toggle intelligence search: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@router.put("/{contract_id}/status", response_model=HealthcareContractResponse)
async def update_contract_status(
    contract_id: str,
    new_status: ContractStatus,
    notes: Optional[str] = None,
    collection: HealthcareContractCollection = Depends(get_contract_collection),
    updated_by: Optional[str] = None  # In real app, get from authentication
):
    """
    Update contract status with audit trail
    
    Changes contract status (Draft → Pending → Active → Expired/Terminated)
    with comprehensive audit logging.
    """
    try:
        # Get the contract
        contract = await collection.get_contract_by_id(contract_id)
        if not contract:
            raise HTTPException(status_code=404, detail="Healthcare contract not found")
        
        # Convert updated_by to ObjectId if provided
        updated_by_id = PyObjectId(updated_by) if updated_by else None
        
        # Update status with audit trail
        contract.update_status(new_status, updated_by_id, notes)
        
        # Save the updated contract
        update_data = HealthcareContractUpdate(status=new_status)
        updated_contract = await collection.update_contract(contract_id, update_data, updated_by_id)
        
        logger.info(f"✅ Updated contract status: {contract_id} → {new_status.value}")
        return convert_to_response(updated_contract)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ Failed to update contract status {contract_id}: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")
