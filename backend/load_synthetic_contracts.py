#!/usr/bin/env python3
"""
Load Synthetic Contract Data into MongoDB
Populates the enhanced_contracts collection with realistic healthcare contract data
"""

import asyncio
import logging
from datetime import datetime, date
from database.mongodb import connect_to_mongo, get_database
from database.enhanced_contract_collection import get_enhanced_contract_collection
from typing import List, Dict, Any

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# Enhanced synthetic contract data based on frontend mock data
SYNTHETIC_CONTRACTS = [
    {
        "contract_number": "CTR-2024-001",
        "contract_name": "Aetna Better Health Provider Agreement",
        "payor_name": "Aetna Better Health",
        "payer": "Aetna Better Health",
        "contracting_entity": "Main Hospital Campus",
        "contract_type": "COMM_INPATIENT",  # Using master data code
        "contract_state": "California",
        "base_agreement_effective_date": datetime(2024, 1, 1),
        "effective_date": datetime(2024, 1, 1),
        "expiration_date": datetime(2024, 12, 15),
        "renewal_due_date": datetime(2024, 12, 15),
        "status": "active",
        "contract_value": "$12.5M annually",
        "annual_value": 12500000,
        "is_evergreen": False,
        "auto_renewal": False,
        "renewal_notice_days": 90,
        "hospitals_in_scope": ["Main Hospital Campus", "South Campus Clinic"],
        "financial_classes": ["Commercial", "Medicare Advantage"],
        "description": "Comprehensive provider agreement with Aetna Better Health covering inpatient and outpatient services",
        "tags": ["commercial", "aetna", "inpatient"],
        "categories": ["provider-agreement", "commercial"],
        "document_count": 1,
        "risk_indicators": {
            "financial_risk": "medium",
            "compliance_risk": "low",
            "renewal_risk": "high"
        },
        "compliance_flags": [],
        "ai_extracted_terms": {
            "payment_terms": "Net 30 days",
            "cancellation_clause": "90 days notice required",
            "dispute_resolution": "Binding arbitration"
        },
        "key_terms": {
            "term_length_months": 12,
            "payment_method": "Fee for Service",
            "risk_sharing": False
        }
    },
    {
        "contract_number": "CTR-2024-002",
        "contract_name": "Blue Cross Blue Shield Medicare Advantage Agreement",
        "payor_name": "Blue Cross Blue Shield of California",
        "payer": "Blue Cross Blue Shield of California",
        "contracting_entity": "Main Hospital Campus",
        "contract_type": "MEDICARE_ADVANTAGE",  # Using master data code
        "contract_state": "California",
        "base_agreement_effective_date": datetime(2024, 3, 1),
        "effective_date": datetime(2024, 3, 1),
        "expiration_date": datetime(2025, 2, 28),
        "renewal_due_date": datetime(2025, 2, 28),
        "status": "active",
        "contract_value": "$18.7M annually",
        "annual_value": 18700000,
        "is_evergreen": False,
        "auto_renewal": False,
        "renewal_notice_days": 120,
        "hospitals_in_scope": ["Main Hospital Campus", "Ambulatory Surgery Center"],
        "financial_classes": ["Medicare Advantage"],
        "description": "Medicare Advantage managed care agreement with comprehensive risk sharing arrangements",
        "tags": ["medicare", "managed-care", "bcbs"],
        "categories": ["medicare-advantage", "managed-care"],
        "document_count": 2,
        "risk_indicators": {
            "financial_risk": "high",
            "compliance_risk": "medium",
            "renewal_risk": "medium"
        },
        "compliance_flags": ["CMS_COMPLIANCE_REQUIRED"],
        "ai_extracted_terms": {
            "payment_terms": "Monthly capitation",
            "quality_metrics": "HEDIS and Star Rating requirements",
            "risk_adjustment": "HCC risk adjustment model"
        },
        "key_terms": {
            "term_length_months": 12,
            "payment_method": "Capitation",
            "risk_sharing": True
        }
    },
    {
        "contract_number": "CTR-2024-003",
        "contract_name": "UnitedHealthcare Community Plan Outpatient Agreement",
        "payor_name": "UnitedHealthcare Community Plan",
        "payer": "UnitedHealthcare Community Plan",
        "contracting_entity": "South Campus Clinic",
        "contract_type": "COMM_OUTPATIENT",  # Using master data code
        "contract_state": "California",
        "base_agreement_effective_date": datetime(2024, 6, 15),
        "effective_date": datetime(2024, 6, 15),
        "expiration_date": datetime(2025, 6, 15),
        "renewal_due_date": datetime(2025, 6, 15),
        "status": "active",
        "contract_value": "$8.3M annually",
        "annual_value": 8300000,
        "is_evergreen": True,
        "auto_renewal": True,
        "renewal_notice_days": 60,
        "hospitals_in_scope": ["South Campus Clinic", "West Side Urgent Care"],
        "financial_classes": ["Commercial", "Medicaid"],
        "description": "Outpatient services agreement covering primary care and urgent care facilities",
        "tags": ["commercial", "medicaid", "outpatient", "united"],
        "categories": ["provider-agreement", "outpatient"],
        "document_count": 1,
        "risk_indicators": {
            "financial_risk": "low",
            "compliance_risk": "low",
            "renewal_risk": "low"
        },
        "compliance_flags": [],
        "ai_extracted_terms": {
            "payment_terms": "Net 45 days",
            "service_scope": "Primary care and urgent care services",
            "quality_standards": "NCQA standards compliance"
        },
        "key_terms": {
            "term_length_months": 12,
            "payment_method": "Fee for Service",
            "risk_sharing": False
        }
    },
    {
        "contract_number": "CTR-2024-004",
        "contract_name": "Humana Gold Plus Medicaid Agreement",
        "payor_name": "Humana Gold Plus",
        "payer": "Humana Gold Plus",
        "contracting_entity": "Main Hospital Campus",
        "contract_type": "MEDICAID_MCO",  # Using master data code
        "contract_state": "California",
        "base_agreement_effective_date": datetime(2023, 12, 1),
        "effective_date": datetime(2023, 12, 1),
        "expiration_date": datetime(2024, 11, 30),
        "renewal_due_date": datetime(2024, 11, 30),
        "status": "active",
        "contract_value": "$6.9M annually",
        "annual_value": 6900000,
        "is_evergreen": False,
        "auto_renewal": False,
        "renewal_notice_days": 180,
        "hospitals_in_scope": ["Main Hospital Campus", "Advanced Imaging Center"],
        "financial_classes": ["Medicaid"],
        "description": "Medicaid managed care contract with shared savings arrangements",
        "tags": ["medicaid", "managed-care", "humana"],
        "categories": ["medicaid", "managed-care"],
        "document_count": 3,
        "risk_indicators": {
            "financial_risk": "high",
            "compliance_risk": "high",
            "renewal_risk": "high"
        },
        "compliance_flags": ["STATE_MEDICAID_COMPLIANCE", "CMS_OVERSIGHT"],
        "ai_extracted_terms": {
            "payment_terms": "Monthly capitation with shared savings",
            "regulatory_requirements": "State Medicaid and federal CMS compliance",
            "reporting_requirements": "Monthly quality and utilization reports"
        },
        "key_terms": {
            "term_length_months": 24,
            "payment_method": "Capitation with Shared Savings",
            "risk_sharing": True
        }
    },
    {
        "contract_number": "CTR-2024-005",
        "contract_name": "Cigna Healthcare Capitation Agreement",
        "payor_name": "Cigna Healthcare",
        "payer": "Cigna Healthcare",
        "contracting_entity": "Ambulatory Surgery Center",
        "contract_type": "CAPITATION",  # Using master data code
        "contract_state": "California",
        "base_agreement_effective_date": datetime(2022, 9, 1),
        "effective_date": datetime(2022, 9, 1),
        "expiration_date": datetime(2025, 9, 1),
        "renewal_due_date": datetime(2025, 9, 1),
        "status": "active",
        "contract_value": "$4.2M annually",
        "annual_value": 4200000,
        "is_evergreen": True,
        "auto_renewal": True,
        "renewal_notice_days": 60,
        "hospitals_in_scope": ["Ambulatory Surgery Center"],
        "financial_classes": ["Commercial"],
        "description": "Three-year capitation agreement for ambulatory surgery services",
        "tags": ["commercial", "capitation", "surgery", "cigna"],
        "categories": ["capitation", "ambulatory"],
        "document_count": 1,
        "risk_indicators": {
            "financial_risk": "medium",
            "compliance_risk": "low",
            "renewal_risk": "low"
        },
        "compliance_flags": [],
        "ai_extracted_terms": {
            "payment_terms": "Monthly capitation payments",
            "service_scope": "Outpatient surgical procedures",
            "performance_metrics": "Surgery success rates and patient satisfaction"
        },
        "key_terms": {
            "term_length_months": 36,
            "payment_method": "Capitation",
            "risk_sharing": True
        }
    },
    {
        "contract_number": "CTR-2024-006",
        "contract_name": "Kaiser Permanente Value-Based Care Agreement",
        "payor_name": "Kaiser Permanente",
        "payer": "Kaiser Permanente",
        "contracting_entity": "Main Hospital Campus",
        "contract_type": "VALUE_BASED",  # Using master data code
        "contract_state": "California",
        "base_agreement_effective_date": datetime(2023, 4, 1),
        "effective_date": datetime(2023, 4, 1),
        "expiration_date": datetime(2025, 3, 31),
        "renewal_due_date": datetime(2025, 3, 31),
        "status": "active",
        "contract_value": "$15.1M annually",
        "annual_value": 15100000,
        "is_evergreen": False,
        "auto_renewal": False,
        "renewal_notice_days": 90,
        "hospitals_in_scope": ["Main Hospital Campus", "South Campus Clinic", "West Side Urgent Care"],
        "financial_classes": ["Commercial", "Medicare Advantage"],
        "description": "Comprehensive value-based care contract with quality and cost performance metrics",
        "tags": ["value-based", "kaiser", "quality-metrics"],
        "categories": ["value-based-care", "risk-sharing"],
        "document_count": 4,
        "risk_indicators": {
            "financial_risk": "high",
            "compliance_risk": "medium",
            "renewal_risk": "medium"
        },
        "compliance_flags": ["QUALITY_METRICS_REQUIRED"],
        "ai_extracted_terms": {
            "payment_terms": "Base fee plus quality bonuses",
            "quality_metrics": "HEDIS, patient satisfaction, clinical outcomes",
            "risk_sharing": "Shared savings and losses based on total cost of care"
        },
        "key_terms": {
            "term_length_months": 24,
            "payment_method": "Value-Based",
            "risk_sharing": True
        }
    },
    {
        "contract_number": "CTR-2024-007",
        "contract_name": "Molina Healthcare Medicaid Plan",
        "payor_name": "Molina Healthcare",
        "payer": "Molina Healthcare",
        "contracting_entity": "Health Network Physicians",
        "contract_type": "MEDICAID_MCO",  # Using master data code
        "contract_state": "Texas",
        "base_agreement_effective_date": datetime(2024, 7, 15),
        "effective_date": datetime(2024, 7, 15),
        "expiration_date": datetime(2025, 7, 15),
        "renewal_due_date": datetime(2025, 7, 15),
        "status": "active",
        "contract_value": "$3.8M annually",
        "annual_value": 3800000,
        "is_evergreen": False,
        "auto_renewal": False,
        "renewal_notice_days": 120,
        "hospitals_in_scope": ["West Side Urgent Care", "South Campus Clinic"],
        "financial_classes": ["Medicaid"],
        "description": "Medicaid managed care agreement for urgent care and primary care services",
        "tags": ["medicaid", "managed-care", "urgent-care", "molina"],
        "categories": ["medicaid", "urgent-care"],
        "document_count": 2,
        "risk_indicators": {
            "financial_risk": "medium",
            "compliance_risk": "high",
            "renewal_risk": "low"
        },
        "compliance_flags": ["STATE_MEDICAID_COMPLIANCE"],
        "ai_extracted_terms": {
            "payment_terms": "Fee for service with case management fees",
            "service_scope": "Urgent care and primary care services",
            "regulatory_requirements": "State Medicaid compliance and reporting"
        },
        "key_terms": {
            "term_length_months": 12,
            "payment_method": "Fee for Service",
            "risk_sharing": False
        }
    },
    {
        "contract_number": "CTR-2024-008",
        "contract_name": "Anthem Blue Cross Provider Agreement",
        "payor_name": "Anthem Blue Cross",
        "payer": "Anthem Blue Cross",
        "contracting_entity": "Regional Medical Center",
        "contract_type": "COMM_OUTPATIENT",  # Using master data code
        "contract_state": "Virginia",
        "base_agreement_effective_date": datetime(2024, 1, 1),
        "effective_date": datetime(2024, 1, 1),
        "expiration_date": datetime(2024, 12, 31),
        "renewal_due_date": datetime(2024, 12, 31),
        "status": "active",
        "contract_value": "$2.1M annually",
        "annual_value": 2100000,
        "is_evergreen": True,
        "auto_renewal": True,
        "renewal_notice_days": 90,
        "hospitals_in_scope": ["Advanced Imaging Center"],
        "financial_classes": ["Commercial"],
        "description": "Commercial provider agreement for advanced diagnostic imaging services",
        "tags": ["commercial", "imaging", "anthem"],
        "categories": ["provider-agreement", "imaging"],
        "document_count": 1,
        "risk_indicators": {
            "financial_risk": "low",
            "compliance_risk": "low",
            "renewal_risk": "high"
        },
        "compliance_flags": [],
        "ai_extracted_terms": {
            "payment_terms": "Net 30 days",
            "service_scope": "MRI, CT, ultrasound, and nuclear medicine",
            "quality_standards": "ACR accreditation required"
        },
        "key_terms": {
            "term_length_months": 12,
            "payment_method": "Fee for Service",
            "risk_sharing": False
        }
    },
    {
        "contract_number": "CTR-2024-009",
        "contract_name": "Health Net Community Solutions",
        "payor_name": "Health Net",
        "payer": "Health Net",
        "contracting_entity": "Community Health Partners",
        "contract_type": "COMM_INPATIENT",  # Using master data code
        "contract_state": "Arizona",
        "base_agreement_effective_date": datetime(2024, 5, 1),
        "effective_date": datetime(2024, 5, 1),
        "expiration_date": datetime(2025, 5, 1),
        "renewal_due_date": datetime(2025, 5, 1),
        "status": "active",
        "contract_value": "$9.7M annually",
        "annual_value": 9700000,
        "is_evergreen": False,
        "auto_renewal": False,
        "renewal_notice_days": 90,
        "hospitals_in_scope": ["Main Hospital Campus", "Ambulatory Surgery Center"],
        "financial_classes": ["Commercial", "Medicare"],
        "description": "Comprehensive inpatient and outpatient surgical services agreement",
        "tags": ["commercial", "medicare", "inpatient", "health-net"],
        "categories": ["provider-agreement", "inpatient"],
        "document_count": 2,
        "risk_indicators": {
            "financial_risk": "medium",
            "compliance_risk": "low",
            "renewal_risk": "low"
        },
        "compliance_flags": [],
        "ai_extracted_terms": {
            "payment_terms": "Net 45 days",
            "service_scope": "Inpatient acute care and outpatient surgery",
            "quality_metrics": "Length of stay and readmission rates"
        },
        "key_terms": {
            "term_length_months": 12,
            "payment_method": "DRG and Fee for Service",
            "risk_sharing": False
        }
    },
    {
        "contract_number": "CTR-2024-010",
        "contract_name": "Medicare Traditional Fee-for-Service Agreement",
        "payor_name": "Medicare Traditional",
        "payer": "Medicare Traditional",
        "contracting_entity": "Main Hospital Campus",
        "contract_type": "MEDICARE_ADVANTAGE",  # Using master data code
        "contract_state": "California",
        "base_agreement_effective_date": datetime(2024, 2, 1),
        "effective_date": datetime(2024, 2, 1),
        "expiration_date": datetime(2025, 1, 31),
        "renewal_due_date": datetime(2025, 1, 31),
        "status": "active",
        "contract_value": "$22.4M annually",
        "annual_value": 22400000,
        "is_evergreen": False,
        "auto_renewal": True,
        "renewal_notice_days": 60,
        "hospitals_in_scope": ["Main Hospital Campus", "South Campus Clinic", "Advanced Imaging Center"],
        "financial_classes": ["Medicare", "Medicare Advantage"],
        "description": "Traditional Medicare fee-for-service provider agreement with comprehensive coverage",
        "tags": ["medicare", "traditional", "fee-for-service"],
        "categories": ["medicare", "provider-agreement"],
        "document_count": 3,
        "risk_indicators": {
            "financial_risk": "low",
            "compliance_risk": "high",
            "renewal_risk": "medium"
        },
        "compliance_flags": ["CMS_COMPLIANCE_REQUIRED", "HIPAA_COMPLIANCE"],
        "ai_extracted_terms": {
            "payment_terms": "CMS fee schedule",
            "regulatory_requirements": "Full CMS and HIPAA compliance",
            "audit_requirements": "Annual compliance audits"
        },
        "key_terms": {
            "term_length_months": 12,
            "payment_method": "CMS Fee Schedule",
            "risk_sharing": False
        }
    }
]


async def load_contracts_to_mongodb():
    """Load synthetic contract data into MongoDB"""
    try:
        # Connect to MongoDB
        logger.info("Connecting to MongoDB...")
        mongo_connected = await connect_to_mongo()
        if not mongo_connected:
            logger.error("Failed to connect to MongoDB")
            return False
        
        # Get database and collection
        db = get_database()
        contract_collection = get_enhanced_contract_collection(db)
        
        # Initialize indexes
        logger.info("Creating indexes...")
        await contract_collection.create_indexes()
        
        # Clear existing data (optional - remove if you want to preserve existing data)
        logger.info("Clearing existing synthetic contracts...")
        await contract_collection.contracts_collection.delete_many({
            "contract_number": {"$regex": "^CTR-2024-"}
        })
        
        # Load synthetic contracts
        logger.info("Loading synthetic contract data...")
        created_count = 0
        
        for contract_data in SYNTHETIC_CONTRACTS:
            try:
                # Calculate days to expiry
                if contract_data.get("expiration_date"):
                    days_to_expiry = (contract_data["expiration_date"] - datetime.now()).days
                    contract_data["days_to_expiry"] = max(0, days_to_expiry)
                    
                    # Set status based on days to expiry
                    if days_to_expiry <= 30:
                        contract_data["urgency_status"] = "critical"
                    elif days_to_expiry <= 90:
                        contract_data["urgency_status"] = "warning"
                    else:
                        contract_data["urgency_status"] = "upcoming"
                
                contract_id = await contract_collection.create_contract(contract_data)
                if contract_id:
                    created_count += 1
                    logger.info(f"✅ Created contract: {contract_data['contract_number']} - {contract_data['contract_name']}")
                else:
                    logger.error(f"❌ Failed to create contract: {contract_data['contract_number']}")
                    
            except Exception as e:
                logger.error(f"❌ Error creating contract {contract_data['contract_number']}: {e}")
        
        # Print summary
        logger.info("\n" + "="*60)
        logger.info("SYNTHETIC CONTRACT DATA LOADING SUMMARY")
        logger.info("="*60)
        logger.info(f"Total contracts attempted: {len(SYNTHETIC_CONTRACTS)}")
        logger.info(f"Successfully created: {created_count}")
        logger.info(f"Failed: {len(SYNTHETIC_CONTRACTS) - created_count}")
        
        # Verify the data
        logger.info("\nVerifying loaded data...")
        contracts = await contract_collection.search_contracts(limit=20)
        logger.info(f"Total contracts in database: {len(contracts)}")
        
        if contracts:
            logger.info("\nSample loaded contracts:")
            for contract in contracts[:5]:
                logger.info(f"  - {contract.get('contract_number')}: {contract.get('payor_name')} ({contract.get('contract_value')})")
        
        logger.info("="*60)
        logger.info("✅ Synthetic contract data loading completed successfully!")
        return True
        
    except Exception as e:
        logger.error(f"❌ Error during contract data loading: {e}")
        return False


async def main():
    """Main function to run the loading script"""
    logger.info("Starting synthetic contract data loading process...")
    success = await load_contracts_to_mongodb()
    
    if success:
        logger.info("🎉 Contract data loading completed successfully!")
    else:
        logger.error("💥 Contract data loading failed!")
    
    return success


if __name__ == "__main__":
    # Run the loading script
    asyncio.run(main())
