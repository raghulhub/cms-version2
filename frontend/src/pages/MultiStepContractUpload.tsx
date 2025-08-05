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
    section?: 'file_info' | 'contract_info';
  };
}

// File Information Fields
interface FileInformation {
  file_size?: string;
  word_count?: number;
  character_count?: number;
  document_quality?: string;
  total_pages?: number;
}

// Contract Information Fields
interface ContractInformation {
  payor?: string;
  has_payment_terms?: boolean;
  has_termination_clause?: boolean;
  contract_type?: string;
  medicare_mentioned?: boolean;
  auto_renewal?: boolean;
  renewal_times?: number;
  payer_type?: string;
  signatory_name?: string;
  signatory_title?: string;
  responsible_party?: string;
  contract_specialist?: string;
  contract_negotiator?: string[];
  po_number?: string;
  reimbursement_type?: string;
  mt_number?: string;
  tin_number?: string;
  contract_number?: string;
  organization?: string;
  sites?: string[];
}

const MultiStepContractUpload: React.FC = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Helper functions for metadata processing
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFieldSection = (fieldName: string): 'file_info' | 'contract_info' => {
    const fileInfoFields = [
      'file_size', 'word_count', 'character_count', 'document_quality', 'total_pages'
    ];
    return fileInfoFields.includes(fieldName) ? 'file_info' : 'contract_info';
  };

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

      // Prepare files for enhanced AI upload
      const formData = new FormData();
      completedDocs.forEach((doc) => {
        if (doc.file) {
          formData.append('files', doc.file);
        }
      });

      console.log('🤖 Processing documents with Azure OpenAI for specific field extraction...');
      
      // Use enhanced AI-powered upload endpoint
      const response = await fetch('http://localhost:8000/api/enhanced/upload-with-ai', {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok) {
        throw new Error(`AI processing failed: ${response.statusText}`);
      }

      const result = await response.json();
      console.log('✅ AI extraction result:', result);
      
      if (!result.success) {
        throw new Error('AI processing failed');
      }

      // Extract comprehensive metadata from AI results
      const combinedMetadata: ExtractedMetadata = {};
      
      // Define the only contract fields to extract from AI (all others will be manual entry)
      const allowedAiContractFields = ['signatory_name', 'signatory_title', 'tin_number'];
      
      // Process each uploaded document's AI results
      result.uploaded_documents?.forEach((docResult: any) => {
        const aiMetadata = docResult.processing_results?.ai_metadata || {};
        const comprehensiveAnalysis = docResult.processing_results?.comprehensive_analysis?.metadata || {};
        
        // Add ONLY the 3 allowed AI-extracted contract fields
        Object.entries(aiMetadata).forEach(([key, value]: [string, any]) => {
          if (allowedAiContractFields.includes(key) && value && value.field_value) {
            combinedMetadata[key] = {
              field_name: key,
              field_value: value.field_value,
              confidence_score: value.confidence_score || 0.8,
              extraction_method: 'azure_openai',
              is_verified: false,
              section: 'contract_info'
            };
          }
        });

        // Add file information from document analysis (auto-extracted)
        const docStructure = comprehensiveAnalysis.document_structure || {};
        const textQuality = comprehensiveAnalysis.text_quality || {};
        
        // File Information Fields (automatically extracted)
        if (docResult.file_size) {
          combinedMetadata['file_size'] = {
            field_name: 'file_size',
            field_value: formatFileSize(docResult.file_size),
            confidence_score: 1.0,
            extraction_method: 'file_analysis',
            is_verified: true,
            section: 'file_info'
          };
        }

        if (docStructure.word_count) {
          combinedMetadata['word_count'] = {
            field_name: 'word_count',
            field_value: docStructure.word_count.toString(),
            confidence_score: 1.0,
            extraction_method: 'text_analysis',
            is_verified: true,
            section: 'file_info'
          };
        }

        if (docStructure.character_count) {
          combinedMetadata['character_count'] = {
            field_name: 'character_count',
            field_value: docStructure.character_count.toString(),
            confidence_score: 1.0,
            extraction_method: 'text_analysis',
            is_verified: true,
            section: 'file_info'
          };
        }

        if (docStructure.total_pages) {
          combinedMetadata['total_pages'] = {
            field_name: 'total_pages',
            field_value: docStructure.total_pages.toString(),
            confidence_score: 1.0,
            extraction_method: 'document_analysis',
            is_verified: true,
            section: 'file_info'
          };
        }

        if (textQuality.quality_score) {
          combinedMetadata['document_quality'] = {
            field_name: 'document_quality',
            field_value: textQuality.quality_score,
            confidence_score: 1.0,
            extraction_method: 'quality_analysis',
            is_verified: true,
            section: 'file_info'
          };
        }
      });

      console.log('📊 Extracted fields:', Object.keys(combinedMetadata).length, '(3 contract fields + file information)');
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

          {/* AI Processing Section */}
          {uploadedDocuments.length > 0 && (
            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <h4 className="font-medium text-blue-900 mb-2">AI-Powered Field Extraction</h4>
              <p className="text-sm text-blue-700 mb-4">
                Extract <strong>File Information</strong> (file size, word count, etc.) and <strong>3 Contract Fields</strong> (Signatory Name, Signatory Title, TIN #) using Azure OpenAI. All other contract fields will be manual entry.
              </p>
              <button
                type="button"
                onClick={processDocumentsForMetadata}
                disabled={isProcessingMetadata || uploadedDocuments.length === 0}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isProcessingMetadata ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Extracting Fields...
                  </>
                ) : (
                  <>
                    🤖 Extract File Info + 3 Fields
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => {
    // Helper function to create default metadata structure for new fields
    const getMetadataValue = (key: string, defaultName: string, section: 'file_info' | 'contract_info') => {
      if (extractedMetadata[key]) {
        return extractedMetadata[key];
      }
      return {
        field_name: defaultName,
        field_value: '',
        confidence_score: 0,
        is_verified: false,
        extraction_method: 'manual',
        section
      };
    };

    // File Information fields
    const fileInfoFields = [
      { key: 'file_size', name: 'File Size', type: 'text' },
      { key: 'word_count', name: 'Word Count', type: 'number' },
      { key: 'character_count', name: 'Character Count', type: 'number' },
      { key: 'document_quality', name: 'Document Quality', type: 'select', options: ['Excellent', 'Good', 'Fair', 'Poor'] },
      { key: 'total_pages', name: 'Total Pages', type: 'number' }
    ];

    // Contract Information fields
    const contractInfoFields = [
      { key: 'payor', name: 'Payor', type: 'text' },
      { key: 'has_payment_terms', name: 'Has Payment Terms', type: 'select', options: ['Yes', 'No', 'Unknown'] },
      { key: 'has_termination_clause', name: 'Has Termination Clause', type: 'select', options: ['Yes', 'No', 'Unknown'] },
      { key: 'contract_type', name: 'Contract Type', type: 'text' },
      { key: 'medicare_mentioned', name: 'Medicare Mentioned', type: 'select', options: ['Yes', 'No', 'Unknown'] },
      { key: 'auto_renewal', name: 'Auto Renewal', type: 'select', options: ['Yes', 'No', 'Unknown'] },
      { key: 'renewal_times', name: 'Renewal Times', type: 'number' },
      { key: 'payer_type', name: 'Payer Type', type: 'text' },
      { key: 'signatory_name', name: 'Signatory Name', type: 'text' },
      { key: 'signatory_title', name: 'Signatory Title', type: 'text' },
      { key: 'responsible_party', name: 'Responsible Party', type: 'text' },
      { key: 'contract_specialist', name: 'Contract Specialist', type: 'text' },
      { key: 'contract_negotiator', name: 'Contract Negotiator(s)', type: 'textarea' },
      { key: 'po_number', name: 'PO Number', type: 'text' },
      { key: 'reimbursement_type', name: 'Reimbursement Type', type: 'text' },
      { key: 'mt_number', name: 'MT #', type: 'text' },
      { key: 'tin_number', name: 'TIN #', type: 'text' },
      { key: 'contract_number', name: 'Contract Number', type: 'text' },
      { key: 'organization', name: 'Organization', type: 'text' },
      { key: 'sites', name: 'Sites', type: 'textarea' }
    ];

    const renderField = (field: any, section: 'file_info' | 'contract_info') => {
      const metadata = getMetadataValue(field.key, field.name, section);
      
      return (
        <div key={field.key} className="border rounded-lg p-3">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {field.name}
          </label>
          
          {field.type === 'select' ? (
            <select
              value={metadata.field_value || ''}
              onChange={(e) => {
                setExtractedMetadata(prev => ({
                  ...prev,
                  [field.key]: {
                    ...metadata,
                    field_value: e.target.value,
                    is_verified: true
                  }
                }));
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select...</option>
              {field.options?.map((option: string) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          ) : field.type === 'textarea' ? (
            <textarea
              value={metadata.field_value || ''}
              onChange={(e) => {
                setExtractedMetadata(prev => ({
                  ...prev,
                  [field.key]: {
                    ...metadata,
                    field_value: e.target.value,
                    is_verified: true
                  }
                }));
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              rows={2}
              placeholder={field.key === 'contract_negotiator' ? 'Enter multiple negotiators, separated by commas' : 
                          field.key === 'sites' ? 'Enter multiple sites, separated by commas' : ''}
            />
          ) : (
            <input
              type={field.type}
              value={metadata.field_value || ''}
              onChange={(e) => {
                setExtractedMetadata(prev => ({
                  ...prev,
                  [field.key]: {
                    ...metadata,
                    field_value: e.target.value,
                    is_verified: true
                  }
                }));
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          )}
          
          {metadata.confidence_score && metadata.confidence_score > 0 ? (
            <div className="mt-1 flex items-center justify-between text-xs">
              <span className="text-gray-500">
                Confidence: {Math.round(metadata.confidence_score * 100)}%
              </span>
              {metadata.is_verified && (
                <span className="text-green-600 flex items-center">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Verified
                </span>
              )}
            </div>
          ) : (
            <div className="mt-1 text-xs text-gray-400">
              Manual entry
            </div>
          )}
        </div>
      );
    };

    return (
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
            <div className="space-y-8">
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

              {/* File Information Section */}
              <div className="bg-white border rounded-lg p-6">
                <h4 className="text-lg font-semibold mb-4 flex items-center text-gray-800">
                  <FileText className="w-5 h-5 mr-2 text-blue-600" />
                  File Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {fileInfoFields.map(field => renderField(field, 'file_info'))}
                </div>
              </div>

              {/* Contract Information Section */}
              <div className="bg-white border rounded-lg p-6">
                <h4 className="text-lg font-semibold mb-4 flex items-center text-gray-800">
                  <User className="w-5 h-5 mr-2 text-green-600" />
                  Contract Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {contractInfoFields.map(field => renderField(field, 'contract_info'))}
                </div>
              </div>

              {/* Legacy Extracted Metadata (for backward compatibility) */}
              {Object.keys(extractedMetadata).some(key => 
                !fileInfoFields.some(f => f.key === key) && 
                !contractInfoFields.some(f => f.key === key)
              ) && (
                <div className="bg-gray-50 border rounded-lg p-6">
                  <h4 className="text-lg font-semibold mb-4 text-gray-800">Additional Extracted Fields</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Object.entries(extractedMetadata)
                      .filter(([key]) => 
                        !fileInfoFields.some(f => f.key === key) && 
                        !contractInfoFields.some(f => f.key === key)
                      )
                      .map(([key, metadata]) => (
                        <div key={key} className="border rounded-lg p-3 bg-white">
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
                </div>
              )}

              {/* Empty State */}
              {Object.keys(extractedMetadata).length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <AlertCircle className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <p>No metadata extracted. Please ensure documents are properly uploaded.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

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
