from fastapi import APIRouter, HTTPException, Depends, Query
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta, date
from models.enhanced_contract import ContractResponse, ContractType, ContractStatus
from models.contract import Contract, ContractCreate, ContractUpdate
from database.mongodb import get_database
from database.enhanced_contract_collection import get_enhanced_contract_collection
from bson import ObjectId

router = APIRouter(prefix="/api/contracts", tags=["contracts"])

@router.get("/", response_model=List[ContractResponse])
async def get_contracts(
    status: Optional[str] = Query(None),
    payor: Optional[str] = Query(None),
    payer: Optional[str] = Query(None),
    contract_type: Optional[str] = Query(None),
    contract_state: Optional[str] = Query(None),
    days_to_expiry_max: Optional[int] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100)
):
    """Get all contracts with optional filtering"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        # Build filter criteria
        filters = {}
        
        if status:
            filters["status"] = status.lower()
        
        # Support both 'payor' and 'payer' parameters for backward compatibility
        payer_filter = payer or payor
        if payer_filter:
            filters["$or"] = [
                {"payer": {"$regex": payer_filter, "$options": "i"}},
                {"payor_name": {"$regex": payer_filter, "$options": "i"}}
            ]
        
        if contract_type:
            filters["contract_type"] = contract_type.lower()
            
        if contract_state:
            filters["$or"] = [
                {"contract_state": {"$regex": contract_state, "$options": "i"}},
                {"governing_state": {"$regex": contract_state, "$options": "i"}}
            ]
        
        # Get contracts from enhanced collection
        contracts = await contract_collection.search_contracts(filters, skip, limit)
        
        # If no contracts found, create sample data for demonstration
        if not contracts:
            contracts = await create_sample_contracts(contract_collection)
        
        # Apply additional filtering
        if days_to_expiry_max is not None:
            filtered_contracts = []
            today = date.today()
            
            for contract in contracts:
                expiration_date = contract.get("expiration_date")
                if expiration_date:
                    if isinstance(expiration_date, str):
                        expiration_date = datetime.fromisoformat(expiration_date).date()
                    days_to_expiry = (expiration_date - today).days
                    if days_to_expiry <= days_to_expiry_max:
                        filtered_contracts.append(contract)
                elif not contract.get("is_evergreen"):
                    # Include contracts without expiration date if not evergreen
                    filtered_contracts.append(contract)
            contracts = filtered_contracts
        
        # Convert to response format
        response_contracts = []
        for contract in contracts:
            try:
                response_contract = convert_contract_to_response(contract)
                response_contracts.append(response_contract)
            except Exception as e:
                print(f"Error converting contract {contract.get('_id')}: {e}")
                continue
        
        return response_contracts
        
    except Exception as e:
        print(f"Error in get_contracts: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch contracts: {str(e)}")


async def create_sample_contracts(contract_collection) -> List[Dict[str, Any]]:
    """Create sample contracts for demonstration"""
    sample_contracts_data = [
        {
            "contract_number": "CTR-2024-001",
            "contract_name": "Aetna Commercial Provider Agreement",
            "payer": "Aetna Commercial",
            "contracting_entity": "City General Hospital System",
            "contract_type": "healthcare_provider",
            "contract_state": "California",
            "base_agreement_effective_date": datetime(2024, 1, 15),
            "expiration_date": datetime(2025, 1, 15),
            "hospitals_in_scope": ["City General Hospital", "Memorial Medical Center"],
            "financial_classes": ["Commercial", "Medicare Advantage"],
            "contract_value": "$2.5M annually",
            "status": "active",
            "is_evergreen": False,
            "document_count": 1,
            "description": "Commercial provider agreement with Aetna",
            "tags": ["commercial", "aetna"],
            "categories": ["provider-agreement"],
            "ai_extracted_terms": {},
            "risk_indicators": {},
            "compliance_flags": []
        },
        {
            "contract_number": "CTR-2024-002", 
            "contract_name": "BCBS Medicare Advantage Agreement",
            "payer": "Blue Cross Blue Shield",
            "contracting_entity": "Regional Health System",
            "contract_type": "managed_care",
            "contract_state": "Texas",
            "base_agreement_effective_date": datetime(2024, 3, 1),
            "expiration_date": datetime(2025, 2, 28),
            "hospitals_in_scope": ["Regional Health System", "Valley Medical"],
            "financial_classes": ["Medicare Advantage"],
            "contract_value": "$4.2M annually",
            "status": "active",
            "is_evergreen": False,
            "document_count": 2,
            "description": "Medicare Advantage managed care agreement",
            "tags": ["medicare", "managed-care"],
            "categories": ["medicare-advantage"],
            "ai_extracted_terms": {},
            "risk_indicators": {},
            "compliance_flags": []
        },
        {
            "contract_number": "CTR-2024-003",
            "contract_name": "UnitedHealthcare Provider Contract",
            "payer": "UnitedHealthcare",
            "contracting_entity": "Metro Hospital",
            "contract_type": "healthcare_provider",
            "contract_state": "New York",
            "base_agreement_effective_date": datetime(2024, 6, 15),
            "expiration_date": datetime(2025, 6, 15),
            "hospitals_in_scope": ["Metro Hospital"],
            "financial_classes": ["Commercial", "Medicare"],
            "contract_value": "$1.8M annually", 
            "status": "active",
            "is_evergreen": False,
            "document_count": 1,
            "description": "Provider agreement with UnitedHealthcare",
            "tags": ["united", "commercial"],
            "categories": ["provider-agreement"],
            "ai_extracted_terms": {},
            "risk_indicators": {},
            "compliance_flags": []
        }
    ]
    
    # Create contracts in database
    created_contracts = []
    for contract_data in sample_contracts_data:
        try:
            contract_id = await contract_collection.create_contract(contract_data)
            if contract_id:
                contract = await contract_collection.get_contract(contract_id)
                if contract:
                    created_contracts.append(contract)
        except Exception as e:
            print(f"Error creating sample contract: {e}")
    
    return created_contracts


@router.get("/{contract_id}", response_model=ContractResponse)
async def get_contract_by_id(contract_id: str):
    """Get a specific contract by ID for detailed view"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        contract = await contract_collection.get_contract(contract_id)
        if not contract:
            raise HTTPException(status_code=404, detail="Contract not found")
        
        return convert_contract_to_response(contract)
        
    except Exception as e:
        print(f"Error getting contract {contract_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch contract: {str(e)}")


@router.get("/{contract_id}/documents")
async def get_contract_documents(contract_id: str):
    """Get all documents for a specific contract"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        documents = await contract_collection.get_contract_documents(contract_id)
        
        return {
            "contract_id": contract_id,
            "documents": documents,
            "document_count": len(documents)
        }
        
    except Exception as e:
        print(f"Error getting documents for contract {contract_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch contract documents: {str(e)}")


@router.get("/{contract_id}/timeline")
async def get_contract_timeline(contract_id: str):
    """Get contract timeline for detailed view"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        # Get contract details
        contract = await contract_collection.get_contract(contract_id)
        if not contract:
            raise HTTPException(status_code=404, detail="Contract not found")
        
        # Get contract documents
        documents = await contract_collection.get_contract_documents(contract_id)
        
        # Build timeline events
        timeline_events = []
        
        # Contract creation event
        timeline_events.append({
            "date": contract.get("created_at", datetime.utcnow()).isoformat(),
            "event_type": "contract_created",
            "title": "Contract Created",
            "description": f"Contract {contract['contract_number']} was created",
            "details": {
                "contract_number": contract["contract_number"],
                "payer": contract.get("payer") or contract.get("payor_name"),
                "contracting_entity": contract.get("contracting_entity")
            }
        })
        
        # Contract effective date
        effective_date = contract.get("base_agreement_effective_date") or contract.get("effective_date")
        if effective_date:
            if isinstance(effective_date, str):
                effective_date = datetime.fromisoformat(effective_date)
            elif isinstance(effective_date, date):
                effective_date = datetime.combine(effective_date, datetime.min.time())
            
            timeline_events.append({
                "date": effective_date.isoformat(),
                "event_type": "contract_effective",
                "title": "Contract Became Effective",
                "description": f"Contract became effective on {effective_date.strftime('%B %d, %Y')}",
                "details": {"effective_date": effective_date.date().isoformat()}
            })
        
        # Document upload events
        for doc in documents:
            created_at = doc.get("created_at", datetime.utcnow())
            if isinstance(created_at, str):
                created_at = datetime.fromisoformat(created_at)
            
            timeline_events.append({
                "date": created_at.isoformat(),
                "event_type": "document_uploaded",
                "title": f"Document Uploaded: {doc.get('document_type', 'Unknown').replace('_', ' ').title()}",
                "description": f"Document {doc.get('metadata', {}).get('original_filename', 'unknown')} was uploaded",
                "details": {
                    "document_id": str(doc["_id"]),
                    "document_type": doc.get("document_type"),
                    "filename": doc.get("metadata", {}).get("original_filename")
                }
            })
        
        # Contract expiration (if applicable)
        expiration_date = contract.get("expiration_date")
        if expiration_date and not contract.get("is_evergreen"):
            if isinstance(expiration_date, str):
                expiration_date = datetime.fromisoformat(expiration_date)
            elif isinstance(expiration_date, date):
                expiration_date = datetime.combine(expiration_date, datetime.min.time())
            
            timeline_events.append({
                "date": expiration_date.isoformat(),
                "event_type": "contract_expires",
                "title": "Contract Expires",
                "description": f"Contract expires on {expiration_date.strftime('%B %d, %Y')}",
                "details": {"expiration_date": expiration_date.date().isoformat()}
            })
        
        # Sort timeline events by date
        timeline_events.sort(key=lambda x: x["date"])
        
        return {
            "contract_id": contract_id,
            "contract": convert_contract_to_response(contract),
            "timeline": timeline_events,
            "documents": documents
        }
        
    except Exception as e:
        print(f"Error getting timeline for contract {contract_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch contract timeline: {str(e)}")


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
        created_at=contract.get("created_at", datetime.utcnow()),
        updated_at=contract.get("updated_at", datetime.utcnow()),
        version=contract.get("version", 1),
        is_active=is_active,
        days_until_expiration=days_until_expiration
    )


@router.post("/", response_model=Contract)
async def create_contract(contract: ContractCreate):
    """Create a new contract"""
    try:
        db = get_database()
        
        contract_dict = contract.dict()
        contract_dict["created_at"] = datetime.utcnow()
        contract_dict["updated_at"] = datetime.utcnow()
        
        result = await db.contracts.insert_one(contract_dict)
        
        created_contract = await db.contracts.find_one({"_id": result.inserted_id})
        
        return Contract(**created_contract)
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create contract: {str(e)}")

@router.get("/{contract_id}", response_model=Contract)
async def get_contract(contract_id: str):
    """Get a specific contract by ID"""
    try:
        db = get_database()
        
        if ObjectId.is_valid(contract_id):
            contract = await db.contracts.find_one({"_id": ObjectId(contract_id)})
        else:
            contract = await db.contracts.find_one({"contractId": contract_id})
        
        if not contract:
            raise HTTPException(status_code=404, detail="Contract not found")
        
        return Contract(**contract)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch contract: {str(e)}")

@router.put("/{contract_id}", response_model=Contract)
async def update_contract(contract_id: str, contract_update: ContractUpdate):
    """Update a contract"""
    try:
        db = get_database()
        
        update_data = {k: v for k, v in contract_update.dict().items() if v is not None}
        update_data["updated_at"] = datetime.utcnow()
        
        if ObjectId.is_valid(contract_id):
            result = await db.contracts.update_one(
                {"_id": ObjectId(contract_id)},
                {"$set": update_data}
            )
        else:
            result = await db.contracts.update_one(
                {"contractId": contract_id},
                {"$set": update_data}
            )
        
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Contract not found")
        
        updated_contract = await db.contracts.find_one(
            {"_id": ObjectId(contract_id)} if ObjectId.is_valid(contract_id) 
            else {"contractId": contract_id}
        )
        
        return Contract(**updated_contract)
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update contract: {str(e)}")

@router.delete("/{contract_id}")
async def delete_contract(contract_id: str):
    """Delete a contract"""
    try:
        db = get_database()
        
        if ObjectId.is_valid(contract_id):
            result = await db.contracts.delete_one({"_id": ObjectId(contract_id)})
        else:
            result = await db.contracts.delete_one({"contractId": contract_id})
        
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Contract not found")
        
        return {"message": "Contract deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete contract: {str(e)}")

@router.get("/upcoming/renewals")
async def get_upcoming_renewals(days_ahead: int = Query(90, ge=1)):
    """Get contracts that need renewal within specified days"""
    try:
        db = get_database()
        
        # Get contracts expiring within the specified days
        filter_query = {"daysToExpiry": {"$lte": days_ahead}}
        
        cursor = db.contracts.find(filter_query).sort("daysToExpiry", 1)
        contracts = await cursor.to_list(length=None)
        
        # Group by status
        result = {
            "critical": [],  # <= 30 days
            "warning": [],   # 31-90 days
            "upcoming": []   # 91+ days
        }
        
        for contract in contracts:
            contract_obj = Contract(**contract)
            if contract_obj.daysToExpiry <= 30:
                result["critical"].append(contract_obj)
            elif contract_obj.daysToExpiry <= 90:
                result["warning"].append(contract_obj)
            else:
                result["upcoming"].append(contract_obj)
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch upcoming renewals: {str(e)}")


@router.post("/seed")
async def seed_contracts():
    """Seed the database with sample enhanced contracts"""
    try:
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        # Create sample contracts using the enhanced schema
        sample_contracts = await create_sample_contracts(contract_collection)
        
        return {
            "message": f"Successfully seeded {len(sample_contracts)} contracts",
            "contracts": [str(contract["_id"]) for contract in sample_contracts]
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to seed contracts: {str(e)}")
