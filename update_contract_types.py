#!/usr/bin/env python3
"""
Script to update contract types master data
Deletes existing records and creates new ones based on the provided list
"""

import asyncio
import sys
import os
from datetime import datetime

# Add the backend directory to Python path
sys.path.append('/Users/raghavendhargarlapati/Documents/cfdemo/CFsrc/backend')

from database.mongodb import connect_to_mongo, get_database, close_mongo_connection
from database.master_data_collection import MasterDataManager

# New contract types to create
NEW_CONTRACT_TYPES = [
    "Ambulatory Surgery Center",
    "Ambulatory Surgery Center / Ancillary",
    "Ambulatory Surgery Center / Facility / Professional / Ancillary",
    "Ambulatory Surgery Center / Professional",
    "Ancillary",
    "Ancillary / Professional",
    "Downstream / Ambulatory Surgery Center",
    "Downstream / Ancillary",
    "Downstream / Facility",
    "Downstream / Professional",
    "Facility",
    "Facility / Ambulatory Surgery Center",
    "Facility / Ambulatory Surgery Center / Ancillary",
    "Facility / Ambulatory Surgery Center / Ancillary / Professional",
    "Facility / Ambulatory Surgery Center / Professional",
    "Facility / Ancillary",
    "Facility / Ancillary / Professional",
    "Facility / Professional",
    "Foundation / Facility / Professional",
    "Foundation / Facility / Professional / CAP",
    "Foundation / Professional",
    "Global Risk",
    "Plan to Plan",
    "Professional"
]

def generate_code(name: str) -> str:
    """Generate a code from the contract type name"""
    # Replace special characters and convert to uppercase
    code = name.replace("/", "_").replace(" ", "_").upper()
    # Limit length to avoid too long codes
    if len(code) > 50:
        # Take first part and last part if too long
        parts = code.split("_")
        if len(parts) > 3:
            code = "_".join(parts[:2] + parts[-1:])
    return code

def determine_category(name: str) -> str:
    """Determine the category based on contract type name"""
    name_lower = name.lower()
    
    if "professional" in name_lower:
        return "Commercial"
    elif "facility" in name_lower:
        return "Commercial"
    elif "ambulatory" in name_lower:
        return "Commercial"
    elif "ancillary" in name_lower:
        return "Commercial"
    elif "downstream" in name_lower:
        return "Managed Care"
    elif "foundation" in name_lower:
        return "Government"
    elif "global risk" in name_lower:
        return "Value Based"
    elif "plan to plan" in name_lower:
        return "Managed Care"
    else:
        return "Other"

async def update_contract_types():
    """Update contract types master data"""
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
        
        print("🔄 Initializing master data manager...")
        await manager.initialize_all_indexes()
        
        print("🗑️  Deleting existing contract types...")
        
        # Get all existing contract types
        existing_types = await manager.contract_types.get_all()
        print(f"Found {len(existing_types)} existing contract types")
        
        # Delete all existing types (hard delete)
        for contract_type in existing_types:
            type_id = str(contract_type["_id"])
            try:
                await manager.contract_types.hard_delete(type_id)
                print(f"   ✅ Deleted: {contract_type.get('name', 'Unknown')}")
            except Exception as e:
                print(f"   ❌ Failed to delete {contract_type.get('name', 'Unknown')}: {e}")
        
        print("\n🆕 Creating new contract types...")
        
        # Create new contract types
        created_count = 0
        for i, type_name in enumerate(NEW_CONTRACT_TYPES, 1):
            try:
                # Generate code and determine category
                code = generate_code(type_name)
                category = determine_category(type_name)
                
                # Create contract type data
                contract_type_data = {
                    "code": code,
                    "name": type_name,
                    "description": f"Contract type for {type_name.lower()} arrangements",
                    "category": category,
                    "sort_order": i,
                    "is_evergreen_allowed": True,
                    "requires_renewal_notice": True,
                    "default_notice_days": 60,
                    "typical_duration_months": 24
                }
                
                # Create the contract type
                result = await manager.contract_types.create(contract_type_data)
                created_count += 1
                
                print(f"   ✅ Created: {type_name} (Code: {code}, Category: {category})")
                
            except Exception as e:
                print(f"   ❌ Failed to create {type_name}: {e}")
        
        print(f"\n🎉 Successfully created {created_count} contract types out of {len(NEW_CONTRACT_TYPES)}")
        
        # Verify the results
        print("\n📊 Verifying results...")
        final_types = await manager.contract_types.get_all()
        print(f"Total contract types in database: {len(final_types)}")
        
        for contract_type in final_types:
            print(f"   - {contract_type['name']} ({contract_type['code']})")
            
    except Exception as e:
        print(f"❌ Error updating contract types: {e}")
        import traceback
        traceback.print_exc()
    finally:
        # Close database connection
        await close_mongo_connection()

if __name__ == "__main__":
    print("🚀 Starting contract types update...")
    asyncio.run(update_contract_types())
    print("✅ Contract types update completed!")
