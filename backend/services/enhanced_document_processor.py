"""
Enhanced Contract Document Processing Service
Handles background processing for document analysis, text extraction, and AI-powered insights
"""

import asyncio
import logging
from typing import Dict, Any, Optional, List
from datetime import datetime
import json
from pathlib import Path
import hashlib
import tempfile
import os

# PDF Processing
import fitz  # PyMuPDF
from PIL import Image
import io

# AI and NLP
import re
from collections import Counter

# Database
from database.mongodb import get_database
from database.enhanced_contract_collection import get_enhanced_contract_collection
from models.enhanced_contract import ContractDocument, DocumentType

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class EnhancedDocumentProcessor:
    """
    Background service for processing uploaded contract documents
    """
    
    def __init__(self):
        self.processing_queue = asyncio.Queue()
        self.is_running = False
        
    async def start_processing(self):
        """Start the background processing service"""
        self.is_running = True
        logger.info("Enhanced Document Processor started")
        
        while self.is_running:
            try:
                # Get next document to process
                document_id = await asyncio.wait_for(
                    self.processing_queue.get(), 
                    timeout=10.0
                )
                
                await self.process_document(document_id)
                self.processing_queue.task_done()
                
            except asyncio.TimeoutError:
                # No new documents to process
                continue
            except Exception as e:
                logger.error(f"Error in processing loop: {str(e)}")
                await asyncio.sleep(5)
    
    async def stop_processing(self):
        """Stop the background processing service"""
        self.is_running = False
        logger.info("Enhanced Document Processor stopped")
    
    async def queue_document(self, document_id: str):
        """Add document to processing queue"""
        await self.processing_queue.put(document_id)
        logger.info(f"Queued document {document_id} for processing")
    
    async def process_document(self, document_id: str):
        """Process a single document"""
        try:
            logger.info(f"Starting processing for document {document_id}")
            
            # Get document from database
            db = get_database()
            contract_collection = get_enhanced_contract_collection(db)
            document = await contract_collection.get_document(document_id)
            
            if not document:
                logger.error(f"Document {document_id} not found")
                return
            
            # Extract metadata
            metadata = document.get("metadata", {})
            file_path = metadata.get("file_path")
            
            if not file_path or not Path(file_path).exists():
                logger.error(f"File not found for document {document_id}: {file_path}")
                await self._update_processing_status(document_id, "file_not_found")
                return
            
            # Update processing status
            await self._update_processing_status(document_id, "processing")
            
            # Process the document
            processing_results = await self._analyze_document(file_path, metadata)
            
            # Update metadata with results
            updated_metadata = {**metadata, **processing_results}
            
            # Save updated metadata
            await contract_collection.update_document_metadata(document_id, updated_metadata)
            
            # Update processing status
            await self._update_processing_status(document_id, "completed")
            
            logger.info(f"Completed processing for document {document_id}")
            
        except Exception as e:
            logger.error(f"Error processing document {document_id}: {str(e)}")
            await self._update_processing_status(document_id, "error", str(e))
    
    async def _analyze_document(self, file_path: str, metadata: Dict) -> Dict[str, Any]:
        """Analyze document and extract comprehensive metadata"""
        results = {}
        
        try:
            # Text extraction
            text_results = await self._extract_text(file_path)
            results["text_extraction"] = text_results
            
            # Content analysis
            if text_results.get("success") and text_results.get("full_text"):
                content_analysis = await self._analyze_content(text_results["full_text"])
                results["content_analysis"] = content_analysis
                
                # Contract-specific analysis
                contract_indicators = await self._analyze_contract_indicators(text_results["full_text"])
                results["contract_indicators"] = contract_indicators
                
                # Key entity extraction
                key_entities = await self._extract_key_entities(text_results["full_text"])
                results["key_entities"] = key_entities
                
                # Document structure analysis
                document_structure = await self._analyze_document_structure(text_results["full_text"])
                results["document_structure"] = document_structure
            
            # Document quality metrics
            quality_metrics = await self._calculate_quality_metrics(file_path, results)
            results["quality_metrics"] = quality_metrics
            
            # Update processing flags
            results["embeddings_generated"] = False  # TODO: Implement embedding generation
            results["processing_status"] = "analyzed"
            results["analysis_date"] = datetime.utcnow().isoformat()
            
        except Exception as e:
            logger.error(f"Error in document analysis: {str(e)}")
            results["processing_status"] = "analysis_error"
            results["error_message"] = str(e)
        
        return results
    
    async def _extract_text(self, file_path: str) -> Dict[str, Any]:
        """Extract text from PDF document"""
        try:
            doc = fitz.open(file_path)
            
            full_text = ""
            page_texts = []
            extraction_method = "pymupdf"
            
            for page_num in range(len(doc)):
                page = doc.load_page(page_num)
                page_text = page.get_text()
                page_texts.append({
                    "page_number": page_num + 1,
                    "text": page_text,
                    "character_count": len(page_text),
                    "word_count": len(page_text.split())
                })
                full_text += page_text + "\n"
            
            doc.close()
            
            return {
                "success": True,
                "full_text": full_text,
                "character_count": len(full_text),
                "word_count": len(full_text.split()),
                "page_count": len(page_texts),
                "page_texts": page_texts,
                "extraction_method": extraction_method,
                "extraction_date": datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Text extraction failed: {str(e)}")
            return {
                "success": False,
                "error": str(e),
                "extraction_method": "failed",
                "character_count": 0,
                "word_count": 0
            }
    
    async def _analyze_content(self, text: str) -> Dict[str, Any]:
        """Analyze document content for key information"""
        analysis = {
            "language": "english",  # TODO: Implement language detection
            "readability_score": 0,  # TODO: Implement readability analysis
            "sentiment": "neutral",   # TODO: Implement sentiment analysis
            "topics": [],            # TODO: Implement topic modeling
            "summary": "",           # TODO: Implement text summarization
        }
        
        # Basic content metrics
        sentences = text.split('.')
        paragraphs = text.split('\n\n')
        
        analysis.update({
            "sentence_count": len([s for s in sentences if s.strip()]),
            "paragraph_count": len([p for p in paragraphs if p.strip()]),
            "average_sentence_length": len(text.split()) / max(len(sentences), 1),
            "average_paragraph_length": len(text.split()) / max(len(paragraphs), 1)
        })
        
        return analysis
    
    async def _analyze_contract_indicators(self, text: str) -> Dict[str, Any]:
        """Analyze contract-specific indicators and terms"""
        indicators = {
            "contract_type_indicators": [],
            "key_dates_found": [],
            "financial_terms": [],
            "obligations": [],
            "termination_clauses": [],
            "renewal_clauses": [],
            "governing_law": [],
            "parties_identified": []
        }
        
        text_lower = text.lower()
        
        # Contract type indicators
        contract_types = {
            "service_agreement": ["service agreement", "professional services", "consulting"],
            "supply_agreement": ["supply agreement", "supplier", "procurement"],
            "employment": ["employment agreement", "employee", "salary", "benefits"],
            "nda": ["non-disclosure", "confidentiality", "proprietary information"],
            "lease": ["lease agreement", "rental", "premises", "landlord", "tenant"],
            "healthcare": ["provider agreement", "payor", "medical services", "healthcare"]
        }
        
        for contract_type, keywords in contract_types.items():
            if any(keyword in text_lower for keyword in keywords):
                indicators["contract_type_indicators"].append(contract_type)
        
        # Date patterns
        date_patterns = [
            r'\b\d{1,2}[/-]\d{1,2}[/-]\d{4}\b',
            r'\b\d{4}[/-]\d{1,2}[/-]\d{1,2}\b',
            r'\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b'
        ]
        
        dates_found = []
        for pattern in date_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            dates_found.extend(matches)
        
        indicators["key_dates_found"] = list(set(dates_found))[:10]  # Limit to 10 dates
        
        # Financial terms
        financial_patterns = [
            r'\$[\d,]+(?:\.\d{2})?',
            r'\b\d+\s*(?:dollars?|USD|cents?)\b',
            r'\b(?:payment|fee|cost|price|amount):\s*\$?[\d,]+(?:\.\d{2})?\b'
        ]
        
        financial_terms = []
        for pattern in financial_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            financial_terms.extend(matches)
        
        indicators["financial_terms"] = list(set(financial_terms))[:20]
        
        # Key contract clauses
        clause_keywords = {
            "termination_clauses": ["terminate", "termination", "end this agreement"],
            "renewal_clauses": ["renew", "renewal", "extend", "extension"],
            "governing_law": ["governed by", "laws of", "jurisdiction"]
        }
        
        for clause_type, keywords in clause_keywords.items():
            found_clauses = []
            for keyword in keywords:
                if keyword in text_lower:
                    # Find sentences containing the keyword
                    sentences = text.split('.')
                    for sentence in sentences:
                        if keyword in sentence.lower():
                            found_clauses.append(sentence.strip())
                            if len(found_clauses) >= 3:  # Limit to 3 examples
                                break
            indicators[clause_type] = found_clauses
        
        return indicators
    
    async def _extract_key_entities(self, text: str) -> Dict[str, Any]:
        """Extract key entities from the document"""
        entities = {
            "organizations": [],
            "people": [],
            "locations": [],
            "dates": [],
            "monetary_amounts": [],
            "contact_information": []
        }
        
        # Simple pattern-based entity extraction
        # TODO: Replace with NLP library like spaCy for better accuracy
        
        # Organizations (capitalized phrases)
        org_pattern = r'\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*(?:\s+(?:Inc|LLC|Corp|Corporation|Company|Ltd)\.?)\b'
        organizations = re.findall(org_pattern, text)
        entities["organizations"] = list(set(organizations))[:10]
        
        # Email addresses
        email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
        emails = re.findall(email_pattern, text)
        
        # Phone numbers
        phone_pattern = r'\b(?:\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}\b'
        phones = re.findall(phone_pattern, text)
        
        entities["contact_information"] = list(set(emails + phones))
        
        # Monetary amounts
        money_pattern = r'\$[\d,]+(?:\.\d{2})?'
        amounts = re.findall(money_pattern, text)
        entities["monetary_amounts"] = list(set(amounts))[:10]
        
        return entities
    
    async def _analyze_document_structure(self, text: str) -> Dict[str, Any]:
        """Analyze the structure of the document"""
        structure = {
            "has_table_of_contents": False,
            "section_count": 0,
            "subsection_count": 0,
            "numbered_sections": [],
            "headings": [],
            "signature_blocks": 0,
            "appendices": 0
        }
        
        lines = text.split('\n')
        
        # Look for numbered sections
        section_pattern = r'^\s*(\d+\.?\s+[A-Z].*)'
        subsection_pattern = r'^\s*(\d+\.\d+\.?\s+.*)'
        
        numbered_sections = []
        headings = []
        
        for line in lines:
            line = line.strip()
            if not line:
                continue
                
            # Check for numbered sections
            if re.match(section_pattern, line):
                numbered_sections.append(line)
                structure["section_count"] += 1
            elif re.match(subsection_pattern, line):
                structure["subsection_count"] += 1
            
            # Check for headings (all caps or title case)
            if len(line) > 5 and (line.isupper() or line.istitle()):
                headings.append(line)
        
        structure["numbered_sections"] = numbered_sections[:20]  # Limit output
        structure["headings"] = list(set(headings))[:20]
        
        # Look for signature blocks
        signature_keywords = ["signature", "signed", "date signed", "by:", "title:"]
        structure["signature_blocks"] = sum(
            1 for keyword in signature_keywords 
            if keyword.lower() in text.lower()
        )
        
        # Look for appendices
        appendix_keywords = ["appendix", "exhibit", "schedule", "attachment"]
        structure["appendices"] = sum(
            1 for keyword in appendix_keywords 
            if keyword.lower() in text.lower()
        )
        
        # Table of contents
        toc_keywords = ["table of contents", "contents", "index"]
        structure["has_table_of_contents"] = any(
            keyword.lower() in text.lower() 
            for keyword in toc_keywords
        )
        
        return structure
    
    async def _calculate_quality_metrics(self, file_path: str, analysis_results: Dict) -> Dict[str, Any]:
        """Calculate document quality metrics"""
        metrics = {
            "file_integrity": True,
            "text_extraction_quality": "unknown",
            "completeness_score": 0.0,
            "structure_score": 0.0,
            "content_richness": 0.0,
            "overall_quality": "unknown"
        }
        
        try:
            # File integrity check
            file_size = Path(file_path).stat().st_size
            metrics["file_size_mb"] = round(file_size / (1024 * 1024), 2)
            
            # Text extraction quality
            text_extraction = analysis_results.get("text_extraction", {})
            if text_extraction.get("success"):
                char_count = text_extraction.get("character_count", 0)
                word_count = text_extraction.get("word_count", 0)
                
                if char_count > 1000:
                    metrics["text_extraction_quality"] = "good"
                elif char_count > 100:
                    metrics["text_extraction_quality"] = "fair"
                else:
                    metrics["text_extraction_quality"] = "poor"
                
                # Content richness (words per KB)
                if file_size > 0:
                    metrics["content_richness"] = word_count / (file_size / 1024)
            
            # Structure score
            structure = analysis_results.get("document_structure", {})
            structure_score = 0
            
            if structure.get("section_count", 0) > 0:
                structure_score += 0.3
            if structure.get("has_table_of_contents"):
                structure_score += 0.2
            if structure.get("signature_blocks", 0) > 0:
                structure_score += 0.2
            if len(structure.get("headings", [])) > 0:
                structure_score += 0.3
            
            metrics["structure_score"] = round(structure_score, 2)
            
            # Overall quality assessment
            if (metrics["text_extraction_quality"] == "good" and 
                metrics["structure_score"] > 0.5):
                metrics["overall_quality"] = "high"
            elif (metrics["text_extraction_quality"] in ["good", "fair"] and 
                  metrics["structure_score"] > 0.2):
                metrics["overall_quality"] = "medium"
            else:
                metrics["overall_quality"] = "low"
                
        except Exception as e:
            logger.error(f"Error calculating quality metrics: {str(e)}")
            metrics["calculation_error"] = str(e)
        
        return metrics
    
    async def _update_processing_status(self, document_id: str, status: str, error_message: str = None):
        """Update document processing status"""
        try:
            db = get_database()
            contract_collection = get_enhanced_contract_collection(db)
            
            update_data = {
                "metadata.processing_status": status,
                "metadata.last_processed": datetime.utcnow().isoformat()
            }
            
            if error_message:
                update_data["metadata.processing_error"] = error_message
            
            await contract_collection.update_document_metadata(document_id, update_data)
            
        except Exception as e:
            logger.error(f"Failed to update processing status for {document_id}: {str(e)}")

# Global processor instance
document_processor = EnhancedDocumentProcessor()

# Startup and shutdown functions
async def start_document_processor():
    """Start the document processor service"""
    asyncio.create_task(document_processor.start_processing())

async def stop_document_processor():
    """Stop the document processor service"""
    await document_processor.stop_processing()

async def queue_document_for_processing(document_id: str):
    """Queue a document for background processing"""
    await document_processor.queue_document(document_id)
