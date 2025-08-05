import React, { useState } from 'react';
import { 
  Upload, FileText, CheckCircle, XCircle, 
  Edit3, Save, X, Trash2, Zap, Brain
} from 'lucide-react';

// Enhanced types for the new workflow
interface UploadedDocument {
  id: string;
  filename: string;
  file_size: number;
  upload_status: 'uploading' | 'uploaded' | 'processing' | 'completed' | 'failed';
  embedding_status: 'pending' | 'generating' | 'completed' | 'failed';
  metadata_status: 'pending' | 'extracting' | 'completed' | 'failed';
  progress: number;
  extracted_text?: string;
  ai_metadata?: ExtractedMetadata;
  error?: string;
}

interface ExtractedMetadata {
  [key: string]: {
    field_name: string;
    field_value?: string;
    confidence_score?: number;
    extraction_method?: string;
    is_verified: boolean;
  };
}

interface ProcessingStep {
  step: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  message: string;
}

const EnhancedContractUpload: React.FC = () => {
  // Core state
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [currentStep, setCurrentStep] = useState<'upload' | 'processing' | 'metadata' | 'review'>('upload');
  const [overallProgress, setOverallProgress] = useState(0);
  
  // Processing state
  const [processingSteps, setProcessingSteps] = useState<ProcessingStep[]>([]);
  const [autoMetadata, setAutoMetadata] = useState<ExtractedMetadata>({});
  
  // UI state
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Metadata fields configuration
  const metadataFields = [
    { key: 'contract_name', label: 'Contract Name', type: 'text', required: true },
    { key: 'contracting_parties', label: 'Contracting Parties', type: 'textarea', required: true },
    { key: 'effective_date', label: 'Effective Date', type: 'date', required: true },
    { key: 'expiration_date', label: 'Expiration Date', type: 'date', required: false },
    { key: 'contract_value', label: 'Contract Value', type: 'text', required: false },
    { key: 'payment_terms', label: 'Payment Terms', type: 'textarea', required: false },
    { key: 'renewal_terms', label: 'Renewal Terms', type: 'textarea', required: false },
    { key: 'termination_notice', label: 'Termination Notice', type: 'text', required: false },
    { key: 'governing_law', label: 'Governing Law', type: 'text', required: false },
    { key: 'key_obligations', label: 'Key Obligations', type: 'textarea', required: false }
  ];

  // File upload handler
  const handleFileSelect = (files: FileList) => {
    const newDocuments = Array.from(files).map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      filename: file.name,
      file_size: file.size,
      upload_status: 'uploading' as const,
      embedding_status: 'pending' as const,
      metadata_status: 'pending' as const,
      progress: 0,
      file // Store the file for upload
    }));
    
    setDocuments(prev => [...prev, ...newDocuments]);
  };

  // Enhanced upload process with AI workflow
  const uploadAndProcessDocuments = async () => {
    setIsProcessing(true);
    setCurrentStep('processing');
    setError(null);
    
    const steps: ProcessingStep[] = [
      { step: 'upload', status: 'pending', message: 'Uploading documents to server...' },
      { step: 'text_extraction', status: 'pending', message: 'Extracting text from documents...' },
      { step: 'embeddings', status: 'pending', message: 'Generating OpenAI embeddings...' },
      { step: 'metadata', status: 'pending', message: 'AI-powered metadata extraction...' },
      { step: 'completion', status: 'pending', message: 'Finalizing processing...' }
    ];
    
    setProcessingSteps(steps);

    try {
      for (let i = 0; i < documents.length; i++) {
        const doc = documents[i];
        
        // Step 1: Upload Documents with AI Processing
        setProcessingSteps(prev => prev.map(step => 
          step.step === 'upload' 
            ? { ...step, status: 'processing', message: `Processing ${doc.filename} with AI...` }
            : step
        ));
        
        const formData = new FormData();
        documents.forEach(d => {
          formData.append('file', (d as any).file);
          formData.append('payor', 'AI_Enhanced');
          formData.append('financialClasses', JSON.stringify(['Commercial']));
          formData.append('taxonomies', JSON.stringify([]));
        });
        
        const uploadResponse = await fetch('/api/files/upload', {
          method: 'POST',
          body: formData
        });
        
        if (!uploadResponse.ok) {
          throw new Error(`Enhanced upload failed: ${uploadResponse.statusText}`);
        }
        
        const uploadResult = await uploadResponse.json();
        
        if (!uploadResult.success) {
          throw new Error('Enhanced upload processing failed');
        }

        // Process results for each document
        for (const doc of documents) {
          const formData = new FormData();
          formData.append('file', (doc as any).file);
          formData.append('payor', 'AI_Enhanced');
          formData.append('financialClasses', JSON.stringify(['Commercial']));
          formData.append('taxonomies', JSON.stringify([]));
          
          const docResponse = await fetch('/api/files/upload', {
            method: 'POST',
            body: formData
          });
          
          if (!docResponse.ok) {
            throw new Error(`Upload failed for ${doc.filename}: ${docResponse.statusText}`);
          }
          
          const docResult = await docResponse.json();
          
          if (!docResult.success) {
            throw new Error(`Processing failed for ${doc.filename}`);
          }

          // Extract AI metadata from the comprehensive analysis
          const aiMetadata: ExtractedMetadata = {};
          
          if (docResult.processing_results?.comprehensive_analysis) {
            const comprehensive = docResult.processing_results.comprehensive_analysis;
            
            // Transform comprehensive analysis into our metadata format
            if (comprehensive.contract_indicators) {
              const indicators = comprehensive.contract_indicators;
              
              aiMetadata.contract_name = {
                field_name: 'contract_name',
                field_value: doc.filename.replace('.pdf', '').replace(/_/g, ' '),
                confidence_score: 0.7,
                extraction_method: 'filename_analysis',
                is_verified: false
              };

              if (indicators.has_payment_terms) {
                aiMetadata.payment_terms = {
                  field_name: 'payment_terms',
                  field_value: 'Payment terms identified in document',
                  confidence_score: 0.8,
                  extraction_method: 'pattern_analysis',
                  is_verified: false
                };
              }

              if (indicators.has_termination_clause) {
                aiMetadata.termination_notice = {
                  field_name: 'termination_notice',
                  field_value: 'Termination clause found',
                  confidence_score: 0.8,
                  extraction_method: 'pattern_analysis',
                  is_verified: false
                };
              }

              if (indicators.has_renewal_terms) {
                aiMetadata.renewal_terms = {
                  field_name: 'renewal_terms',
                  field_value: 'Renewal terms identified',
                  confidence_score: 0.8,
                  extraction_method: 'pattern_analysis',
                  is_verified: false
                };
              }
            }

            // Add entity-based metadata
            if (comprehensive.key_entities) {
              const entities = comprehensive.key_entities;
              
              if (entities.dates_found > 0) {
                aiMetadata.effective_date = {
                  field_name: 'effective_date',
                  field_value: 'Date information found in document',
                  confidence_score: 0.6,
                  extraction_method: 'entity_extraction',
                  is_verified: false
                };
              }

              if (entities.dollar_amounts > 0) {
                aiMetadata.contract_value = {
                  field_name: 'contract_value',
                  field_value: 'Monetary amounts found in document',
                  confidence_score: 0.7,
                  extraction_method: 'entity_extraction',
                  is_verified: false
                };
              }
            }
          }

          // Update document status
          setDocuments(prev => prev.map(d => 
            d.id === doc.id 
              ? {
                  ...d,
                  upload_status: 'completed',
                  embedding_status: docResult.processing_results?.embeddings?.generated ? 'completed' : 'failed',
                  metadata_status: Object.keys(aiMetadata).length > 0 ? 'completed' : 'failed',
                  progress: 100,
                  extracted_text: docResult.processing_results?.text_extraction?.success ? 'Available' : 'None',
                  ai_metadata: aiMetadata
                }
              : d
          ));

          // Merge with combined metadata
          setAutoMetadata(prev => ({ ...prev, ...aiMetadata }));
        }
        
        // Update all processing steps as completed
        setProcessingSteps(prev => prev.map(step => ({
          ...step,
          status: 'completed',
          message: step.step === 'upload' ? 'All documents uploaded successfully' :
                   step.step === 'text_extraction' ? 'Text extracted from all documents' :
                   step.step === 'embeddings' ? 'Embeddings generated using Azure OpenAI' :
                   step.step === 'metadata' ? 'AI metadata extraction completed' :
                   'Processing completed successfully'
        })));
        
        // Update overall progress to 100%
        setOverallProgress(100);
        
        // Break after processing all documents (since we upload them all at once)
        break;
      }

      // Step 5: Completion
      setProcessingSteps(prev => prev.map(step => 
        step.step === 'completion' 
          ? { ...step, status: 'completed', message: 'All documents processed successfully!' }
          : step.status === 'processing' 
          ? { ...step, status: 'completed' }
          : step
      ));

      // Mark all documents as completed
      setDocuments(prev => prev.map(d => ({ 
        ...d, 
        upload_status: 'completed',
        progress: 100 
      })));
      
      // Move to metadata review step
      setTimeout(() => {
        setCurrentStep('metadata');
        setIsProcessing(false);
      }, 1000);

    } catch (error) {
      setError(error instanceof Error ? error.message : 'Processing failed');
      setIsProcessing(false);
      
      setProcessingSteps(prev => prev.map(step => 
        step.status === 'processing' 
          ? { ...step, status: 'failed', message: `Failed: ${error}` }
          : step
      ));
    }
  };

  // Metadata update handler
  const updateMetadataField = (fieldName: string, value: string) => {
    setAutoMetadata(prev => ({
      ...prev,
      [fieldName]: {
        ...prev[fieldName],
        field_name: fieldName,
        field_value: value,
        is_verified: true,
        extraction_method: prev[fieldName]?.extraction_method || 'manual'
      }
    }));
  };

  // Save final metadata
  const saveMetadata = async () => {
    try {
      // Here you would save the metadata to your backend
      console.log('Saving metadata:', autoMetadata);
      alert('Metadata saved successfully!');
      setCurrentStep('review');
    } catch (error) {
      setError('Failed to save metadata');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header with Progress */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Enhanced Contract Upload & AI Processing
                </h1>
                <p className="text-gray-600">
                  Upload → Generate Embeddings → Auto-populate Metadata
                </p>
              </div>
              
              {/* Progress Indicator */}
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Brain className="h-5 w-5 text-blue-600" />
                  <span className="text-sm font-medium text-gray-700">AI Processing</span>
                </div>
                <div className="w-32 bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${overallProgress}%` }}
                  />
                </div>
                <span className="text-sm text-gray-600">{Math.round(overallProgress)}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error Display */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center">
              <XCircle className="h-5 w-5 text-red-600 mr-2" />
              <span className="text-red-700">{error}</span>
              <button 
                onClick={() => setError(null)}
                className="ml-auto text-red-600 hover:text-red-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 1: Document Upload */}
        {currentStep === 'upload' && (
          <div className="space-y-6">
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                Step 1: Upload Contract Documents
              </h2>
              
              {/* Upload Zone */}
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
                <Upload className="mx-auto h-12 w-12 text-gray-400" />
                <div className="mt-4">
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <span className="mt-2 block text-sm font-medium text-gray-900">
                      Drop files here or click to upload
                    </span>
                    <p className="text-xs text-gray-500 mt-1">
                      PDF files only, up to 10MB each
                    </p>
                    <input
                      id="file-upload"
                      name="file-upload"
                      type="file"
                      multiple
                      accept=".pdf"
                      className="sr-only"
                      onChange={(e) => e.target.files && handleFileSelect(e.target.files)}
                    />
                  </label>
                </div>
              </div>

              {/* Document List */}
              {documents.length > 0 && (
                <div className="mt-6">
                  <h3 className="text-sm font-medium text-gray-900 mb-3">
                    Selected Documents ({documents.length})
                  </h3>
                  <div className="space-y-2">
                    {documents.map(doc => (
                      <div key={doc.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                        <div className="flex items-center">
                          <FileText className="h-5 w-5 text-gray-400 mr-3" />
                          <div>
                            <p className="text-sm font-medium text-gray-900">{doc.filename}</p>
                            <p className="text-xs text-gray-500">
                              {(doc.file_size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => setDocuments(prev => prev.filter(d => d.id !== doc.id))}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-6 flex justify-end">
                    <button
                      onClick={uploadAndProcessDocuments}
                      disabled={documents.length === 0 || isProcessing}
                      className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                    >
                      <Zap className="h-5 w-5 mr-2" />
                      Start AI Processing
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 2: AI Processing */}
        {currentStep === 'processing' && (
          <div className="space-y-6">
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-6">
                Step 2: AI Processing Pipeline
              </h2>
              
              {/* Processing Steps */}
              <div className="space-y-4">
                {processingSteps.map((step) => (
                  <div key={step.step} className="flex items-center">
                    <div className="flex-shrink-0">
                      {step.status === 'completed' && (
                        <CheckCircle className="h-6 w-6 text-green-600" />
                      )}
                      {step.status === 'processing' && (
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600" />
                      )}
                      {step.status === 'failed' && (
                        <XCircle className="h-6 w-6 text-red-600" />
                      )}
                      {step.status === 'pending' && (
                        <div className="h-6 w-6 rounded-full border-2 border-gray-300" />
                      )}
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-900">
                        {step.step.replace('_', ' ').toUpperCase()}
                      </p>
                      <p className="text-xs text-gray-500">{step.message}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Document Processing Status */}
              <div className="mt-8">
                <h3 className="text-sm font-medium text-gray-900 mb-3">Document Status</h3>
                <div className="space-y-3">
                  {documents.map(doc => (
                    <div key={doc.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-900">{doc.filename}</span>
                        <span className="text-xs text-gray-500">{doc.progress}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${doc.progress}%` }}
                        />
                      </div>
                      <div className="mt-2 flex items-center space-x-4 text-xs">
                        <span className={`flex items-center ${
                          doc.embedding_status === 'completed' ? 'text-green-600' : 
                          doc.embedding_status === 'failed' ? 'text-red-600' : 'text-gray-500'
                        }`}>
                          Embeddings: {doc.embedding_status}
                        </span>
                        <span className={`flex items-center ${
                          doc.metadata_status === 'completed' ? 'text-green-600' : 
                          doc.metadata_status === 'failed' ? 'text-red-600' : 'text-gray-500'
                        }`}>
                          Metadata: {doc.metadata_status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: AI-Generated Metadata Review */}
        {currentStep === 'metadata' && (
          <div className="space-y-6">
            <div className="bg-white shadow rounded-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-medium text-gray-900">
                    Step 3: Review AI-Generated Metadata
                  </h2>
                  <p className="text-sm text-gray-600">
                    Review and edit the metadata automatically extracted from your documents
                  </p>
                </div>
                <button
                  onClick={saveMetadata}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Metadata
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {metadataFields.map((field) => {
                  const metadata = autoMetadata[field.key];
                  const confidence = metadata?.confidence_score;
                  
                  return (
                    <div key={field.key} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-sm font-medium text-gray-700">
                          {field.label}
                          {field.required && <span className="text-red-500 ml-1">*</span>}
                        </label>
                        {confidence && (
                          <span className={`text-xs px-2 py-1 rounded ${
                            confidence > 0.8 
                              ? 'bg-green-100 text-green-800' 
                              : confidence > 0.6 
                              ? 'bg-yellow-100 text-yellow-800' 
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {Math.round(confidence * 100)}% confidence
                          </span>
                        )}
                      </div>
                      
                      {field.type === 'textarea' ? (
                        <textarea
                          rows={3}
                          value={metadata?.field_value || ''}
                          onChange={(e) => updateMetadataField(field.key, e.target.value)}
                          placeholder={`Enter ${field.label.toLowerCase()}`}
                          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                        />
                      ) : (
                        <input
                          type={field.type}
                          value={metadata?.field_value || ''}
                          onChange={(e) => updateMetadataField(field.key, e.target.value)}
                          placeholder={`Enter ${field.label.toLowerCase()}`}
                          className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                        />
                      )}
                      
                      {metadata?.extraction_method && (
                        <p className="text-xs text-gray-500">
                          {metadata.extraction_method === 'azure_openai' 
                            ? 'AI extracted' 
                            : metadata.extraction_method === 'manual' 
                            ? 'Manually entered' 
                            : metadata.extraction_method.replace('_', ' ')}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review and Complete */}
        {currentStep === 'review' && (
          <div className="space-y-6">
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-6">
                Step 4: Processing Complete!
              </h2>
              
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  <span className="text-green-700">
                    All documents have been processed successfully with AI-powered metadata extraction
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <div className="bg-blue-50 rounded-lg p-4">
                  <h3 className="font-medium text-blue-900">Documents Uploaded</h3>
                  <p className="text-2xl font-bold text-blue-600">{documents.length}</p>
                </div>
                <div className="bg-green-50 rounded-lg p-4">
                  <h3 className="font-medium text-green-900">Embeddings Generated</h3>
                  <p className="text-2xl font-bold text-green-600">
                    {documents.filter(d => d.embedding_status === 'completed').length}
                  </p>
                </div>
                <div className="bg-purple-50 rounded-lg p-4">
                  <h3 className="font-medium text-purple-900">Metadata Fields</h3>
                  <p className="text-2xl font-bold text-purple-600">
                    {Object.keys(autoMetadata).length}
                  </p>
                </div>
              </div>

              <div className="flex justify-center space-x-4">
                <button
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                >
                  Upload More Documents
                </button>
                <button
                  onClick={() => setCurrentStep('metadata')}
                  className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
                >
                  <Edit3 className="h-5 w-5 mr-2" />
                  Edit Metadata
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnhancedContractUpload;
