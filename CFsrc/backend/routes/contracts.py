from fastapi import APIRouter, HTTPException, Depends, Query
from typing import List, Optional
from datetime import datetime, timedelta
from ..models.contract import Contract, ContractCreate, ContractUpdate
from ..database.mongodb import get_database
from bson import ObjectId

router = APIRouter(prefix="/api/contracts", tags=["contracts"])

@router.get("/", response_model=List[Contract])
async def get_contracts(
    status: Optional[str] = Query(None),
    payor: Optional[str] = Query(None),
    days_to_expiry_max: Optional[int] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100)
):
    """Get all contracts with optional filtering"""
    try:
        db = get_database()
        
        # Build filter query
        filter_query = {}
        
        if status:
            filter_query["status"] = status
        
        if payor:
            filter_query["payor"] = {"$regex": payor, "$options": "i"}
        
        if days_to_expiry_max:
            filter_query["daysToExpiry"] = {"$lte": days_to_expiry_max}
        
        cursor = db.contracts.find(filter_query).skip(skip).limit(limit)
        contracts = await cursor.to_list(length=limit)
        
        return [Contract(**contract) for contract in contracts]
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch contracts: {str(e)}")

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
    """Seed the database with sample contracts"""
    try:
        db = get_database()
        
        sample_contracts = [
            {
                "contractId": "CTR-2024-001",
                "payor": "Aetna Commercial",
                "hospitalsInScope": ["City General Hospital", "Memorial Medical Center"],
                "contractBeganDate": "2021-01-15",
                "lastRenewalDate": "2024-01-15",
                "renewalDueDate": "2025-01-15",
                "daysToExpiry": 45,
                "status": "warning",
                "value": "$2.5M",
                "type": "Commercial",
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            },
            {
                "contractId": "CTR-2024-002",
                "payor": "BCBS Medicare Advantage",
                "hospitalsInScope": ["Regional Health System", "Valley Medical"],
                "contractBeganDate": "2020-03-01",
                "lastRenewalDate": "2024-03-01",
                "renewalDueDate": "2025-02-28",
                "daysToExpiry": 30,
                "status": "critical",
                "value": "$4.2M",
                "type": "Medicare",
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            },
            {
                "contractId": "CTR-2024-003",
                "payor": "UnitedHealthcare",
                "hospitalsInScope": ["Metro Hospital"],
                "contractBeganDate": "2022-06-15",
                "lastRenewalDate": "2024-06-15",
                "renewalDueDate": "2025-06-15",
                "daysToExpiry": 138,
                "status": "upcoming",
                "value": "$1.8M",
                "type": "Commercial",
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            }
        ]
        
        await db.contracts.insert_many(sample_contracts)
        
        return {"message": f"Successfully seeded {len(sample_contracts)} contracts"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to seed contracts: {str(e)}")
