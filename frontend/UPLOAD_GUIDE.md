# Contract Upload Feature

## Overview
The contract upload functionality allows users to upload PDF contract files with metadata to a local folder structure within the application.

## How to Use

### 1. Access Upload Page
- Navigate to `http://localhost:3000/upload` or click "Upload Contracts" from the dashboard
- Fill in the required contract information before uploading files

### 2. Contract Information (Required)
- **Payor**: Select from predefined list (Aetna, BCBS, Cigna, etc.)
- **Financial Classes**: Select one or more (Commercial, Medicare, Medicaid, etc.)
- **Taxonomies**: Add provider taxonomy codes (e.g., 207Q00000X - Family Medicine)

### 3. Upload Files
- Only PDF files are accepted
- Maximum file size: 5MB per file
- Drag & drop files or click to browse
- Multiple files can be uploaded at once

### 4. File Storage Location
Uploaded files are stored in:
```
/Users/raghavendhargarlapati/Documents/cmc-poc/uploads/contracts/
```

## File Structure
For each uploaded contract, two files are created:

### 1. Contract PDF
- Original filename with timestamp: `contract_2025-07-30T10-30-00-000Z.pdf`

### 2. Metadata JSON
- Metadata file: `contract_2025-07-30T10-30-00-000Z_metadata.json`
- Contains:
  ```json
  {
    "originalName": "sample_contract.pdf",
    "fileName": "contract_2025-07-30T10-30-00-000Z.pdf",
    "payor": "Aetna",
    "financialClasses": ["Commercial", "Medicare"],
    "taxonomies": ["207Q00000X - Family Medicine"],
    "uploadDate": "2025-07-30T10:30:00.000Z",
    "fileSize": 1048576,
    "filePath": "/path/to/uploaded/file"
  }
  ```

## API Endpoints

### Upload File
- **POST** `/api/upload`
- **Body**: FormData with file and metadata
- **Response**: Upload success/failure with file details

### List Files
- **GET** `/api/files`
- **Response**: List of all uploaded contracts with metadata

## Features Implemented

✅ **File Upload**: Real PDF file upload to local directory
✅ **Metadata Storage**: Comprehensive metadata saved as JSON
✅ **File Validation**: PDF-only, 5MB size limit
✅ **Progress Tracking**: Real-time upload progress indication
✅ **Error Handling**: Detailed error messages for failed uploads
✅ **Success Feedback**: Confirmation when uploads complete
✅ **Local Storage**: Files saved to `/uploads/contracts/` directory
✅ **Unique Naming**: Timestamp-based naming prevents conflicts
✅ **Form Validation**: Required fields must be completed before upload

## Testing the Upload

1. **Start the server**: `npm run dev`
2. **Open**: `http://localhost:3000/upload`
3. **Fill out form**: Select payor, financial classes, add taxonomies
4. **Upload a PDF**: Drag & drop or click to select
5. **Check folder**: Files appear in `/uploads/contracts/`
6. **View files**: Use `/api/files` endpoint to see uploaded files

## File Management

- **Location**: All files stored in project's `uploads/contracts/` folder
- **Backup**: Consider backing up the `uploads/` directory regularly
- **Cleanup**: Remove old files manually if needed
- **Git**: `uploads/` directory is ignored in `.gitignore`

## Next Steps (Optional Enhancements)

- **File Viewer**: Add ability to view uploaded PDFs in browser
- **Search**: Search through uploaded contracts
- **Categories**: Organize files by payor or date
- **Delete**: Add ability to delete uploaded files
- **Cloud Storage**: Move to AWS S3 or similar for production
