"""
Script to populate sample document types for the contract document management system
"""

import asyncio
from datetime import datetime
from database.mongodb import connect_to_mongo, close_mongo_connection, get_database
from models.document import DocumentType

# Sample document types for healthcare contracts
SAMPLE_DOCUMENT_TYPES = [
    {
        "code": "BASE_AGREEMENT",
        "name": "Base Agreement",
        "description": "Main contract document containing primary terms and conditions",
        "category": "legal",
        "required_metadata_fields": [
            "contract_name", "contracting_parties", "effective_date", 
            "expiration_date", "governing_law"
        ],
        "sort_order": 1
    },
    {
        "code": "EXHIBIT_A",
        "name": "Exhibit A - Services",
        "description": "Detailed description of services to be provided",
        "category": "operational",
        "required_metadata_fields": [
            "contract_name", "key_obligations"
        ],
        "sort_order": 2
    },
    {
        "code": "EXHIBIT_B",
        "name": "Exhibit B - Pricing",
        "description": "Pricing schedule and payment terms",
        "category": "financial",
        "required_metadata_fields": [
            "contract_value", "payment_terms"
        ],
        "sort_order": 3
    },
    {
        "code": "AMENDMENT",
        "name": "Amendment",
        "description": "Contract amendments and modifications",
        "category": "legal",
        "required_metadata_fields": [
            "contract_name", "effective_date"
        ],
        "sort_order": 4
    },
    {
        "code": "ADDENDUM",
        "name": "Addendum",
        "description": "Additional terms and conditions",
        "category": "legal",
        "required_metadata_fields": [
            "contract_name"
        ],
        "sort_order": 5
    },
    {
        "code": "NDA",
        "name": "Non-Disclosure Agreement",
        "description": "Confidentiality and non-disclosure terms",
        "category": "legal",
        "required_metadata_fields": [
            "contracting_parties", "effective_date", "governing_law"
        ],
        "sort_order": 6
    },
    {
        "code": "SOW",
        "name": "Statement of Work",
        "description": "Detailed work requirements and deliverables",
        "category": "operational",
        "required_metadata_fields": [
            "contract_name", "key_obligations", "effective_date"
        ],
        "sort_order": 7
    },
    {
        "code": "INSURANCE_CERT",
        "name": "Insurance Certificate",
        "description": "Proof of insurance coverage",
        "category": "compliance",
        "required_metadata_fields": [],
        "sort_order": 8
    },
    {
        "code": "BUSINESS_LICENSE",
        "name": "Business License",
        "description": "Business registration and licensing documents",
        "category": "compliance",
        "required_metadata_fields": [],
        "sort_order": 9
    },
    {
        "code": "W9_FORM",
        "name": "W-9 Tax Form",
        "description": "Tax identification and certification",
        "category": "financial",
        "required_metadata_fields": [],
        "sort_order": 10
    },
    {
        "code": "VENDOR_AGREEMENT",
        "name": "Vendor Agreement",
        "description": "Supplier and vendor contract terms",
        "category": "operational",
        "required_metadata_fields": [
            "contract_name", "contracting_parties", "effective_date", "contract_value"
        ],
        "sort_order": 11
    },
    {
        "code": "SERVICE_LEVEL_AGREEMENT",
        "name": "Service Level Agreement (SLA)",
        "description": "Performance standards and service commitments",
        "category": "operational",
        "required_metadata_fields": [
            "contract_name", "key_obligations"
        ],
        "sort_order": 12
    },
    {
        "code": "DATA_PROCESSING_AGREEMENT",
        "name": "Data Processing Agreement",
        "description": "Data handling and privacy terms",
        "category": "compliance",
        "required_metadata_fields": [
            "contracting_parties", "governing_law"
        ],
        "sort_order": 13
    },
    {
        "code": "HIPAA_BAA",
        "name": "HIPAA Business Associate Agreement",
        "description": "Healthcare data privacy and security requirements",
        "category": "compliance",
        "required_metadata_fields": [
            "contracting_parties", "effective_date", "governing_law"
        ],
        "sort_order": 14
    },
    {
        "code": "MASTER_SERVICE_AGREEMENT",
        "name": "Master Service Agreement",
        "description": "Umbrella agreement for multiple service engagements",
        "category": "legal",
        "required_metadata_fields": [
            "contract_name", "contracting_parties", "effective_date", 
            "governing_law", "termination_notice"
        ],
        "sort_order": 15
    }
]

async def populate_document_types():
    """Populate the database with sample document types"""
    
    # Connect to MongoDB
    connected = await connect_to_mongo()
    if not connected:
        print("❌ Failed to connect to MongoDB")
        return False
    
    try:
        print("🚀 Starting document type population...")
        
        # Get database and collection
        db = get_database()
        collection = db.document_types
        
        # Check if document types already exist
        existing_count = await collection.count_documents({})
        if existing_count > 0:
            print(f"ℹ️ Found {existing_count} existing document types. Skipping population.")
            return True
        
        # Create document types
        created_count = 0
        for type_data in SAMPLE_DOCUMENT_TYPES:
            try:
                # Create document type object
                document_type = DocumentType(**type_data)
                
                # Insert into database
                doc_dict = document_type.model_dump(by_alias=True, exclude_unset=True)
                result = await collection.insert_one(doc_dict)
                
                print(f"✅ Created document type: {type_data['name']} (ID: {result.inserted_id})")
                created_count += 1
                
            except Exception as e:
                print(f"❌ Failed to create document type {type_data['name']}: {e}")
        
        print(f"🎉 Successfully created {created_count} document types!")
        return True
        
    except Exception as e:
        print(f"❌ Error during document type population: {e}")
        return False
    
    finally:
        # Close MongoDB connection
        await close_mongo_connection()

async def list_document_types():
    """List all document types in the database"""
    
    # Connect to MongoDB
    connected = await connect_to_mongo()
    if not connected:
        print("❌ Failed to connect to MongoDB")
        return
    
    try:
        # Get database and collection
        db = get_database()
        collection = db.document_types
        
        # Get all document types
        cursor = collection.find({}).sort([("sort_order", 1), ("name", 1)])
        
        document_types = []
        async for doc in cursor:
            document_types.append(doc)
        
        print(f"\n📋 Found {len(document_types)} document types:")
        print("-" * 80)
        
        for doc_type in document_types:
            status = "✅ Active" if doc_type.get("is_active", True) else "❌ Inactive"
            print(f"{doc_type.get('sort_order', 0):2d}. {doc_type['name']:<30} [{doc_type['code']}] {status}")
            print(f"    Category: {doc_type.get('category', 'N/A')}")
            print(f"    Description: {doc_type.get('description', 'N/A')}")
            if doc_type.get('required_metadata_fields'):
                print(f"    Required Fields: {', '.join(doc_type['required_metadata_fields'])}")
            print()
        
    except Exception as e:
        print(f"❌ Error listing document types: {e}")
    
    finally:
        # Close MongoDB connection
        await close_mongo_connection()

if __name__ == "__main__":
    import sys
    
    if len(sys.argv) > 1 and sys.argv[1] == "list":
        # List existing document types
        asyncio.run(list_document_types())
    else:
        # Populate document types
        asyncio.run(populate_document_types())
