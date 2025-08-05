#!/usr/bin/env python3
"""
Sample Data Loader for Healthcare Contract Management System
This script populates the system with sample data for testing and demonstration
"""

import asyncio
import json
import logging
import os
from datetime import datetime, timedelta
from pathlib import Path
import sys

# Add the backend directory to the Python path
sys.path.append(str(Path(__file__).parent / "CFsrc" / "backend"))

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Sample contract data
SAMPLE_CONTRACTS = [
    {
        "title": "Primary Care Services Agreement - Metro Health",
        "contract_type": "Primary Care",
        "payor": "Metro Health Insurance",
        "provider": "Downtown Medical Group",
        "effective_date": "2024-01-01",
        "expiration_date": "2026-12-31",
        "status": "Active",
        "payment_terms": "Net 30 days",
        "reimbursement_rate": "85% of Medicare rates",
        "description": "Comprehensive primary care services including preventive care, routine check-ups, and basic medical treatments for Metro Health members.",
        "specialty": "Primary Care",
        "geographic_coverage": "Downtown Metro Area",
        "member_volume": 15000,
        "quality_metrics": ["Patient satisfaction >90%", "Preventive care completion >85%"],
        "risk_adjustment": "Yes",
        "prior_authorization_required": "No",
        "metadata": {
            "contract_value": 2500000,
            "annual_visits": 45000,
            "copay_amount": 25,
            "deductible_applies": False
        }
    },
    {
        "title": "Cardiology Services Contract - Heart Specialists",
        "contract_type": "Specialty Care",
        "payor": "Blue Cross Blue Shield",
        "provider": "Cardiac Care Associates",
        "effective_date": "2024-03-01",
        "expiration_date": "2027-02-28",
        "status": "Active",
        "payment_terms": "Net 45 days",
        "reimbursement_rate": "110% of Medicare rates",
        "description": "Specialized cardiology services including diagnostics, interventional procedures, and cardiac rehabilitation for BCBS members.",
        "specialty": "Cardiology",
        "geographic_coverage": "Regional - 3 State Area",
        "member_volume": 8500,
        "quality_metrics": ["30-day readmission <8%", "Patient outcomes >95%"],
        "risk_adjustment": "Yes",
        "prior_authorization_required": "Yes - for procedures >$5000",
        "metadata": {
            "contract_value": 4200000,
            "annual_procedures": 2500,
            "copay_amount": 50,
            "deductible_applies": True
        }
    },
    {
        "title": "Emergency Department Services - City Hospital",
        "contract_type": "Hospital Services",
        "payor": "Aetna Healthcare",
        "provider": "City General Hospital",
        "effective_date": "2024-01-15",
        "expiration_date": "2026-01-14",
        "status": "Active",
        "payment_terms": "Net 60 days",
        "reimbursement_rate": "120% of Medicare rates",
        "description": "24/7 emergency department services including trauma care, emergency procedures, and critical care for Aetna members.",
        "specialty": "Emergency Medicine",
        "geographic_coverage": "City-wide",
        "member_volume": 25000,
        "quality_metrics": ["Average wait time <30 minutes", "Patient satisfaction >88%"],
        "risk_adjustment": "No",
        "prior_authorization_required": "No - Emergency services",
        "metadata": {
            "contract_value": 8500000,
            "annual_visits": 35000,
            "copay_amount": 200,
            "deductible_applies": True
        }
    },
    {
        "title": "Mental Health Services Agreement - Wellness Center",
        "contract_type": "Behavioral Health",
        "payor": "United Healthcare",
        "provider": "Community Wellness Center",
        "effective_date": "2024-02-01",
        "expiration_date": "2026-01-31",
        "status": "Active",
        "payment_terms": "Net 30 days",
        "reimbursement_rate": "95% of Medicare rates",
        "description": "Comprehensive mental health services including therapy, counseling, and psychiatric care for United Healthcare members.",
        "specialty": "Behavioral Health",
        "geographic_coverage": "County-wide",
        "member_volume": 12000,
        "quality_metrics": ["Treatment completion rate >75%", "Patient improvement >80%"],
        "risk_adjustment": "Yes",
        "prior_authorization_required": "Yes - for extended therapy",
        "metadata": {
            "contract_value": 1800000,
            "annual_sessions": 24000,
            "copay_amount": 30,
            "deductible_applies": False
        }
    },
    {
        "title": "Surgical Services Contract - Regional Surgery Center",
        "contract_type": "Surgical Services",
        "payor": "Humana Health",
        "provider": "Regional Surgery Center",
        "effective_date": "2024-04-01",
        "expiration_date": "2027-03-31",
        "status": "Active",
        "payment_terms": "Net 45 days",
        "reimbursement_rate": "125% of Medicare rates",
        "description": "Outpatient surgical services including orthopedic, general, and minimally invasive procedures for Humana members.",
        "specialty": "Surgery",
        "geographic_coverage": "Multi-state Region",
        "member_volume": 6500,
        "quality_metrics": ["Surgical site infection <1%", "Same-day discharge >90%"],
        "risk_adjustment": "Yes",
        "prior_authorization_required": "Yes - all elective procedures",
        "metadata": {
            "contract_value": 5200000,
            "annual_procedures": 3200,
            "copay_amount": 100,
            "deductible_applies": True
        }
    },
    {
        "title": "Pediatric Care Agreement - Children's Health Network",
        "contract_type": "Pediatric Care",
        "payor": "Medicaid Managed Care",
        "provider": "Children's Health Network",
        "effective_date": "2024-01-01",
        "expiration_date": "2025-12-31",
        "status": "Under Review",
        "payment_terms": "Net 21 days",
        "reimbursement_rate": "100% of Medicaid rates",
        "description": "Comprehensive pediatric care including well-child visits, immunizations, and specialized pediatric services for Medicaid members.",
        "specialty": "Pediatrics",
        "geographic_coverage": "State-wide",
        "member_volume": 18000,
        "quality_metrics": ["Immunization compliance >95%", "Well-child visit completion >85%"],
        "risk_adjustment": "No",
        "prior_authorization_required": "Limited - specialty referrals only",
        "metadata": {
            "contract_value": 3200000,
            "annual_visits": 54000,
            "copay_amount": 0,
            "deductible_applies": False
        }
    },
    {
        "title": "Home Health Services Contract - Care at Home",
        "contract_type": "Home Health",
        "payor": "Medicare Advantage Plus",
        "provider": "Care at Home Services",
        "effective_date": "2024-06-01",
        "expiration_date": "2026-05-31",
        "status": "Pending",
        "payment_terms": "Net 30 days",
        "reimbursement_rate": "105% of Medicare rates",
        "description": "Home health services including skilled nursing, physical therapy, and medical equipment for Medicare Advantage members.",
        "specialty": "Home Health",
        "geographic_coverage": "Metropolitan Area",
        "member_volume": 4500,
        "quality_metrics": ["Patient satisfaction >92%", "Readmission rate <12%"],
        "risk_adjustment": "Yes",
        "prior_authorization_required": "Yes - all services",
        "metadata": {
            "contract_value": 2800000,
            "annual_visits": 28000,
            "copay_amount": 0,
            "deductible_applies": False
        }
    },
    {
        "title": "Pharmacy Benefits Agreement - RxCare Network",
        "contract_type": "Pharmacy",
        "payor": "Express Scripts",
        "provider": "RxCare Pharmacy Network",
        "effective_date": "2024-01-01",
        "expiration_date": "2026-12-31",
        "status": "Active",
        "payment_terms": "Net 15 days",
        "reimbursement_rate": "AWP minus 18%",
        "description": "Pharmacy benefits including prescription medications, specialty drugs, and medication therapy management for Express Scripts members.",
        "specialty": "Pharmacy",
        "geographic_coverage": "National",
        "member_volume": 35000,
        "quality_metrics": ["Generic substitution rate >85%", "Medication adherence >80%"],
        "risk_adjustment": "No",
        "prior_authorization_required": "Yes - specialty medications",
        "metadata": {
            "contract_value": 12500000,
            "annual_prescriptions": 450000,
            "copay_amount": 10,
            "deductible_applies": True
        }
    }
]

# Sample document types
DOCUMENT_TYPES = [
    {
        "name": "Primary Care Contract",
        "description": "Standard primary care services agreements",
        "fields": ["provider", "payor", "effective_date", "reimbursement_rate", "member_volume"]
    },
    {
        "name": "Specialty Care Contract",
        "description": "Specialized medical services contracts",
        "fields": ["specialty", "provider", "payor", "prior_authorization_required", "quality_metrics"]
    },
    {
        "name": "Hospital Services Agreement",
        "description": "Hospital and facility service contracts",
        "fields": ["provider", "payor", "geographic_coverage", "contract_value", "payment_terms"]
    },
    {
        "name": "Pharmacy Benefits Contract",
        "description": "Pharmacy and prescription benefits agreements",
        "fields": ["provider", "payor", "reimbursement_rate", "annual_prescriptions", "generic_substitution"]
    }
]

# Sample payors
PAYORS = [
    {
        "name": "Metro Health Insurance",
        "type": "Commercial",
        "market_share": 15.5,
        "member_count": 125000,
        "contact_info": {
            "phone": "555-0123",
            "email": "contracts@metrohealth.com",
            "address": "123 Insurance Blvd, Metro City, ST 12345"
        }
    },
    {
        "name": "Blue Cross Blue Shield",
        "type": "Commercial",
        "market_share": 28.3,
        "member_count": 285000,
        "contact_info": {
            "phone": "555-0456",
            "email": "provider.relations@bcbs.com",
            "address": "456 Health Plaza, State City, ST 54321"
        }
    },
    {
        "name": "Medicaid Managed Care",
        "type": "Government",
        "market_share": 22.1,
        "member_count": 180000,
        "contact_info": {
            "phone": "555-0789",
            "email": "providers@medicaidmc.state.gov",
            "address": "789 Government Way, Capital City, ST 67890"
        }
    },
    {
        "name": "Medicare Advantage Plus",
        "type": "Government",
        "market_share": 18.7,
        "member_count": 95000,
        "contact_info": {
            "phone": "555-0321",
            "email": "network@medicareadvantage.com",
            "address": "321 Senior Blvd, Retirement City, ST 09876"
        }
    }
]

async def load_sample_data():
    """Load sample data into the system"""
    try:
        # Import database modules
        from database.mongodb import get_database, init_mongodb
        from database.postgresql import get_connection_pool, init_postgresql
        
        # Initialize databases
        logger.info("Initializing database connections...")
        await init_mongodb()
        await init_postgresql()
        
        db = get_database()
        pg_pool = get_connection_pool()
        
        # Load contracts
        logger.info("Loading sample contracts...")
        contracts_collection = db.contracts
        
        # Clear existing sample data
        await contracts_collection.delete_many({"sample_data": True})
        
        # Add sample data flag to contracts
        for contract in SAMPLE_CONTRACTS:
            contract["sample_data"] = True
            contract["created_at"] = datetime.utcnow()
            contract["updated_at"] = datetime.utcnow()
            contract["upload_date"] = datetime.utcnow()
            contract["file_name"] = f"{contract['title'].replace(' ', '_').lower()}.pdf"
            contract["file_size"] = 1024 * 1024  # 1MB sample size
            contract["ai_processed"] = True
            contract["processing_status"] = "completed"
        
        result = await contracts_collection.insert_many(SAMPLE_CONTRACTS)
        logger.info(f"Inserted {len(result.inserted_ids)} sample contracts")
        
        # Load document types
        logger.info("Loading sample document types...")
        doc_types_collection = db.document_types
        await doc_types_collection.delete_many({"sample_data": True})
        
        for doc_type in DOCUMENT_TYPES:
            doc_type["sample_data"] = True
            doc_type["created_at"] = datetime.utcnow()
        
        await doc_types_collection.insert_many(DOCUMENT_TYPES)
        logger.info(f"Inserted {len(DOCUMENT_TYPES)} document types")
        
        # Load payors
        logger.info("Loading sample payors...")
        payors_collection = db.payors
        await payors_collection.delete_many({"sample_data": True})
        
        for payor in PAYORS:
            payor["sample_data"] = True
            payor["created_at"] = datetime.utcnow()
            payor["status"] = "active"
        
        await payors_collection.insert_many(PAYORS)
        logger.info(f"Inserted {len(PAYORS)} payors")
        
        # Create sample embeddings in PostgreSQL
        logger.info("Creating sample embeddings...")
        
        async with pg_pool.acquire() as conn:
            # Create sample embeddings for contracts
            for i, contract in enumerate(SAMPLE_CONTRACTS):
                # Generate a simple embedding (in real system, this would be from OpenAI)
                embedding = [0.1 * (i + 1)] * 1536  # 1536 dimensions for text-embedding-ada-002
                
                await conn.execute("""
                    INSERT INTO embeddings.document_embeddings 
                    (document_id, document_type, embedding_vector, content_hash, created_at)
                    VALUES ($1, $2, $3, $4, $5)
                    ON CONFLICT (document_id) DO UPDATE SET
                    embedding_vector = EXCLUDED.embedding_vector,
                    updated_at = EXCLUDED.created_at
                """, 
                contract["title"].replace(" ", "_").lower(),
                "contract",
                embedding,
                f"hash_{i}",
                datetime.utcnow()
                )
        
        logger.info("Sample embeddings created")
        
        # Create usage statistics
        logger.info("Creating sample usage statistics...")
        stats_collection = db.usage_statistics
        
        # Clear existing stats
        await stats_collection.delete_many({"sample_data": True})
        
        # Create sample usage data for the last 30 days
        usage_stats = []
        for days_ago in range(30):
            date = datetime.utcnow() - timedelta(days=days_ago)
            stats = {
                "date": date.strftime("%Y-%m-%d"),
                "contracts_uploaded": max(0, 5 - days_ago // 10),
                "ai_extractions": max(0, 12 - days_ago // 5),
                "searches_performed": max(0, 25 - days_ago // 3),
                "total_users": max(1, 8 - days_ago // 15),
                "system_uptime": 99.5 + (days_ago % 3) * 0.1,
                "sample_data": True,
                "created_at": date
            }
            usage_stats.append(stats)
        
        await stats_collection.insert_many(usage_stats)
        logger.info(f"Created {len(usage_stats)} days of usage statistics")
        
        logger.info("✅ Sample data loading completed successfully!")
        
        # Print summary
        print("\n🎉 Sample Data Summary:")
        print("=" * 50)
        print(f"📄 Contracts: {len(SAMPLE_CONTRACTS)}")
        print(f"📋 Document Types: {len(DOCUMENT_TYPES)}")
        print(f"🏥 Payors: {len(PAYORS)}")
        print(f"📊 Usage Statistics: {len(usage_stats)} days")
        print(f"🔍 Search Embeddings: {len(SAMPLE_CONTRACTS)}")
        print("\n🌐 Access your data at:")
        print("   Frontend: http://localhost:3000")
        print("   Backend API: http://localhost:8001")
        print("   API Docs: http://localhost:8001/docs")
        
    except Exception as e:
        logger.error(f"Error loading sample data: {e}")
        raise

async def clear_sample_data():
    """Clear all sample data from the system"""
    try:
        from database.mongodb import get_database, init_mongodb
        from database.postgresql import get_connection_pool, init_postgresql
        
        # Initialize databases
        await init_mongodb()
        await init_postgresql()
        
        db = get_database()
        pg_pool = get_connection_pool()
        
        logger.info("Clearing sample data...")
        
        # Clear MongoDB collections
        collections = ['contracts', 'document_types', 'payors', 'usage_statistics']
        for collection_name in collections:
            collection = db[collection_name]
            result = await collection.delete_many({"sample_data": True})
            logger.info(f"Deleted {result.deleted_count} documents from {collection_name}")
        
        # Clear PostgreSQL embeddings
        async with pg_pool.acquire() as conn:
            result = await conn.execute("""
                DELETE FROM embeddings.document_embeddings 
                WHERE document_id LIKE '%sample%' OR document_id IN (
                    SELECT document_id FROM embeddings.document_embeddings 
                    WHERE created_at > NOW() - INTERVAL '1 hour'
                )
            """)
            logger.info(f"Deleted sample embeddings from PostgreSQL")
        
        logger.info("✅ Sample data cleared successfully!")
        
    except Exception as e:
        logger.error(f"Error clearing sample data: {e}")
        raise

def main():
    """Main function to handle command line arguments"""
    import sys
    
    if len(sys.argv) > 1 and sys.argv[1] == "clear":
        print("🗑️  Clearing sample data...")
        asyncio.run(clear_sample_data())
    else:
        print("📊 Loading sample data...")
        asyncio.run(load_sample_data())

if __name__ == "__main__":
    main()
