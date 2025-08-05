# Enhanced Contract Upload Page - Frontend Form Specification

## Step 1: Contract Information (Required Fields)

The upload page should start with these 4 required fields that users must fill before proceeding:

### Required Fields for Step 1:
```typescript
interface ContractStep1Form {
  payer: string;              // Payer organization name
  contracting_entity: string; // Healthcare entity entering contract  
  contract_number: string;    // Unique contract identifier
  contract_type: ContractType; // Type of contract (dropdown)
}
```

### Contract Type Options:
```typescript
enum ContractType {
  HEALTHCARE_PROVIDER = "healthcare_provider",
  PAYOR_AGREEMENT = "payor_agreement", 
  MASTER_SERVICE_AGREEMENT = "master_service_agreement",
  VENDOR_AGREEMENT = "vendor_agreement",
  EMPLOYMENT_AGREEMENT = "employment_agreement",
  MANAGED_CARE = "managed_care",
  CAPITATION = "capitation",
  FEE_FOR_SERVICE = "fee_for_service",
  RISK_SHARING = "risk_sharing",
  ANCILLARY_SERVICES = "ancillary_services",
  PROFESSIONAL_SERVICES = "professional_services",
  FACILITY_AGREEMENT = "facility_agreement",
  OTHER = "other"
}
```

## Step 2: Document Upload

After Step 1 is completed, users proceed to document upload with optional additional contract details.

### Optional Fields for Step 2:
```typescript
interface ContractStep2Form {
  // Basic contract details
  contract_name?: string;
  description?: string;
  contract_state?: string;
  base_agreement_effective_date?: string; // ISO date string
  expiration_date?: string; // ISO date string
  
  // Contract scope
  hospitals_in_scope?: string[];
  financial_classes?: string[];
  service_lines?: string[];
  
  // Contract terms
  is_evergreen?: boolean;
  payment_terms?: string;
  renewal_terms?: string;
  contract_value?: string;
  
  // Business metadata
  business_owner?: string;
  contract_manager?: string;
  legal_reviewer?: string;
  
  // File upload
  files: File[];
  document_type: DocumentType;
}
```

## API Integration

### Step 1: Create Contract
```typescript
const createContract = async (step1Data: ContractStep1Form) => {
  const response = await fetch('/api/v2/contracts/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      payer: step1Data.payer,
      contracting_entity: step1Data.contracting_entity,
      contract_number: step1Data.contract_number,
      contract_type: step1Data.contract_type,
      // Set default values for required fields
      contract_name: `${step1Data.payer} Agreement`,
      base_agreement_effective_date: new Date().toISOString().split('T')[0]
    })
  });
  
  if (!response.ok) {
    throw new Error('Failed to create contract');
  }
  
  return await response.json();
};
```

### Step 2: Upload Documents
```typescript
const uploadDocuments = async (
  contractId: string, 
  files: File[], 
  step2Data: ContractStep2Form
) => {
  // First update contract with additional details if provided
  if (Object.keys(step2Data).length > 1) { // More than just files
    await fetch(`/api/v2/contracts/${contractId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contract_name: step2Data.contract_name,
        description: step2Data.description,
        contract_state: step2Data.contract_state,
        base_agreement_effective_date: step2Data.base_agreement_effective_date,
        expiration_date: step2Data.expiration_date,
        // ... other fields
      })
    });
  }
  
  // Upload each file
  for (const file of files) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('document_type', step2Data.document_type);
    formData.append('user_metadata', JSON.stringify({}));
    
    await fetch(`/api/v2/contracts/${contractId}/documents`, {
      method: 'POST',
      body: formData
    });
  }
};
```

## Example React Component Structure

```jsx
const EnhancedContractUpload = () => {
  const [step, setStep] = useState(1);
  const [contractId, setContractId] = useState(null);
  const [step1Data, setStep1Data] = useState({
    payer: '',
    contracting_entity: '',
    contract_number: '',
    contract_type: ''
  });

  const handleStep1Submit = async (e) => {
    e.preventDefault();
    try {
      const contract = await createContract(step1Data);
      setContractId(contract.id);
      setStep(2);
    } catch (error) {
      console.error('Step 1 failed:', error);
    }
  };

  const handleStep2Submit = async (step2Data) => {
    try {
      await uploadDocuments(contractId, step2Data.files, step2Data);
      // Success - redirect to contract view
    } catch (error) {
      console.error('Step 2 failed:', error);
    }
  };

  return (
    <div>
      {step === 1 && (
        <ContractStep1Form 
          data={step1Data}
          onChange={setStep1Data}
          onSubmit={handleStep1Submit}
        />
      )}
      {step === 2 && (
        <ContractStep2Form 
          contractId={contractId}
          onSubmit={handleStep2Submit}
        />
      )}
    </div>
  );
};
```

## Form Validation

### Step 1 Validation:
- All 4 fields are required
- Payer name: 1-200 characters
- Contracting entity: 1-200 characters  
- Contract number: 1-100 characters, unique
- Contract type: Must be valid enum value

### Step 2 Validation:
- At least one file must be uploaded
- Files must be PDF format
- File size limit: 10MB per file
- Document type must be selected

## Field Mapping

The schema supports both new field names and legacy field names for backward compatibility:

### New Primary Fields:
- `payer` (replaces `payor_name`)
- `contracting_entity` (now required)
- `contract_state` (replaces `governing_state`)
- `base_agreement_effective_date` (replaces `effective_date`)

### Legacy Fields (Still Supported):
- `payor_name` → automatically mapped to `payer`
- `effective_date` → automatically mapped to `base_agreement_effective_date`  
- `governing_state` → automatically mapped to `contract_state`

This ensures existing integrations continue to work while new implementations use the improved field names.
