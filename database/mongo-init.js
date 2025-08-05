// MongoDB initialization script for Healthcare Contract Management System
// This script sets up the initial database structure, indexes, and collections

// Switch to the contracts database
db = db.getSiblingDB('contracts');

// Create collections
db.createCollection('contracts');
db.createCollection('document_types');
db.createCollection('payors');
db.createCollection('providers');
db.createCollection('usage_statistics');
db.createCollection('search_logs');

// Create indexes for contracts collection
db.contracts.createIndex({ "title": "text", "description": "text", "content": "text" });
db.contracts.createIndex({ "payor": 1 });
db.contracts.createIndex({ "provider": 1 });
db.contracts.createIndex({ "contract_type": 1 });
db.contracts.createIndex({ "status": 1 });
db.contracts.createIndex({ "effective_date": 1 });
db.contracts.createIndex({ "expiration_date": 1 });
db.contracts.createIndex({ "created_at": -1 });
db.contracts.createIndex({ "updated_at": -1 });
db.contracts.createIndex({ "upload_date": -1 });

// Create indexes for payors collection
db.payors.createIndex({ "name": 1 }, { unique: true });
db.payors.createIndex({ "type": 1 });
db.payors.createIndex({ "status": 1 });

// Create indexes for providers collection
db.providers.createIndex({ "name": 1 }, { unique: true });
db.providers.createIndex({ "specialty": 1 });
db.providers.createIndex({ "geographic_coverage": 1 });

// Create indexes for document_types collection
db.document_types.createIndex({ "name": 1 }, { unique: true });

// Create indexes for usage_statistics collection
db.usage_statistics.createIndex({ "date": -1 });

// Create indexes for search_logs collection
db.search_logs.createIndex({ "timestamp": -1 });
db.search_logs.createIndex({ "user_id": 1 });

print("✅ MongoDB initialization completed");
print("✅ Collections created: contracts, document_types, payors, providers, usage_statistics, search_logs");
print("✅ Indexes created for optimal query performance");
print("✅ Database ready for Healthcare Contract Management System");

// Insert initial document types
db.document_types.insertMany([
    {
        "name": "Primary Care Contract",
        "description": "Standard primary care services agreements",
        "fields": ["provider", "payor", "effective_date", "reimbursement_rate", "member_volume"],
        "ai_extraction_template": "primary_care_template",
        "created_at": new Date(),
        "active": true
    },
    {
        "name": "Specialty Care Contract",
        "description": "Specialized medical services contracts",
        "fields": ["specialty", "provider", "payor", "prior_authorization_required", "quality_metrics"],
        "ai_extraction_template": "specialty_care_template",
        "created_at": new Date(),
        "active": true
    },
    {
        "name": "Hospital Services Agreement",
        "description": "Hospital and facility service contracts",
        "fields": ["provider", "payor", "geographic_coverage", "contract_value", "payment_terms"],
        "ai_extraction_template": "hospital_services_template",
        "created_at": new Date(),
        "active": true
    },
    {
        "name": "Pharmacy Benefits Contract",
        "description": "Pharmacy and prescription benefits agreements",
        "fields": ["provider", "payor", "reimbursement_rate", "annual_prescriptions", "generic_substitution"],
        "ai_extraction_template": "pharmacy_benefits_template",
        "created_at": new Date(),
        "active": true
    }
]);

print("✅ Default document types inserted");

// Insert initial payor data
db.payors.insertMany([
    {
        "name": "Metro Health Insurance",
        "type": "Commercial",
        "market_share": 15.5,
        "member_count": 125000,
        "status": "active",
        "contact_info": {
            "phone": "555-0123",
            "email": "contracts@metrohealth.com",
            "address": "123 Insurance Blvd, Metro City, ST 12345"
        },
        "created_at": new Date()
    },
    {
        "name": "Blue Cross Blue Shield",
        "type": "Commercial",
        "market_share": 28.3,
        "member_count": 285000,
        "status": "active",
        "contact_info": {
            "phone": "555-0456",
            "email": "provider.relations@bcbs.com",
            "address": "456 Health Plaza, State City, ST 54321"
        },
        "created_at": new Date()
    },
    {
        "name": "Medicaid Managed Care",
        "type": "Government",
        "market_share": 22.1,
        "member_count": 180000,
        "status": "active",
        "contact_info": {
            "phone": "555-0789",
            "email": "providers@medicaidmc.state.gov",
            "address": "789 Government Way, Capital City, ST 67890"
        },
        "created_at": new Date()
    },
    {
        "name": "Medicare Advantage Plus",
        "type": "Government",
        "market_share": 18.7,
        "member_count": 95000,
        "status": "active",
        "contact_info": {
            "phone": "555-0321",
            "email": "network@medicareadvantage.com",
            "address": "321 Senior Blvd, Retirement City, ST 09876"
        },
        "created_at": new Date()
    }
]);

print("✅ Default payor data inserted");
print("🎉 MongoDB setup complete - Healthcare Contract Management System ready!");
