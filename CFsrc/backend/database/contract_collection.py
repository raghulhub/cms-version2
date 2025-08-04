"""
Contract Collection Management for MongoDB
"""
import asyncio
from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorDatabase, AsyncIOMotorCollection
from typing import List, Dict, Optional
import logging

logger = logging.getLogger(__name__)

class ContractCollection:
    """Manages contract documents in MongoDB"""
    
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.collection: AsyncIOMotorCollection = db.contracts
    
    async def create_indexes(self):
        """Create indexes for better query performance"""
        try:
            # Create indexes for common query patterns
            await self.collection.create_index([("payor", 1)])
            await self.collection.create_index([("status", 1)])
            await self.collection.create_index([("upload_date", -1)])
            await self.collection.create_index([("payor", 1), ("status", 1)])
            # Create sparse unique index on document_id (allows nulls but enforces uniqueness when present)
            await self.collection.create_index([("document_id", 1)], unique=True, sparse=True)
            logger.info("✅ Contract collection indexes created")
        except Exception as e:
            logger.error(f"❌ Error creating contract indexes: {e}")
    
    async def add_contract(self, contract_data: Dict) -> Optional[str]:
        """Add a new contract document"""
        try:
            # Ensure document_id is present and not null
            if not contract_data.get("document_id"):
                timestamp = datetime.now().isoformat().replace(":", "-").replace(".", "-")
                filename = contract_data.get("original_filename", "unknown")
                base_name = filename.split('.')[0] if '.' in filename else filename
                contract_data["document_id"] = f"contract_{base_name}_{timestamp}"
                logger.info(f"Generated document_id: {contract_data['document_id']}")
            
            # Ensure required fields
            contract_data.update({
                "status": "active",
                "created_at": datetime.now(),
                "updated_at": datetime.now()
            })
            
            result = await self.collection.insert_one(contract_data)
            logger.info(f"✅ Contract added: {contract_data.get('document_id', 'Unknown')}")
            return str(result.inserted_id)
        except Exception as e:
            logger.error(f"❌ Error adding contract: {e}")
            return None
    
    async def search_contracts(self, filters: Dict) -> List[Dict]:
        """Search contracts based on filters"""
        try:
            query = {"status": "active"}
            
            # Add payor filter
            if filters.get("payors"):
                query["payor"] = {"$in": filters["payors"]}
            
            # Add financial class filter
            if filters.get("financial_classes"):
                query["financial_classes"] = {"$elemMatch": {"$in": filters["financial_classes"]}}
            
            # Add taxonomy filter
            if filters.get("taxonomies"):
                query["taxonomies"] = {"$elemMatch": {"$in": filters["taxonomies"]}}
            
            # Add date filters
            if filters.get("upload_date_from") or filters.get("upload_date_to"):
                date_filter = {}
                if filters.get("upload_date_from"):
                    date_filter["$gte"] = datetime.fromisoformat(filters["upload_date_from"])
                if filters.get("upload_date_to"):
                    date_filter["$lte"] = datetime.fromisoformat(filters["upload_date_to"])
                query["upload_date"] = date_filter
            
            # Execute search
            contracts = []
            async for contract in self.collection.find(query).sort("upload_date", -1):
                contract["_id"] = str(contract["_id"])
                # Convert datetime objects to ISO strings
                if "upload_date" in contract and contract["upload_date"]:
                    contract["upload_date"] = contract["upload_date"].isoformat()
                if "created_at" in contract and contract["created_at"]:
                    contract["created_at"] = contract["created_at"].isoformat()
                if "updated_at" in contract and contract["updated_at"]:
                    contract["updated_at"] = contract["updated_at"].isoformat()
                contracts.append(contract)
            
            logger.info(f"✅ Found {len(contracts)} contracts matching filters")
            return contracts
            
        except Exception as e:
            logger.error(f"❌ Error searching contracts: {e}")
            return []
    
    async def get_contract_by_id(self, contract_id: str) -> Optional[Dict]:
        """Get a contract by its document_id"""
        try:
            contract = await self.collection.find_one({"document_id": contract_id, "status": "active"})
            if contract:
                contract["_id"] = str(contract["_id"])
                # Convert datetime objects to ISO strings
                if "upload_date" in contract and contract["upload_date"]:
                    contract["upload_date"] = contract["upload_date"].isoformat()
                if "created_at" in contract and contract["created_at"]:
                    contract["created_at"] = contract["created_at"].isoformat()
                if "updated_at" in contract and contract["updated_at"]:
                    contract["updated_at"] = contract["updated_at"].isoformat()
                return contract
            return None
        except Exception as e:
            logger.error(f"❌ Error getting contract {contract_id}: {e}")
            return None
    
    async def update_contract_status(self, document_id: str, status: str) -> bool:
        """Update contract status"""
        try:
            result = await self.collection.update_one(
                {"document_id": document_id},
                {"$set": {"status": status, "updated_at": datetime.now()}}
            )
            return result.modified_count > 0
        except Exception as e:
            logger.error(f"❌ Error updating contract status: {e}")
            return False

# Utility function to get collection instance
def get_contract_collection(db: AsyncIOMotorDatabase) -> ContractCollection:
    """Get ContractCollection instance"""
    return ContractCollection(db)
