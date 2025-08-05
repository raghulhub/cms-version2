# Healthcare Contract Management System

## Overview
A comprehensive healthcare contract management system with Azure OpenAI integration, built with FastAPI, MongoDB, and PostgreSQL with pgvector for AI-powered contract processing and analysis.

## System Architecture

### 🏗️ Core Components

1. **FastAPI Backend** (`main.py`)
   - RESTful API with CORS support
   - Automatic database connections
   - Azure OpenAI service integration
   - Budget monitoring initialization

2. **Healthcare Contract Model** (`models/healthcare_contract.py`)
   - Pydantic v2 compatible with comprehensive validation
   - Support for evergreen contracts
   - Taxonomy management (DRG, CPT, HCPCS codes)
   - Complete audit trail tracking
   - File attachment support

3. **Database Layer**
   - **MongoDB**: Primary data storage with optimized collections
   - **PostgreSQL + pgvector**: Vector embeddings for AI search
   - Automatic indexing and date conversion handling

4. **Azure OpenAI Integration**
   - **text-embedding-ada-002**: Vector embeddings generation
   - Budget monitoring with $100 allocation (75% search, 25% embeddings)
   - Real-time cost tracking and alerts

### 🚀 API Endpoints

#### Healthcare Contracts (`/api/v1/healthcare-contracts/`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Service health check |
| GET | `/` | List all contracts |
| POST | `/` | Create new contract |
| GET | `/{contract_id}` | Get specific contract |
| PUT | `/{contract_id}` | Update contract |
| DELETE | `/{contract_id}` | Delete contract |
| GET | `/search/tags/{tag}` | Search by tags |
| GET | `/search/payor/{payor_id}` | Search by payor |
| GET | `/search/hospital/{hospital_id}` | Search by hospital |
| GET | `/statistics` | Contract statistics |
| GET | `/expiring` | Contracts expiring soon |
| PATCH | `/{contract_id}/status` | Update contract status |
| POST | `/{contract_id}/files` | Upload contract files |

### 💰 Budget Management

- **Total Budget**: $100 USD
- **Search Operations**: $75 (75%)
- **Embedding Generation**: $25 (25%)
- **Daily Limit**: $3.33
- Real-time cost tracking and alerts

### 📊 Features

#### Contract Management
- ✅ Complete CRUD operations
- ✅ Evergreen contract support
- ✅ Multi-taxonomy support (DRG, CPT, HCPCS)
- ✅ File attachment handling
- ✅ Status tracking (Draft, Active, Inactive, Expired)
- ✅ Audit trail with creation/modification tracking

#### Search & Analytics
- ✅ Tag-based search
- ✅ Payor organization filtering
- ✅ Hospital-based queries
- ✅ Contract statistics dashboard
- ✅ Expiration tracking and alerts

#### Validation & Business Logic
- ✅ Evergreen contract validation (no end_date allowed)
- ✅ Date range validation
- ✅ Taxonomy pair validation
- ✅ Custom business rule enforcement
- ✅ Pydantic v2 compatibility

### 🔧 Configuration

#### Environment Variables
```bash
# Azure OpenAI Configuration
AZURE_OPENAI_API_KEY=8NaX0czlj5wKDB1Y3GKsdD9ISxa7daL8jVLTCzIXfQX972hfVzZRJQQJ99BHACYeBjFXJ3w3AAABACOGcBan
AZURE_OPENAI_ENDPOINT=https://ciq.openai.azure.com/
AZURE_OPENAI_EMBEDDING_DEPLOYMENT=text-embedding-ada-002
AZURE_OPENAI_CHAT_DEPLOYMENT=gpt-35-turbo

# Budget Configuration
AZURE_OPENAI_TOTAL_BUDGET=100
AZURE_OPENAI_SEARCH_BUDGET=75
AZURE_OPENAI_EMBEDDING_BUDGET=25
AZURE_OPENAI_DAILY_LIMIT=3.33

# Database Configuration
MONGODB_URL=mongodb://localhost:27017
POSTGRES_CONNECTION_STRING=postgresql://user:password@localhost:5432/vectordb
```

### 🧪 Testing

#### Comprehensive Test Suite
- Health checks for all services
- Contract CRUD operations
- Validation testing (evergreen contracts)
- Search functionality
- Statistics generation
- Budget monitoring integration

#### Test Results (Latest)
```
✅ Healthcare Contract Service Health Check: PASSED
✅ Contract Creation: PASSED (ID: 688e2ffdc241779d825e6c5e)
✅ Evergreen Contract Validation: PASSED
✅ Invalid Contract Rejection: PASSED
✅ Statistics Generation: PASSED (3 total contracts)
✅ Budget Monitor: ACTIVE ($0 used of $100)
```

### 🔌 API Documentation

Interactive API documentation available at:
- **Swagger UI**: http://localhost:8001/docs
- **ReDoc**: http://localhost:8001/redoc

### 🛠️ Development Status

#### ✅ Completed Features
- Azure OpenAI integration with key-based authentication
- Healthcare contract model with Pydantic v2 compatibility
- MongoDB collections with optimized indexing
- FastAPI REST endpoints with comprehensive functionality
- Budget monitoring and cost tracking
- Comprehensive validation and business logic
- Audit trail implementation
- Full testing suite

#### 🔄 In Progress
- Chat model deployment (pending quota approval)
- Frontend integration
- Advanced AI-powered contract analysis

#### 📋 Next Steps
1. Frontend development with React/Vue integration
2. Advanced contract analytics and reporting
3. AI-powered contract review and recommendations
4. Production deployment with Docker containers
5. Advanced search with vector similarity

### 🏥 Healthcare-Specific Features

#### Contract Types Supported
- Commercial insurance contracts
- Medicare Advantage agreements
- Medicaid managed care contracts
- Evergreen provider agreements
- Time-limited service contracts

#### Taxonomy Support
- **DRG**: Diagnosis Related Group codes
- **CPT**: Current Procedural Terminology
- **HCPCS**: Healthcare Common Procedure Coding System
- **ICD**: International Classification of Diseases
- Custom taxonomy definitions

#### Compliance & Audit
- Complete audit trail for all changes
- User tracking for creation and modifications
- Status change history
- File upload tracking with metadata
- Automatic timestamp management

### 🚀 Deployment

#### Development Server
```bash
cd CFsrc/backend
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

#### Production Considerations
- Docker containerization available
- Environment-based configuration
- Database connection pooling
- Azure OpenAI rate limiting
- Budget monitoring and alerts
- CORS configuration for frontend integration

---

**System Status**: ✅ Fully Operational
**Last Updated**: 2025-08-02
**Version**: 1.0.0
