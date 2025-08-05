# 📚 API Documentation - Healthcare Contract Management System

## Overview

The Healthcare Contract Management System provides a comprehensive RESTful API for managing healthcare contracts, AI-powered document processing, and semantic search capabilities.

**Base URL**: `http://localhost:8001`  
**API Documentation**: `http://localhost:8001/docs` (Interactive Swagger UI)  
**OpenAPI Schema**: `http://localhost:8001/openapi.json`

## Authentication

Currently, the API uses basic authentication for development. In production, implement OAuth2 or JWT-based authentication.

```bash
# Example with basic auth (when implemented)
curl -H "Authorization: Bearer <token>" http://localhost:8001/api/contracts
```

## Core Endpoints

### Health Check

#### GET /api/health
Get system health status and component availability.

```bash
curl http://localhost:8001/api/health
```

**Response:**
```json
{
  "status": "🟢 healthy",
  "message": "Healthcare Contract Management System is running",
  "timestamp": "2024-08-05T10:30:00Z",
  "components": {
    "mongodb": "connected",
    "postgresql": "connected", 
    "azure_openai": "available"
  }
}
```

#### GET /api/health/mongodb
Check MongoDB connection status.

#### GET /api/health/postgresql  
Check PostgreSQL connection status.

#### GET /api/health/ai
Check Azure OpenAI service availability.

---

## Contract Management

### Upload Contracts

#### POST /api/enhanced/upload-with-ai
Upload contracts with automatic AI processing and metadata extraction.

```bash
curl -X POST "http://localhost:8001/api/enhanced/upload-with-ai" \
  -F "files=@contract1.pdf" \
  -F "files=@contract2.pdf"
```

**Parameters:**
- `files`: Multiple PDF files (multipart/form-data)
- `process_ai`: Boolean (default: true) - Enable AI processing
- `extract_metadata`: Boolean (default: true) - Extract metadata

**Response:**
```json
{
  "success": true,
  "uploaded_files": 2,
  "processing_status": "initiated",
  "contracts": [
    {
      "id": "contract_12345",
      "file_name": "contract1.pdf",
      "status": "processing",
      "ai_extraction": "in_progress"
    }
  ]
}
```

### Get Contracts

#### GET /api/contracts
Retrieve contracts with filtering and pagination.

```bash
curl "http://localhost:8001/api/contracts?payor=Metro%20Health&limit=10&skip=0"
```

**Query Parameters:**
- `payor`: Filter by payor name
- `provider`: Filter by provider name
- `contract_type`: Filter by contract type
- `status`: Filter by status (Active, Pending, Expired)
- `effective_date_from`: Filter by effective date (YYYY-MM-DD)
- `effective_date_to`: Filter by effective date (YYYY-MM-DD)
- `limit`: Number of results (default: 20, max: 100)
- `skip`: Pagination offset (default: 0)
- `sort`: Sort field (title, effective_date, contract_value)
- `order`: Sort order (asc, desc)

**Response:**
```json
{
  "contracts": [
    {
      "id": "contract_12345",
      "title": "Primary Care Services Agreement",
      "payor": "Metro Health Insurance",
      "provider": "Downtown Medical Group",
      "contract_type": "Primary Care",
      "status": "Active",
      "effective_date": "2024-01-01",
      "expiration_date": "2026-12-31",
      "contract_value": 2500000,
      "metadata": {
        "member_volume": 15000,
        "reimbursement_rate": "85% of Medicare rates"
      }
    }
  ],
  "total": 25,
  "limit": 10,
  "skip": 0,
  "has_more": true
}
```

#### GET /api/contracts/{contract_id}
Get detailed information for a specific contract.

```bash
curl http://localhost:8001/api/contracts/contract_12345
```

### Update Contract

#### PUT /api/contracts/{contract_id}
Update contract information.

```bash
curl -X PUT "http://localhost:8001/api/contracts/contract_12345" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "Active",
    "notes": "Contract renewed for 2024"
  }'
```

### Delete Contract

#### DELETE /api/contracts/{contract_id}
Delete a contract and associated files.

```bash
curl -X DELETE http://localhost:8001/api/contracts/contract_12345
```

---

## Search Operations

### Semantic Search

#### POST /api/search/semantic
Perform AI-powered semantic search using natural language queries.

```bash
curl -X POST "http://localhost:8001/api/search/semantic" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "primary care contracts with high patient satisfaction",
    "limit": 10,
    "similarity_threshold": 0.7
  }'
```

**Request Body:**
```json
{
  "query": "string",
  "limit": 10,
  "similarity_threshold": 0.7,
  "filters": {
    "payor": "Metro Health",
    "contract_type": "Primary Care"
  }
}
```

**Response:**
```json
{
  "results": [
    {
      "contract_id": "contract_12345",
      "title": "Primary Care Services Agreement",
      "similarity_score": 0.89,
      "matched_content": "...patient satisfaction >90%...",
      "metadata": {
        "payor": "Metro Health Insurance",
        "quality_metrics": ["Patient satisfaction >90%"]
      }
    }
  ],
  "total_results": 5,
  "search_time_ms": 245
}
```

### Text Search

#### POST /api/search/text
Perform traditional keyword-based text search.

```bash
curl -X POST "http://localhost:8001/api/search/text" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "cardiology Blue Cross",
    "limit": 10
  }'
```

### Search Suggestions

#### GET /api/search/suggestions
Get search suggestions based on query input.

```bash
curl "http://localhost:8001/api/search/suggestions?q=primary"
```

**Response:**
```json
{
  "suggestions": [
    "Primary Care Services",
    "Primary Care Agreement",
    "Primary Care Metro Health"
  ]
}
```

---

## AI Operations

### Extract Metadata

#### POST /api/ai/extract
Extract metadata from uploaded documents using AI.

```bash
curl -X POST "http://localhost:8001/api/ai/extract" \
  -F "file=@contract.pdf"
```

**Response:**
```json
{
  "extraction_id": "extract_12345",
  "status": "completed",
  "confidence_score": 0.92,
  "extracted_fields": {
    "title": "Primary Care Services Agreement",
    "payor": "Metro Health Insurance",
    "provider": "Downtown Medical Group",
    "effective_date": "2024-01-01",
    "contract_value": 2500000,
    "reimbursement_rate": "85% of Medicare rates"
  },
  "processing_time_ms": 3420
}
```

### Analyze Contract

#### POST /api/ai/analyze
Perform comprehensive AI analysis of contract content.

```bash
curl -X POST "http://localhost:8001/api/ai/analyze" \
  -H "Content-Type: application/json" \
  -d '{
    "contract_id": "contract_12345",
    "analysis_type": "full"
  }'
```

### AI Usage Statistics

#### GET /api/ai/usage
Get AI service usage and cost statistics.

```bash
curl http://localhost:8001/api/ai/usage
```

**Response:**
```json
{
  "current_month": {
    "api_calls": 1250,
    "tokens_used": 45000,
    "estimated_cost": 45.50,
    "budget_remaining": 54.50
  },
  "cost_breakdown": {
    "gpt_35_turbo": 32.10,
    "text_embedding": 13.40
  }
}
```

---

## Analytics & Reporting

### Dashboard Statistics

#### GET /api/analytics/dashboard
Get comprehensive dashboard statistics.

```bash
curl http://localhost:8001/api/analytics/dashboard
```

**Response:**
```json
{
  "contracts": {
    "total": 125,
    "active": 98,
    "pending": 15,
    "expired": 12
  },
  "financial": {
    "total_value": 125000000,
    "average_value": 1000000,
    "largest_contract": 8500000
  },
  "activity": {
    "uploads_this_month": 25,
    "searches_this_week": 156,
    "ai_extractions": 47
  }
}
```

### Contract Analytics

#### GET /api/analytics/contracts
Get detailed contract analytics and trends.

```bash
curl "http://localhost:8001/api/analytics/contracts?period=month&group_by=payor"
```

### Usage Reports

#### GET /api/analytics/usage
Get system usage reports and statistics.

---

## Error Handling

The API uses standard HTTP status codes and returns detailed error information.

### Error Response Format

```json
{
  "error": true,
  "message": "Contract not found",
  "code": "CONTRACT_NOT_FOUND",
  "details": {
    "contract_id": "invalid_id",
    "timestamp": "2024-08-05T10:30:00Z"
  }
}
```

### Common Status Codes

- **200 OK**: Request successful
- **201 Created**: Resource created successfully
- **400 Bad Request**: Invalid request parameters
- **401 Unauthorized**: Authentication required
- **403 Forbidden**: Insufficient permissions
- **404 Not Found**: Resource not found
- **422 Unprocessable Entity**: Validation errors
- **429 Too Many Requests**: Rate limit exceeded
- **500 Internal Server Error**: Server error
- **503 Service Unavailable**: External service unavailable

---

## Rate Limiting

API requests are rate-limited to ensure fair usage:

- **General endpoints**: 100 requests per minute
- **Search endpoints**: 50 requests per minute  
- **AI processing**: 20 requests per minute
- **Upload endpoints**: 10 requests per minute

Rate limit headers are included in responses:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1628097600
```

---

## SDK and Integration

### Python SDK Example

```python
import requests

class ContractAPI:
    def __init__(self, base_url="http://localhost:8001"):
        self.base_url = base_url
    
    def upload_contract(self, file_path):
        with open(file_path, 'rb') as f:
            files = {'files': f}
            response = requests.post(
                f"{self.base_url}/api/enhanced/upload-with-ai",
                files=files
            )
        return response.json()
    
    def search_contracts(self, query):
        response = requests.post(
            f"{self.base_url}/api/search/semantic",
            json={"query": query}
        )
        return response.json()

# Usage
api = ContractAPI()
result = api.upload_contract("contract.pdf")
contracts = api.search_contracts("primary care high satisfaction")
```

### JavaScript/Node.js Example

```javascript
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

class ContractAPI {
    constructor(baseURL = 'http://localhost:8001') {
        this.baseURL = baseURL;
    }
    
    async uploadContract(filePath) {
        const form = new FormData();
        form.append('files', fs.createReadStream(filePath));
        
        const response = await axios.post(
            `${this.baseURL}/api/enhanced/upload-with-ai`,
            form,
            { headers: form.getHeaders() }
        );
        return response.data;
    }
    
    async searchContracts(query) {
        const response = await axios.post(
            `${this.baseURL}/api/search/semantic`,
            { query }
        );
        return response.data;
    }
}

// Usage
const api = new ContractAPI();
api.uploadContract('contract.pdf').then(console.log);
api.searchContracts('cardiology Blue Cross').then(console.log);
```

---

## Webhooks (Future Feature)

Configure webhooks to receive notifications for contract events:

```json
{
  "event": "contract.processed",
  "contract_id": "contract_12345",
  "status": "completed",
  "timestamp": "2024-08-05T10:30:00Z",
  "metadata": {
    "ai_extraction": "successful",
    "confidence_score": 0.92
  }
}
```

---

For the complete interactive API documentation with request/response examples, visit:
**http://localhost:8001/docs**
