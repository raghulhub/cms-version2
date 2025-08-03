#!/usr/bin/env python3
"""
Script to fix contract types master data
1. Remove old contract types that shouldn't be there
2. Add the missing contract type with a unique code
"""

import asyncio
import sys
import os

# Add the backend directory to Python path
sys.path.append('/Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/backend')

from database.mongodb import connect_to_mongo, get_database, close_mongo_connection
from database.master_data_collection import MasterDataManager

# Old contract types to remove
OLD_CONTRACT_TYPES_TO_REMOVE = [
    "Telehealth Services",
    "Commercial Inpatient", 
    "Commercial Outpatient",
    "Medicare Advantage",
    "Medicaid Managed Care",
    "Capitation Agreement",
    "Value-Based Care"
]

# Missing contract type to add
MISSING_CONTRACT_TYPE = {
    "name": "Facility / Ambulatory Surgery Center / Professional",
    "code": "FACILITY_ASC_PROFESSIONAL",  # Unique code
    "description": "Contract type for facility / ambulatory surgery center / professional arrangements",
    "category": "Commercial",
    "sort_order": 15,
    "is_evergreen_allowed": True,
    "requires_renewal_notice": True,
    "default_notice_days": 60,
    "typical_duration_months": 24
}

async def fix_contract_types():
    """Fix contract types master data"""
    try:
        # Connect to database
        print("🔗 Connecting to MongoDB...")
        connected = await connect_to_mongo()
        if not connected:
            print("❌ Failed to connect to database")
            return
            
        # Get database connection
        db = get_database()
        if db is None:
            print("❌ Failed to get database instance")
            return
            
        manager = MasterDataManager(db)
        
        print("🗑️  Removing old contract types...")
        
        # Get all existing contract types
        existing_types = await manager.contract_types.get_all()
        
        # Remove old contract types
        removed_count = 0
        for contract_type in existing_types:
            if contract_type["name"] in OLD_CONTRACT_TYPES_TO_REMOVE:
                type_id = str(contract_type["_id"])
                try:
                    await manager.contract_types.hard_delete(type_id)
                    print(f"   ✅ Removed: {contract_type['name']}")
                    removed_count += 1
                except Exception as e:
                    print(f"   ❌ Failed to remove {contract_type['name']}: {e}")
        
        print(f"Removed {removed_count} old contract types")
        
        print("\n🔧 Adding missing contract type...")
        
        # Check if the missing contract type already exists
        existing_types_after_cleanup = await manager.contract_types.get_all()
        missing_exists = False
        
        for contract_type in existing_types_after_cleanup:
            if contract_type["name"] == MISSING_CONTRACT_TYPE["name"]:
                missing_exists = True
                print(f"   ℹ️  Contract type '{MISSING_CONTRACT_TYPE['name']}' already exists")
                break
        
        if not missing_exists:
            try:
                # Create the missing contract type
                result = await manager.contract_types.create(MISSING_CONTRACT_TYPE)
                print(f"   ✅ Created: {MISSING_CONTRACT_TYPE['name']} (Code: {MISSING_CONTRACT_TYPE['code']})")
            except Exception as e:
                print(f"   ❌ Failed to create {MISSING_CONTRACT_TYPE['name']}: {e}")
        
        # Final verification
        print("\n📊 Final verification...")
        final_types = await manager.contract_types.get_all()
        print(f"Total contract types in database: {len(final_types)}")
        
        # Show only the new contract types we want
        new_types = [ct for ct in final_types if ct["name"] not in OLD_CONTRACT_TYPES_TO_REMOVE]
        print(f"New contract types count: {len(new_types)}")
        
        for contract_type in sorted(new_types, key=lambda x: x.get("sort_order", 0)):
            print(f"   - {contract_type['name']} ({contract_type['code']})")
            
    except Exception as e:
        print(f"❌ Error fixing contract types: {e}")
        import traceback
        traceback.print_exc()
    finally:
        # Close database connection
        await close_mongo_connection()

if __name__ == "__main__":
    print("🚀 Starting contract types fix...")
    asyncio.run(fix_contract_types())
    print("✅ Contract types fix completed!")
