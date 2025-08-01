from fastapi import APIRouter, File, UploadFile, Form, HTTPException
from fastapi.responses import JSONResponse
import aiofiles
import json
from datetime import datetime
from pathlib import Path
from typing import List
from ..models.contract import FileMetadata
from ..database.mongodb import get_database

router = APIRouter(prefix="/api/files", tags=["files"])

# Create uploads directory
UPLOAD_DIR = Path("uploads/contracts")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    payor: str = Form(...),
    financialClasses: str = Form("[]"),
    taxonomies: str = Form("[]"),
    contract_id: str = Form(None)
):
    """Upload a contract file"""
    try:
        # Validate file type
        if file.content_type != "application/pdf":
            raise HTTPException(status_code=400, detail="Only PDF files are allowed")
        
        # Read file content
        file_content = await file.read()
        file_size = len(file_content)
        
        # Validate file size (5MB limit)
        if file_size > 5 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File size must be less than 5MB")
        
        # Create unique filename with timestamp
        timestamp = datetime.now().isoformat().replace(":", "-").replace(".", "-")
        file_extension = Path(file.filename).suffix
        base_name = Path(file.filename).stem
        new_filename = f"{base_name}_{timestamp}{file_extension}"
        
        # File path
        file_path = UPLOAD_DIR / new_filename
        
        # Save file
        async with aiofiles.open(file_path, 'wb') as f:
            await f.write(file_content)
        
        # Parse JSON strings
        try:
            financial_classes_list = json.loads(financialClasses)
        except json.JSONDecodeError:
            financial_classes_list = []
            
        try:
            taxonomies_list = json.loads(taxonomies)
        except json.JSONDecodeError:
            taxonomies_list = []
        
        # Create metadata for MongoDB
        file_metadata = FileMetadata(
            originalName=file.filename,
            fileName=new_filename,
            payor=payor,
            financialClasses=financial_classes_list,
            taxonomies=taxonomies_list,
            uploadDate=datetime.now(),
            fileSize=file_size,
            filePath=str(file_path),
            contract_id=contract_id
        )
        
        # Save metadata to MongoDB
        db = get_database()
        result = await db.file_metadata.insert_one(file_metadata.dict(by_alias=True))
        
        # Also save JSON metadata file for backward compatibility
        metadata_dict = file_metadata.dict(by_alias=True)
        metadata_dict["uploadDate"] = metadata_dict["uploadDate"].isoformat()
        
        metadata_filename = f"{base_name}_{timestamp}_metadata.json"
        metadata_path = UPLOAD_DIR / metadata_filename
        
        async with aiofiles.open(metadata_path, 'w') as f:
            await f.write(json.dumps(metadata_dict, indent=2))
        
        return JSONResponse(content={
            "message": "File uploaded successfully",
            "fileName": new_filename,
            "filePath": str(file_path),
            "metadata": metadata_dict,
            "id": str(result.inserted_id)
        })
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Upload error: {e}")
        raise HTTPException(status_code=500, detail="Failed to upload file")

@router.get("/")
async def list_files():
    """List all uploaded files"""
    try:
        db = get_database()
        
        # Get files from MongoDB
        cursor = db.file_metadata.find().sort("uploadDate", -1)
        files_from_db = await cursor.to_list(length=None)
        
        contract_files = []
        
        for file_doc in files_from_db:
            # Convert MongoDB document to dict and handle datetime
            file_dict = dict(file_doc)
            file_dict["_id"] = str(file_dict["_id"])
            if isinstance(file_dict["uploadDate"], datetime):
                file_dict["uploadDate"] = file_dict["uploadDate"].isoformat()
            
            contract_files.append({
                "file": file_dict["fileName"],
                **file_dict
            })
        
        # If no files in DB, fall back to file system
        if not contract_files and UPLOAD_DIR.exists():
            for file_path in UPLOAD_DIR.iterdir():
                if file_path.suffix == '.pdf':
                    # Look for corresponding metadata file
                    metadata_file = file_path.with_name(file_path.stem + "_metadata.json")
                    
                    if metadata_file.exists():
                        try:
                            async with aiofiles.open(metadata_file, 'r') as f:
                                metadata_content = await f.read()
                            metadata = json.loads(metadata_content)
                            contract_files.append({
                                "file": file_path.name,
                                **metadata
                            })
                        except (json.JSONDecodeError, Exception):
                            # If metadata can't be read, include basic file info
                            contract_files.append({
                                "file": file_path.name,
                                "originalName": file_path.name,
                                "uploadDate": "Unknown"
                            })
                    else:
                        # No metadata file, include basic info
                        contract_files.append({
                            "file": file_path.name,
                            "originalName": file_path.name,
                            "uploadDate": "Unknown"
                        })
        
        return JSONResponse(content={
            "success": True,
            "files": contract_files
        })
        
    except Exception as e:
        print(f"List files error: {e}")
        raise HTTPException(status_code=500, detail="Failed to list files")

@router.get("/{file_id}")
async def get_file_metadata(file_id: str):
    """Get metadata for a specific file"""
    try:
        db = get_database()
        
        from bson import ObjectId
        if ObjectId.is_valid(file_id):
            file_doc = await db.file_metadata.find_one({"_id": ObjectId(file_id)})
        else:
            file_doc = await db.file_metadata.find_one({"fileName": file_id})
        
        if not file_doc:
            raise HTTPException(status_code=404, detail="File not found")
        
        # Convert MongoDB document
        file_dict = dict(file_doc)
        file_dict["_id"] = str(file_dict["_id"])
        if isinstance(file_dict["uploadDate"], datetime):
            file_dict["uploadDate"] = file_dict["uploadDate"].isoformat()
        
        return file_dict
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get file metadata: {str(e)}")

@router.delete("/{file_id}")
async def delete_file(file_id: str):
    """Delete a file and its metadata"""
    try:
        db = get_database()
        
        from bson import ObjectId
        if ObjectId.is_valid(file_id):
            file_doc = await db.file_metadata.find_one({"_id": ObjectId(file_id)})
            if file_doc:
                result = await db.file_metadata.delete_one({"_id": ObjectId(file_id)})
        else:
            file_doc = await db.file_metadata.find_one({"fileName": file_id})
            if file_doc:
                result = await db.file_metadata.delete_one({"fileName": file_id})
        
        if not file_doc:
            raise HTTPException(status_code=404, detail="File not found")
        
        # Delete physical file
        file_path = Path(file_doc["filePath"])
        if file_path.exists():
            file_path.unlink()
        
        # Delete metadata JSON file if it exists
        metadata_path = file_path.with_name(file_path.stem + "_metadata.json")
        if metadata_path.exists():
            metadata_path.unlink()
        
        return {"message": "File deleted successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete file: {str(e)}")
