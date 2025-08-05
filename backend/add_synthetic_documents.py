#!/usr/bin/env python3
"""
Script to add synthetic contract documents for testing the contract view page
"""

import asyncio
from datetime import datetime, timedelta
from bson import ObjectId
import sys
import os

# Add parent directory to path to import modules
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database.mongodb import get_database
from database.enhanced_contract_collection import get_enhanced_contract_collection

async def add_synthetic_documents():
    """Add synthetic documents to contract 688ff833a674cdda8ad8b4e1"""
    
    contract_id = "688ff833a674cdda8ad8b4e1"
    
    # Get database connection
    db = get_database()
    contract_collection = get_enhanced_contract_collection(db)
    
    # Check if contract exists
    contract = await contract_collection.get_contract(contract_id)
    if not contract:
        print(f"Contract {contract_id} not found!")
        return
    
    print(f"Adding synthetic documents to contract: {contract.get('contract_name', 'Unknown')}")
    
    # Define synthetic documents
    synthetic_docs = [
        {
            "contract_id": contract_id,
            "document_sequence": 1,
            "document_type": "base_contract",
            "version": 1,
            "metadata": {
                "document_id": str(ObjectId()),
                "original_filename": "Providence_Humana_Base_Agreement_2025.pdf",
                "stored_filename": f"contracts/{contract_id}/base_agreement_v1.pdf",
                "document_type": "base_contract",
                "file_size": 2548736,  # ~2.5MB
                "file_path": f"/uploads/contracts/{contract_id}/base_agreement_v1.pdf",
                "content_type": "application/pdf",
                "upload_date": datetime.utcnow() - timedelta(days=30),
                "processing_status": "completed",
                "text_extraction": {
                    "extracted_text": "This Base Agreement is entered into between Providence Health System and Humana Inc...",
                    "page_count": 45,
                    "extraction_date": datetime.utcnow() - timedelta(days=29),
                    "extraction_method": "OCR"
                },
                "content_analysis": {
                    "key_terms": ["payment rates", "authorization requirements", "provider obligations"],
                    "risk_indicators": ["termination clause", "financial penalties"],
                    "compliance_flags": ["HIPAA compliance", "state regulations"]
                },
                "user_metadata": {
                    "uploaded_by": "contract.admin@providence.org",
                    "review_status": "approved",
                    "confidentiality_level": "restricted"
                }
            },
            "status": "active",
            "effective_date": datetime.utcnow() - timedelta(days=30),
            "uploaded_by": "contract.admin@providence.org",
            "created_at": datetime.utcnow() - timedelta(days=30),
            "updated_at": datetime.utcnow() - timedelta(days=29)
        },
        {
            "contract_id": contract_id,
            "document_sequence": 2,
            "document_type": "amendment",
            "version": 1,
            "metadata": {
                "document_id": str(ObjectId()),
                "original_filename": "Amendment_001_Rate_Updates_Q4_2024.pdf",
                "stored_filename": f"contracts/{contract_id}/amendment_001_v1.pdf",
                "document_type": "amendment",
                "file_size": 892456,  # ~890KB
                "file_path": f"/uploads/contracts/{contract_id}/amendment_001_v1.pdf",
                "content_type": "application/pdf",
                "upload_date": datetime.utcnow() - timedelta(days=20),
                "processing_status": "completed",
                "text_extraction": {
                    "extracted_text": "Amendment #001 to the Base Provider Agreement. This amendment updates payment rates...",
                    "page_count": 12,
                    "extraction_date": datetime.utcnow() - timedelta(days=19),
                    "extraction_method": "OCR"
                },
                "content_analysis": {
                    "key_terms": ["rate increase", "effective date", "DRG payments"],
                    "risk_indicators": ["retroactive adjustment"],
                    "compliance_flags": ["CMS compliance"]
                }
            },
            "status": "active",
            "effective_date": datetime.utcnow() - timedelta(days=15),
            "uploaded_by": "rates.manager@providence.org",
            "created_at": datetime.utcnow() - timedelta(days=20),
            "updated_at": datetime.utcnow() - timedelta(days=19)
        },
        {
            "contract_id": contract_id,
            "document_sequence": 3,
            "document_type": "rate_sheet",
            "version": 2,
            "metadata": {
                "document_id": str(ObjectId()),
                "original_filename": "2025_Humana_Rate_Schedule_v2.xlsx",
                "stored_filename": f"contracts/{contract_id}/rate_schedule_v2.xlsx",
                "document_type": "rate_sheet",
                "file_size": 1456789,  # ~1.4MB
                "file_path": f"/uploads/contracts/{contract_id}/rate_schedule_v2.xlsx",
                "content_type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "upload_date": datetime.utcnow() - timedelta(days=10),
                "processing_status": "completed",
                "text_extraction": {
                    "extracted_text": "Rate Schedule for Providence Health System - Humana Contract 2025...",
                    "page_count": 1,
                    "extraction_date": datetime.utcnow() - timedelta(days=9),
                    "extraction_method": "Excel Parser"
                },
                "content_analysis": {
                    "key_terms": ["DRG rates", "per diem", "case rates", "outlier payments"],
                    "risk_indicators": ["rate caps", "stop-loss provisions"],
                    "compliance_flags": ["audit requirements"]
                }
            },
            "status": "active",
            "effective_date": datetime.utcnow() - timedelta(days=5),
            "uploaded_by": "finance.analyst@providence.org",
            "created_at": datetime.utcnow() - timedelta(days=10),
            "updated_at": datetime.utcnow() - timedelta(days=9)
        },
        {
            "contract_id": contract_id,
            "document_sequence": 4,
            "document_type": "exhibit",
            "version": 1,
            "metadata": {
                "document_id": str(ObjectId()),
                "original_filename": "Exhibit_A_Covered_Services.pdf",
                "stored_filename": f"contracts/{contract_id}/exhibit_a_services.pdf",
                "document_type": "exhibit",
                "file_size": 675234,  # ~659KB
                "file_path": f"/uploads/contracts/{contract_id}/exhibit_a_services.pdf",
                "content_type": "application/pdf",
                "upload_date": datetime.utcnow() - timedelta(days=25),
                "processing_status": "completed",
                "text_extraction": {
                    "extracted_text": "Exhibit A - Covered Services and Procedures. This exhibit defines...",
                    "page_count": 8,
                    "extraction_date": datetime.utcnow() - timedelta(days=24),
                    "extraction_method": "OCR"
                },
                "content_analysis": {
                    "key_terms": ["covered services", "exclusions", "prior authorization"],
                    "risk_indicators": ["service limitations"],
                    "compliance_flags": ["medical necessity criteria"]
                }
            },
            "status": "active",
            "effective_date": datetime.utcnow() - timedelta(days=30),
            "uploaded_by": "clinical.director@providence.org",
            "created_at": datetime.utcnow() - timedelta(days=25),
            "updated_at": datetime.utcnow() - timedelta(days=24)
        },
        {
            "contract_id": contract_id,
            "document_sequence": 5,
            "document_type": "addendum",
            "version": 1,
            "metadata": {
                "document_id": str(ObjectId()),
                "original_filename": "Quality_Metrics_Addendum_2025.pdf",
                "stored_filename": f"contracts/{contract_id}/quality_metrics_addendum.pdf",
                "document_type": "addendum",
                "file_size": 1234567,  # ~1.2MB
                "file_path": f"/uploads/contracts/{contract_id}/quality_metrics_addendum.pdf",
                "content_type": "application/pdf",
                "upload_date": datetime.utcnow() - timedelta(days=5),
                "processing_status": "processing",
                "text_extraction": None,
                "content_analysis": None
            },
            "status": "pending_review",
            "effective_date": datetime.utcnow() + timedelta(days=30),
            "uploaded_by": "quality.manager@providence.org",
            "created_at": datetime.utcnow() - timedelta(days=5),
            "updated_at": datetime.utcnow() - timedelta(days=4)
        },
        {
            "contract_id": contract_id,
            "document_sequence": 6,
            "document_type": "schedule",
            "version": 1,
            "metadata": {
                "document_id": str(ObjectId()),
                "original_filename": "Implementation_Schedule_2025.docx",
                "stored_filename": f"contracts/{contract_id}/implementation_schedule.docx",
                "document_type": "schedule",
                "file_size": 445678,  # ~435KB
                "file_path": f"/uploads/contracts/{contract_id}/implementation_schedule.docx",
                "content_type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                "upload_date": datetime.utcnow() - timedelta(days=15),
                "processing_status": "completed",
                "text_extraction": {
                    "extracted_text": "Implementation Schedule for Providence-Humana Contract. Phase 1: System Integration...",
                    "page_count": 6,
                    "extraction_date": datetime.utcnow() - timedelta(days=14),
                    "extraction_method": "Word Parser"
                },
                "content_analysis": {
                    "key_terms": ["implementation phases", "go-live dates", "testing requirements"],
                    "risk_indicators": ["dependency risks", "timeline constraints"],
                    "compliance_flags": ["training requirements"]
                }
            },
            "status": "active",
            "effective_date": datetime.utcnow() - timedelta(days=30),
            "uploaded_by": "project.manager@providence.org",
            "created_at": datetime.utcnow() - timedelta(days=15),
            "updated_at": datetime.utcnow() - timedelta(days=14)
        }
    ]
    
    # Insert documents
    documents_collection = db.contract_documents
    for doc in synthetic_docs:
        try:
            result = await documents_collection.insert_one(doc)
            print(f"✓ Added document: {doc['metadata']['original_filename']} (ID: {result.inserted_id})")
        except Exception as e:
            print(f"✗ Failed to add document {doc['metadata']['original_filename']}: {str(e)}")
    
    # Update contract document count
    document_count = len(synthetic_docs)
    await contract_collection.collection.update_one(
        {"_id": ObjectId(contract_id)},
        {"$set": {"document_count": document_count}}
    )
    
    print(f"\n✓ Successfully added {document_count} synthetic documents to contract {contract_id}")
    print(f"✓ Updated contract document_count to {document_count}")

if __name__ == "__main__":
    asyncio.run(add_synthetic_documents())
