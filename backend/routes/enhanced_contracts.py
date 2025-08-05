"""
Enhanced Contract API Routes
Implements the improved contract schema with hierarchical document management
"""

from fastapi import APIRouter, HTTPException, Depends, Form, File, UploadFile, Query
from typing import List, Optional, Dict, Any
from datetime import datetime, date
import json
from pathlib import Path
import aiofiles

from models.enhanced_contract import (
    EnhancedContract,
    ContractDocument,
    DocumentMetadata,
    ContractStep1Request,
    ContractCreateRequest,
    DocumentUploadRequest,
    ContractResponse,
    DocumentResponse,
    ContractStatus,
    ContractType,
    DocumentType
)
from database.mongodb import get_database
from database.enhanced_contract_collection import get_enhanced_contract_collection

router = APIRouter(prefix="/api/v2/contracts", tags=["Enhanced Contracts"])

# Contract Management Endpoints

@router.post("/step1", response_model=ContractResponse)
async def create_contract_step1(contract_request: ContractStep1Request):
    """Create a new contract with minimal Step 1 information"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        # Convert step 1 request to full contract data with defaults
        contract_data = {
            "payer": contract_request.payer,
            "contracting_entity": contract_request.contracting_entity,
            "contract_number": contract_request.contract_number,
            "contract_type": contract_request.contract_type.value,
            # Set reasonable defaults for required fields
            "contract_name": f"{contract_request.payer} - {contract_request.contract_type.value.replace('_', ' ').title()}",
            "base_agreement_effective_date": datetime.now().date(),
            "status": ContractStatus.DRAFT.value,
            "document_count": 0,
            "hospitals_in_scope": [],
            "financial_classes": [],
            "service_lines": [],
            "is_evergreen": False,
            "tags": [],
            "categories": [],
            "ai_extracted_terms": {},
            "risk_indicators": {},
            "compliance_flags": [],
            "regulatory_requirements": [],
            "documents": []
        }
        
        contract_id = await contract_collection.create_contract(contract_data)
        if not contract_id:
            raise HTTPException(status_code=400, detail="Failed to create contract")
        
        # Retrieve created contract
        contract = await contract_collection.get_contract(contract_id)
        if not contract:
            raise HTTPException(status_code=404, detail="Contract not found after creation")
        
        return convert_contract_to_response(contract)
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create contract: {str(e)}")


@router.post("/", response_model=ContractResponse)
async def create_contract(contract_request: ContractCreateRequest):
    """Create a new contract with complete information"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        # Convert request to contract data
        contract_data = contract_request.dict()
        contract_data["status"] = ContractStatus.DRAFT  # Start as draft
        
        # Handle field mapping for backward compatibility
        if contract_data.get("payor_name") and not contract_data.get("payer"):
            contract_data["payer"] = contract_data["payor_name"]
        if contract_data.get("effective_date") and not contract_data.get("base_agreement_effective_date"):
            contract_data["base_agreement_effective_date"] = contract_data["effective_date"]
        if contract_data.get("governing_state") and not contract_data.get("contract_state"):
            contract_data["contract_state"] = contract_data["governing_state"]
        
        # Ensure required fields have values
        if not contract_data.get("contract_name"):
            contract_data["contract_name"] = f"{contract_data['payer']} Agreement"
        if not contract_data.get("base_agreement_effective_date"):
            contract_data["base_agreement_effective_date"] = datetime.now().date()
        
        contract_id = await contract_collection.create_contract(contract_data)
        if not contract_id:
            raise HTTPException(status_code=400, detail="Failed to create contract")
        
        # Retrieve created contract
        contract = await contract_collection.get_contract(contract_id)
        if not contract:
            raise HTTPException(status_code=404, detail="Contract not found after creation")
        
        return convert_contract_to_response(contract)
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create contract: {str(e)}")


@router.get("/{contract_id}", response_model=ContractResponse)
async def get_contract(contract_id: str):
    """Get contract by ID"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        contract = await contract_collection.get_contract(contract_id)
        if not contract:
            raise HTTPException(status_code=404, detail="Contract not found")
        
        return convert_contract_to_response(contract)
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve contract: {str(e)}")


@router.get("/", response_model=List[ContractResponse])
async def search_contracts(
    payor_name: Optional[str] = Query(None),
    contract_type: Optional[ContractType] = Query(None),
    status: Optional[ContractStatus] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100)
):
    """Search contracts with filters"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        filters = {}
        if payor_name:
            filters["payor_name"] = payor_name
        if contract_type:
            filters["contract_type"] = contract_type.value
        if status:
            filters["status"] = status.value
        
        contracts = await contract_collection.search_contracts(filters, skip, limit)
        
        return [convert_contract_to_response(contract) for contract in contracts]
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to search contracts: {str(e)}")


@router.put("/{contract_id}", response_model=ContractResponse)
async def update_contract(contract_id: str, update_data: Dict[str, Any]):
    """Update contract information"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        # Remove None values and convert enums
        cleaned_data = {k: v for k, v in update_data.items() if v is not None}
        
        success = await contract_collection.update_contract(contract_id, cleaned_data)
        if not success:
            raise HTTPException(status_code=404, detail="Contract not found or update failed")
        
        # Return updated contract
        contract = await contract_collection.get_contract(contract_id)
        return convert_contract_to_response(contract)
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update contract: {str(e)}")


# Document Management Endpoints

@router.post("/{contract_id}/documents", response_model=DocumentResponse)
async def upload_document(
    contract_id: str,
    file: UploadFile = File(...),
    document_type: DocumentType = Form(...),
    effective_date: Optional[str] = Form(None),
    expiration_date: Optional[str] = Form(None),
    parent_document_id: Optional[str] = Form(None),
    supersedes_document_id: Optional[str] = Form(None),
    user_metadata: str = Form("{}")  # JSON string
):
    """Upload a document to a contract (Step 2+ of upload process)"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        # Verify contract exists
        contract = await contract_collection.get_contract(contract_id)
        if not contract:
            raise HTTPException(status_code=404, detail="Contract not found")
        
        # Validate file type
        if file.content_type != "application/pdf":
            raise HTTPException(status_code=400, detail="Only PDF files are allowed")
        
        # Read file content
        file_content = await file.read()
        file_size = len(file_content)
        
        # Validate file size (10MB limit)
        if file_size > 10 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File size must be less than 10MB")
        
        # Create unique filename
        timestamp = datetime.now().isoformat().replace(":", "-").replace(".", "-")
        file_extension = Path(file.filename).suffix
        base_name = Path(file.filename).stem
        new_filename = f"{base_name}_{timestamp}{file_extension}"
        
        # File storage path
        UPLOAD_DIR = Path("uploads/enhanced_contracts")
        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        file_path = UPLOAD_DIR / new_filename
        
        # Save file
        async with aiofiles.open(file_path, 'wb') as f:
            await f.write(file_content)
        
        # Parse user metadata
        try:
            user_meta = json.loads(user_metadata)
        except:
            user_meta = {}
        
        # Generate document ID
        document_id = f"doc_{contract['contract_number']}_{timestamp}"
        
        # Create comprehensive document metadata
        metadata = DocumentMetadata(
            document_id=document_id,
            original_filename=file.filename,
            stored_filename=new_filename,
            document_type=document_type,
            file_size=file_size,
            file_path=str(file_path),
            content_type=file.content_type or "application/pdf",
            upload_date=datetime.utcnow(),
            user_metadata=user_meta,
            text_extraction={
                "success": False,
                "character_count": 0,
                "word_count": 0,
                "extraction_method": "pending"
            },
            content_analysis={},
            document_structure={},
            contract_indicators={},
            key_entities={},
            quality_metrics={},
            embeddings_generated=False,
            searchable=True,
            processing_status="uploaded"
        )
        
        # Prepare document data
        document_data = {
            "document_type": document_type.value,
            "version": 1,
            "metadata": metadata.dict(),
            "parent_document_id": parent_document_id,
            "supersedes_document_id": supersedes_document_id,
            "effective_date": datetime.fromisoformat(effective_date).date() if effective_date else None,
            "expiration_date": datetime.fromisoformat(expiration_date).date() if expiration_date else None
        }
        
        # Add document to contract
        doc_id = await contract_collection.add_document(contract_id, document_data)
        if not doc_id:
            raise HTTPException(status_code=500, detail="Failed to add document to contract")
        
        # TODO: Trigger background processing for text extraction and analysis
        # This would be handled by a background task or queue
        
        # Retrieve created document
        document = await contract_collection.get_document(doc_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found after creation")
        
        return convert_document_to_response(document)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to upload document: {str(e)}")


@router.get("/{contract_id}/documents", response_model=List[DocumentResponse])
async def get_contract_documents(
    contract_id: str,
    document_type: Optional[DocumentType] = Query(None)
):
    """Get all documents for a contract"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        documents = await contract_collection.get_contract_documents(
            contract_id, 
            document_type.value if document_type else None
        )
        
        return [convert_document_to_response(doc) for doc in documents]
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve documents: {str(e)}")


@router.get("/{contract_id}/documents/{document_id}", response_model=DocumentResponse)
async def get_document(contract_id: str, document_id: str):
    """Get specific document"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        document = await contract_collection.get_document(document_id)
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Verify document belongs to contract
        if str(document["contract_id"]) != contract_id:
            raise HTTPException(status_code=404, detail="Document not found in this contract")
        
        return convert_document_to_response(document)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve document: {str(e)}")


@router.delete("/{contract_id}/documents/{document_id}")
async def delete_document(contract_id: str, document_id: str):
    """Delete a document from a contract"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        # Verify document exists and belongs to contract
        document = await contract_collection.get_document(document_id)
        if not document or str(document["contract_id"]) != contract_id:
            raise HTTPException(status_code=404, detail="Document not found")
        
        success = await contract_collection.delete_document(document_id)
        if not success:
            raise HTTPException(status_code=500, detail="Failed to delete document")
        
        return {"message": "Document deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete document: {str(e)}")


# Analytics and Reporting Endpoints

@router.get("/analytics/statistics")
async def get_contract_statistics():
    """Get contract analytics and statistics"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        stats = await contract_collection.get_contract_statistics()
        return stats
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get statistics: {str(e)}")


@router.get("/analytics/expiring")
async def get_expiring_contracts(days_ahead: int = Query(90, ge=1, le=365)):
    """Get contracts expiring within specified days"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        contracts = await contract_collection.get_expiring_contracts(days_ahead)
        return [convert_contract_to_response(contract) for contract in contracts]
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get expiring contracts: {str(e)}")


# Helper Functions

def convert_contract_to_response(contract: Dict[str, Any]) -> ContractResponse:
    """Convert MongoDB contract document to API response"""
    # Calculate dynamic fields
    is_active = False
    days_until_expiration = None
    
    # Get the effective date (support both new and legacy field names)
    effective_date = contract.get("base_agreement_effective_date") or contract.get("effective_date")
    if isinstance(effective_date, str):
        effective_date = datetime.fromisoformat(effective_date).date()
    elif isinstance(effective_date, datetime):
        effective_date = effective_date.date()
    
    # Get expiration date
    expiration_date = contract.get("expiration_date")
    if isinstance(expiration_date, str):
        expiration_date = datetime.fromisoformat(expiration_date).date()
    elif isinstance(expiration_date, datetime):
        expiration_date = expiration_date.date()
    
    if contract.get("status") == "active":
        today = date.today()
        
        is_active = (
            effective_date and today >= effective_date and
            (contract.get("is_evergreen") or (expiration_date and today <= expiration_date))
        )
        
        if not contract.get("is_evergreen") and expiration_date:
            days_until_expiration = (expiration_date - today).days if expiration_date > today else 0
    
    # Get field values with fallbacks for backward compatibility
    payer = contract.get("payer") or contract.get("payor_name", "")
    contracting_entity = contract.get("contracting_entity", "")
    contract_state = contract.get("contract_state") or contract.get("governing_state")
    
    return ContractResponse(
        id=str(contract["_id"]),
        contract_number=contract["contract_number"],
        contract_name=contract["contract_name"],
        description=contract.get("description"),
        contract_type=ContractType(contract["contract_type"]),
        contract_subtype=contract.get("contract_subtype"),
        
        # New primary fields
        payer=payer,
        contracting_entity=contracting_entity,
        contract_state=contract_state,
        base_agreement_effective_date=effective_date,
        
        # Legacy fields for backward compatibility
        payor_name=payer,  # Same as payer
        payor_id=str(contract["payor_id"]) if contract.get("payor_id") else None,
        effective_date=effective_date,  # Same as base_agreement_effective_date
        governing_state=contract_state,  # Same as contract_state
        
        hospitals_in_scope=contract.get("hospitals_in_scope", []),
        financial_classes=contract.get("financial_classes", []),
        service_lines=contract.get("service_lines", []),
        expiration_date=expiration_date,
        is_evergreen=contract.get("is_evergreen", False),
        payment_terms=contract.get("payment_terms"),
        renewal_terms=contract.get("renewal_terms"),
        termination_notice_days=contract.get("termination_notice_days"),
        auto_renewal_notice_days=contract.get("auto_renewal_notice_days"),
        contract_value=contract.get("contract_value"),
        currency=contract.get("currency", "USD"),
        status=ContractStatus(contract.get("status", "draft")),
        regulatory_requirements=contract.get("regulatory_requirements", []),
        business_owner=contract.get("business_owner"),
        contract_manager=contract.get("contract_manager"),
        legal_reviewer=contract.get("legal_reviewer"),
        document_count=contract.get("document_count", 0),
        tags=contract.get("tags", []),
        categories=contract.get("categories", []),
        ai_extracted_terms=contract.get("ai_extracted_terms", {}),
        risk_indicators=contract.get("risk_indicators", {}),
        compliance_flags=contract.get("compliance_flags", []),
        created_at=contract["created_at"],
        updated_at=contract["updated_at"],
        version=contract.get("version", 1),
        is_active=is_active,
        days_until_expiration=days_until_expiration
    )


def convert_document_to_response(document: Dict[str, Any]) -> DocumentResponse:
    """Convert MongoDB document to API response"""
    return DocumentResponse(
        id=str(document["_id"]),
        contract_id=str(document["contract_id"]),
        document_sequence=document["document_sequence"],
        document_type=DocumentType(document["document_type"]),
        version=document["version"],
        metadata=DocumentMetadata(**document["metadata"]),
        parent_document_id=str(document["parent_document_id"]) if document.get("parent_document_id") else None,
        supersedes_document_id=str(document["supersedes_document_id"]) if document.get("supersedes_document_id") else None,
        status=document.get("status", "active"),
        effective_date=document.get("effective_date"),
        expiration_date=document.get("expiration_date"),
        uploaded_by=str(document["uploaded_by"]) if document.get("uploaded_by") else None,
        created_at=document["created_at"],
        updated_at=document["updated_at"]
    )
