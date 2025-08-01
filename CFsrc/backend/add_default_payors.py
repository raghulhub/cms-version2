#!/usr/bin/env python3
"""
Script to manually add default payors to MongoDB
"""

import asyncio
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database.mongodb import connect_to_mongo, get_database
from datetime import datetime

async def add_default_payors():
    """Add default payors directly to MongoDB"""
    
    # Connect to MongoDB
    print("🔄 Connecting to MongoDB...")
    connected = await connect_to_mongo()
    
    if not connected:
        print("❌ Failed to connect to MongoDB")
        return
    
    db = get_database()
    payors_collection = db.payors
    
    # Check if payors already exist
    existing_count = await payors_collection.count_documents({})
    print(f"📊 Found {existing_count} existing payors")
    
    if existing_count > 0:
        print("✅ Payors already exist. Listing them:")
        async for payor in payors_collection.find({}):
            print(f"  - {payor['name']} ({payor['code']})")
        return
    
    # Default payors to insert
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
            "name": "Anthem",
            "code": "ANTHEM",
            "description": "Anthem Blue Cross Health Insurance",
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
    
    print(f"🔄 Inserting {len(default_payors)} default payors...")
    result = await payors_collection.insert_many(default_payors)
    print(f"✅ Successfully inserted {len(result.inserted_ids)} payors")
    
    # List the inserted payors
    print("\n📋 Inserted payors:")
    async for payor in payors_collection.find({}):
        print(f"  - {payor['name']} ({payor['code']})")

if __name__ == "__main__":
    asyncio.run(add_default_payors())
