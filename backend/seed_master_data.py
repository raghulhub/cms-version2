"""
Master Data Seeding Script
Populate master data tables with initial reference data for contract management
"""

import asyncio
import logging
from datetime import datetime
from database.mongodb import connect_to_mongo, get_database
from database.master_data_collection import MasterDataManager
from models.master_data import (
    ContractTypeCategory, SiteCategory, SpecialistRole, BaseStatus
)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# Sample data for contract types
CONTRACT_TYPES_DATA = [
    {
        "code": "COMM_INPATIENT",
        "name": "Commercial Inpatient",
        "description": "Commercial insurance contracts for inpatient services",
        "category": ContractTypeCategory.COMMERCIAL,
        "is_evergreen_allowed": True,
        "requires_renewal_notice": True,
        "default_notice_days": 90,
        "typical_duration_months": 12,
        "sort_order": 1
    },
    {
        "code": "COMM_OUTPATIENT",
        "name": "Commercial Outpatient",
        "description": "Commercial insurance contracts for outpatient services",
        "category": ContractTypeCategory.COMMERCIAL,
        "is_evergreen_allowed": True,
        "requires_renewal_notice": True,
        "default_notice_days": 90,
        "typical_duration_months": 12,
        "sort_order": 2
    },
    {
        "code": "MEDICARE_ADVANTAGE",
        "name": "Medicare Advantage",
        "description": "Medicare Advantage managed care contracts",
        "category": ContractTypeCategory.GOVERNMENT,
        "is_evergreen_allowed": False,
        "requires_renewal_notice": True,
        "default_notice_days": 120,
        "typical_duration_months": 12,
        "regulatory_requirements": "CMS compliance required",
        "sort_order": 3
    },
    {
        "code": "MEDICAID_MCO",
        "name": "Medicaid Managed Care",
        "description": "Medicaid managed care organization contracts",
        "category": ContractTypeCategory.MANAGED_CARE,
        "is_evergreen_allowed": False,
        "requires_renewal_notice": True,
        "default_notice_days": 180,
        "typical_duration_months": 24,
        "regulatory_requirements": "State Medicaid compliance required",
        "sort_order": 4
    },
    {
        "code": "CAPITATION",
        "name": "Capitation Agreement",
        "description": "Capitated payment arrangements with risk sharing",
        "category": ContractTypeCategory.CAPITATION,
        "is_evergreen_allowed": True,
        "requires_renewal_notice": True,
        "default_notice_days": 60,
        "typical_duration_months": 36,
        "sort_order": 5
    },
    {
        "code": "VALUE_BASED",
        "name": "Value-Based Care",
        "description": "Value-based care contracts with quality metrics",
        "category": ContractTypeCategory.VALUE_BASED,
        "is_evergreen_allowed": True,
        "requires_renewal_notice": True,
        "default_notice_days": 90,
        "typical_duration_months": 24,
        "sort_order": 6
    }
]

# Sample data for contract sites
CONTRACT_SITES_DATA = [
    {
        "code": "MAIN_HOSP",
        "name": "Main Hospital Campus",
        "description": "Primary hospital facility with full service capabilities",
        "category": SiteCategory.HOSPITAL,
        "facility_id": "FAC-001",
        "address_line1": "123 Medical Center Drive",
        "city": "Healthcare City",
        "state": "CA",
        "postal_code": "90210",
        "country": "United States",
        "license_number": "HSP-001-CA",
        "bed_count": 350,
        "is_trauma_center": True,
        "specialty_services": ["Cardiology", "Oncology", "Emergency Medicine", "Surgery"],
        "sort_order": 1
    },
    {
        "code": "SOUTH_CLINIC",
        "name": "South Campus Clinic",
        "description": "Outpatient clinic specializing in primary care",
        "category": SiteCategory.CLINIC,
        "facility_id": "FAC-002",
        "address_line1": "456 South Medical Plaza",
        "city": "Healthcare City",
        "state": "CA",
        "postal_code": "90211",
        "country": "United States",
        "license_number": "CLN-002-CA",
        "specialty_services": ["Primary Care", "Pediatrics", "Family Medicine"],
        "sort_order": 2
    },
    {
        "code": "URGENT_CARE_WEST",
        "name": "West Side Urgent Care",
        "description": "24/7 urgent care facility",
        "category": SiteCategory.URGENT_CARE,
        "facility_id": "FAC-003",
        "address_line1": "789 West Boulevard",
        "city": "Healthcare City",
        "state": "CA",
        "postal_code": "90212",
        "country": "United States",
        "license_number": "UC-003-CA",
        "specialty_services": ["Urgent Care", "Minor Surgery", "Diagnostics"],
        "sort_order": 3
    },
    {
        "code": "SURGERY_CENTER",
        "name": "Ambulatory Surgery Center",
        "description": "Outpatient surgery center for same-day procedures",
        "category": SiteCategory.AMBULATORY,
        "facility_id": "FAC-004",
        "address_line1": "321 Surgery Lane",
        "city": "Healthcare City",
        "state": "CA",
        "postal_code": "90213",
        "country": "United States",
        "license_number": "ASC-004-CA",
        "specialty_services": ["Outpatient Surgery", "Anesthesia", "Recovery"],
        "sort_order": 4
    },
    {
        "code": "IMAGING_CENTER",
        "name": "Advanced Imaging Center",
        "description": "Comprehensive medical imaging facility",
        "category": SiteCategory.IMAGING,
        "facility_id": "FAC-005",
        "address_line1": "654 Radiology Drive",
        "city": "Healthcare City",
        "state": "CA",
        "postal_code": "90214",
        "country": "United States",
        "license_number": "IMG-005-CA",
        "specialty_services": ["MRI", "CT Scan", "Ultrasound", "X-Ray", "Nuclear Medicine"],
        "sort_order": 5
    }
]

# Sample data for contract specialists
CONTRACT_SPECIALISTS_DATA = [
    {
        "code": "CM_JDOE",
        "name": "John Doe",
        "description": "Senior Contract Manager specializing in commercial agreements",
        "role": SpecialistRole.CONTRACT_MANAGER,
        "email": "john.doe@hospital.com",
        "phone": "+1-555-123-4567",
        "department": "Revenue Cycle",
        "employee_id": "EMP-001",
        "title": "Senior Contract Manager",
        "certifications": ["CHFP", "CHAM"],
        "specialties": ["Commercial Contracts", "Value-Based Care"],
        "max_contracts": 25,
        "current_workload": 18,
        "sort_order": 1
    },
    {
        "code": "LC_ASMITH",
        "name": "Alice Smith, JD",
        "description": "Legal counsel specializing in healthcare contract law",
        "role": SpecialistRole.LEGAL_COUNSEL,
        "email": "alice.smith@hospital.com",
        "phone": "+1-555-234-5678",
        "department": "Legal",
        "employee_id": "EMP-002",
        "title": "Senior Legal Counsel",
        "certifications": ["JD", "Healthcare Law Certificate"],
        "specialties": ["Healthcare Law", "Contract Review", "Compliance"],
        "max_contracts": 15,
        "current_workload": 12,
        "sort_order": 2
    },
    {
        "code": "FA_BJOHNSON",
        "name": "Bob Johnson, CPA",
        "description": "Financial analyst focusing on contract financial modeling",
        "role": SpecialistRole.FINANCIAL_ANALYST,
        "email": "bob.johnson@hospital.com",
        "phone": "+1-555-345-6789",
        "department": "Finance",
        "employee_id": "EMP-003",
        "title": "Senior Financial Analyst",
        "certifications": ["CPA", "CFA"],
        "specialties": ["Financial Modeling", "Risk Analysis", "Revenue Optimization"],
        "max_contracts": 20,
        "current_workload": 16,
        "sort_order": 3
    },
    {
        "code": "CO_MWILSON",
        "name": "Mary Wilson, CHC",
        "description": "Compliance officer ensuring regulatory adherence",
        "role": SpecialistRole.COMPLIANCE_OFFICER,
        "email": "mary.wilson@hospital.com",
        "phone": "+1-555-456-7890",
        "department": "Compliance",
        "employee_id": "EMP-004",
        "title": "Chief Compliance Officer",
        "certifications": ["CHC", "CCEP"],
        "specialties": ["Healthcare Compliance", "Risk Management", "Audit"],
        "max_contracts": 30,
        "current_workload": 22,
        "sort_order": 4
    },
    {
        "code": "CD_DCHEN",
        "name": "Dr. David Chen, MD",
        "description": "Clinical director providing medical expertise for contracts",
        "role": SpecialistRole.CLINICAL_DIRECTOR,
        "email": "david.chen@hospital.com",
        "phone": "+1-555-567-8901",
        "department": "Clinical Affairs",
        "employee_id": "EMP-005",
        "title": "Chief Medical Officer",
        "certifications": ["MD", "MBA"],
        "specialties": ["Clinical Quality", "Medical Staff Affairs", "Clinical Operations"],
        "max_contracts": 10,
        "current_workload": 8,
        "sort_order": 5
    }
]

# Sample data for negotiators
NEGOTIATORS_DATA = [
    {
        "code": "NEG_INTERNAL_01",
        "name": "Sarah Thompson",
        "description": "Internal contract negotiator with 10+ years experience",
        "negotiator_type": "Internal",
        "organization": "Healthcare System",
        "email": "sarah.thompson@hospital.com",
        "phone": "+1-555-678-9012",
        "certifications": ["Contract Negotiation Certification", "Healthcare Management"],
        "specialization_areas": ["Commercial Contracts", "Payor Relations", "Rate Negotiation"],
        "contracts_negotiated": 85,
        "success_rate": 0.88,
        "average_negotiation_days": 45,
        "sort_order": 1
    },
    {
        "code": "NEG_LEGAL_01",
        "name": "Jane Smith, JD",
        "description": "External legal counsel specializing in healthcare contracts",
        "negotiator_type": "External",
        "organization": "Healthcare Legal Partners",
        "email": "jane.smith@healthlegal.com",
        "phone": "+1-555-987-6543",
        "bar_admission": "CA State Bar #123456",
        "certifications": ["JD", "Healthcare Law Specialization"],
        "specialization_areas": ["Healthcare Law", "Contract Negotiation", "Compliance"],
        "contracts_negotiated": 150,
        "success_rate": 0.92,
        "average_negotiation_days": 38,
        "sort_order": 2
    },
    {
        "code": "NEG_CONSULTANT_01",
        "name": "Michael Rodriguez",
        "description": "Healthcare contract consulting specialist",
        "negotiator_type": "External",
        "organization": "HealthCare Negotiation Solutions",
        "email": "michael.rodriguez@hcns.com",
        "phone": "+1-555-111-2222",
        "certifications": ["CHFP", "Healthcare Negotiation Expert"],
        "specialization_areas": ["Value-Based Contracts", "Risk Sharing", "Performance Metrics"],
        "contracts_negotiated": 120,
        "success_rate": 0.85,
        "average_negotiation_days": 52,
        "sort_order": 3
    },
    {
        "code": "NEG_INTERNAL_02",
        "name": "Lisa Zhang, MBA",
        "description": "Senior business development negotiator",
        "negotiator_type": "Internal",
        "organization": "Healthcare System",
        "email": "lisa.zhang@hospital.com",
        "phone": "+1-555-333-4444",
        "certifications": ["MBA", "Contract Management Professional"],
        "specialization_areas": ["Strategic Partnerships", "Joint Ventures", "Service Line Expansion"],
        "contracts_negotiated": 65,
        "success_rate": 0.90,
        "average_negotiation_days": 40,
        "sort_order": 4
    }
]


async def seed_master_data():
    """Seed all master data tables with initial data"""
    try:
        # Connect to MongoDB
        logger.info("Connecting to MongoDB...")
        mongo_connected = await connect_to_mongo()
        if not mongo_connected:
            logger.error("Failed to connect to MongoDB")
            return False
        
        # Get database and master data manager
        db = get_database()
        manager = MasterDataManager(db)
        
        # Initialize indexes
        logger.info("Initializing master data indexes...")
        await manager.initialize_all_indexes()
        
        # Seed contract types
        logger.info("Seeding contract types...")
        for type_data in CONTRACT_TYPES_DATA:
            try:
                existing = await manager.contract_types.get_by_code(type_data["code"])
                if not existing:
                    await manager.contract_types.create(type_data, user_id=None)
                    logger.info(f"Created contract type: {type_data['name']}")
                else:
                    logger.info(f"Contract type already exists: {type_data['name']}")
            except Exception as e:
                logger.error(f"Error creating contract type {type_data['name']}: {e}")
        
        # Seed contract sites
        logger.info("Seeding contract sites...")
        for site_data in CONTRACT_SITES_DATA:
            try:
                existing = await manager.contract_sites.get_by_code(site_data["code"])
                if not existing:
                    await manager.contract_sites.create(site_data, user_id=None)
                    logger.info(f"Created contract site: {site_data['name']}")
                else:
                    logger.info(f"Contract site already exists: {site_data['name']}")
            except Exception as e:
                logger.error(f"Error creating contract site {site_data['name']}: {e}")
        
        # Seed contract specialists
        logger.info("Seeding contract specialists...")
        for specialist_data in CONTRACT_SPECIALISTS_DATA:
            try:
                existing = await manager.contract_specialists.get_by_code(specialist_data["code"])
                if not existing:
                    await manager.contract_specialists.create(specialist_data, user_id=None)
                    logger.info(f"Created contract specialist: {specialist_data['name']}")
                else:
                    logger.info(f"Contract specialist already exists: {specialist_data['name']}")
            except Exception as e:
                logger.error(f"Error creating contract specialist {specialist_data['name']}: {e}")
        
        # Seed negotiators
        logger.info("Seeding negotiators...")
        for negotiator_data in NEGOTIATORS_DATA:
            try:
                existing = await manager.negotiators.get_by_code(negotiator_data["code"])
                if not existing:
                    await manager.negotiators.create(negotiator_data, user_id=None)
                    logger.info(f"Created negotiator: {negotiator_data['name']}")
                else:
                    logger.info(f"Negotiator already exists: {negotiator_data['name']}")
            except Exception as e:
                logger.error(f"Error creating negotiator {negotiator_data['name']}: {e}")
        
        # Print summary statistics
        logger.info("\n" + "="*50)
        logger.info("MASTER DATA SEEDING SUMMARY")
        logger.info("="*50)
        
        stats = await manager.get_all_master_data()
        for category, records in stats.items():
            logger.info(f"{category.replace('_', ' ').title()}: {len(records)} records")
        
        logger.info("="*50)
        logger.info("Master data seeding completed successfully!")
        return True
        
    except Exception as e:
        logger.error(f"Error during master data seeding: {e}")
        return False


async def main():
    """Main function to run the seeding script"""
    logger.info("Starting master data seeding process...")
    success = await seed_master_data()
    
    if success:
        logger.info("✅ Master data seeding completed successfully!")
    else:
        logger.error("❌ Master data seeding failed!")
    
    return success


if __name__ == "__main__":
    # Run the seeding script
    asyncio.run(main())
