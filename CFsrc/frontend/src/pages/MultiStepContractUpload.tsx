import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, ArrowRight, CheckCircle, Upload, FileText, 
  AlertCircle, User, Plus, X
} from 'lucide-react';

// Types
interface ContractInfo {
  payor_id: string;
  payor_name: string;
  description: string;
  contractType: string;
}

interface PayorOption {
  _id: string;
  name: string;
  code: string;
  description?: string;
  status: string;
}

interface ApiContractType {
  id: string
  code: string
  name: string
  description?: string
  status: string
}

interface DocumentType {
  id: string;
  code: string;
  name: string;
  description?: string;
  required_metadata_fields: string[];
}

interface UploadedDocument {
  id: string;
  file: File | null;
  documentType: string;
  documentTypeName?: string;
  status: 'pending' | 'uploading' | 'processing' | 'completed' | 'failed';
  progress: number;
  error?: string;
}

interface DocumentSlot {
  id: string;
  file: File | null;
  documentType: string;
  isUploaded: boolean;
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

const MultiStepContractUpload: React.FC = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Contract Information
  const [contractInfo, setContractInfo] = useState<ContractInfo>({
    payor_id: '',
    payor_name: '',
    description: '',
    contractType: 'Professional'
  });

  // Step 2: Document Upload
  const [documentTypes, setDocumentTypes] = useState<DocumentType[]>([]);
  const [payorOptions, setPayorOptions] = useState<PayorOption[]>([]);
  const [contractTypes, setContractTypes] = useState<ApiContractType[]>([]);
  const [contractTypesLoading, setContractTypesLoading] = useState(true);
  const [documentSlots, setDocumentSlots] = useState<DocumentSlot[]>([
    { id: '1', file: null, documentType: '', isUploaded: false }
  ]);
  const [uploadedDocuments, setUploadedDocuments] = useState<UploadedDocument[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  // Step 3: Metadata Review
  const [extractedMetadata, setExtractedMetadata] = useState<ExtractedMetadata>({});
  const [isProcessingMetadata, setIsProcessingMetadata] = useState(false);

  // Load document types and payors on component mount
  useEffect(() => {
    fetchDocumentTypes();
    fetchPayors();
    fetchContractTypes();
  }, []);

  const fetchContractTypes = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/master-data/contract-types');
      if (response.ok) {
        const data = await response.json();
        console.log('Fetched contract types:', data.length, 'types');
        setContractTypes(data);
        
        // Set default contract type to first available type if none selected
        if (data.length > 0 && contractInfo.contractType === 'Professional') {
          setContractInfo(prev => ({ 
            ...prev, 
            contractType: data[0].code || data[0].name
          }));
        }
      }
    } catch (error) {
      console.error('Failed to fetch contract types:', error);
      // Keep the fallback static options if API fails
    } finally {
      setContractTypesLoading(false);
    }
  };

  const fetchDocumentTypes = async () => {
    try {
      const response = await fetch('/api/v1/documents/types');
      if (response.ok) {
        const types = await response.json();
        setDocumentTypes(types);
      }
    } catch (error) {
      console.error('Failed to fetch document types:', error);
    }
  };

  const fetchPayors = async () => {
    try {
      const response = await fetch('/api/payors/');
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.payors) {
          setPayorOptions(data.payors);
        }
      }
    } catch (error) {
      console.error('Failed to fetch payors:', error);
    }
  };

  const steps = [
    { number: 1, title: 'Contract Details', description: 'Basic contract information' },
    { number: 2, title: 'Upload Documents', description: 'Upload contract documents' },
    { number: 3, title: 'Review & Submit', description: 'Validate extracted data' }
  ];

  const handleStepChange = (step: number) => {
    if (step < currentStep || canProceedToStep(step)) {
      setCurrentStep(step);
    }
  };

  const canProceedToStep = (step: number): boolean => {
    switch (step) {
      case 2:
        return contractInfo.payor_id.trim() !== '' && contractInfo.description.trim() !== '';
      case 3:
        return uploadedDocuments.length > 0 && uploadedDocuments.every(doc => doc.status === 'completed');
      default:
        return true;
    }
  };

  const handleNext = () => {
    if (currentStep < 3 && canProceedToStep(currentStep + 1)) {
      if (currentStep === 2) {
        // Before moving to step 3, process all documents to extract metadata
        processDocumentsForMetadata();
      }
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Document slot management functions
  const addDocumentSlot = () => {
    const newId = (documentSlots.length + 1).toString();
    setDocumentSlots([...documentSlots, { 
      id: newId, 
      file: null, 
      documentType: '', 
      isUploaded: false 
    }]);
  };

  const removeDocumentSlot = (id: string) => {
    if (documentSlots.length > 1) {
      setDocumentSlots(documentSlots.filter(slot => slot.id !== id));
      // Also remove from uploaded documents if it exists
      setUploadedDocuments(uploadedDocuments.filter(doc => doc.id !== id));
    }
  };

  const updateDocumentSlot = (id: string, file: File | null, documentType: string) => {
    setDocumentSlots(documentSlots.map(slot => 
      slot.id === id 
        ? { ...slot, file, documentType, isUploaded: !!file }
        : slot
    ));

    if (file && documentType) {
      // Update uploaded documents
      const newDoc: UploadedDocument = {
        id,
        file,
        documentType,
        status: 'completed',
        progress: 100
      };

      setUploadedDocuments(prev => {
        const existing = prev.findIndex(doc => doc.id === id);
        if (existing >= 0) {
          const updated = [...prev];
          updated[existing] = newDoc;
          return updated;
        } else {
          return [...prev, newDoc];
        }
      });
    }
  };

  const processDocumentsForMetadata = async () => {
    setIsProcessingMetadata(true);
    setError(null);

    try {
      // Get all completed documents
      const completedDocs = uploadedDocuments.filter(doc => doc.status === 'completed');
      
      if (completedDocs.length === 0) {
        throw new Error('No completed documents to process');
      }

      // Process each document for metadata extraction
      const metadataPromises = completedDocs.map(async (doc) => {
        if (!doc.file) {
          throw new Error('Document file is missing');
        }
        
        const formData = new FormData();
        formData.append('file', doc.file);
        formData.append('payor', contractInfo.payor_name);
        formData.append('financialClasses', '[]');
        formData.append('taxonomies', '[]');
        
        const response = await fetch('/api/files/upload', {
          method: 'POST',
          body: formData
        });
        
        if (response.ok) {
          return await response.json();
        }
        throw new Error(`Failed to extract metadata from ${doc.file.name}`);
      });

      const results = await Promise.all(metadataPromises);
      
      // Combine all metadata results
      const combinedMetadata: ExtractedMetadata = {};
      results.forEach(result => {
        if (result.extracted_metadata) {
          Object.assign(combinedMetadata, result.extracted_metadata);
        }
      });

      setExtractedMetadata(combinedMetadata);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to process metadata');
    } finally {
      setIsProcessingMetadata(false);
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);

    try {
      // Create contract with all information
      const contractData = {
        payor_id: contractInfo.payor_id,
        payor_name: contractInfo.payor_name,
        description: contractInfo.description,
        contractType: contractInfo.contractType,
        documents: uploadedDocuments.map(doc => ({
          filename: doc.file?.name || 'unknown',
          document_type: doc.documentType,
          size: doc.file?.size || 0
        })),
        extracted_metadata: extractedMetadata
      };

      const response = await fetch('/api/contracts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(contractData)
      });

      if (response.ok) {
        const result = await response.json();
        // Navigate to contract details or success page
        navigate(`/contracts/${result.contract_id}`);
      } else {
        throw new Error('Failed to create contract');
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to submit contract');
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="mb-8">
      <div className="flex items-center justify-between">
        {steps.map((step, index) => (
          <div key={step.number} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  step.number <= currentStep
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-300 text-gray-600'
                }`}
                onClick={() => handleStepChange(step.number)}
              >
                {step.number < currentStep ? (
                  <CheckCircle className="w-6 h-6" />
                ) : (
                  step.number
                )}
              </div>
              <div className="mt-2 text-center">
                <div className="text-sm font-medium">{step.title}</div>
                <div className="text-xs text-gray-500">{step.description}</div>
              </div>
            </div>
            {index < steps.length - 1 && (
              <div className={`flex-1 h-1 mx-4 rounded ${
                step.number < currentStep ? 'bg-blue-600' : 'bg-gray-300'
              }`} />
            )}
          </div>
        ))}
      </div>
    </div>
  );

  const renderStep1 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4 flex items-center">
          <User className="w-5 h-5 mr-2" />
          Contract Information
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Payor Name *
            </label>
            <select
              value={contractInfo.payor_id}
              onChange={(e) => {
                const selectedPayor = payorOptions.find(p => p._id === e.target.value);
                setContractInfo({ 
                  ...contractInfo, 
                  payor_id: e.target.value,
                  payor_name: selectedPayor?.name || ''
                });
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Select a payor</option>
              {payorOptions.map((payor) => (
                <option key={payor._id} value={payor._id}>
                  {payor.name} ({payor.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Contract Type
            </label>
            <select
              value={contractInfo.contractType}
              onChange={(e) => setContractInfo({ ...contractInfo, contractType: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={contractTypesLoading}
            >
              {contractTypesLoading ? (
                <option value="">Loading contract types...</option>
              ) : contractTypes.length > 0 ? (
                contractTypes.map(contractType => (
                  <option key={contractType.id} value={contractType.code || contractType.name}>
                    {contractType.name}
                  </option>
                ))
              ) : (
                // Fallback to static contract types if API fails
                <>
                  <option value="Professional">Professional</option>
                  <option value="Facility">Facility</option>
                  <option value="Capitation">Capitation</option>
                  <option value="Shared Risk">Shared Risk</option>
                </>
              )}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description *
            </label>
            <textarea
              value={contractInfo.description}
              onChange={(e) => setContractInfo({ ...contractInfo, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={3}
              placeholder="Brief description of the contract"
              required
            />
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4 flex items-center">
          <Upload className="w-5 h-5 mr-2" />
          Upload Contract Documents
        </h3>
        
        {/* Flexible Document Upload Area */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-md font-medium">Documents to Upload</h4>
            <button
              type="button"
              onClick={addDocumentSlot}
              className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <Plus className="w-4 h-4 mr-1" />
              Add Document
            </button>
          </div>

          {/* Document Slots */}
          <div className="space-y-4">
            {documentSlots.map((slot, index) => (
              <div key={slot.id} className="border rounded-lg p-4 bg-gray-50">
                <div className="flex items-start justify-between mb-3">
                  <h5 className="text-sm font-medium text-gray-900">Document {index + 1}</h5>
                  {documentSlots.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeDocumentSlot(slot.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Document Type Selection */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Document Type *
                    </label>
                    <select
                      value={slot.documentType}
                      onChange={(e) => updateDocumentSlot(slot.id, slot.file, e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    >
                      <option value="">Select document type</option>
                      {documentTypes.map((type) => (
                        <option key={type.id} value={type.id}>
                          {type.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* File Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Upload File *
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        updateDocumentSlot(slot.id, file, slot.documentType);
                      }}
                      className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                  </div>
                </div>

                {/* File Info */}
                {slot.file && (
                  <div className="mt-3 flex items-center text-sm text-gray-600">
                    <FileText className="w-4 h-4 mr-2" />
                    <span>{slot.file.name}</span>
                    <span className="ml-2 text-gray-400">
                      ({(slot.file.size / 1024 / 1024).toFixed(2)} MB)
                    </span>
                    {slot.isUploaded && (
                      <CheckCircle className="w-4 h-4 ml-2 text-green-600" />
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4 flex items-center">
          <FileText className="w-5 h-5 mr-2" />
          Review Extracted Information
        </h3>
        
        {isProcessingMetadata ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Processing documents and extracting metadata...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Contract Summary */}
            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-3">Contract Summary</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-blue-700 font-medium">Payor:</span> {contractInfo.payor_name}
                </div>
                <div>
                  <span className="text-blue-700 font-medium">Type:</span> {contractInfo.contractType}
                </div>
                <div className="md:col-span-2">
                  <span className="text-blue-700 font-medium">Description:</span> {contractInfo.description}
                </div>
              </div>
            </div>

            {/* Extracted Metadata */}
            <div>
              <h4 className="font-medium mb-3">Extracted Metadata</h4>
              {Object.keys(extractedMetadata).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(extractedMetadata).map(([key, metadata]) => (
                    <div key={key} className="border rounded-lg p-3">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {metadata.field_name}
                      </label>
                      <input
                        type="text"
                        value={metadata.field_value || ''}
                        onChange={(e) => {
                          setExtractedMetadata(prev => ({
                            ...prev,
                            [key]: {
                              ...metadata,
                              field_value: e.target.value,
                              is_verified: true
                            }
                          }));
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      {metadata.confidence_score && (
                        <div className="mt-1 text-xs text-gray-500">
                          Confidence: {Math.round(metadata.confidence_score * 100)}%
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <AlertCircle className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <p>No metadata extracted. Please ensure documents are properly uploaded.</p>
                </div>
              )}
            </div>

            {/* Document Summary */}
            <div>
              <h4 className="font-medium mb-3">Uploaded Documents</h4>
              <div className="space-y-2">
                {uploadedDocuments.filter(doc => doc.status === 'completed').map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between border rounded-lg p-3">
                    <div className="flex items-center">
                      <FileText className="w-4 h-4 text-blue-600 mr-2" />
                      <span className="text-sm">{doc.file?.name || 'No file'}</span>
                    </div>
                    <div className="text-xs text-gray-500">
                      {documentTypes.find(t => t.id === doc.documentType)?.name || doc.documentType}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <button
                onClick={() => navigate('/contracts')}
                className="flex items-center text-gray-600 hover:text-gray-900 mr-4"
              >
                <ArrowLeft className="w-5 h-5 mr-1" />
                Back to Contracts
              </button>
              <h1 className="text-2xl font-bold text-gray-900">New Contract Upload</h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {renderStepIndicator()}

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-md p-4">
            <div className="flex">
              <AlertCircle className="w-5 h-5 text-red-400 mr-2" />
              <div className="text-sm text-red-700">{error}</div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-lg shadow p-6">
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8 pt-6 border-t">
            <button
              onClick={handlePrevious}
              disabled={currentStep === 1}
              className="flex items-center px-4 py-2 text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Previous
            </button>

            {currentStep < 3 ? (
              <button
                onClick={handleNext}
                disabled={!canProceedToStep(currentStep + 1) || isUploading}
                className="flex items-center px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
                <ArrowRight className="w-4 h-4 ml-2" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading || isProcessingMetadata}
                className="flex items-center px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Submitting...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Submit Contract
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MultiStepContractUpload;
