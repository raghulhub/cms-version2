"""
Azure Blob Storage service for document management

This module provides Azure Blob Storage operations for:
- Uploading documents
- Downloading documents
- Managing document URLs
- Generating SAS tokens for secure access
"""

import os
import hashlib
import mimetypes
from typing import Optional, Dict, Any, BinaryIO, List
from datetime import datetime, timedelta
from io import BytesIO

try:
    from azure.storage.blob import BlobServiceClient, BlobClient, ContainerClient
    from azure.storage.blob import generate_blob_sas, BlobSasPermissions
    from azure.core.exceptions import AzureError
    AZURE_AVAILABLE = True
except ImportError:
    AZURE_AVAILABLE = False

class AzureBlobStorageService:
    """Azure Blob Storage service for document management"""
    
    def __init__(self):
        if not AZURE_AVAILABLE:
            raise ImportError("Azure Storage Blob library not available. Install with: pip install azure-storage-blob")
        
        # Azure Storage configuration
        self.connection_string = os.getenv("AZURE_STORAGE_CONNECTION_STRING")
        self.account_name = os.getenv("AZURE_STORAGE_ACCOUNT_NAME")
        self.account_key = os.getenv("AZURE_STORAGE_ACCOUNT_KEY")
        self.container_name = os.getenv("AZURE_STORAGE_CONTAINER_NAME", "contract-documents")
        
        if not (self.connection_string or (self.account_name and self.account_key)):
            raise ValueError(
                "Azure Storage credentials not configured. Set either AZURE_STORAGE_CONNECTION_STRING "
                "or both AZURE_STORAGE_ACCOUNT_NAME and AZURE_STORAGE_ACCOUNT_KEY"
            )
        
        # Initialize blob service client
        if self.connection_string:
            self.blob_service_client = BlobServiceClient.from_connection_string(self.connection_string)
        else:
            account_url = f"https://{self.account_name}.blob.core.windows.net"
            from azure.storage.blob import BlobServiceClient
            self.blob_service_client = BlobServiceClient(
                account_url=account_url,
                credential=self.account_key
            )
        
        # Initialize container
        self.container_client = self.blob_service_client.get_container_client(self.container_name)
        self._ensure_container_exists()
    
    def _ensure_container_exists(self):
        """Ensure the container exists, create if it doesn't"""
        try:
            self.container_client.get_container_properties()
        except Exception:
            try:
                self.container_client.create_container()
            except Exception as e:
                print(f"Warning: Could not create container {self.container_name}: {e}")
    
    def _generate_blob_path(self, contract_id: str, filename: str, document_id: Optional[str] = None) -> str:
        """Generate a unique blob path for the document"""
        # Create a hierarchical path: contracts/{contract_id}/documents/{document_id or timestamp}_{filename}
        timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        doc_identifier = document_id or timestamp
        
        # Sanitize filename
        safe_filename = "".join(c for c in filename if c.isalnum() or c in ".-_").rstrip()
        
        return f"contracts/{contract_id}/documents/{doc_identifier}_{safe_filename}"
    
    def _calculate_checksum(self, file_data: bytes) -> str:
        """Calculate MD5 checksum of file data"""
        return hashlib.md5(file_data).hexdigest()
    
    async def upload_document(
        self,
        contract_id: str,
        filename: str,
        file_data: bytes,
        mime_type: Optional[str] = None,
        document_id: Optional[str] = None,
        metadata: Optional[Dict[str, str]] = None
    ) -> Dict[str, Any]:
        """
        Upload a document to Azure Blob Storage
        
        Args:
            contract_id: The contract ID this document belongs to
            filename: Original filename
            file_data: Binary file data
            mime_type: MIME type of the file
            document_id: Optional document ID for consistent naming
            metadata: Optional metadata to store with the blob
        
        Returns:
            Dict containing upload details (blob_path, file_url, checksum, etc.)
        """
        try:
            # Generate blob path
            blob_path = self._generate_blob_path(contract_id, filename, document_id)
            
            # Detect MIME type if not provided
            if not mime_type:
                mime_type, _ = mimetypes.guess_type(filename)
                if not mime_type:
                    mime_type = "application/octet-stream"
            
            # Calculate checksum
            checksum = self._calculate_checksum(file_data)
            
            # Prepare metadata
            blob_metadata = {
                "contract_id": contract_id,
                "original_filename": filename,
                "upload_timestamp": datetime.utcnow().isoformat(),
                "checksum": checksum,
                "file_size": str(len(file_data))
            }
            if metadata:
                blob_metadata.update(metadata)
            
            # Upload to blob storage
            blob_client = self.blob_service_client.get_blob_client(
                container=self.container_name,
                blob=blob_path
            )
            
            blob_client.upload_blob(
                data=file_data,
                content_settings={
                    "content_type": mime_type,
                    "content_disposition": f"attachment; filename=\"{filename}\""
                },
                metadata=blob_metadata,
                overwrite=True
            )
            
            # Generate file URL
            file_url = blob_client.url
            
            return {
                "success": True,
                "blob_path": blob_path,
                "file_url": file_url,
                "checksum": checksum,
                "file_size": len(file_data),
                "mime_type": mime_type,
                "storage_metadata": blob_metadata
            }
            
        except AzureError as e:
            return {
                "success": False,
                "error": f"Azure Storage error: {str(e)}",
                "error_type": "azure_error"
            }
        except Exception as e:
            return {
                "success": False,
                "error": f"Unexpected error: {str(e)}",
                "error_type": "general_error"
            }
    
    async def download_document(self, blob_path: str) -> Dict[str, Any]:
        """
        Download a document from Azure Blob Storage
        
        Args:
            blob_path: Path to the blob in storage
        
        Returns:
            Dict containing download result and file data
        """
        try:
            blob_client = self.blob_service_client.get_blob_client(
                container=self.container_name,
                blob=blob_path
            )
            
            # Download blob data
            blob_data = blob_client.download_blob()
            file_data = blob_data.readall()
            
            # Get blob properties
            properties = blob_client.get_blob_properties()
            
            return {
                "success": True,
                "file_data": file_data,
                "content_type": properties.content_settings.content_type,
                "file_size": properties.size,
                "metadata": properties.metadata,
                "last_modified": properties.last_modified
            }
            
        except AzureError as e:
            return {
                "success": False,
                "error": f"Azure Storage error: {str(e)}",
                "error_type": "azure_error"
            }
        except Exception as e:
            return {
                "success": False,
                "error": f"Unexpected error: {str(e)}",
                "error_type": "general_error"
            }
    
    async def delete_document(self, blob_path: str) -> Dict[str, Any]:
        """
        Delete a document from Azure Blob Storage
        
        Args:
            blob_path: Path to the blob in storage
        
        Returns:
            Dict containing deletion result
        """
        try:
            blob_client = self.blob_service_client.get_blob_client(
                container=self.container_name,
                blob=blob_path
            )
            
            blob_client.delete_blob()
            
            return {
                "success": True,
                "message": "Document deleted successfully"
            }
            
        except AzureError as e:
            return {
                "success": False,
                "error": f"Azure Storage error: {str(e)}",
                "error_type": "azure_error"
            }
        except Exception as e:
            return {
                "success": False,
                "error": f"Unexpected error: {str(e)}",
                "error_type": "general_error"
            }
    
    def generate_download_url(
        self,
        blob_path: str,
        expiry_hours: int = 24,
        permissions: Optional[str] = None
    ) -> str:
        """
        Generate a signed URL for downloading a document
        
        Args:
            blob_path: Path to the blob in storage
            expiry_hours: Number of hours the URL should be valid
            permissions: SAS permissions (default: read)
        
        Returns:
            Signed URL for downloading the document
        """
        if not self.account_key:
            # If using connection string without explicit key, return regular URL
            blob_client = self.blob_service_client.get_blob_client(
                container=self.container_name,
                blob=blob_path
            )
            return blob_client.url
        
        try:
            # Set default permissions
            if not permissions:
                permissions = BlobSasPermissions(read=True)
            
            # Generate SAS token
            sas_token = generate_blob_sas(
                account_name=self.account_name,
                container_name=self.container_name,
                blob_name=blob_path,
                account_key=self.account_key,
                permission=permissions,
                expiry=datetime.utcnow() + timedelta(hours=expiry_hours)
            )
            
            # Construct full URL with SAS token
            blob_url = f"https://{self.account_name}.blob.core.windows.net/{self.container_name}/{blob_path}?{sas_token}"
            return blob_url
            
        except Exception as e:
            # Fallback to regular URL if SAS generation fails
            blob_client = self.blob_service_client.get_blob_client(
                container=self.container_name,
                blob=blob_path
            )
            return blob_client.url
    
    async def list_documents_for_contract(self, contract_id: str) -> List[Dict[str, Any]]:
        """
        List all documents for a specific contract
        
        Args:
            contract_id: The contract ID to list documents for
        
        Returns:
            List of document information
        """
        try:
            prefix = f"contracts/{contract_id}/documents/"
            
            blob_list = self.container_client.list_blobs(name_starts_with=prefix)
            
            documents = []
            for blob in blob_list:
                documents.append({
                    "blob_path": blob.name,
                    "size": blob.size,
                    "last_modified": blob.last_modified,
                    "content_type": blob.content_settings.content_type if blob.content_settings else None,
                    "metadata": blob.metadata
                })
            
            return documents
            
        except AzureError as e:
            print(f"Error listing documents for contract {contract_id}: {e}")
            return []

# Mock service for development/testing when Azure is not available
class MockBlobStorageService:
    """Mock blob storage service for development/testing"""
    
    def __init__(self):
        self.storage_dir = "/tmp/mock_blob_storage"
        os.makedirs(self.storage_dir, exist_ok=True)
    
    async def upload_document(self, contract_id: str, filename: str, file_data: bytes, **kwargs) -> Dict[str, Any]:
        """Mock upload implementation"""
        import uuid
        blob_path = f"contracts/{contract_id}/documents/{uuid.uuid4()}_{filename}"
        file_path = os.path.join(self.storage_dir, blob_path.replace("/", "_"))
        
        os.makedirs(os.path.dirname(file_path), exist_ok=True)
        
        with open(file_path, "wb") as f:
            f.write(file_data)
        
        return {
            "success": True,
            "blob_path": blob_path,
            "file_url": f"file://{file_path}",
            "checksum": hashlib.md5(file_data).hexdigest(),
            "file_size": len(file_data),
            "mime_type": kwargs.get("mime_type", "application/octet-stream")
        }
    
    async def download_document(self, blob_path: str) -> Dict[str, Any]:
        """Mock download implementation"""
        file_path = os.path.join(self.storage_dir, blob_path.replace("/", "_"))
        
        try:
            with open(file_path, "rb") as f:
                file_data = f.read()
            
            return {
                "success": True,
                "file_data": file_data,
                "content_type": "application/octet-stream",
                "file_size": len(file_data)
            }
        except FileNotFoundError:
            return {
                "success": False,
                "error": "File not found",
                "error_type": "not_found"
            }
    
    def generate_download_url(self, blob_path: str, **kwargs) -> str:
        """Mock URL generation"""
        return f"http://localhost:8001/api/v1/documents/download/{blob_path}"

# Factory function to get appropriate storage service
def get_storage_service():
    """Get the appropriate storage service based on configuration"""
    if AZURE_AVAILABLE and os.getenv("AZURE_STORAGE_CONNECTION_STRING"):
        return AzureBlobStorageService()
    else:
        print("Warning: Using mock blob storage service. Configure Azure Storage for production.")
        return MockBlobStorageService()

# Global instance
blob_storage_service = get_storage_service()
