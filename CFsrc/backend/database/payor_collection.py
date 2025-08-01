"""
Payor collection management for MongoDB
"""

from datetime import datetime
from typing import List, Optional, Dict, Any
from bson import ObjectId
import logging

logger = logging.getLogger(__name__)

class PayorCollection:
    def __init__(self, db):
        """Initialize the payor collection"""
        self.db = db
        self.collection = db.payors
        self._ensure_default_payors()
    
    def _ensure_default_payors(self):
        """Ensure default payors exist in the database"""
        try:
            # Check if any payors exist
            count = self.collection.count_documents({})
            if count == 0:
                default_payors = [
                    {
                        "name": "Blue Cross Blue Shield",
                        "code": "BCBS",
                        "description": "Blue Cross Blue Shield Insurance",
                        "status": "active",
                        "created_at": datetime.now(),
                        "updated_at": datetime.now()
                    },
                    {
                        "name": "Aetna",
                        "code": "AETNA",
                        "description": "Aetna Health Insurance",
                        "status": "active",
                        "created_at": datetime.now(),
                        "updated_at": datetime.now()
                    },
                    {
                        "name": "Cigna",
                        "code": "CIGNA",
                        "description": "Cigna Health Insurance",
                        "status": "active",
                        "created_at": datetime.now(),
                        "updated_at": datetime.now()
                    },
                    {
                        "name": "UnitedHealthcare",
                        "code": "UHC",
                        "description": "UnitedHealthcare Insurance",
                        "status": "active",
                        "created_at": datetime.now(),
                        "updated_at": datetime.now()
                    },
                    {
                        "name": "Humana",
                        "code": "HUMANA",
                        "description": "Humana Health Insurance",
                        "status": "active",
                        "created_at": datetime.now(),
                        "updated_at": datetime.now()
                    },
                    {
                        "name": "Kaiser Permanente",
                        "code": "KAISER",
                        "description": "Kaiser Permanente Health Plan",
                        "status": "active",
                        "created_at": datetime.now(),
                        "updated_at": datetime.now()
                    },
                    {
                        "name": "Medicaid",
                        "code": "MEDICAID",
                        "description": "Medicaid Government Insurance",
                        "status": "active",
                        "created_at": datetime.now(),
                        "updated_at": datetime.now()
                    },
                    {
                        "name": "Medicare",
                        "code": "MEDICARE",
                        "description": "Medicare Government Insurance",
                        "status": "active",
                        "created_at": datetime.now(),
                        "updated_at": datetime.now()
                    }
                ]
                
                result = self.collection.insert_many(default_payors)
                logger.info(f"✅ Inserted {len(result.inserted_ids)} default payors")
            else:
                logger.info(f"📊 Found {count} existing payors")
                
        except Exception as e:
            logger.error(f"❌ Error ensuring default payors: {e}")
    
    def get_all_payors(self, active_only: bool = True) -> List[Dict[str, Any]]:
        """Get all payors"""
        try:
            query = {"status": "active"} if active_only else {}
            payors = list(self.collection.find(query).sort("name", 1))
            
            # Convert ObjectId to string for JSON serialization
            for payor in payors:
                payor["_id"] = str(payor["_id"])
                
            logger.info(f"📋 Retrieved {len(payors)} payors")
            return payors
            
        except Exception as e:
            logger.error(f"❌ Error retrieving payors: {e}")
            return []
    
    def get_payor_by_id(self, payor_id: str) -> Optional[Dict[str, Any]]:
        """Get a specific payor by ID"""
        try:
            payor = self.collection.find_one({"_id": ObjectId(payor_id)})
            if payor:
                payor["_id"] = str(payor["_id"])
            return payor
        except Exception as e:
            logger.error(f"❌ Error retrieving payor {payor_id}: {e}")
            return None
    
    def get_payor_by_name(self, name: str) -> Optional[Dict[str, Any]]:
        """Get a specific payor by name"""
        try:
            payor = self.collection.find_one({"name": {"$regex": f"^{name}$", "$options": "i"}})
            if payor:
                payor["_id"] = str(payor["_id"])
            return payor
        except Exception as e:
            logger.error(f"❌ Error retrieving payor {name}: {e}")
            return None
    
    def add_payor(self, name: str, code: str, description: str = "") -> Optional[str]:
        """Add a new payor"""
        try:
            # Check if payor already exists
            existing = self.collection.find_one({"name": {"$regex": f"^{name}$", "$options": "i"}})
            if existing:
                logger.warning(f"⚠️ Payor '{name}' already exists")
                return str(existing["_id"])
            
            payor_data = {
                "name": name.strip(),
                "code": code.upper().strip(),
                "description": description.strip(),
                "status": "active",
                "created_at": datetime.now(),
                "updated_at": datetime.now()
            }
            
            result = self.collection.insert_one(payor_data)
            logger.info(f"✅ Added new payor: {name}")
            return str(result.inserted_id)
            
        except Exception as e:
            logger.error(f"❌ Error adding payor {name}: {e}")
            return None
    
    def update_payor(self, payor_id: str, name: str = None, code: str = None, 
                    description: str = None, status: str = None) -> bool:
        """Update an existing payor"""
        try:
            update_data = {"updated_at": datetime.now()}
            
            if name:
                update_data["name"] = name.strip()
            if code:
                update_data["code"] = code.upper().strip()
            if description is not None:
                update_data["description"] = description.strip()
            if status:
                update_data["status"] = status
            
            result = self.collection.update_one(
                {"_id": ObjectId(payor_id)},
                {"$set": update_data}
            )
            
            if result.modified_count > 0:
                logger.info(f"✅ Updated payor {payor_id}")
                return True
            else:
                logger.warning(f"⚠️ No changes made to payor {payor_id}")
                return False
                
        except Exception as e:
            logger.error(f"❌ Error updating payor {payor_id}: {e}")
            return False
    
    def delete_payor(self, payor_id: str) -> bool:
        """Soft delete a payor (set status to inactive)"""
        try:
            result = self.collection.update_one(
                {"_id": ObjectId(payor_id)},
                {"$set": {"status": "inactive", "updated_at": datetime.now()}}
            )
            
            if result.modified_count > 0:
                logger.info(f"✅ Deleted payor {payor_id}")
                return True
            else:
                logger.warning(f"⚠️ Payor {payor_id} not found or already inactive")
                return False
                
        except Exception as e:
            logger.error(f"❌ Error deleting payor {payor_id}: {e}")
            return False
    
    def search_payors(self, query: str) -> List[Dict[str, Any]]:
        """Search payors by name or code"""
        try:
            search_query = {
                "$and": [
                    {"status": "active"},
                    {
                        "$or": [
                            {"name": {"$regex": query, "$options": "i"}},
                            {"code": {"$regex": query, "$options": "i"}},
                            {"description": {"$regex": query, "$options": "i"}}
                        ]
                    }
                ]
            }
            
            payors = list(self.collection.find(search_query).sort("name", 1))
            
            # Convert ObjectId to string
            for payor in payors:
                payor["_id"] = str(payor["_id"])
                
            logger.info(f"🔍 Found {len(payors)} payors matching '{query}'")
            return payors
            
        except Exception as e:
            logger.error(f"❌ Error searching payors: {e}")
            return []
