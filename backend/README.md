# Contract Management Backend - FastAPI

This is the Python FastAPI backend for the Contract Management System.

## Tech Stack

- **FastAPI** - Modern, fast web framework for Python
- **MongoDB** - Document database for contract data
- **PostgreSQL** - Relational database for vector embeddings
- **Motor** - Async MongoDB driver
- **SQLAlchemy** - SQL toolkit and ORM
- **Pydantic** - Data validation using Python type annotations

## Setup Instructions

### Prerequisites

- Python 3.8+
- MongoDB (running on localhost:27017)
- PostgreSQL (for vector embeddings)
- pip (Python package manager)

### Installation

1. **Navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Create and activate a virtual environment:**
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your database credentials:
   ```env
   # Environment variables for the backend
   DATABASE_URL=<MONGODB_URL>
   DATABASE_NAME=contractflow
   POSTGRES_URL=<POSTGRES_URL>
   POSTGRES_USERNAME=<POSTGRES_USERNAME>
   POSTGRES_PASSWORD=<POSTGRES_PWD>
   POSTGRES_DB=<POSTGRES_DB>
   POSTGRES_HOST=<POSTGRES_HOST>
   POSTGRES_PORT=<POSTGRES_PORT>
   POSTGRES_EMD_TABLE_NAME=<POSTGRES_EMBEDDINGS_TABLE_NAME>
   POSTGRES_EMD_SCHEMA_NAME=<POSTGRES_EMBEDDINGS_SCHEMA_NAME>
   UPLOAD_DIR=./uploads/contracts

   # AzureOpenAI Configuration
   TENANT_ID=<AZURE_TENANT_ID>
   CLIENT_ID=<AZURE_CLIENT_ID>
   CLIENT_SECRET=<AZURE_CLIENT_SECRET>
   APMID=<AZURE_APMID>
   EMBEDDING_MODEL=<AZURE_EMBEDDING_MODEL>
   AZURE_OPENAI_ENDPOINT=<AZURE_OPENAI_ENDPOINT>
   API_VERSION="2024-02-01"
   AZURE_OPENAI_API_KEY=<AZURE_OPENAI_API_KEY>
   EMBD_DIM=3072
   ```

5. **Start the server:**
   ```bash
   # Using the startup script
   ./start.sh
   
   # Or manually
   uvicorn main:app --host 0.0.0.0 --port 8001 --reload
   ```

The API will be available at `http://localhost:8001`

## API Endpoints

### Files
- `POST /api/files/upload` - Upload contract files
- `GET /api/files/` - List all uploaded files
- `GET /api/files/{file_id}` - Get file metadata
- `DELETE /api/files/{file_id}` - Delete a file

### Contracts
- `GET /api/contracts/` - Get all contracts (with filtering)
- `POST /api/contracts/` - Create a new contract
- `GET /api/contracts/{contract_id}` - Get a specific contract
- `PUT /api/contracts/{contract_id}` - Update a contract
- `DELETE /api/contracts/{contract_id}` - Delete a contract
- `GET /api/contracts/upcoming/renewals` - Get upcoming renewals
- `POST /api/contracts/seed` - Seed database with sample data

### Health
- `GET /health` - Health check endpoint

## API Documentation

FastAPI automatically generates interactive API documentation:
- Swagger UI: `http://localhost:8001/docs`
- ReDoc: `http://localhost:8001/redoc`

## Database Setup

### MongoDB
The application will automatically create the database and collections when needed.

### PostgreSQL (for vector embeddings)
1. Create a database for vector embeddings
2. Install pgvector extension (if using vector operations)
3. Update the connection string in `.env`

## Development

### Running in Development Mode
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8001
```

### Project Structure
```
backend/
├── main.py                 # FastAPI application entry point
├── requirements.txt        # Python dependencies
├── .env.example           # Environment variables template
├── start.sh               # Startup script
├── database/
│   ├── __init__.py
│   ├── mongodb.py         # MongoDB connection
│   └── postgres.py        # PostgreSQL connection
├── models/
│   ├── __init__.py
│   └── contract.py        # Pydantic models
├── routes/
│   ├── __init__.py
│   ├── contracts.py       # Contract API routes
│   └── files.py          # File API routes
└── uploads/
    └── contracts/         # File storage directory
```

## Features

### File Upload
- PDF file validation
- File size limits (5MB)
- Metadata storage in MongoDB
- Local file system storage
- Backward compatibility with JSON metadata files

### Contract Management
- Full CRUD operations
- Status filtering (critical, warning, upcoming)
- Search functionality
- Upcoming renewals tracking
- Sample data seeding

### Database Integration
- Async MongoDB operations with Motor
- PostgreSQL for vector embeddings (future AI features)
- Proper error handling and validation

## CORS Configuration

The backend is configured to accept requests from:
- `http://localhost:3000` (React.js frontend)

To add more origins, update the `allow_origins` list in `main.py`.

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is running on localhost:27017
   - Check your connection string in `.env`

2. **Port Already in Use**
   - Change the port in the uvicorn command
   - Or kill the process using the port

3. **Import Errors**
   - Ensure virtual environment is activated
   - Reinstall requirements: `pip install -r requirements.txt`

4. **CORS Issues**
   - Check the frontend URL in the CORS middleware
   - Ensure the frontend is making requests to the correct backend URL

### Logs
The FastAPI development server provides detailed logs. Check the console output for error messages and debugging information.
