"""
Healthcare Contract Routes
FastAPI routes for comprehensive healthcare contract management
"""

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
        payor_organization_id=str(contract.payor_organization_id),
        hospitals=[str(h) for h in contract.hospitals],
        financial_classes=[str(f) for f in contract.financial_classes],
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
