"""
Enhanced Contract Collection Management
Handles both contracts (parent) and documents (children) with proper relationships
"""

import asyncio
from datetime import datetime, date, timedelta
from motor.motor_asyncio import AsyncIOMotorDatabase, AsyncIOMotorCollection
from typing import List, Dict, Optional, Any
import logging
from bson import ObjectId
from models.enhanced_contract import (
    EnhancedContract, 
    ContractDocument, 
    DocumentMetadata,
    ContractStatus,
    DocumentType,
    ContractType
)

logger = logging.getLogger(__name__)


class EnhancedContractCollection:
    """Manages enhanced contracts in MongoDB with proper parent-child relationships"""
    
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.contracts_collection: AsyncIOMotorCollection = db.enhanced_contracts
        self.documents_collection: AsyncIOMotorCollection = db.contract_documents
    
    async def create_indexes(self):
        """Create indexes for optimal query performance"""
        try:
            # Contract collection indexes
            await self.contracts_collection.create_index([("contract_number", 1)], unique=True)
            await self.contracts_collection.create_index([("payor_name", 1)])
            await self.contracts_collection.create_index([("contract_type", 1)])
            await self.contracts_collection.create_index([("status", 1)])
            await self.contracts_collection.create_index([("effective_date", 1)])
            await self.contracts_collection.create_index([("expiration_date", 1)])
            await self.contracts_collection.create_index([("created_at", -1)])
            await self.contracts_collection.create_index([("payor_name", 1), ("status", 1)])
            await self.contracts_collection.create_index([("contract_type", 1), ("status", 1)])
            await self.contracts_collection.create_index([("tags", 1)])
            await self.contracts_collection.create_index([("categories", 1)])
            
            # Document collection indexes
            await self.documents_collection.create_index([("contract_id", 1)])
            await self.documents_collection.create_index([("document_type", 1)])
            await self.documents_collection.create_index([("metadata.document_id", 1)], unique=True)
            await self.documents_collection.create_index([("contract_id", 1), ("document_sequence", 1)])
            await self.documents_collection.create_index([("contract_id", 1), ("document_type", 1)])
            await self.documents_collection.create_index([("metadata.upload_date", -1)])
            await self.documents_collection.create_index([("status", 1)])
            await self.documents_collection.create_index([("effective_date", 1)])
            
            logger.info("✅ Enhanced contract collection indexes created")
        except Exception as e:
            logger.error(f"❌ Error creating enhanced contract indexes: {e}")
    
    # Contract CRUD Operations
    
    async def create_contract(self, contract_data: Dict[str, Any]) -> Optional[str]:
        """Create a new contract"""
        try:
            # Ensure required fields and defaults
            contract_data.update({
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
                "version": 1,
                "document_count": 0,
                "documents": []
            })
            
            # Validate contract_number uniqueness
            existing = await self.contracts_collection.find_one({"contract_number": contract_data["contract_number"]})
            if existing:
                raise ValueError(f"Contract number {contract_data['contract_number']} already exists")
            
            result = await self.contracts_collection.insert_one(contract_data)
            contract_id = str(result.inserted_id)
            
            logger.info(f"✅ Enhanced contract created: {contract_id}")
            return contract_id
            
        except Exception as e:
            logger.error(f"❌ Error creating enhanced contract: {e}")
            return None
    
    async def get_contract(self, contract_id: str) -> Optional[Dict[str, Any]]:
        """Get contract by ID"""
        try:
            if not ObjectId.is_valid(contract_id):
                return None
            
            contract = await self.contracts_collection.find_one({"_id": ObjectId(contract_id)})
            return contract
            
        except Exception as e:
            logger.error(f"❌ Error retrieving contract {contract_id}: {e}")
            return None
    
    async def get_contract_by_number(self, contract_number: str) -> Optional[Dict[str, Any]]:
        """Get contract by contract number"""
        try:
            contract = await self.contracts_collection.find_one({"contract_number": contract_number})
            return contract
            
        except Exception as e:
            logger.error(f"❌ Error retrieving contract by number {contract_number}: {e}")
            return None
    
    async def update_contract(self, contract_id: str, update_data: Dict[str, Any]) -> bool:
        """Update contract"""
        try:
            if not ObjectId.is_valid(contract_id):
                return False
            
            update_data["updated_at"] = datetime.utcnow()
            
            result = await self.contracts_collection.update_one(
                {"_id": ObjectId(contract_id)},
                {"$set": update_data}
            )
            
            success = result.modified_count > 0
            if success:
                logger.info(f"✅ Contract updated: {contract_id}")
            
            return success
            
        except Exception as e:
            logger.error(f"❌ Error updating contract {contract_id}: {e}")
            return False
    
    async def search_contracts(self, filters: Dict[str, Any] = None, 
                             skip: int = 0, limit: int = 50) -> List[Dict[str, Any]]:
        """Search contracts with filters"""
        try:
            query = {}
            
            if filters:
                # Build MongoDB query from filters
                if "payor_name" in filters:
                    query["payor_name"] = {"$regex": filters["payor_name"], "$options": "i"}
                
                if "contract_type" in filters:
                    query["contract_type"] = filters["contract_type"]
                
                if "status" in filters:
                    query["status"] = filters["status"]
                
                if "tags" in filters:
                    query["tags"] = {"$in": filters["tags"]}
                
                if "categories" in filters:
                    query["categories"] = {"$in": filters["categories"]}
                
                if "effective_date_from" in filters:
                    query["effective_date"] = {"$gte": filters["effective_date_from"]}
                
                if "effective_date_to" in filters:
                    if "effective_date" not in query:
                        query["effective_date"] = {}
                    query["effective_date"]["$lte"] = filters["effective_date_to"]
                
                if "expiring_within_days" in filters:
                    days = filters["expiring_within_days"]
                    future_date = datetime.utcnow() + timedelta(days=days)
                    query["expiration_date"] = {"$lte": future_date}
                    query["is_evergreen"] = False
            
            logger.info(f"🔍 Search query: {query}")
            cursor = self.contracts_collection.find(query).skip(skip).limit(limit).sort("created_at", -1)
            contracts = await cursor.to_list(length=limit)
            
            logger.info(f"✅ Found {len(contracts)} contracts matching filters")
            return contracts
            
        except Exception as e:
            logger.error(f"❌ Error searching contracts: {e}")
            return []
    
    # Document CRUD Operations
    
    async def add_document(self, contract_id: str, document_data: Dict[str, Any]) -> Optional[str]:
        """Add a document to a contract"""
        try:
            if not ObjectId.is_valid(contract_id):
                return None
            
            # Check if contract exists
            contract = await self.get_contract(contract_id)
            if not contract:
                raise ValueError(f"Contract {contract_id} not found")
            
            # Generate document sequence number
            doc_count = await self.documents_collection.count_documents({"contract_id": ObjectId(contract_id)})
            document_sequence = doc_count + 1
            
            # Prepare document data
            document_data.update({
                "contract_id": ObjectId(contract_id),
                "document_sequence": document_sequence,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
                "status": "active"
            })
            
            # Insert document
            result = await self.documents_collection.insert_one(document_data)
            document_id = str(result.inserted_id)
            
            # Update contract document count and references
            await self.contracts_collection.update_one(
                {"_id": ObjectId(contract_id)},
                {
                    "$push": {"documents": ObjectId(document_id)},
                    "$inc": {"document_count": 1},
                    "$set": {"updated_at": datetime.utcnow()}
                }
            )
            
            logger.info(f"✅ Document added to contract {contract_id}: {document_id}")
            return document_id
            
        except Exception as e:
            logger.error(f"❌ Error adding document to contract {contract_id}: {e}")
            return None
    
    async def get_document(self, document_id: str) -> Optional[Dict[str, Any]]:
        """Get document by ID"""
        try:
            if not ObjectId.is_valid(document_id):
                return None
            
            document = await self.documents_collection.find_one({"_id": ObjectId(document_id)})
            return document
            
        except Exception as e:
            logger.error(f"❌ Error retrieving document {document_id}: {e}")
            return None
    
    async def get_contract_documents(self, contract_id: str, 
                                   document_type: Optional[str] = None) -> List[Dict[str, Any]]:
        """Get all documents for a contract"""
        try:
            if not ObjectId.is_valid(contract_id):
                return []
            
            query = {"contract_id": ObjectId(contract_id)}
            if document_type:
                query["document_type"] = document_type
            
            cursor = self.documents_collection.find(query).sort("document_sequence", 1)
            documents = await cursor.to_list(length=None)
            
            logger.info(f"✅ Found {len(documents)} documents for contract {contract_id}")
            return documents
            
        except Exception as e:
            logger.error(f"❌ Error retrieving documents for contract {contract_id}: {e}")
            return []
    
    async def update_document(self, document_id: str, update_data: Dict[str, Any]) -> bool:
        """Update document"""
        try:
            if not ObjectId.is_valid(document_id):
                return False
            
            update_data["updated_at"] = datetime.utcnow()
            
            result = await self.documents_collection.update_one(
                {"_id": ObjectId(document_id)},
                {"$set": update_data}
            )
            
            success = result.modified_count > 0
            if success:
                logger.info(f"✅ Document updated: {document_id}")
            
            return success
            
        except Exception as e:
            logger.error(f"❌ Error updating document {document_id}: {e}")
            return False
    
    async def delete_document(self, document_id: str) -> bool:
        """Delete document and update contract references"""
        try:
            if not ObjectId.is_valid(document_id):
                return False
            
            # Get document to find contract_id
            document = await self.get_document(document_id)
            if not document:
                return False
            
            contract_id = document["contract_id"]
            
            # Delete document
            result = await self.documents_collection.delete_one({"_id": ObjectId(document_id)})
            
            if result.deleted_count > 0:
                # Update contract document count and references
                await self.contracts_collection.update_one(
                    {"_id": contract_id},
                    {
                        "$pull": {"documents": ObjectId(document_id)},
                        "$inc": {"document_count": -1},
                        "$set": {"updated_at": datetime.utcnow()}
                    }
                )
                
                logger.info(f"✅ Document deleted: {document_id}")
                return True
            
            return False
            
        except Exception as e:
            logger.error(f"❌ Error deleting document {document_id}: {e}")
            return False
    
    # Analytics and Reporting
    
    async def get_contract_statistics(self) -> Dict[str, Any]:
        """Get contract statistics"""
        try:
            pipeline = [
                {
                    "$group": {
                        "_id": None,
                        "total_contracts": {"$sum": 1},
                        "active_contracts": {
                            "$sum": {"$cond": [{"$eq": ["$status", "active"]}, 1, 0]}
                        },
                        "draft_contracts": {
                            "$sum": {"$cond": [{"$eq": ["$status", "draft"]}, 1, 0]}
                        },
                        "expired_contracts": {
                            "$sum": {"$cond": [{"$eq": ["$status", "expired"]}, 1, 0]}
                        }
                    }
                }
            ]
            
            result = await self.contracts_collection.aggregate(pipeline).to_list(length=1)
            stats = result[0] if result else {}
            
            # Get contract type distribution
            type_pipeline = [
                {"$group": {"_id": "$contract_type", "count": {"$sum": 1}}},
                {"$sort": {"count": -1}}
            ]
            
            type_stats = await self.contracts_collection.aggregate(type_pipeline).to_list(length=None)
            stats["contract_types"] = {item["_id"]: item["count"] for item in type_stats}
            
            # Get payor distribution
            payor_pipeline = [
                {"$group": {"_id": "$payor_name", "count": {"$sum": 1}}},
                {"$sort": {"count": -1}},
                {"$limit": 10}
            ]
            
            payor_stats = await self.contracts_collection.aggregate(payor_pipeline).to_list(length=10)
            stats["top_payors"] = {item["_id"]: item["count"] for item in payor_stats}
            
            return stats
            
        except Exception as e:
            logger.error(f"❌ Error getting contract statistics: {e}")
            return {}
    
    async def get_expiring_contracts(self, days_ahead: int = 90) -> List[Dict[str, Any]]:
        """Get contracts expiring within specified days"""
        try:
            from datetime import timedelta
            
            future_date = datetime.utcnow().date() + timedelta(days=days_ahead)
            
            query = {
                "is_evergreen": False,
                "expiration_date": {"$lte": future_date, "$gte": datetime.utcnow().date()},
                "status": "active"
            }
            
            cursor = self.contracts_collection.find(query).sort("expiration_date", 1)
            contracts = await cursor.to_list(length=None)
            
            logger.info(f"✅ Found {len(contracts)} contracts expiring within {days_ahead} days")
            return contracts
            
        except Exception as e:
            logger.error(f"❌ Error getting expiring contracts: {e}")
            return []


def get_enhanced_contract_collection(db: AsyncIOMotorDatabase) -> EnhancedContractCollection:
    """Factory function to get enhanced contract collection instance"""
    return EnhancedContractCollection(db)
