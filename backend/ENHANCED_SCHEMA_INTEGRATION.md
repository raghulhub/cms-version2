# Enhanced Contract Schema - Frontend Integration Guide

## Overview

The enhanced contract schema introduces a hierarchical parent-child relationship where:
- **Contract** = Parent entity (payor name, contract type, business terms)
- **Documents** = Child entities (multiple typed documents per contract)

## API Endpoints

### New Enhanced Contract API (v2)

All enhanced contract endpoints are prefixed with `/api/v2/contracts/`

#### Contract Management
- `POST /api/v2/contracts/` - Create new contract
- `GET /api/v2/contracts/{contract_id}` - Get contract details
- `GET /api/v2/contracts/` - Search contracts with filters
- `PUT /api/v2/contracts/{contract_id}` - Update contract
- `DELETE /api/v2/contracts/{contract_id}` - Delete contract

#### Document Management
- `POST /api/v2/contracts/{contract_id}/documents` - Upload document
- `GET /api/v2/contracts/{contract_id}/documents` - Get contract documents
- `GET /api/v2/contracts/{contract_id}/documents/{document_id}` - Get specific document
- `DELETE /api/v2/contracts/{contract_id}/documents/{document_id}` - Delete document

#### Analytics
- `GET /api/v2/contracts/analytics/statistics` - Contract statistics
- `GET /api/v2/contracts/analytics/expiring` - Expiring contracts

## Frontend Implementation

### 1. Two-Step Upload Process

Replace single-step upload with two-step process:

```javascript
// Step 1: Create Contract
const createContract = async (contractData) => {
  const response = await fetch('/api/v2/contracts/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contract_name: contractData.contract_name,
      contract_type: contractData.contract_type,
      payor_name: contractData.payor_name,
      effective_date: contractData.effective_date,
      // ... other contract fields
    })
  });
  
  return await response.json();
};

// Step 2: Upload Document(s)
const uploadDocument = async (contractId, file, documentData) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('document_type', documentData.document_type);
  formData.append('effective_date', documentData.effective_date);
  formData.append('user_metadata', JSON.stringify(documentData.metadata));
  
  const response = await fetch(`/api/v2/contracts/${contractId}/documents`, {
    method: 'POST',
    body: formData
  });
  
  return await response.json();
};
```

### 2. Updated Contract Form

```jsx
// Enhanced Contract Creation Form
const EnhancedContractForm = () => {
  const [step, setStep] = useState(1);
  const [contractId, setContractId] = useState(null);
  const [contractData, setContractData] = useState({
    contract_name: '',
    contract_type: '',
    payor_name: '',
    effective_date: '',
    expiration_date: '',
    // ... other fields
  });

  const handleCreateContract = async () => {
    try {
      const result = await createContract(contractData);
      setContractId(result.id);
      setStep(2); // Move to document upload
    } catch (error) {
      console.error('Contract creation failed:', error);
    }
  };

  const handleDocumentUpload = async (files) => {
    for (const file of files) {
      try {
        await uploadDocument(contractId, file, {
          document_type: 'CONTRACT', // or selected type
          effective_date: contractData.effective_date,
          metadata: { /* user metadata */ }
        });
      } catch (error) {
        console.error('Document upload failed:', error);
      }
    }
  };

  return (
    <div>
      {step === 1 && (
        <ContractDetailsForm 
          data={contractData}
          onChange={setContractData}
          onSubmit={handleCreateContract}
        />
      )}
      {step === 2 && (
        <DocumentUploadForm 
          contractId={contractId}
          onUpload={handleDocumentUpload}
        />
      )}
    </div>
  );
};
```

### 3. Contract Dashboard Updates

```jsx
// Enhanced Contract List Component
const ContractList = () => {
  const [contracts, setContracts] = useState([]);
  const [filters, setFilters] = useState({
    payor_name: '',
    contract_type: '',
    status: ''
  });

  const fetchContracts = async () => {
    const params = new URLSearchParams(filters);
    const response = await fetch(`/api/v2/contracts/?${params}`);
    const data = await response.json();
    setContracts(data);
  };

  return (
    <div>
      <ContractFilters filters={filters} onChange={setFilters} />
      <ContractTable contracts={contracts} />
    </div>
  );
};

// Contract Detail View with Documents
const ContractDetail = ({ contractId }) => {
  const [contract, setContract] = useState(null);
  const [documents, setDocuments] = useState([]);

  useEffect(() => {
    fetchContractData();
    fetchDocuments();
  }, [contractId]);

  const fetchContractData = async () => {
    const response = await fetch(`/api/v2/contracts/${contractId}`);
    setContract(await response.json());
  };

  const fetchDocuments = async () => {
    const response = await fetch(`/api/v2/contracts/${contractId}/documents`);
    setDocuments(await response.json());
  };

  return (
    <div>
      <ContractInfo contract={contract} />
      <DocumentList documents={documents} contractId={contractId} />
    </div>
  );
};
```

### 4. Document Management Components

```jsx
// Document Upload Component
const DocumentUpload = ({ contractId, onUploadComplete }) => {
  const [documentType, setDocumentType] = useState('CONTRACT');
  const [files, setFiles] = useState([]);

  const handleUpload = async () => {
    for (const file of files) {
      try {
        await uploadDocument(contractId, file, {
          document_type: documentType,
          metadata: {}
        });
      } catch (error) {
        console.error('Upload failed:', error);
      }
    }
    onUploadComplete();
  };

  return (
    <div>
      <DocumentTypeSelector value={documentType} onChange={setDocumentType} />
      <FileDropzone onFiles={setFiles} />
      <button onClick={handleUpload}>Upload Documents</button>
    </div>
  );
};

// Document List Component
const DocumentList = ({ documents, contractId }) => {
  return (
    <div>
      {documents.map(doc => (
        <DocumentCard 
          key={doc.id}
          document={doc}
          contractId={contractId}
        />
      ))}
    </div>
  );
};
```

### 5. Search and Analytics

```jsx
// Enhanced Search Component
const ContractSearch = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState([]);
  const [filters, setFilters] = useState({
    contract_type: '',
    payor_name: '',
    status: 'ACTIVE'
  });

  const handleSearch = async () => {
    const params = new URLSearchParams({
      ...filters,
      search: searchQuery
    });
    
    const response = await fetch(`/api/v2/contracts/?${params}`);
    setResults(await response.json());
  };

  return (
    <div>
      <SearchInput value={searchQuery} onChange={setSearchQuery} />
      <SearchFilters filters={filters} onChange={setFilters} />
      <SearchResults results={results} />
    </div>
  );
};

// Analytics Dashboard
const AnalyticsDashboard = () => {
  const [stats, setStats] = useState(null);
  const [expiringContracts, setExpiringContracts] = useState([]);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    const [statsResponse, expiringResponse] = await Promise.all([
      fetch('/api/v2/contracts/analytics/statistics'),
      fetch('/api/v2/contracts/analytics/expiring?days_ahead=90')
    ]);

    setStats(await statsResponse.json());
    setExpiringContracts(await expiringResponse.json());
  };

  return (
    <div>
      <StatsCards stats={stats} />
      <ExpiringContractsTable contracts={expiringContracts} />
    </div>
  );
};
```

## Data Structure Updates

### Contract Response Format
```typescript
interface ContractResponse {
  id: string;
  contract_number: string;
  contract_name: string;
  contract_type: ContractType;
  payor_name: string;
  effective_date: string;
  expiration_date?: string;
  status: ContractStatus;
  document_count: number;
  is_active: boolean;
  days_until_expiration?: number;
  // ... other fields
}
```

### Document Response Format
```typescript
interface DocumentResponse {
  id: string;
  contract_id: string;
  document_type: DocumentType;
  version: number;
  metadata: DocumentMetadata;
  status: string;
  created_at: string;
  // ... other fields
}
```

## Migration Strategy

### 1. Gradual Migration
- Keep existing v1 endpoints active
- Implement v2 endpoints in parallel
- Update frontend components incrementally
- Use feature flags to control rollout

### 2. Data Migration
- Run migration script to convert legacy contracts
- Test migration on development environment first
- Schedule migration during low-traffic period
- Have rollback plan ready

### 3. Testing Checklist
- [ ] Contract creation flow
- [ ] Document upload flow
- [ ] Search and filtering
- [ ] Contract detail views
- [ ] Document management
- [ ] Analytics dashboard
- [ ] Error handling
- [ ] Performance testing

## Benefits of Enhanced Schema

1. **Better Organization**: Clear separation between contract metadata and documents
2. **Improved Scalability**: Support for multiple documents per contract
3. **Enhanced Metadata**: Comprehensive document analysis and metadata
4. **Better Search**: Hierarchical search across contracts and documents
5. **Audit Trail**: Complete version history and relationship tracking
6. **Analytics**: Better insights with structured data relationships

## Next Steps

1. Update frontend components to use v2 API endpoints
2. Implement two-step upload process
3. Add document type selection and management
4. Update search and filtering logic
5. Enhance analytics dashboard
6. Test thoroughly before production deployment
7. Plan and execute data migration
8. Monitor performance and user feedback
