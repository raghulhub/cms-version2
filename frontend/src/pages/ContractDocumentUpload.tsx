import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Upload, FileText, CheckCircle, XCircle, 
  AlertCircle, Edit3, Save, X, Trash2,
  ArrowLeft, Search, Download, RefreshCw
} from 'lucide-react';

// Types for document management
interface DocumentType {
  id: string;
  code: string;
  name: string;
  description?: string;
  category?: string;
  required_metadata_fields: string[];
  is_active: boolean;
  sort_order: number;
}

// Contract Type from Master Data
interface ContractTypeOption {
  id: string;
  code: string;
  name: string;
  description?: string;
  status: string;
}

interface DocumentUpload {
  id: string;
  file: File;
  documentTypeIds: string[];
  primaryTypeId?: string;
  setDate?: Date;
  status: 'pending' | 'uploading' | 'uploaded' | 'failed';
  error?: string;
}

interface ExtractedMetadata {
  [key: string]: {
    field_name: string;
    field_value?: string;
    confidence_score?: number;
    is_verified: boolean;
    extraction_method?: string;
  };
}

interface ProcessedDocument {
  id: string;
  filename: string;
  document_types: DocumentType[];
  processing_status: string;
  upload_date: string;
  extracted_metadata: ExtractedMetadata;
}

interface SearchFilters {
  documentTypes: string[];
  processingStatus: string;
  dateFrom: string;
  dateTo: string;
}

const ContractDocumentUpload: React.FC = () => {
  const { contractId } = useParams<{ contractId: string }>();
  const navigate = useNavigate();
  
  // UI State
  const [activeTab, setActiveTab] = useState<'upload' | 'metadata' | 'documents' | 'contract'>('contract');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  // Contract Creation State (for new contracts)
  const [newContractId, setNewContractId] = useState<string | null>(null);
  const [contractInfo, setContractInfo] = useState({
    contractId: '',
    payor: '',
    hospitalsInScope: ['General Hospital'] as string[],  // Default hospital
    contractBeganDate: '',
    lastRenewalDate: new Date().toISOString(),  // Set to current date
    renewalDueDate: '', // Will be calculated based on begin date
    daysToExpiry: 365,  // Default to 1 year
    status: 'active',
    type: 'Professional'
  });
  
  // Document Management State
  const [documents, setDocuments] = useState<DocumentUpload[]>([]);
  const [processedDocuments, setProcessedDocuments] = useState<ProcessedDocument[]>([]);
  const [documentTypes, setDocumentTypes] = useState<DocumentType[]>([]);
  
  // Master Data State
  const [contractTypes, setContractTypes] = useState<ContractTypeOption[]>([]);
  
  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ProcessedDocument[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchFilters, setSearchFilters] = useState<SearchFilters>({
    documentTypes: [],
    processingStatus: '',
    dateFrom: '',
    dateTo: ''
  });
  
  // Metadata State
  const [extractedMetadata, setExtractedMetadata] = useState<ExtractedMetadata>({});

  // Determine if this is a new contract workflow or existing contract workflow
  const isNewContract = !contractId;
  const effectiveContractId = contractId || newContractId;

  // Metadata fields configuration
  const metadataFields = [
    { key: 'contract_number', label: 'Contract Number', type: 'text' },
    { key: 'contract_title', label: 'Contract Title', type: 'text' },
    { key: 'contract_value', label: 'Contract Value', type: 'number' },
    { key: 'effective_date', label: 'Effective Date', type: 'date' },
    { key: 'expiration_date', label: 'Expiration Date', type: 'date' },
    { key: 'vendor_name', label: 'Vendor Name', type: 'text' },
    { key: 'renewal_terms', label: 'Renewal Terms', type: 'textarea' },
    { key: 'payment_terms', label: 'Payment Terms', type: 'textarea' }
  ];

  // Effects
  useEffect(() => {
    fetchDocumentTypes();
    fetchContractTypes();
    
    // Set initial tab based on whether this is a new contract or existing contract
    if (isNewContract) {
      setActiveTab('contract');
    } else {
      setActiveTab('upload');
    }
  }, [isNewContract]);

  useEffect(() => {
    if (activeTab === 'metadata' && effectiveContractId) {
      fetchProcessedDocuments();
    }
  }, [activeTab, effectiveContractId]);

  useEffect(() => {
    if (activeTab === 'documents' && effectiveContractId) {
      searchDocuments();
    }
  }, [activeTab, effectiveContractId, searchQuery, searchFilters]);

  // API Functions
  const fetchDocumentTypes = async () => {
    try {
      const response = await fetch('/api/documents/types');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Failed to fetch document types');
      }
      const types = await response.json();
      setDocumentTypes(types.filter((type: DocumentType) => type.is_active !== false));
    } catch (error) {
      console.error('Error fetching document types:', error);
      setError(error instanceof Error ? error.message : 'Failed to load document types');
    } finally {
      setLoading(false);
    }
  };

  const fetchContractTypes = async () => {
    try {
      console.log('Fetching contract types...');
      const response = await fetch('/api/master-data/contract-types');
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('Failed response:', errorData);
        throw new Error(errorData.detail || 'Failed to fetch contract types');
      }
      const types = await response.json();
      console.log('Received types:', types);
      const activeTypes = types.filter((type: any) => type.status === 'Active');
      setContractTypes(activeTypes);
      
      // Update default contract type to first available type if current default doesn't exist
      if (activeTypes.length > 0 && !activeTypes.some((type: any) => type.name === contractInfo.type)) {
        setContractInfo(prev => ({ ...prev, type: activeTypes[0].name }));
      }
    } catch (error) {
      console.error('Error fetching contract types:', error);
      // Fallback to default options if API fails
      setContractTypes([
        { id: '1', code: 'PROFESSIONAL', name: 'Professional', status: 'ACTIVE' },
        { id: '2', code: 'FACILITY', name: 'Facility', status: 'ACTIVE' },
        { id: '3', code: 'ANCILLARY', name: 'Ancillary', status: 'ACTIVE' }
      ]);
    }
  };

  const fetchProcessedDocuments = async () => {
    if (!effectiveContractId) return;
    
    try {
      const response = await fetch(`/api/documents/contract/${effectiveContractId}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Failed to fetch documents');
      }
      const docs = await response.json();
      setProcessedDocuments(docs);
      
      // Extract metadata from processed documents
      const metadata: ExtractedMetadata = {};
      docs.forEach((doc: ProcessedDocument) => {
        if (doc.extracted_metadata) {
          Object.assign(metadata, doc.extracted_metadata);
        }
      });
      setExtractedMetadata(metadata);
    } catch (error) {
      console.error('Error fetching processed documents:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch processed documents');
    }
  };

  const searchDocuments = async () => {
    if (!effectiveContractId) return;
    
    setIsSearching(true);
    try {
      const params = new URLSearchParams();
      params.append('contract_id', effectiveContractId);
      
      if (searchQuery) params.append('filename_contains', searchQuery);
      if (searchFilters.processingStatus) params.append('processing_status', searchFilters.processingStatus);
      if (searchFilters.documentTypes.length > 0) params.append('document_types', searchFilters.documentTypes.join(','));
      if (searchFilters.dateFrom) params.append('upload_date_from', searchFilters.dateFrom);
      if (searchFilters.dateTo) params.append('upload_date_to', searchFilters.dateTo);
      
      const response = await fetch(`/api/documents/search?${params}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Search failed');
      }
      
      const result = await response.json();
      setSearchResults(result.documents || []);
    } catch (error) {
      console.error('Error searching documents:', error);
      setError(error instanceof Error ? error.message : 'Search failed');
    } finally {
      setIsSearching(false);
    }
  };

  const downloadDocument = async (documentId: string) => {
    try {
      const response = await fetch(`/api/documents/${documentId}/download-url`);
      if (!response.ok) throw new Error('Failed to get download URL');
      
      const result = await response.json();
      if (result.download_url) {
        window.open(result.download_url, '_blank');
      }
    } catch (error) {
      console.error('Error downloading document:', error);
      setError(error instanceof Error ? error.message : 'Download failed');
    }
  };

  const createNewContract = async () => {
    try {
      // Calculate renewal due date (1 year from contract begin date)
      const contractBeganDate = new Date(contractInfo.contractBeganDate);
      const renewalDueDate = new Date(contractBeganDate);
      renewalDueDate.setFullYear(renewalDueDate.getFullYear() + 1);

      const contractData = {
        ...contractInfo,
        renewalDueDate: renewalDueDate.toISOString(),
        lastRenewalDate: contractInfo.contractBeganDate, // Initially same as begin date
        status: 'active',
        daysToExpiry: 365,
        hospitalsInScope: contractInfo.hospitalsInScope.length ? contractInfo.hospitalsInScope : ['General Hospital']
      };

      console.log('Creating contract with data:', contractData);
      const response = await fetch('/api/contracts/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(contractData)
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Failed to create contract');
      }
      
      const result = await response.json();
      setNewContractId(result.id);
      setActiveTab('upload');
      
    } catch (error) {
      console.error('Error creating contract:', error);
      setError(error instanceof Error ? error.message : 'Failed to create contract');
    }
  };

  const reprocessDocument = async (documentId: string) => {
    try {
      const response = await fetch(`/api/documents/${documentId}/reprocess`, {
        method: 'POST'
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || 'Reprocess failed');
      }
      
      // Refresh the documents list
      if (activeTab === 'documents') {
        searchDocuments();
      } else {
        fetchProcessedDocuments();
      }
    } catch (error) {
      console.error('Error reprocessing document:', error);
      setError(error instanceof Error ? error.message : 'Reprocess failed');
    }
  };

  // Document Upload Functions
  const handleFileSelect = (files: FileList) => {
    const newDocuments = Array.from(files).map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      documentTypeIds: [],
      status: 'pending' as const
    }));
    setDocuments(prev => [...prev, ...newDocuments]);
  };

  const updateDocument = (id: string, updates: Partial<DocumentUpload>) => {
    setDocuments(prev => prev.map(doc => 
      doc.id === id ? { ...doc, ...updates } : doc
    ));
  };

  const removeDocument = (id: string) => {
    setDocuments(prev => prev.filter(doc => doc.id !== id));
  };

  const toggleDocumentType = (documentId: string, typeId: string) => {
    setDocuments(prev => 
      prev.map(doc => {
        if (doc.id !== documentId) return doc;
        
        const typeIds = doc.documentTypeIds.includes(typeId)
          ? doc.documentTypeIds.filter(id => id !== typeId)
          : [...doc.documentTypeIds, typeId];
        
        const primaryTypeId = typeIds.includes(doc.primaryTypeId || '') 
          ? doc.primaryTypeId 
          : typeIds[0] || undefined;
        
        return { ...doc, documentTypeIds: typeIds, primaryTypeId };
      })
    );
  };

  const setPrimaryType = (documentId: string, typeId: string) => {
    updateDocument(documentId, { primaryTypeId: typeId });
  };

  const uploadDocuments = async () => {
    if (!effectiveContractId || documents.length === 0) return;
    
    setIsUploading(true);
    setUploadProgress(0);
    
    try {
      const invalidDocs = documents.filter(doc => doc.documentTypeIds.length === 0);
      if (invalidDocs.length > 0) {
        throw new Error('All documents must have at least one document type selected');
      }
      
      const formData = new FormData();
      
      documents.forEach(doc => {
        formData.append('files', doc.file);
      });
      
      const documentsMetadata = documents.map(doc => ({
        document_type_ids: doc.documentTypeIds,
        primary_type_id: doc.primaryTypeId,
        set_date: doc.setDate?.toISOString()
      }));
      
      formData.append('documents_metadata', JSON.stringify(documentsMetadata));
      
      const response = await fetch(`/api/documents/upload-bulk/${effectiveContractId}`, {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Upload failed');
      }
      
      const result = await response.json();
      
      documents.forEach(doc => {
        const uploaded = result.uploaded_documents.find((d: any) => d.filename === doc.file.name);
        const failed = result.failed_uploads.find((f: any) => f.filename === doc.file.name);
        
        if (uploaded) {
          updateDocument(doc.id, { status: 'uploaded' });
        } else if (failed) {
          updateDocument(doc.id, { status: 'failed', error: failed.error });
        }
      });
      
      if (result.total_uploaded > 0) {
        setActiveTab('metadata');
      }
      
    } catch (error) {
      console.error('Upload error:', error);
      setError(error instanceof Error ? error.message : 'Upload failed');
    } finally {
      setIsUploading(false);
      setUploadProgress(100);
    }
  };

  // Metadata Functions
  const updateMetadataField = (fieldName: string, value: string) => {
    setExtractedMetadata(prev => ({
      ...prev,
      [fieldName]: {
        ...prev[fieldName],
        field_name: fieldName,
        field_value: value,
        is_verified: true,
        extraction_method: 'manual'
      }
    }));
  };

  const saveMetadata = async () => {
    if (!effectiveContractId) return;
    
    try {
      const documentsToUpdate = processedDocuments.filter(doc => 
        doc.processing_status === 'processed'
      );
      
      for (const doc of documentsToUpdate) {
        const response = await fetch(`/api/v1/documents/${doc.id}/metadata`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            extracted_metadata: extractedMetadata
          })
        });
        
        if (!response.ok) {
          throw new Error(`Failed to update metadata for ${doc.filename}`);
        }
      }
      
      alert('Metadata saved successfully!');
    } catch (error) {
      console.error('Error saving metadata:', error);
      setError(error instanceof Error ? error.message : 'Failed to save metadata');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <button
                onClick={() => navigate(-1)}
                className="mr-4 p-2 text-gray-400 hover:text-gray-600"
              >
                <ArrowLeft className="h-6 w-6" />
              </button>
              <h1 className="text-xl font-semibold text-gray-900">
                Document Upload & Processing
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-6">
          <div className="flex">
            <AlertCircle className="h-5 w-5 text-red-400" />
            <div className="ml-3">
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <button
              onClick={() => setError(null)}
              className="ml-auto text-red-400 hover:text-red-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tab Navigation */}
        <div className="mb-8">
          <nav className="flex space-x-8">
            {isNewContract && (
              <button
                onClick={() => setActiveTab('contract')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'contract'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <FileText className="h-5 w-5 inline mr-2" />
                Contract Info
              </button>
            )}
            <button
              onClick={() => setActiveTab('upload')}
              disabled={isNewContract && !effectiveContractId}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'upload'
                  ? 'border-blue-500 text-blue-600'
                  : (isNewContract && !effectiveContractId)
                  ? 'border-transparent text-gray-300 cursor-not-allowed'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Upload className="h-5 w-5 inline mr-2" />
              Document Upload
            </button>
            <button
              onClick={() => setActiveTab('metadata')}
              disabled={documents.filter(d => d.status === 'uploaded').length === 0}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'metadata'
                  ? 'border-blue-500 text-blue-600'
                  : documents.filter(d => d.status === 'uploaded').length > 0
                  ? 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  : 'border-transparent text-gray-300 cursor-not-allowed'
              }`}
            >
              <Edit3 className="h-5 w-5 inline mr-2" />
              Metadata
            </button>
            <button
              onClick={() => setActiveTab('documents')}
              disabled={!effectiveContractId}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'documents'
                  ? 'border-blue-500 text-blue-600'
                  : effectiveContractId
                  ? 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  : 'border-transparent text-gray-300 cursor-not-allowed'
              }`}
            >
              <FileText className="h-5 w-5 inline mr-2" />
              Documents
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'contract' && isNewContract && (
          <ContractInfoTab
            contractInfo={contractInfo}
            onUpdateContractInfo={setContractInfo}
            onCreateContract={createNewContract}
            contractTypes={contractTypes}
          />
        )}

        {activeTab === 'upload' && (
          <DocumentUploadTab
            documents={documents}
            documentTypes={documentTypes}
            isUploading={isUploading}
            uploadProgress={uploadProgress}
            onFileSelect={handleFileSelect}
            onUpdateDocument={updateDocument}
            onRemoveDocument={removeDocument}
            onToggleDocumentType={toggleDocumentType}
            onSetPrimaryType={setPrimaryType}
            onUpload={uploadDocuments}
          />
        )}

        {activeTab === 'metadata' && (
          <MetadataTab
            processedDocuments={processedDocuments}
            extractedMetadata={extractedMetadata}
            metadataFields={metadataFields}
            onUpdateMetadata={updateMetadataField}
            onSaveMetadata={saveMetadata}
          />
        )}

        {activeTab === 'documents' && (
          <DocumentsTab
            searchQuery={searchQuery}
            searchResults={searchResults}
            documentTypes={documentTypes}
            searchFilters={searchFilters}
            isSearching={isSearching}
            onSearchQueryChange={setSearchQuery}
            onSearchFiltersChange={setSearchFilters}
            onDownload={downloadDocument}
            onReprocess={reprocessDocument}
            onRefresh={searchDocuments}
          />
        )}
      </div>
    </div>
  );
};

interface ContractInfoTabProps {
  contractInfo: any;
  onUpdateContractInfo: (info: any) => void;
  onCreateContract: () => void;
  contractTypes: ContractTypeOption[];
}

interface DocumentUploadTabProps {
  documents: DocumentUpload[];
  documentTypes: DocumentType[];
  isUploading: boolean;
  uploadProgress: number;
  onFileSelect: (files: FileList) => void;
  onUpdateDocument: (id: string, updates: Partial<DocumentUpload>) => void;
  onRemoveDocument: (id: string) => void;
  onToggleDocumentType: (documentId: string, typeId: string) => void;
  onSetPrimaryType: (documentId: string, typeId: string) => void;
  onUpload: () => void;
}

interface MetadataTabProps {
  processedDocuments: ProcessedDocument[];
  extractedMetadata: ExtractedMetadata;
  metadataFields: Array<{ key: string; label: string; type: string }>;
  onUpdateMetadata: (fieldName: string, value: string) => void;
  onSaveMetadata: () => void;
}

interface DocumentsTabProps {
  searchQuery: string;
  searchResults: ProcessedDocument[];
  documentTypes: DocumentType[];
  searchFilters: SearchFilters;
  isSearching: boolean;
  onSearchQueryChange: (query: string) => void;
  onSearchFiltersChange: (filters: SearchFilters) => void;
  onDownload: (documentId: string) => void;
  onReprocess: (documentId: string) => void;
  onRefresh: () => void;
}

// Contract Info Tab Component
const ContractInfoTab: React.FC<ContractInfoTabProps> = ({
  contractInfo,
  onUpdateContractInfo,
  onCreateContract,
  contractTypes
}) => {
  return (
    <div className="space-y-6">
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-6">
          Contract Information
        </h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Contract ID *
            </label>
            <input
              type="text"
              value={contractInfo.contractId}
              onChange={(e) => onUpdateContractInfo({ ...contractInfo, contractId: e.target.value })}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              placeholder="Enter contract ID"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Payor *
            </label>
            <input
              type="text"
              value={contractInfo.payor}
              onChange={(e) => onUpdateContractInfo({ ...contractInfo, payor: e.target.value })}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              placeholder="Enter payor name"
            />
          </div>
          
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={contractInfo.description}
              onChange={(e) => onUpdateContractInfo({ ...contractInfo, description: e.target.value })}
              rows={3}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              placeholder="Enter contract description"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Start Date *
            </label>
            <input
              type="date"
              value={contractInfo.contractBeganDate.split('T')[0]}
              onChange={(e) => {
                const date = new Date(e.target.value);
                onUpdateContractInfo({ 
                  ...contractInfo, 
                  contractBeganDate: date.toISOString(),
                  lastRenewalDate: date.toISOString() // Initially same as begin date
                });
              }}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              End Date
            </label>
            <input
              type="date"
              value={contractInfo.end_date}
              onChange={(e) => onUpdateContractInfo({ ...contractInfo, end_date: e.target.value })}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Contract Type
            </label>
            <select
              value={contractInfo.type}
              onChange={(e) => onUpdateContractInfo({ ...contractInfo, type: e.target.value })}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            >
              <option value="">Select Contract Type</option>
              {contractTypes.map((type: ContractTypeOption) => (
                <option key={type.id} value={type.name}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Termination Notice (Days)
            </label>
            <input
              type="number"
              value={contractInfo.termination_notice_days}
              onChange={(e) => onUpdateContractInfo({ ...contractInfo, termination_notice_days: parseInt(e.target.value) || 30 })}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
              min="0"
            />
          </div>
        </div>
        
        <div className="mt-6 flex justify-end">
          <button
            onClick={onCreateContract}
            disabled={!contractInfo.contractId || !contractInfo.payor || !contractInfo.contractBeganDate}
            className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            Create Contract & Continue
          </button>
        </div>
      </div>
    </div>
  );
};

// Document Upload Tab Component
const DocumentUploadTab: React.FC<DocumentUploadTabProps> = ({
  documents,
  documentTypes,
  isUploading,
  uploadProgress,
  onFileSelect,
  onUpdateDocument,
  onRemoveDocument,
  onToggleDocumentType,
  onSetPrimaryType,
  onUpload
}) => {
  const handleFileDropOrSelect = (files: FileList | null) => {
    if (files) {
      onFileSelect(files);
    }
  };

  return (
    <div className="space-y-6">
      {/* File Drop Zone */}
      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
        <div className="text-center">
          <Upload className="mx-auto h-12 w-12 text-gray-400" />
          <div className="mt-4">
            <label htmlFor="file-upload" className="cursor-pointer">
              <span className="mt-2 block text-sm font-medium text-gray-900">
                Drop files here or click to upload
              </span>
              <input
                id="file-upload"
                name="file-upload"
                type="file"
                multiple
                className="sr-only"
                onChange={(e) => handleFileDropOrSelect(e.target.files)}
              />
            </label>
          </div>
        </div>
      </div>

      {/* Upload Progress */}
      {isUploading && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-3"></div>
            <span className="text-sm text-blue-700">Uploading documents...</span>
          </div>
          <div className="mt-2 bg-blue-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Document List */}
      {documents.length > 0 && (
        <div className="space-y-4">
          {documents.map(document => (
            <DocumentUploadItem
              key={document.id}
              document={document}
              documentTypes={documentTypes}
              onUpdate={(updates) => onUpdateDocument(document.id, updates)}
              onRemove={() => onRemoveDocument(document.id)}
              onToggleType={(typeId) => onToggleDocumentType(document.id, typeId)}
              onSetPrimaryType={(typeId) => onSetPrimaryType(document.id, typeId)}
            />
          ))}
        </div>
      )}

      {/* Upload Button */}
      {documents.length > 0 && (
        <div className="flex justify-end">
          <button
            onClick={onUpload}
            disabled={isUploading || documents.some(d => d.documentTypeIds.length === 0)}
            className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            <Upload className="h-5 w-5 mr-2" />
            {isUploading ? 'Uploading...' : 'Upload Documents'}
          </button>
        </div>
      )}
    </div>
  );
};

// Individual Document Upload Item Component
interface DocumentUploadItemProps {
  document: DocumentUpload;
  documentTypes: DocumentType[];
  onUpdate: (updates: Partial<DocumentUpload>) => void;
  onRemove: () => void;
  onToggleType: (typeId: string) => void;
  onSetPrimaryType: (typeId: string) => void;
}

const DocumentUploadItem: React.FC<DocumentUploadItemProps> = ({
  document,
  documentTypes,
  onUpdate,
  onRemove,
  onToggleType,
  onSetPrimaryType
}) => {
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getStatusIcon = () => {
    switch (document.status) {
      case 'uploaded':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'failed':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'uploading':
        return <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600" />;
      default:
        return <FileText className="h-5 w-5 text-gray-400" />;
    }
  };

  return (
    <div className="border border-gray-200 rounded-lg p-6">
      <div className="flex items-start space-x-4">
        <div className="flex-shrink-0">
          {getStatusIcon()}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-900 truncate">
                {document.file.name}
              </p>
              <p className="text-sm text-gray-500">
                {formatFileSize(document.file.size)} • {document.file.type || 'Unknown type'}
              </p>
              {document.error && (
                <p className="text-sm text-red-600 mt-1">{document.error}</p>
              )}
            </div>
            
            <button
              onClick={onRemove}
              className="ml-4 text-gray-400 hover:text-red-500"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          {/* Document Types */}
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Document Types (select at least one)
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mb-3">
              {documentTypes.map((type) => (
                <label
                  key={type.id}
                  className="flex items-center space-x-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={document.documentTypeIds.includes(type.id)}
                    onChange={() => onToggleType(type.id)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-gray-700">{type.name}</span>
                </label>
              ))}
            </div>

            {/* Primary Type Selection */}
            {document.documentTypeIds.length > 1 && (
              <div className="mt-3">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Primary Document Type
                </label>
                <select
                  value={document.primaryTypeId || ''}
                  onChange={(e) => onSetPrimaryType(e.target.value)}
                  className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
                >
                  <option value="">Select primary type...</option>
                  {documentTypes
                    .filter(type => document.documentTypeIds.includes(type.id))
                    .map(type => (
                      <option key={type.id} value={type.id}>
                        {type.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {/* Set Date */}
            <div className="mt-3">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Document Date (optional)
              </label>
              <input
                type="date"
                value={document.setDate ? document.setDate.toISOString().split('T')[0] : ''}
                onChange={(e) => onUpdate({ setDate: e.target.value ? new Date(e.target.value) : undefined })}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Metadata Tab Component
const MetadataTab: React.FC<MetadataTabProps> = ({
  processedDocuments,
  extractedMetadata,
  metadataFields,
  onUpdateMetadata,
  onSaveMetadata
}) => {
  return (
    <div className="space-y-8">
      {/* Processed Documents Overview */}
      <div className="bg-white shadow rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Processed Documents
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {processedDocuments.map((doc) => (
            <div key={doc.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {doc.filename}
                </p>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  doc.processing_status === 'processed' 
                    ? 'bg-green-100 text-green-800'
                    : doc.processing_status === 'processing'
                    ? 'bg-yellow-100 text-yellow-800'
                    : doc.processing_status === 'failed'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {doc.processing_status}
                </span>
              </div>
              <p className="text-xs text-gray-500">
                {doc.document_types.map(type => type.name).join(', ')}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Extracted Metadata Form */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-medium text-gray-900">
            Contract Metadata
          </h3>
          <button
            onClick={onSaveMetadata}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
          >
            <Save className="h-4 w-4 mr-2" />
            Save Metadata
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {metadataFields.map((field) => {
            const metadata = extractedMetadata[field.key];
            const confidence = metadata?.confidence_score;
            
            return (
              <div key={field.key} className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-gray-700">
                    {field.label}
                  </label>
                  {confidence && (
                    <span className={`text-xs px-2 py-1 rounded ${
                      confidence > 0.8 
                        ? 'bg-green-100 text-green-800' 
                        : confidence > 0.6 
                        ? 'bg-yellow-100 text-yellow-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {Math.round(confidence * 100)}% confident
                    </span>
                  )}
                </div>
                
                {field.type === 'textarea' ? (
                  <textarea
                    value={metadata?.field_value || ''}
                    onChange={(e) => onUpdateMetadata(field.key, e.target.value)}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                    rows={3}
                  />
                ) : (
                  <input
                    type={field.type}
                    value={metadata?.field_value || ''}
                    onChange={(e) => onUpdateMetadata(field.key, e.target.value)}
                    className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                )}
                
                {metadata?.extraction_method && (
                  <p className="text-xs text-gray-500">
                    {metadata.extraction_method === 'azure_openai' 
                      ? 'AI extracted' 
                      : metadata.extraction_method === 'manual' 
                      ? 'Manually entered' 
                      : metadata.extraction_method}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// Documents Tab Component
const DocumentsTab: React.FC<DocumentsTabProps> = ({
  searchQuery,
  searchResults,
  documentTypes,
  searchFilters,
  isSearching,
  onSearchQueryChange,
  onSearchFiltersChange,
  onDownload,
  onReprocess,
  onRefresh
}) => {
  return (
    <div className="space-y-6">
      {/* Search Controls */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="space-y-4">
          {/* Search Input */}
          <div className="flex space-x-4">
            <div className="flex-1">
              <label htmlFor="search" className="sr-only">Search documents</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="search"
                  type="text"
                  placeholder="Search by filename..."
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            <button
              onClick={onRefresh}
              disabled={isSearching}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isSearching ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Document Types
              </label>
              <select
                multiple
                value={searchFilters.documentTypes}
                onChange={(e) => onSearchFiltersChange({
                  ...searchFilters,
                  documentTypes: Array.from(e.target.selectedOptions, option => option.value)
                })}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
              >
                {documentTypes.map(type => (
                  <option key={type.id} value={type.id}>
                    {type.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                value={searchFilters.processingStatus}
                onChange={(e) => onSearchFiltersChange({
                  ...searchFilters,
                  processingStatus: e.target.value
                })}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
              >
                <option value="">All statuses</option>
                <option value="uploaded">Uploaded</option>
                <option value="processing">Processing</option>
                <option value="processed">Processed</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date From
              </label>
              <input
                type="date"
                value={searchFilters.dateFrom}
                onChange={(e) => onSearchFiltersChange({
                  ...searchFilters,
                  dateFrom: e.target.value
                })}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Date To
              </label>
              <input
                type="date"
                value={searchFilters.dateTo}
                onChange={(e) => onSearchFiltersChange({
                  ...searchFilters,
                  dateTo: e.target.value
                })}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Search Results */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Documents ({searchResults.length})
          </h3>
        </div>
        
        {isSearching ? (
          <div className="p-6 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-sm text-gray-500">Searching...</p>
          </div>
        ) : searchResults.length === 0 ? (
          <div className="p-6 text-center">
            <FileText className="mx-auto h-12 w-12 text-gray-400" />
            <p className="mt-2 text-sm text-gray-500">No documents found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {searchResults.map((doc) => (
              <div key={doc.id} className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-5 w-5 text-gray-400" />
                      <div>
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {doc.filename}
                        </p>
                        <p className="text-sm text-gray-500">
                          {doc.document_types.map(type => type.name).join(', ')} • 
                          Uploaded {new Date(doc.upload_date).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      doc.processing_status === 'processed' 
                        ? 'bg-green-100 text-green-800'
                        : doc.processing_status === 'processing'
                        ? 'bg-yellow-100 text-yellow-800'
                        : doc.processing_status === 'failed'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {doc.processing_status}
                    </span>
                    
                    <button
                      onClick={() => onDownload(doc.id)}
                      className="p-2 text-gray-400 hover:text-blue-600"
                      title="Download document"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    
                    <button
                      onClick={() => onReprocess(doc.id)}
                      className="p-2 text-gray-400 hover:text-green-600"
                      title="Reprocess document"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ContractDocumentUpload;
