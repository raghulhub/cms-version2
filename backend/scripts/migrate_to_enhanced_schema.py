"""
Migration Script: Legacy to Enhanced Contract Schema
Migrates existing contracts from legacy schema to new hierarchical enhanced schema
"""

import asyncio
import logging
from datetime import datetime, date
from typing import Dict, Any, List, Optional
from pathlib import Path
import json

from database.mongodb import connect_to_mongo, get_database
from database.contract_collection import get_contract_collection
from database.enhanced_contract_collection import get_enhanced_contract_collection
from models.enhanced_contract import ContractType, ContractStatus, DocumentType

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class ContractSchemaMigration:
    """
    Handles migration from legacy contract schema to enhanced hierarchical schema
    """
    
    def __init__(self):
        self.db = None
        self.legacy_collection = None
        self.enhanced_collection = None
        self.migration_stats = {
            "total_contracts": 0,
            "migrated_contracts": 0,
            "failed_contracts": 0,
            "total_documents": 0,
            "migrated_documents": 0,
            "failed_documents": 0,
            "errors": []
        }
    
    async def initialize(self):
        """Initialize database connections"""
        try:
            await connect_to_mongo()
            self.db = get_database()
            self.legacy_collection = get_contract_collection(self.db)
            self.enhanced_collection = get_enhanced_contract_collection(self.db)
            logger.info("✅ Database connections initialized")
            return True
        except Exception as e:
            logger.error(f"❌ Failed to initialize database connections: {e}")
            return False
    
    async def run_migration(self, dry_run: bool = True):
        """
        Run the complete migration process
        
        Args:
            dry_run: If True, only analyze without making changes
        """
        logger.info(f"Starting contract schema migration (dry_run={dry_run})")
        
        try:
            # Step 1: Analyze legacy contracts
            await self._analyze_legacy_contracts()
            
            # Step 2: Migrate contracts (if not dry run)
            if not dry_run:
                await self._migrate_contracts()
            
            # Step 3: Report results
            self._generate_migration_report()
            
        except Exception as e:
            logger.error(f"❌ Migration failed: {e}")
            self.migration_stats["errors"].append(str(e))
    
    async def _analyze_legacy_contracts(self):
        """Analyze existing legacy contracts"""
        logger.info("Analyzing legacy contracts...")
        
        try:
            # Get all contracts from legacy collection
            legacy_contracts = await self.legacy_collection.get_all_contracts()
            self.migration_stats["total_contracts"] = len(legacy_contracts)
            
            logger.info(f"Found {len(legacy_contracts)} legacy contracts to analyze")
            
            # Analyze contract types
            contract_types = {}
            document_types = {}
            
            for contract in legacy_contracts:
                # Analyze contract type
                contract_type = self._map_legacy_contract_type(contract)
                contract_types[contract_type] = contract_types.get(contract_type, 0) + 1
                
                # Count total documents
                if "file_path" in contract:
                    self.migration_stats["total_documents"] += 1
                
                # Analyze document types
                doc_type = self._infer_document_type(contract)
                document_types[doc_type] = document_types.get(doc_type, 0) + 1
            
            logger.info(f"Contract type distribution: {contract_types}")
            logger.info(f"Document type distribution: {document_types}")
            
        except Exception as e:
            logger.error(f"❌ Failed to analyze legacy contracts: {e}")
            raise
    
    async def _migrate_contracts(self):
        """Migrate contracts from legacy to enhanced schema"""
        logger.info("Starting contract migration...")
        
        try:
            # Get all legacy contracts
            legacy_contracts = await self.legacy_collection.get_all_contracts()
            
            for contract in legacy_contracts:
                try:
                    await self._migrate_single_contract(contract)
                    self.migration_stats["migrated_contracts"] += 1
                    
                except Exception as e:
                    logger.error(f"❌ Failed to migrate contract {contract.get('_id')}: {e}")
                    self.migration_stats["failed_contracts"] += 1
                    self.migration_stats["errors"].append(f"Contract {contract.get('_id')}: {str(e)}")
            
            logger.info(f"Migration completed: {self.migration_stats['migrated_contracts']} successful, {self.migration_stats['failed_contracts']} failed")
            
        except Exception as e:
            logger.error(f"❌ Contract migration failed: {e}")
            raise
    
    async def _migrate_single_contract(self, legacy_contract: Dict[str, Any]):
        """Migrate a single contract to enhanced schema"""
        try:
            # Extract contract information
            contract_id = str(legacy_contract["_id"])
            
            # Map legacy fields to enhanced schema
            enhanced_contract_data = await self._map_legacy_to_enhanced_contract(legacy_contract)
            
            # Create enhanced contract
            new_contract_id = await self.enhanced_collection.create_contract(enhanced_contract_data)
            if not new_contract_id:
                raise Exception("Failed to create enhanced contract")
            
            logger.info(f"✅ Migrated contract {contract_id} -> {new_contract_id}")
            
            # Migrate associated document if exists
            if "file_path" in legacy_contract and legacy_contract["file_path"]:
                await self._migrate_contract_document(legacy_contract, new_contract_id)
            
        except Exception as e:
            logger.error(f"❌ Failed to migrate contract {legacy_contract.get('_id')}: {e}")
            raise
    
    async def _migrate_contract_document(self, legacy_contract: Dict[str, Any], contract_id: str):
        """Migrate document associated with legacy contract"""
        try:
            # Create document metadata from legacy contract
            document_data = await self._map_legacy_to_enhanced_document(legacy_contract)
            
            # Add document to enhanced contract
            document_id = await self.enhanced_collection.add_document(contract_id, document_data)
            if document_id:
                self.migration_stats["migrated_documents"] += 1
                logger.info(f"✅ Migrated document for contract {contract_id}")
            else:
                self.migration_stats["failed_documents"] += 1
                logger.error(f"❌ Failed to migrate document for contract {contract_id}")
            
        except Exception as e:
            self.migration_stats["failed_documents"] += 1
            logger.error(f"❌ Failed to migrate document: {e}")
            raise
    
    async def _map_legacy_to_enhanced_contract(self, legacy: Dict[str, Any]) -> Dict[str, Any]:
        """Map legacy contract fields to enhanced schema"""
        
        # Generate contract number if not present
        contract_number = legacy.get("contract_number")
        if not contract_number:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            contract_number = f"MIGRATED_{timestamp}_{str(legacy['_id'])[-6:]}"
        
        # Map contract type
        contract_type = self._map_legacy_contract_type(legacy)
        
        # Map status
        status = self._map_legacy_status(legacy)
        
        # Extract dates
        effective_date = self._parse_legacy_date(legacy.get("effective_date"))
        expiration_date = self._parse_legacy_date(legacy.get("expiration_date"))
        
        enhanced_data = {
            "contract_number": contract_number,
            "contract_name": legacy.get("contract_name", "Migrated Contract"),
            "description": legacy.get("description", "Migrated from legacy schema"),
            "contract_type": contract_type.value,
            "contract_subtype": legacy.get("contract_subtype"),
            "payor_name": legacy.get("payor_name", "Unknown Payor"),
            "payor_id": legacy.get("payor_id"),
            "contracting_entity": legacy.get("contracting_entity"),
            "hospitals_in_scope": legacy.get("hospitals_in_scope", []),
            "financial_classes": legacy.get("financial_classes", []),
            "service_lines": legacy.get("service_lines", []),
            "effective_date": effective_date,
            "expiration_date": expiration_date,
            "is_evergreen": legacy.get("is_evergreen", False),
            "payment_terms": legacy.get("payment_terms"),
            "renewal_terms": legacy.get("renewal_terms"),
            "termination_notice_days": legacy.get("termination_notice_days"),
            "auto_renewal_notice_days": legacy.get("auto_renewal_notice_days"),
            "contract_value": legacy.get("contract_value"),
            "currency": legacy.get("currency", "USD"),
            "status": status.value,
            "governing_state": legacy.get("governing_state"),
            "regulatory_requirements": legacy.get("regulatory_requirements", []),
            "business_owner": legacy.get("business_owner"),
            "contract_manager": legacy.get("contract_manager"),
            "legal_reviewer": legacy.get("legal_reviewer"),
            "tags": legacy.get("tags", ["migrated"]),
            "categories": legacy.get("categories", []),
            "ai_extracted_terms": legacy.get("ai_extracted_terms", {}),
            "risk_indicators": legacy.get("risk_indicators", {}),
            "compliance_flags": legacy.get("compliance_flags", []),
            "migration_metadata": {
                "migrated_from": "legacy_schema",
                "migration_date": datetime.utcnow().isoformat(),
                "legacy_id": str(legacy["_id"]),
                "migration_version": "1.0"
            }
        }
        
        return enhanced_data
    
    async def _map_legacy_to_enhanced_document(self, legacy: Dict[str, Any]) -> Dict[str, Any]:
        """Map legacy contract document to enhanced document schema"""
        
        # Infer document type
        document_type = self._infer_document_type(legacy)
        
        # Create document metadata
        file_path = legacy.get("file_path", "")
        original_filename = Path(file_path).name if file_path else "unknown.pdf"
        
        document_metadata = {
            "document_id": f"migrated_{str(legacy['_id'])}",
            "original_filename": original_filename,
            "stored_filename": original_filename,
            "document_type": document_type.value,
            "file_size": legacy.get("file_size", 0),
            "file_path": file_path,
            "content_type": "application/pdf",
            "upload_date": legacy.get("created_at", datetime.utcnow()),
            "user_metadata": {},
            "text_extraction": legacy.get("text_extraction", {}),
            "content_analysis": legacy.get("content_analysis", {}),
            "document_structure": {},
            "contract_indicators": {},
            "key_entities": {},
            "quality_metrics": {},
            "embeddings_generated": bool(legacy.get("embedding_created")),
            "searchable": True,
            "processing_status": "migrated",
            "migration_metadata": {
                "migrated_from": "legacy_contract",
                "migration_date": datetime.utcnow().isoformat(),
                "legacy_extracted_data": legacy.get("extracted_data", {})
            }
        }
        
        document_data = {
            "document_type": document_type.value,
            "version": 1,
            "metadata": document_metadata,
            "effective_date": self._parse_legacy_date(legacy.get("effective_date")),
            "expiration_date": self._parse_legacy_date(legacy.get("expiration_date")),
            "status": "active"
        }
        
        return document_data
    
    def _map_legacy_contract_type(self, legacy: Dict[str, Any]) -> ContractType:
        """Map legacy contract type to enhanced enum"""
        contract_type = legacy.get("contract_type", "").lower()
        
        # Healthcare-specific mapping
        if any(keyword in contract_type for keyword in ["provider", "payor", "healthcare", "medical"]):
            return ContractType.HEALTHCARE_PROVIDER
        elif "service" in contract_type:
            return ContractType.SERVICE_AGREEMENT
        elif "supply" in contract_type:
            return ContractType.SUPPLY_AGREEMENT
        elif "employment" in contract_type:
            return ContractType.EMPLOYMENT
        elif any(keyword in contract_type for keyword in ["nda", "confidentiality"]):
            return ContractType.NDA
        elif "lease" in contract_type:
            return ContractType.LEASE
        else:
            return ContractType.OTHER
    
    def _map_legacy_status(self, legacy: Dict[str, Any]) -> ContractStatus:
        """Map legacy status to enhanced enum"""
        status = legacy.get("status", "").lower()
        
        if status in ["active", "executed"]:
            return ContractStatus.ACTIVE
        elif status in ["draft", "pending"]:
            return ContractStatus.DRAFT
        elif status in ["expired", "terminated"]:
            return ContractStatus.EXPIRED
        elif status in ["cancelled", "canceled"]:
            return ContractStatus.CANCELLED
        else:
            return ContractStatus.DRAFT
    
    def _infer_document_type(self, legacy: Dict[str, Any]) -> DocumentType:
        """Infer document type from legacy contract"""
        filename = legacy.get("file_path", "").lower()
        contract_type = legacy.get("contract_type", "").lower()
        
        # Filename-based inference
        if "amendment" in filename:
            return DocumentType.AMENDMENT
        elif "exhibit" in filename or "schedule" in filename:
            return DocumentType.EXHIBIT
        elif "sow" in filename or "statement" in filename:
            return DocumentType.SOW
        elif "addendum" in filename:
            return DocumentType.ADDENDUM
        
        # Contract type-based inference
        if "healthcare" in contract_type or "provider" in contract_type:
            return DocumentType.MASTER_AGREEMENT
        else:
            return DocumentType.CONTRACT
    
    def _parse_legacy_date(self, date_value) -> Optional[date]:
        """Parse legacy date value to date object"""
        if not date_value:
            return None
        
        if isinstance(date_value, date):
            return date_value
        
        if isinstance(date_value, datetime):
            return date_value.date()
        
        if isinstance(date_value, str):
            try:
                return datetime.fromisoformat(date_value.replace('Z', '+00:00')).date()
            except:
                try:
                    return datetime.strptime(date_value, "%Y-%m-%d").date()
                except:
                    return None
        
        return None
    
    def _generate_migration_report(self):
        """Generate migration report"""
        logger.info("\n" + "="*50)
        logger.info("MIGRATION REPORT")
        logger.info("="*50)
        logger.info(f"Total Legacy Contracts: {self.migration_stats['total_contracts']}")
        logger.info(f"Migrated Contracts: {self.migration_stats['migrated_contracts']}")
        logger.info(f"Failed Contracts: {self.migration_stats['failed_contracts']}")
        logger.info(f"Total Documents: {self.migration_stats['total_documents']}")
        logger.info(f"Migrated Documents: {self.migration_stats['migrated_documents']}")
        logger.info(f"Failed Documents: {self.migration_stats['failed_documents']}")
        
        if self.migration_stats["errors"]:
            logger.info("\nERRORS:")
            for error in self.migration_stats["errors"][:10]:  # Show first 10 errors
                logger.info(f"  - {error}")
            if len(self.migration_stats["errors"]) > 10:
                logger.info(f"  ... and {len(self.migration_stats['errors']) - 10} more errors")
        
        success_rate = (self.migration_stats['migrated_contracts'] / 
                       max(self.migration_stats['total_contracts'], 1)) * 100
        logger.info(f"\nSuccess Rate: {success_rate:.1f}%")
        logger.info("="*50)

async def main():
    """Main migration function"""
    migration = ContractSchemaMigration()
    
    # Initialize
    if not await migration.initialize():
        logger.error("Failed to initialize migration")
        return
    
    # Run dry run first
    logger.info("Running DRY RUN migration analysis...")
    await migration.run_migration(dry_run=True)
    
    # Ask for confirmation to proceed
    response = input("\nProceed with actual migration? (yes/no): ").lower().strip()
    if response == "yes":
        logger.info("Running ACTUAL migration...")
        migration.migration_stats = {  # Reset stats
            "total_contracts": 0,
            "migrated_contracts": 0,
            "failed_contracts": 0,
            "total_documents": 0,
            "migrated_documents": 0,
            "failed_documents": 0,
            "errors": []
        }
        await migration.run_migration(dry_run=False)
    else:
        logger.info("Migration cancelled by user")

if __name__ == "__main__":
    asyncio.run(main())
