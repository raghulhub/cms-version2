"""
PDF Text Extraction Service for Contract Management
Handles text extraction from PDF files using multiple methods
"""

import logging
import io
from typing import Optional, Dict, Any
import pdfplumber
import PyPDF2
from pathlib import Path

# Setup logging
logger = logging.getLogger(__name__)

class PDFTextExtractor:
    """Service for extracting text from PDF files"""
    
    def __init__(self):
        logger.info("📄 PDF Text Extractor initialized")
    
    def extract_text_from_bytes(self, pdf_bytes: bytes) -> Dict[str, Any]:
        """Extract text from PDF bytes using multiple methods"""
        try:
            # Method 1: Try pdfplumber first (better for complex layouts)
            text_pdfplumber = self._extract_with_pdfplumber(pdf_bytes)
            
            # Method 2: Try PyPDF2 as fallback (faster, simpler)
            text_pypdf2 = self._extract_with_pypdf2(pdf_bytes)
            
            # Choose the best extraction result
            primary_text = text_pdfplumber if len(text_pdfplumber.strip()) > len(text_pypdf2.strip()) else text_pypdf2
            fallback_text = text_pypdf2 if primary_text == text_pdfplumber else text_pdfplumber
            
            # Clean and process the text
            cleaned_text = self._clean_text(primary_text)
            
            result = {
                "text": cleaned_text,
                "raw_text": primary_text,
                "fallback_text": fallback_text,
                "character_count": len(cleaned_text),
                "word_count": len(cleaned_text.split()),
                "extraction_method": "pdfplumber" if primary_text == text_pdfplumber else "pypdf2",
                "success": len(cleaned_text.strip()) > 0
            }
            
            logger.info(f"✅ PDF text extracted: {result['character_count']} chars, {result['word_count']} words")
            return result
            
        except Exception as e:
            logger.error(f"❌ PDF text extraction failed: {e}")
            return {
                "text": "",
                "raw_text": "",
                "fallback_text": "",
                "character_count": 0,
                "word_count": 0,
                "extraction_method": "failed",
                "success": False,
                "error": str(e)
            }
    
    def extract_text_from_file(self, file_path: Path) -> Dict[str, Any]:
        """Extract text from PDF file path"""
        try:
            with open(file_path, 'rb') as file:
                pdf_bytes = file.read()
            return self.extract_text_from_bytes(pdf_bytes)
        except Exception as e:
            logger.error(f"❌ Failed to read PDF file {file_path}: {e}")
            return {
                "text": "",
                "raw_text": "",
                "fallback_text": "",
                "character_count": 0,
                "word_count": 0,
                "extraction_method": "failed",
                "success": False,
                "error": str(e)
            }
    
    def _extract_with_pdfplumber(self, pdf_bytes: bytes) -> str:
        """Extract text using pdfplumber (better for complex layouts)"""
        try:
            text_parts = []
            with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
                for page_num, page in enumerate(pdf.pages, 1):
                    page_text = page.extract_text()
                    if page_text:
                        text_parts.append(f"\n--- Page {page_num} ---\n")
                        text_parts.append(page_text)
            
            return "\n".join(text_parts)
        except Exception as e:
            logger.warning(f"pdfplumber extraction failed: {e}")
            return ""
    
    def _extract_with_pypdf2(self, pdf_bytes: bytes) -> str:
        """Extract text using PyPDF2 (faster, simpler)"""
        try:
            text_parts = []
            pdf_reader = PyPDF2.PdfReader(io.BytesIO(pdf_bytes))
            
            for page_num, page in enumerate(pdf_reader.pages, 1):
                page_text = page.extract_text()
                if page_text:
                    text_parts.append(f"\n--- Page {page_num} ---\n")
                    text_parts.append(page_text)
            
            return "\n".join(text_parts)
        except Exception as e:
            logger.warning(f"PyPDF2 extraction failed: {e}")
            return ""
    
    def _clean_text(self, text: str) -> str:
        """Clean and normalize extracted text"""
        if not text:
            return ""
        
        # Remove excessive whitespace
        lines = text.split('\n')
        cleaned_lines = []
        
        for line in lines:
            # Strip whitespace and skip empty lines
            line = line.strip()
            if line:
                cleaned_lines.append(line)
        
        # Join lines with single spaces
        cleaned_text = '\n'.join(cleaned_lines)
        
        # Remove excessive newlines
        import re
        cleaned_text = re.sub(r'\n{3,}', '\n\n', cleaned_text)
        
        return cleaned_text
    
    def get_text_preview(self, text: str, max_length: int = 200) -> str:
        """Get a preview of the extracted text"""
        if len(text) <= max_length:
            return text
        return text[:max_length] + "..."

# Global PDF extractor instance
pdf_extractor = None

def get_pdf_extractor() -> PDFTextExtractor:
    """Get or create PDF extractor instance"""
    global pdf_extractor
    if pdf_extractor is None:
        pdf_extractor = PDFTextExtractor()
    return pdf_extractor
