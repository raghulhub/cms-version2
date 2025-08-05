"""
Script to add sample contracts to MongoDB for testing
"""
import asyncio
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database.mongodb import connect_to_mongo, close_mongo_connection, get_database
from database.contract_collection import get_contract_collection
from datetime import datetime

async def add_sample_contracts():
    """Add sample contracts to MongoDB"""
    try:
        # Connect to MongoDB
        await connect_to_mongo()
        db = get_database()
        contract_collection = get_contract_collection(db)
        
        # Create sample contracts
        sample_contracts = [
            {
                "document_id": "contract_sample_aetna_2024_01_15",
                "original_filename": "Aetna Commercial Agreement 2024.pdf",
                "stored_filename": "Aetna_Commercial_Agreement_2024_20240115.pdf",
                "payor": "Aetna",
                "financial_classes": ["Commercial", "Medicare Advantage"],
                "taxonomies": ["Primary Care", "Specialty Care"],
                "upload_date": datetime(2024, 1, 15),
                "file_size": 2500000,  # 2.5MB
                "file_path": "/uploads/Aetna_Commercial_Agreement_2024_20240115.pdf",
                "metadata_path": "/uploads/Aetna_Commercial_Agreement_2024_20240115_metadata.json",
                "text_extraction": {
                    "success": True,
                    "character_count": 12500,
                    "word_count": 2100,
                    "extraction_method": "pdfplumber"
                },
                "embeddings": {
                    "generated": True,
                    "document_id": "contract_sample_aetna_2024_01_15",
                    "error": None
                }
            },
            {
                "document_id": "contract_sample_bcbs_2024_03_01",
                "original_filename": "BCBS Medicare Advantage Contract.pdf",
                "stored_filename": "BCBS_Medicare_Advantage_Contract_20240301.pdf",
                "payor": "Blue Cross Blue Shield",
                "financial_classes": ["Medicare Advantage", "Medicare Supplement"],
                "taxonomies": ["Inpatient", "Outpatient", "Primary Care"],
                "upload_date": datetime(2024, 3, 1),
                "file_size": 3200000,  # 3.2MB
                "file_path": "/uploads/BCBS_Medicare_Advantage_Contract_20240301.pdf",
                "metadata_path": "/uploads/BCBS_Medicare_Advantage_Contract_20240301_metadata.json",
                "text_extraction": {
                    "success": True,
                    "character_count": 18500,
                    "word_count": 3200,
                    "extraction_method": "pdfplumber"
                },
                "embeddings": {
                    "generated": True,
                    "document_id": "contract_sample_bcbs_2024_03_01",
                    "error": None
                }
            },
            {
                "document_id": "contract_sample_cigna_2024_02_10",
                "original_filename": "Cigna Specialty Services Agreement.pdf",
                "stored_filename": "Cigna_Specialty_Services_Agreement_20240210.pdf",
                "payor": "Cigna",
                "financial_classes": ["Commercial", "Exchange/ACA"],
                "taxonomies": ["Specialty Care", "Mental Health", "Telehealth"],
                "upload_date": datetime(2024, 2, 10),
                "file_size": 1800000,  # 1.8MB
                "file_path": "/uploads/Cigna_Specialty_Services_Agreement_20240210.pdf",
                "metadata_path": "/uploads/Cigna_Specialty_Services_Agreement_20240210_metadata.json",
                "text_extraction": {
                    "success": True,
                    "character_count": 9800,
                    "word_count": 1650,
                    "extraction_method": "pdfplumber"
                },
                "embeddings": {
                    "generated": True,
                    "document_id": "contract_sample_cigna_2024_02_10",
                    "error": None
                }
            },
            {
                "document_id": "contract_sample_uhc_2024_04_01",
                "original_filename": "UnitedHealthcare Value-Based Care Contract.pdf",
                "stored_filename": "UnitedHealthcare_Value_Based_Care_Contract_20240401.pdf",
                "payor": "UnitedHealthcare",
                "financial_classes": ["Commercial", "Medicaid"],
                "taxonomies": ["Value-Based", "Capitation", "Primary Care"],
                "upload_date": datetime(2024, 4, 1),
                "file_size": 4100000,  # 4.1MB
                "file_path": "/uploads/UnitedHealthcare_Value_Based_Care_Contract_20240401.pdf",
                "metadata_path": "/uploads/UnitedHealthcare_Value_Based_Care_Contract_20240401_metadata.json",
                "text_extraction": {
                    "success": True,
                    "character_count": 22800,
                    "word_count": 3900,
                    "extraction_method": "pdfplumber"
                },
                "embeddings": {
                    "generated": True,
                    "document_id": "contract_sample_uhc_2024_04_01",
                    "error": None
                }
            },
            {
                "document_id": "contract_sample_humana_2024_01_01",
                "original_filename": "Humana Medicaid Managed Care Agreement.pdf",
                "stored_filename": "Humana_Medicaid_Managed_Care_Agreement_20240101.pdf",
                "payor": "Humana",
                "financial_classes": ["Medicaid"],
                "taxonomies": ["Managed Care", "Primary Care", "Emergency"],
                "upload_date": datetime(2024, 1, 1),
                "file_size": 2900000,  # 2.9MB
                "file_path": "/uploads/Humana_Medicaid_Managed_Care_Agreement_20240101.pdf",
                "metadata_path": "/uploads/Humana_Medicaid_Managed_Care_Agreement_20240101_metadata.json",
                "text_extraction": {
                    "success": True,
                    "character_count": 15200,
                    "word_count": 2600,
                    "extraction_method": "pdfplumber"
                },
                "embeddings": {
                    "generated": True,
                    "document_id": "contract_sample_humana_2024_01_01",
                    "error": None
                }
            }
        ]
        
        # Add contracts to MongoDB
        for contract_data in sample_contracts:
            contract_id = await contract_collection.add_contract(contract_data)
            if contract_id:
                print(f"✅ Added sample contract: {contract_data['original_filename']}")
            else:
                print(f"❌ Failed to add contract: {contract_data['original_filename']}")
        
        print(f"\n✅ Successfully added {len(sample_contracts)} sample contracts to MongoDB")
        
        # Close connection
        await close_mongo_connection()
        
    except Exception as e:
        print(f"❌ Error adding sample contracts: {e}")

if __name__ == "__main__":
    asyncio.run(add_sample_contracts())
