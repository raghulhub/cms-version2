"""
Master Data Collections
MongoDB collection operations for contract master data entities
"""

import logging
from typing import List, Optional, Dict, Any, Union
from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorDatabase, AsyncIOMotorCollection
from pymongo import IndexModel, ASCENDING, DESCENDING, TEXT
from bson import ObjectId

from models.master_data import (
    ContractType, ContractTypeCreate, ContractTypeUpdate, ContractTypeResponse,
    ContractSite, ContractSiteCreate, ContractSiteUpdate, ContractSiteResponse,
    ContractSpecialist, ContractSpecialistCreate, ContractSpecialistUpdate, ContractSpecialistResponse,
    Negotiator, NegotiatorCreate, NegotiatorUpdate, NegotiatorResponse,
    BaseStatus, PyObjectId
)

logger = logging.getLogger(__name__)


class BaseMasterDataCollection:
    """
    Base class for master data collection operations
    
    Provides common CRUD operations for all master data entities
    with standardized error handling and validation.
    """
    
    def __init__(self, database: AsyncIOMotorDatabase, collection_name: str, model_class):
        """
        Initialize the master data collection
        
        Args:
            database: MongoDB database instance
            collection_name: Name of the MongoDB collection
            model_class: Pydantic model class for this collection
        """
        self.db = database
        self.collection: AsyncIOMotorCollection = database[collection_name]
        self.model_class = model_class
        
    async def ensure_indexes(self):
        """Create necessary indexes for the collection"""
        indexes = [
            IndexModel([("code", ASCENDING)], unique=True),
            IndexModel([("name", TEXT)]),
            IndexModel([("status", ASCENDING)]),
            IndexModel([("sort_order", ASCENDING)]),
            IndexModel([("created_at", DESCENDING)]),
            IndexModel([("updated_at", DESCENDING)])
        ]
        
        try:
            await self.collection.create_indexes(indexes)
            logger.info(f"Indexes created for {self.collection.name}")
        except Exception as e:
            logger.error(f"Error creating indexes for {self.collection.name}: {e}")
            raise

    async def create(self, data: Dict[str, Any], user_id: Optional[str] = None) -> Dict[str, Any]:
        """
        Create a new master data record
        
        Args:
            data: Record data
            user_id: ID of user creating the record
            
        Returns:
            Dict: Created record
        """
        try:
            # Add audit fields
            now = datetime.utcnow()
            data.update({
                "created_by": PyObjectId(user_id) if user_id else None,
                "created_at": now,
                "updated_by": PyObjectId(user_id) if user_id else None,
                "updated_at": now
            })
            
            # Validate with Pydantic model
            validated_data = self.model_class(**data)
            
            # Convert to dict for MongoDB
            doc_data = validated_data.model_dump(by_alias=True, exclude_none=False)
            
            # Insert into database
            result = await self.collection.insert_one(doc_data)
            
            # Retrieve and return the created document
            created_doc = await self.collection.find_one({"_id": result.inserted_id})
            logger.info(f"Created {self.collection.name} with ID: {result.inserted_id}")
            
            return created_doc
            
        except Exception as e:
            logger.error(f"Error creating {self.collection.name}: {e}")
            raise

    async def get_by_id(self, record_id: str) -> Optional[Dict[str, Any]]:
        """
        Retrieve a record by ID
        
        Args:
            record_id: Record ID to retrieve
            
        Returns:
            Dict: Record data or None if not found
        """
        try:
            if not ObjectId.is_valid(record_id):
                return None
                
            doc = await self.collection.find_one({"_id": ObjectId(record_id)})
            return doc
            
        except Exception as e:
            logger.error(f"Error retrieving {self.collection.name} by ID {record_id}: {e}")
            raise

    async def get_by_code(self, code: str) -> Optional[Dict[str, Any]]:
        """
        Retrieve a record by code
        
        Args:
            code: Record code to retrieve
            
        Returns:
            Dict: Record data or None if not found
        """
        try:
            doc = await self.collection.find_one({"code": code.upper()})
            return doc
            
        except Exception as e:
            logger.error(f"Error retrieving {self.collection.name} by code {code}: {e}")
            raise

    async def get_all(self, 
                      status: Optional[BaseStatus] = None,
                      skip: int = 0, 
                      limit: int = 100,
                      sort_by: str = "sort_order",
                      sort_order: int = 1) -> List[Dict[str, Any]]:
        """
        Retrieve all records with optional filtering and pagination
        
        Args:
            status: Filter by status
            skip: Number of records to skip
            limit: Maximum number of records to return
            sort_by: Field to sort by
            sort_order: Sort order (1 for ascending, -1 for descending)
            
        Returns:
            List[Dict]: List of records
        """
        try:
            query = {}
            if status:
                query["status"] = status.value
            
            cursor = self.collection.find(query).sort(sort_by, sort_order).skip(skip).limit(limit)
            docs = await cursor.to_list(length=limit)
            
            return docs
            
        except Exception as e:
            logger.error(f"Error retrieving {self.collection.name} records: {e}")
            raise

    async def update(self, record_id: str, data: Dict[str, Any], user_id: Optional[str] = None) -> Optional[Dict[str, Any]]:
        """
        Update an existing record
        
        Args:
            record_id: ID of record to update
            data: Updated data
            user_id: ID of user making the update
            
        Returns:
            Dict: Updated record or None if not found
        """
        try:
            if not ObjectId.is_valid(record_id):
                return None
            
            # Add audit fields
            data.update({
                "updated_by": PyObjectId(user_id) if user_id else None,
                "updated_at": datetime.utcnow()
            })
            
            # Remove None values
            data = {k: v for k, v in data.items() if v is not None}
            
            result = await self.collection.update_one(
                {"_id": ObjectId(record_id)},
                {"$set": data}
            )
            
            if result.matched_count == 0:
                return None
            
            # Return updated document
            updated_doc = await self.collection.find_one({"_id": ObjectId(record_id)})
            logger.info(f"Updated {self.collection.name} with ID: {record_id}")
            
            return updated_doc
            
        except Exception as e:
            logger.error(f"Error updating {self.collection.name} {record_id}: {e}")
            raise

    async def delete(self, record_id: str) -> bool:
        """
        Delete a record (soft delete by setting status to ARCHIVED)
        
        Args:
            record_id: ID of record to delete
            
        Returns:
            bool: True if deleted, False if not found
        """
        try:
            if not ObjectId.is_valid(record_id):
                return False
            
            result = await self.collection.update_one(
                {"_id": ObjectId(record_id)},
                {"$set": {
                    "status": BaseStatus.ARCHIVED.value,
                    "updated_at": datetime.utcnow()
                }}
            )
            
            if result.matched_count > 0:
                logger.info(f"Soft deleted {self.collection.name} with ID: {record_id}")
                return True
            
            return False
            
        except Exception as e:
            logger.error(f"Error deleting {self.collection.name} {record_id}: {e}")
            raise

    async def hard_delete(self, record_id: str) -> bool:
        """
        Permanently delete a record
        
        Args:
            record_id: ID of record to delete
            
        Returns:
            bool: True if deleted, False if not found
        """
        try:
            if not ObjectId.is_valid(record_id):
                return False
            
            result = await self.collection.delete_one({"_id": ObjectId(record_id)})
            
            if result.deleted_count > 0:
                logger.info(f"Hard deleted {self.collection.name} with ID: {record_id}")
                return True
            
            return False
            
        except Exception as e:
            logger.error(f"Error hard deleting {self.collection.name} {record_id}: {e}")
            raise

    async def search(self, 
                     query: str, 
                     status: Optional[BaseStatus] = None,
                     skip: int = 0, 
                     limit: int = 50) -> List[Dict[str, Any]]:
        """
        Search records by text
        
        Args:
            query: Search query
            status: Filter by status
            skip: Number of records to skip
            limit: Maximum number of records to return
            
        Returns:
            List[Dict]: List of matching records
        """
        try:
            search_filter = {"$text": {"$search": query}}
            
            if status:
                search_filter["status"] = status.value
            
            cursor = self.collection.find(
                search_filter,
                {"score": {"$meta": "textScore"}}
            ).sort([("score", {"$meta": "textScore"})]).skip(skip).limit(limit)
            
            docs = await cursor.to_list(length=limit)
            return docs
            
        except Exception as e:
            logger.error(f"Error searching {self.collection.name}: {e}")
            raise

    async def count(self, status: Optional[BaseStatus] = None) -> int:
        """
        Count records with optional status filter
        
        Args:
            status: Filter by status
            
        Returns:
            int: Number of records
        """
        try:
            query = {}
            if status:
                query["status"] = status.value
            
            count = await self.collection.count_documents(query)
            return count
            
        except Exception as e:
            logger.error(f"Error counting {self.collection.name} records: {e}")
            raise


class ContractTypeCollection(BaseMasterDataCollection):
    """Contract Type collection management"""
    
    def __init__(self, database: AsyncIOMotorDatabase):
        super().__init__(database, "contract_types", ContractType)
    
    async def ensure_indexes(self):
        """Create specific indexes for contract types"""
        await super().ensure_indexes()
        
        # Additional indexes specific to contract types
        additional_indexes = [
            IndexModel([("category", ASCENDING)]),
            IndexModel([("is_evergreen_allowed", ASCENDING)]),
            IndexModel([("requires_renewal_notice", ASCENDING)])
        ]
        
        try:
            await self.collection.create_indexes(additional_indexes)
            logger.info("Contract type specific indexes created")
        except Exception as e:
            logger.error(f"Error creating contract type indexes: {e}")
            raise

    async def get_by_category(self, category: str, status: BaseStatus = BaseStatus.ACTIVE) -> List[Dict[str, Any]]:
        """Get contract types by category"""
        try:
            cursor = self.collection.find({
                "category": category,
                "status": status.value
            }).sort("sort_order", 1)
            
            docs = await cursor.to_list(length=None)
            return docs
            
        except Exception as e:
            logger.error(f"Error retrieving contract types by category {category}: {e}")
            raise


class ContractSiteCollection(BaseMasterDataCollection):
    """Contract Site collection management"""
    
    def __init__(self, database: AsyncIOMotorDatabase):
        super().__init__(database, "contract_sites", ContractSite)
    
    async def ensure_indexes(self):
        """Create specific indexes for contract sites"""
        await super().ensure_indexes()
        
        # Additional indexes specific to contract sites
        additional_indexes = [
            IndexModel([("category", ASCENDING)]),
            IndexModel([("facility_id", ASCENDING)]),
            IndexModel([("city", ASCENDING)]),
            IndexModel([("state", ASCENDING)]),
            IndexModel([("is_trauma_center", ASCENDING)])
        ]
        
        try:
            await self.collection.create_indexes(additional_indexes)
            logger.info("Contract site specific indexes created")
        except Exception as e:
            logger.error(f"Error creating contract site indexes: {e}")
            raise

    async def get_by_category(self, category: str, status: BaseStatus = BaseStatus.ACTIVE) -> List[Dict[str, Any]]:
        """Get contract sites by category"""
        try:
            cursor = self.collection.find({
                "category": category,
                "status": status.value
            }).sort("sort_order", 1)
            
            docs = await cursor.to_list(length=None)
            return docs
            
        except Exception as e:
            logger.error(f"Error retrieving contract sites by category {category}: {e}")
            raise

    async def get_by_location(self, city: Optional[str] = None, state: Optional[str] = None) -> List[Dict[str, Any]]:
        """Get contract sites by location"""
        try:
            query = {"status": BaseStatus.ACTIVE.value}
            
            if city:
                query["city"] = {"$regex": city, "$options": "i"}
            if state:
                query["state"] = {"$regex": state, "$options": "i"}
            
            cursor = self.collection.find(query).sort("sort_order", 1)
            docs = await cursor.to_list(length=None)
            return docs
            
        except Exception as e:
            logger.error(f"Error retrieving contract sites by location: {e}")
            raise


class ContractSpecialistCollection(BaseMasterDataCollection):
    """Contract Specialist collection management"""
    
    def __init__(self, database: AsyncIOMotorDatabase):
        super().__init__(database, "contract_specialists", ContractSpecialist)
    
    async def ensure_indexes(self):
        """Create specific indexes for contract specialists"""
        await super().ensure_indexes()
        
        # Additional indexes specific to contract specialists
        additional_indexes = [
            IndexModel([("role", ASCENDING)]),
            IndexModel([("department", ASCENDING)]),
            IndexModel([("availability_status", ASCENDING)]),
            IndexModel([("current_workload", ASCENDING)]),
            IndexModel([("employee_id", ASCENDING)])
        ]
        
        try:
            await self.collection.create_indexes(additional_indexes)
            logger.info("Contract specialist specific indexes created")
        except Exception as e:
            logger.error(f"Error creating contract specialist indexes: {e}")
            raise

    async def get_by_role(self, role: str, status: BaseStatus = BaseStatus.ACTIVE) -> List[Dict[str, Any]]:
        """Get contract specialists by role"""
        try:
            cursor = self.collection.find({
                "role": role,
                "status": status.value,
                "availability_status": BaseStatus.ACTIVE.value
            }).sort([("current_workload", 1), ("sort_order", 1)])
            
            docs = await cursor.to_list(length=None)
            return docs
            
        except Exception as e:
            logger.error(f"Error retrieving contract specialists by role {role}: {e}")
            raise

    async def get_available_specialists(self, max_workload_threshold: Optional[int] = None) -> List[Dict[str, Any]]:
        """Get available specialists with capacity for more contracts"""
        try:
            query = {
                "status": BaseStatus.ACTIVE.value,
                "availability_status": BaseStatus.ACTIVE.value
            }
            
            # Add workload filter if max_contracts is set
            if max_workload_threshold:
                query["$expr"] = {
                    "$and": [
                        {"$ne": ["$max_contracts", None]},
                        {"$lt": ["$current_workload", "$max_contracts"]},
                        {"$lt": ["$current_workload", max_workload_threshold]}
                    ]
                }
            
            cursor = self.collection.find(query).sort([("current_workload", 1), ("sort_order", 1)])
            docs = await cursor.to_list(length=None)
            return docs
            
        except Exception as e:
            logger.error(f"Error retrieving available contract specialists: {e}")
            raise

    async def update_workload(self, specialist_id: str, workload_change: int) -> bool:
        """Update specialist's current workload"""
        try:
            if not ObjectId.is_valid(specialist_id):
                return False
            
            result = await self.collection.update_one(
                {"_id": ObjectId(specialist_id)},
                {
                    "$inc": {"current_workload": workload_change},
                    "$set": {"updated_at": datetime.utcnow()}
                }
            )
            
            return result.matched_count > 0
            
        except Exception as e:
            logger.error(f"Error updating workload for specialist {specialist_id}: {e}")
            raise


class NegotiatorCollection(BaseMasterDataCollection):
    """Negotiator collection management"""
    
    def __init__(self, database: AsyncIOMotorDatabase):
        super().__init__(database, "negotiators", Negotiator)
    
    async def ensure_indexes(self):
        """Create specific indexes for negotiators"""
        await super().ensure_indexes()
        
        # Additional indexes specific to negotiators
        additional_indexes = [
            IndexModel([("negotiator_type", ASCENDING)]),
            IndexModel([("organization", ASCENDING)]),
            IndexModel([("success_rate", DESCENDING)]),
            IndexModel([("contracts_negotiated", DESCENDING)])
        ]
        
        try:
            await self.collection.create_indexes(additional_indexes)
            logger.info("Negotiator specific indexes created")
        except Exception as e:
            logger.error(f"Error creating negotiator indexes: {e}")
            raise

    async def get_by_type(self, negotiator_type: str, status: BaseStatus = BaseStatus.ACTIVE) -> List[Dict[str, Any]]:
        """Get negotiators by type"""
        try:
            cursor = self.collection.find({
                "negotiator_type": negotiator_type,
                "status": status.value
            }).sort([("success_rate", -1), ("sort_order", 1)])
            
            docs = await cursor.to_list(length=None)
            return docs
            
        except Exception as e:
            logger.error(f"Error retrieving negotiators by type {negotiator_type}: {e}")
            raise

    async def get_top_performers(self, limit: int = 10) -> List[Dict[str, Any]]:
        """Get top performing negotiators by success rate"""
        try:
            cursor = self.collection.find({
                "status": BaseStatus.ACTIVE.value,
                "success_rate": {"$exists": True, "$ne": None}
            }).sort([("success_rate", -1), ("contracts_negotiated", -1)]).limit(limit)
            
            docs = await cursor.to_list(length=limit)
            return docs
            
        except Exception as e:
            logger.error(f"Error retrieving top performing negotiators: {e}")
            raise

    async def update_performance(self, negotiator_id: str, contracts_negotiated: int, 
                               success_rate: Optional[float] = None, 
                               average_negotiation_days: Optional[int] = None) -> bool:
        """Update negotiator's performance metrics"""
        try:
            if not ObjectId.is_valid(negotiator_id):
                return False
            
            update_data = {
                "contracts_negotiated": contracts_negotiated,
                "updated_at": datetime.utcnow()
            }
            
            if success_rate is not None:
                update_data["success_rate"] = success_rate
            if average_negotiation_days is not None:
                update_data["average_negotiation_days"] = average_negotiation_days
            
            result = await self.collection.update_one(
                {"_id": ObjectId(negotiator_id)},
                {"$set": update_data}
            )
            
            return result.matched_count > 0
            
        except Exception as e:
            logger.error(f"Error updating performance for negotiator {negotiator_id}: {e}")
            raise


class MasterDataManager:
    """
    Centralized manager for all master data collections
    Provides unified access to all master data operations
    """
    
    def __init__(self, database: AsyncIOMotorDatabase):
        """Initialize all master data collections"""
        self.db = database
        self.contract_types = ContractTypeCollection(database)
        self.contract_sites = ContractSiteCollection(database)
        self.contract_specialists = ContractSpecialistCollection(database)
        self.negotiators = NegotiatorCollection(database)
    
    async def initialize_all_indexes(self):
        """Initialize indexes for all master data collections"""
        try:
            await self.contract_types.ensure_indexes()
            await self.contract_sites.ensure_indexes()
            await self.contract_specialists.ensure_indexes()
            await self.negotiators.ensure_indexes()
            logger.info("All master data indexes initialized successfully")
        except Exception as e:
            logger.error(f"Error initializing master data indexes: {e}")
            raise
    
    async def get_all_master_data(self) -> Dict[str, List[Dict[str, Any]]]:
        """Get all active master data for dropdown population"""
        try:
            result = {
                "contract_types": await self.contract_types.get_all(status=BaseStatus.ACTIVE),
                "contract_sites": await self.contract_sites.get_all(status=BaseStatus.ACTIVE),
                "contract_specialists": await self.contract_specialists.get_all(status=BaseStatus.ACTIVE),
                "negotiators": await self.negotiators.get_all(status=BaseStatus.ACTIVE)
            }
            return result
        except Exception as e:
            logger.error(f"Error retrieving all master data: {e}")
            raise
