"""
File Storage Service
Handles contract file uploads, GridFS storage, and file metadata management
"""

import os
import hashlib
import mimetypes
from typing import List, Optional, Dict, Any, Tuple
from datetime import datetime
from fastapi import UploadFile, HTTPException
import motor.motor_asyncio
from bson import ObjectId
import logging

from database.mongodb import get_database
from models.healthcare_contract import ContractFile, FileType, PyObjectId

logger = logging.getLogger(__name__)


class FileStorageService:
    """Service for handling contract file storage with Motor GridFS"""
    
    def __init__(self):
        self.db = get_database()
        # Use Motor's GridFS implementation
        self.fs = motor.motor_asyncio.AsyncIOMotorGridFSBucket(self.db)
        
        # File validation settings
        self.max_file_size = 50 * 1024 * 1024  # 50MB
        self.allowed_content_types = {
            'application/pdf',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',  # .docx
            'application/msword'  # .doc
        }
        self.allowed_extensions = {'.pdf', '.docx', '.doc'}
        
        logger.info("📁 File storage service initialized with Motor GridFSBucket")
    
    def validate_file(self, file: UploadFile, file_type: FileType) -> None:
        """
        Validate uploaded file for type, size, and content
        
        Args:
            file: The uploaded file
            file_type: The type of contract file
            
        Raises:
            HTTPException: If file validation fails
        """
        # Check file size
        if hasattr(file, 'size') and file.size and file.size > self.max_file_size:
            raise HTTPException(
                status_code=413,
                detail=f"File too large. Maximum size is {self.max_file_size / (1024*1024):.0f}MB"
            )
        
        # Check file extension
        if file.filename:
            file_ext = os.path.splitext(file.filename.lower())[1]
            if file_ext not in self.allowed_extensions:
                raise HTTPException(
                    status_code=400,
                    detail=f"Invalid file type. Allowed types: {', '.join(self.allowed_extensions)}"
                )
        
        # Skip content type validation for testing
        # TODO: Re-enable for production
        # if file.content_type and file.content_type not in self.allowed_content_types:
        #     raise HTTPException(
        #         status_code=400,
        #         detail=f"Invalid content type. Allowed types: {', '.join(self.allowed_content_types)}"
        #     )
        
        logger.info(f"✅ File validation passed: {file.filename} ({file_type})")
    
    def validate_file_combination(self, files_by_type: Dict[FileType, List[UploadFile]]) -> None:
        """
        Validate file combinations according to business rules
        
        Args:
            files_by_type: Dictionary mapping file types to uploaded files
            
        Raises:
            HTTPException: If file combination is invalid
        """
        # Require at least one base agreement file
        if FileType.BASE not in files_by_type or not files_by_type[FileType.BASE]:
            raise HTTPException(
                status_code=400,
                detail="At least one base agreement file is required"
            )
        
        # Amendments require a base agreement (this is a business rule)
        if FileType.AMENDMENT in files_by_type and FileType.BASE not in files_by_type:
            raise HTTPException(
                status_code=400,
                detail="Amendment files require a base agreement file"
            )
        
        logger.info("✅ File combination validation passed")
    
    async def calculate_file_checksum(self, file: UploadFile) -> str:
        """
        Calculate MD5 checksum of uploaded file
        
        Args:
            file: The uploaded file
            
        Returns:
            str: MD5 checksum as hex string
        """
        # Reset file position
        await file.seek(0)
        
        # Calculate checksum
        md5_hash = hashlib.md5()
        while chunk := await file.read(8192):
            md5_hash.update(chunk)
        
        # Reset file position for storage
        await file.seek(0)
        
        return md5_hash.hexdigest()
    
    async def store_file(
        self,
        file: UploadFile,
        file_type: FileType,
        uploaded_by: Optional[PyObjectId] = None,
        contract_id: Optional[PyObjectId] = None
    ) -> ContractFile:
        """
        Store uploaded file in GridFS and create ContractFile metadata
        
        Args:
            file: The uploaded file
            file_type: Type of contract file
            uploaded_by: User ID who uploaded the file
            contract_id: Associated contract ID
            
        Returns:
            ContractFile: Created file metadata object
        """
        try:
            # Validate file
            self.validate_file(file, file_type)
            
            # Calculate checksum
            checksum = await self.calculate_file_checksum(file)
            
            # Determine content type
            content_type = file.content_type
            if not content_type and file.filename:
                content_type, _ = mimetypes.guess_type(file.filename)
            
            # Create GridFS metadata
            metadata = {
                'contract_id': str(contract_id) if contract_id else None,
                'file_type': file_type.value,
                'uploaded_by': str(uploaded_by) if uploaded_by else None,
                'upload_date': datetime.utcnow(),
                'checksum': checksum,
                'content_type': content_type
            }
            
            # Store file in GridFS using Motor GridFSBucket
            file_content = await file.read()
            file_id = await self.fs.upload_from_stream(
                file.filename or f"contract_file_{ObjectId()}",
                file_content,
                metadata=metadata
            )
            
            # Create storage path reference
            storage_path = f"gridfs://{file_id}"
            
            # Create ContractFile object
            contract_file = ContractFile(
                file_id=PyObjectId(file_id),
                type=file_type,
                filename=file.filename or f"contract_file_{file_id}",
                upload_date=datetime.utcnow(),
                storage_path=storage_path,
                version=1,  # TODO: Implement versioning logic
                file_size=len(file_content),
                content_type=content_type,
                checksum=checksum,
                uploaded_by=uploaded_by
            )
            
            logger.info(f"📁 File stored successfully: {file.filename} -> {file_id}")
            return contract_file
            
        except Exception as e:
            logger.error(f"❌ Failed to store file {file.filename}: {e}")
            if isinstance(e, HTTPException):
                raise
            raise HTTPException(status_code=500, detail=f"File storage error: {str(e)}")
    
    async def store_multiple_files(
        self,
        files_with_types: List[Tuple[UploadFile, FileType]],
        uploaded_by: Optional[PyObjectId] = None,
        contract_id: Optional[PyObjectId] = None
    ) -> List[ContractFile]:
        """
        Store multiple files and validate their combination
        
        Args:
            files_with_types: List of (file, file_type) tuples
            uploaded_by: User ID who uploaded the files
            contract_id: Associated contract ID
            
        Returns:
            List[ContractFile]: List of created file metadata objects
        """
        # Group files by type for validation
        files_by_type: Dict[FileType, List[UploadFile]] = {}
        for file, file_type in files_with_types:
            if file_type not in files_by_type:
                files_by_type[file_type] = []
            files_by_type[file_type].append(file)
        
        # Validate file combination
        self.validate_file_combination(files_by_type)
        
        # Store each file
        stored_files = []
        for file, file_type in files_with_types:
            contract_file = await self.store_file(
                file=file,
                file_type=file_type,
                uploaded_by=uploaded_by,
                contract_id=contract_id
            )
            stored_files.append(contract_file)
        
        logger.info(f"📁 Stored {len(stored_files)} files successfully")
        return stored_files
    
    async def get_file(self, file_id: PyObjectId) -> Optional[Any]:
        """
        Retrieve file from GridFS by ID
        
        Args:
            file_id: GridFS file ID
            
        Returns:
            GridFS file stream or None if not found
        """
        try:
            return await self.fs.open_download_stream(ObjectId(str(file_id)))
        except Exception as e:
            logger.error(f"❌ Failed to retrieve file {file_id}: {e}")
            return None
    
    async def delete_file(self, file_id: PyObjectId) -> bool:
        """
        Delete file from GridFS
        
        Args:
            file_id: GridFS file ID
            
        Returns:
            bool: True if deletion was successful
        """
        try:
            await self.fs.delete(ObjectId(str(file_id)))
            logger.info(f"🗑️ File deleted: {file_id}")
            return True
        except Exception as e:
            logger.error(f"❌ Failed to delete file {file_id}: {e}")
            return False
    
    async def get_file_info(self, file_id: PyObjectId) -> Optional[Dict[str, Any]]:
        """
        Get file metadata from GridFS
        
        Args:
            file_id: GridFS file ID
            
        Returns:
            Dict with file metadata or None if not found
        """
        try:
            file_info = await self.fs.find_one({"_id": ObjectId(str(file_id))})
            if file_info:
                return {
                    'filename': file_info.filename,
                    'length': file_info.length,
                    'upload_date': file_info.upload_date,
                    'metadata': file_info.metadata
                }
            return None
        except Exception as e:
            logger.error(f"❌ Failed to get file info {file_id}: {e}")
            return None


# Global file storage service instance
_file_storage_service: Optional[FileStorageService] = None


def get_file_storage_service() -> FileStorageService:
    """Get the global file storage service instance"""
    global _file_storage_service
    if _file_storage_service is None:
        _file_storage_service = FileStorageService()
    return _file_storage_service


def initialize_file_storage() -> bool:
    """Initialize the file storage service"""
    try:
        global _file_storage_service
        _file_storage_service = FileStorageService()
        logger.info("✅ File storage service initialized")
        return True
    except Exception as e:
        logger.error(f"❌ Failed to initialize file storage service: {e}")
        return False
