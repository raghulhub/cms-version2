"""
Healthcare Contract Collection
MongoDB collection operations for healthcare contracts with comprehensive validation
"""

import logging
from typing import List, Optional, Dict, Any
from datetime import datetime, date
from motor.motor_asyncio import AsyncIOMotorDatabase, AsyncIOMotorCollection
from pymongo import IndexModel, ASCENDING, DESCENDING, TEXT
from bson import ObjectId

from models.healthcare_contract import (
    HealthcareContract, 
    HealthcareContractCreate, 
    HealthcareContractUpdate,
    ContractStatus,
    FileType,
    PyObjectId
)

logger = logging.getLogger(__name__)


class HealthcareContractCollection:
    """
    Healthcare Contract Collection Manager
    
    Provides comprehensive CRUD operations, indexing, and business logic
    for healthcare contracts with audit trails and validation.
    """
    
    def __init__(self, database: AsyncIOMotorDatabase):
        """
        Initialize the healthcare contract collection
        
        Args:
            database: MongoDB database instance
        """
        self.db = database
        self.collection: AsyncIOMotorCollection = database.healthcare_contracts
        
    def _convert_doc_dates(self, doc: Dict[str, Any]) -> Dict[str, Any]:
        """Convert datetime objects back to date objects for model compatibility"""
        if doc:
            if isinstance(doc.get('start_date'), datetime):
                doc['start_date'] = doc['start_date'].date()
            if isinstance(doc.get('end_date'), datetime):
                doc['end_date'] = doc['end_date'].date()
        return doc
    
    def _prepare_contract_for_db(self, contract: HealthcareContract) -> Dict[str, Any]:
        """Prepare contract dict for MongoDB storage"""
        contract_dict = contract.dict(by_alias=True)
        
        # Convert date objects to datetime for MongoDB compatibility
        if isinstance(contract_dict.get('start_date'), date):
            contract_dict['start_date'] = datetime.combine(contract_dict['start_date'], datetime.min.time())
        if isinstance(contract_dict.get('end_date'), date):
            contract_dict['end_date'] = datetime.combine(contract_dict['end_date'], datetime.min.time())
        
        # Convert enum to string
        if hasattr(contract_dict.get('status'), 'value'):
            contract_dict['status'] = contract_dict['status'].value
        
        return contract_dict
        
    async def create_indexes(self) -> bool:
        """
        Create optimized indexes for healthcare contracts
        
        Returns:
            bool: True if indexes created successfully
        """
        try:
            indexes = [
                # Primary search indexes
                IndexModel([("name", TEXT), ("description", TEXT)], name="text_search_idx"),
                IndexModel([("payor_organization_id", ASCENDING)], name="payor_idx"),
                IndexModel([("status", ASCENDING)], name="status_idx"),
                IndexModel([("tags", ASCENDING)], name="tags_idx"),
                
                # Date-based indexes for queries and sorting
                IndexModel([("start_date", ASCENDING)], name="start_date_idx"),
                IndexModel([("end_date", ASCENDING)], name="end_date_idx"),
                IndexModel([("created_at", DESCENDING)], name="created_at_idx"),
                IndexModel([("updated_at", DESCENDING)], name="updated_at_idx"),
                
                # Compound indexes for common queries
                IndexModel([
                    ("status", ASCENDING), 
                    ("end_date", ASCENDING)
                ], name="active_expiring_idx"),
                IndexModel([
                    ("payor_organization_id", ASCENDING), 
                    ("status", ASCENDING)
                ], name="payor_status_idx"),
                IndexModel([
                    ("hospitals", ASCENDING), 
                    ("status", ASCENDING)
                ], name="hospital_status_idx"),
                
                # Evergreen contract index
                IndexModel([("is_evergreen", ASCENDING)], name="evergreen_idx"),
                
                # Contract number for quick lookups
                IndexModel([("contract_number", ASCENDING)], name="contract_number_idx", sparse=True),
                
                # Audit and tracking
                IndexModel([("created_by", ASCENDING)], name="created_by_idx"),
                IndexModel([("updated_by", ASCENDING)], name="updated_by_idx"),
                
                # Financial classes and taxonomies
                IndexModel([("financial_classes", ASCENDING)], name="financial_classes_idx"),
                IndexModel([("taxonomies.key", ASCENDING), ("taxonomies.value", ASCENDING)], name="taxonomies_idx"),
            ]
            
            await self.collection.create_indexes(indexes)
            logger.info("✅ Healthcare contract collection indexes created successfully")
            return True
            
        except Exception as e:
            logger.error(f"❌ Failed to create healthcare contract indexes: {e}")
            return False
    
    async def create_contract(self, contract_data: HealthcareContractCreate, 
                            created_by: Optional[PyObjectId] = None) -> HealthcareContract:
        """
        Create a new healthcare contract
        
        Args:
            contract_data: Contract creation data
            created_by: User ID creating the contract
            
        Returns:
            HealthcareContract: Created contract with audit trail
        """
        try:
            # Create healthcare contract instance
            contract = HealthcareContract(
                **contract_data.dict(exclude_unset=True),
                created_by=created_by,
                updated_by=created_by
            )
            
            # Add creation audit log entry
            contract.add_audit_entry(
                action="created",
                user_id=created_by,
                notes="Healthcare contract created"
            )
            
            # Insert into database - convert the contract to dict with proper encoding
            contract_dict = self._prepare_contract_for_db(contract)
            
            result = await self.collection.insert_one(contract_dict)
            contract.id = result.inserted_id
            
            logger.info(f"✅ Healthcare contract created: {contract.name} (ID: {contract.id})")
            return contract
            
        except Exception as e:
            logger.error(f"❌ Failed to create healthcare contract: {e}")
            raise
    
    async def get_contract_by_id(self, contract_id: str) -> Optional[HealthcareContract]:
        """
        Get a healthcare contract by ID
        
        Args:
            contract_id: Contract ID to search for
            
        Returns:
            HealthcareContract: Found contract or None
        """
        try:
            if not ObjectId.is_valid(contract_id):
                return None
                
            doc = await self.collection.find_one({"_id": ObjectId(contract_id)})
            if doc:
                doc = self._convert_doc_dates(doc)
                return HealthcareContract(**doc)
            return None
            
        except Exception as e:
            logger.error(f"❌ Failed to get healthcare contract {contract_id}: {e}")
            return None
    
    async def get_contract_by_number(self, contract_number: str) -> Optional[HealthcareContract]:
        """
        Get a healthcare contract by contract number
        
        Args:
            contract_number: Contract number to search for
            
        Returns:
            HealthcareContract: Found contract or None
        """
        try:
            doc = await self.collection.find_one({"contract_number": contract_number})
            if doc:
                doc = self._convert_doc_dates(doc)
                return HealthcareContract(**doc)
            return None
            
        except Exception as e:
            logger.error(f"❌ Failed to get healthcare contract by number {contract_number}: {e}")
            return None
    
    async def update_contract(self, contract_id: str, update_data: HealthcareContractUpdate,
                            updated_by: Optional[PyObjectId] = None) -> Optional[HealthcareContract]:
        """
        Update a healthcare contract with audit trail
        
        Args:
            contract_id: Contract ID to update
            update_data: Update data
            updated_by: User ID making the update
            
        Returns:
            HealthcareContract: Updated contract or None
        """
        try:
            if not ObjectId.is_valid(contract_id):
                return None
            
            # Get existing contract for audit comparison
            existing_contract = await self.get_contract_by_id(contract_id)
            if not existing_contract:
                return None
            
            # Prepare update data
            update_dict = update_data.dict(exclude_unset=True)
            if not update_dict:
                return existing_contract
            
            # Add metadata
            update_dict["updated_by"] = updated_by
            update_dict["updated_at"] = datetime.utcnow()
            
            # Perform update
            result = await self.collection.update_one(
                {"_id": ObjectId(contract_id)},
                {"$set": update_dict}
            )
            
            if result.modified_count > 0:
                # Get updated contract
                updated_contract = await self.get_contract_by_id(contract_id)
                
                # Add audit log entries for changed fields
                for field, new_value in update_dict.items():
                    if field not in ["updated_by", "updated_at"]:
                        old_value = getattr(existing_contract, field, None)
                        if old_value != new_value:
                            updated_contract.add_audit_entry(
                                action="field_updated",
                                user_id=updated_by,
                                field_changed=field,
                                old_value=old_value,
                                new_value=new_value
                            )
                
                # Save audit log updates
                await self.collection.update_one(
                    {"_id": ObjectId(contract_id)},
                    {"$set": {"audit_log": [entry.dict() for entry in updated_contract.audit_log]}}
                )
                
                logger.info(f"✅ Healthcare contract updated: {contract_id}")
                return updated_contract
            
            return existing_contract
            
        except Exception as e:
            logger.error(f"❌ Failed to update healthcare contract {contract_id}: {e}")
            return None
    
    async def delete_contract(self, contract_id: str, deleted_by: Optional[PyObjectId] = None) -> bool:
        """
        Soft delete a healthcare contract (mark as terminated)
        
        Args:
            contract_id: Contract ID to delete
            deleted_by: User ID performing the deletion
            
        Returns:
            bool: True if deleted successfully
        """
        try:
            if not ObjectId.is_valid(contract_id):
                return False
            
            # Soft delete by setting status to terminated
            update_data = HealthcareContractUpdate(
                status=ContractStatus.TERMINATED,
                updated_by=deleted_by
            )
            
            updated_contract = await self.update_contract(contract_id, update_data, deleted_by)
            
            if updated_contract:
                # Add termination audit log
                updated_contract.add_audit_entry(
                    action="terminated",
                    user_id=deleted_by,
                    notes="Contract soft deleted/terminated"
                )
                
                await self.collection.update_one(
                    {"_id": ObjectId(contract_id)},
                    {"$set": {"audit_log": [entry.dict() for entry in updated_contract.audit_log]}}
                )
                
                logger.info(f"✅ Healthcare contract terminated: {contract_id}")
                return True
            
            return False
            
        except Exception as e:
            logger.error(f"❌ Failed to delete healthcare contract {contract_id}: {e}")
            return False
    
    async def search_contracts(self, 
                             query: Optional[str] = None,
                             payor_organization_id: Optional[str] = None,
                             status: Optional[ContractStatus] = None,
                             hospital_ids: Optional[List[str]] = None,
                             tags: Optional[List[str]] = None,
                             is_evergreen: Optional[bool] = None,
                             expiring_within_days: Optional[int] = None,
                             limit: int = 100,
                             skip: int = 0) -> List[HealthcareContract]:
        """
        Search healthcare contracts with multiple filters
        
        Args:
            query: Text search query
            payor_organization_id: Filter by payor organization
            status: Filter by contract status
            hospital_ids: Filter by hospital IDs
            tags: Filter by tags
            is_evergreen: Filter by evergreen status
            expiring_within_days: Filter contracts expiring within N days
            limit: Maximum results to return
            skip: Number of results to skip
            
        Returns:
            List[HealthcareContract]: Matching contracts
        """
        try:
            filter_dict = {}
            
            # Text search
            if query:
                filter_dict["$text"] = {"$search": query}
            
            # Payor filter
            if payor_organization_id and ObjectId.is_valid(payor_organization_id):
                filter_dict["payor_organization_id"] = ObjectId(payor_organization_id)
            
            # Status filter
            if status:
                filter_dict["status"] = status.value
            
            # Hospital filter
            if hospital_ids:
                valid_hospital_ids = [ObjectId(hid) for hid in hospital_ids if ObjectId.is_valid(hid)]
                if valid_hospital_ids:
                    filter_dict["hospitals"] = {"$in": valid_hospital_ids}
            
            # Tags filter
            if tags:
                filter_dict["tags"] = {"$in": [tag.lower() for tag in tags]}
            
            # Evergreen filter
            if is_evergreen is not None:
                filter_dict["is_evergreen"] = is_evergreen
            
            # Expiration filter
            if expiring_within_days is not None:
                from datetime import timedelta
                cutoff_date = date.today() + timedelta(days=expiring_within_days)
                # Convert dates to datetime for MongoDB compatibility
                cutoff_datetime = datetime.combine(cutoff_date, datetime.min.time())
                today_datetime = datetime.combine(date.today(), datetime.min.time())
                filter_dict["end_date"] = {"$lte": cutoff_datetime, "$gte": today_datetime}
                filter_dict["is_evergreen"] = False
            
            # Execute search
            cursor = self.collection.find(filter_dict).sort("updated_at", DESCENDING).skip(skip).limit(limit)
            contracts = []
            
            async for doc in cursor:
                doc = self._convert_doc_dates(doc)
                contracts.append(HealthcareContract(**doc))
            
            logger.info(f"✅ Found {len(contracts)} healthcare contracts matching search criteria")
            return contracts
            
        except Exception as e:
            logger.error(f"❌ Failed to search healthcare contracts: {e}")
            return []
    
    async def get_contracts_by_payor(self, payor_organization_id: str, 
                                   active_only: bool = True) -> List[HealthcareContract]:
        """
        Get all contracts for a specific payor
        
        Args:
            payor_organization_id: Payor organization ID
            active_only: Return only active contracts
            
        Returns:
            List[HealthcareContract]: Payor's contracts
        """
        try:
            if not ObjectId.is_valid(payor_organization_id):
                return []
            
            filter_dict = {"payor_organization_id": ObjectId(payor_organization_id)}
            if active_only:
                filter_dict["status"] = ContractStatus.ACTIVE.value
            
            cursor = self.collection.find(filter_dict).sort("start_date", DESCENDING)
            contracts = []
            
            async for doc in cursor:
                doc = self._convert_doc_dates(doc)
                contracts.append(HealthcareContract(**doc))
            
            return contracts
            
        except Exception as e:
            logger.error(f"❌ Failed to get contracts for payor {payor_organization_id}: {e}")
            return []
    
    async def get_expiring_contracts(self, days_ahead: int = 90) -> List[HealthcareContract]:
        """
        Get contracts expiring within specified days
        
        Args:
            days_ahead: Days to look ahead for expiring contracts
            
        Returns:
            List[HealthcareContract]: Expiring contracts
        """
        try:
            from datetime import timedelta
            cutoff_date = date.today() + timedelta(days=days_ahead)
            
            # Convert dates to datetime for MongoDB compatibility
            cutoff_datetime = datetime.combine(cutoff_date, datetime.min.time())
            today_datetime = datetime.combine(date.today(), datetime.min.time())
            
            filter_dict = {
                "is_evergreen": False,
                "end_date": {"$lte": cutoff_datetime, "$gte": today_datetime},
                "status": {"$in": [ContractStatus.ACTIVE.value, ContractStatus.PENDING.value]}
            }
            
            cursor = self.collection.find(filter_dict).sort("end_date", ASCENDING)
            contracts = []
            
            async for doc in cursor:
                doc = self._convert_doc_dates(doc)
                contracts.append(HealthcareContract(**doc))
            
            logger.info(f"✅ Found {len(contracts)} contracts expiring within {days_ahead} days")
            return contracts
            
        except Exception as e:
            logger.error(f"❌ Failed to get expiring contracts: {e}")
            return []

    async def update_contract_files(self, contract_id: ObjectId, files: List) -> bool:
        """
        Update contract files after upload
        
        Args:
            contract_id: Contract ID to update
            files: List of ContractFile objects
            
        Returns:
            bool: True if update was successful
        """
        try:
            # Convert ContractFile objects to dict format for MongoDB
            files_data = []
            for file_obj in files:
                file_dict = file_obj.dict()
                # Convert ObjectIds to strings for storage
                if 'file_id' in file_dict:
                    file_dict['file_id'] = str(file_dict['file_id'])
                if 'uploaded_by' in file_dict and file_dict['uploaded_by']:
                    file_dict['uploaded_by'] = str(file_dict['uploaded_by'])
                files_data.append(file_dict)
            
            # Update contract with files
            result = await self.collection.update_one(
                {"_id": contract_id},
                {
                    "$set": {
                        "files": files_data,
                        "updated_at": datetime.utcnow()
                    }
                }
            )
            
            if result.modified_count > 0:
                logger.info(f"✅ Updated contract {contract_id} with {len(files)} files")
                return True
            else:
                logger.warning(f"⚠️ No contract found with ID {contract_id} to update files")
                return False
                
        except Exception as e:
            logger.error(f"❌ Failed to update contract files: {e}")
            return False
    
    async def get_contract_statistics(self) -> Dict[str, Any]:
        """
        Get comprehensive contract statistics
        
        Returns:
            Dict[str, Any]: Contract statistics
        """
        try:
            pipeline = [
                {
                    "$group": {
                        "_id": None,
                        "total_contracts": {"$sum": 1},
                        "active_contracts": {
                            "$sum": {"$cond": [{"$eq": ["$status", "Active"]}, 1, 0]}
                        },
                        "evergreen_contracts": {
                            "$sum": {"$cond": ["$is_evergreen", 1, 0]}
                        },
                        "expired_contracts": {
                            "$sum": {"$cond": [{"$eq": ["$status", "Expired"]}, 1, 0]}
                        },
                        "draft_contracts": {
                            "$sum": {"$cond": [{"$eq": ["$status", "Draft"]}, 1, 0]}
                        }
                    }
                }
            ]
            
            stats = await self.collection.aggregate(pipeline).to_list(length=1)
            if stats:
                return stats[0]
            
            return {
                "total_contracts": 0,
                "active_contracts": 0,
                "evergreen_contracts": 0,
                "expired_contracts": 0,
                "draft_contracts": 0
            }
            
        except Exception as e:
            logger.error(f"❌ Failed to get contract statistics: {e}")
            return {}
    
    async def search_contracts_with_pagination(
        self,
        # Enhanced search filters for the search page
        contract_type_id: Optional[str] = None,
        contract_number: Optional[str] = None,
        contracting_entity: Optional[str] = None,
        payor_organization_id: Optional[str] = None,
        contract_state: Optional[str] = None,
        status: Optional[ContractStatus] = None,
        start_date_from: Optional[date] = None,
        start_date_to: Optional[date] = None,
        end_date_from: Optional[date] = None,
        end_date_to: Optional[date] = None,
        in_intelligence_search: Optional[bool] = None,
        text_search: Optional[str] = None,
        # Pagination and sorting
        skip: int = 0,
        limit: int = 50,
        sort_by: str = "updated_at",
        sort_order: int = -1
    ) -> tuple[List[HealthcareContract], int]:
        """
        Enhanced search for contracts with pagination and total count
        
        This method provides comprehensive search functionality required for
        the contract search page with all necessary filters and pagination.
        
        Args:
            contract_type_id: Filter by contract type ID
            contract_number: Filter by contract number (partial match)
            contracting_entity: Filter by contracting entity (partial match)
            payor_organization_id: Filter by payor organization ID
            contract_state: Filter by contract state
            status: Filter by contract status
            start_date_from: Filter by start date range (from)
            start_date_to: Filter by start date range (to)
            end_date_from: Filter by end date range (from)
            end_date_to: Filter by end date range (to)
            in_intelligence_search: Filter by intelligence search inclusion
            text_search: Full-text search across multiple fields
            skip: Number of records to skip (pagination)
            limit: Maximum number of records to return
            sort_by: Field to sort by
            sort_order: Sort order (1 for ASC, -1 for DESC)
            
        Returns:
            tuple[List[HealthcareContract], int]: List of contracts and total count
        """
        try:
            # Build filter query
            filter_query = {}
            
            # Exact match filters
            if contract_type_id and ObjectId.is_valid(contract_type_id):
                filter_query["contract_type_id"] = ObjectId(contract_type_id)
            
            if payor_organization_id and ObjectId.is_valid(payor_organization_id):
                filter_query["payor_organization_id"] = ObjectId(payor_organization_id)
            
            if contract_state:
                filter_query["contract_state"] = contract_state
            
            if status:
                filter_query["status"] = status.value if isinstance(status, ContractStatus) else status
            
            if in_intelligence_search is not None:
                filter_query["in_intelligence_search"] = in_intelligence_search
            
            # Partial match filters (case-insensitive)
            if contract_number:
                filter_query["contract_number"] = {"$regex": contract_number, "$options": "i"}
            
            if contracting_entity:
                filter_query["contracting_entity"] = {"$regex": contracting_entity, "$options": "i"}
            
            # Date range filters - convert to datetime for MongoDB
            if start_date_from or start_date_to:
                date_filter = {}
                if start_date_from:
                    date_filter["$gte"] = datetime.combine(start_date_from, datetime.min.time())
                if start_date_to:
                    date_filter["$lte"] = datetime.combine(start_date_to, datetime.max.time())
                filter_query["start_date"] = date_filter
            
            if end_date_from or end_date_to:
                date_filter = {}
                if end_date_from:
                    date_filter["$gte"] = datetime.combine(end_date_from, datetime.min.time())
                if end_date_to:
                    date_filter["$lte"] = datetime.combine(end_date_to, datetime.max.time())
                filter_query["end_date"] = date_filter
            
            # Full-text search
            if text_search:
                filter_query["$text"] = {"$search": text_search}
            
            # Get total count for pagination
            total_count = await self.collection.count_documents(filter_query)
            
            # Execute search with pagination and sorting
            cursor = self.collection.find(filter_query)
            
            # Apply sorting
            if sort_by and sort_order:
                cursor = cursor.sort([(sort_by, sort_order)])
            
            # Apply pagination
            cursor = cursor.skip(skip).limit(limit)
            
            # Execute query and convert to HealthcareContract objects
            contracts = []
            async for doc in cursor:
                doc = self._convert_doc_dates(doc)
                contracts.append(HealthcareContract(**doc))
            
            logger.info(f"✅ Contract search with pagination completed: {len(contracts)}/{total_count} results")
            return contracts, total_count
            
        except Exception as e:
            logger.error(f"❌ Error in search_contracts_with_pagination: {e}")
            return [], 0
    
    async def toggle_intelligence_search(self, contract_id: str, enabled: bool, user_id: Optional[ObjectId] = None) -> Optional[HealthcareContract]:
        """
        Toggle the intelligence search flag for a contract
        
        Args:
            contract_id: Contract ObjectId as string
            enabled: Whether to enable or disable intelligence search
            user_id: User ID making the change
            
        Returns:
            HealthcareContract: Updated contract if successful, None otherwise
        """
        try:
            if not ObjectId.is_valid(contract_id):
                return None
            
            # First get the current contract
            contract_doc = await self.collection.find_one({"_id": ObjectId(contract_id)})
            
            if not contract_doc:
                return None
            
            current_value = contract_doc.get("in_intelligence_search", False)
            
            # Only update if the value is different
            if current_value == enabled:
                # Return the existing contract without update
                contract_dict = self._convert_doc_to_dict(contract_doc)
                return HealthcareContract(**contract_dict)
            
            # Update with audit trail
            now = datetime.utcnow()
            audit_entry = {
                "timestamp": now,
                "user_id": user_id,
                "action": "intelligence_search_toggled",
                "field_changed": "in_intelligence_search",
                "old_value": current_value,
                "new_value": enabled,
                "notes": f"Intelligence search {'enabled' if enabled else 'disabled'}"
            }
            
            result = await self.collection.update_one(
                {"_id": ObjectId(contract_id)},
                {
                    "$set": {
                        "in_intelligence_search": enabled,
                        "updated_at": now,
                        "updated_by": user_id
                    },
                    "$push": {"audit_log": audit_entry}
                }
            )
            
            if result.modified_count > 0:
                logger.info(f"✅ Intelligence search toggled for contract: {contract_id} -> {enabled}")
                
                # Fetch and return the updated contract
                updated_doc = await self.collection.find_one({"_id": ObjectId(contract_id)})
                if updated_doc:
                    contract_dict = self._convert_doc_to_dict(updated_doc)
                    return HealthcareContract(**contract_dict)
            
            return None
            
        except Exception as e:
            logger.error(f"❌ Error toggling intelligence search: {e}")
            return None


async def get_healthcare_contract_collection(database: AsyncIOMotorDatabase) -> HealthcareContractCollection:
    """
    Get healthcare contract collection instance
    
    Args:
        database: MongoDB database instance
        
    Returns:
        HealthcareContractCollection: Collection manager instance
    """
    collection = HealthcareContractCollection(database)
    await collection.create_indexes()
    return collection
