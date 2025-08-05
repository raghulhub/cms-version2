import React, { useState, useRef, useMemo, useEffect } from 'react'
import Header from '../components/Header'
import { ContractTypeMapper } from '../types/contractTypeMapper'
import { 
  Upload, FileText, CheckCircle, AlertCircle, X, Loader2, ChevronDown, 
  ArrowLeft, ChevronRight, Building2, CreditCard, Calendar, Users, Search
} from 'lucide-react'
import usePayors from '../hooks/usePayors'
import useHospitals from '../hooks/useHospitals'
import useFinancialClasses from '../hooks/useFinancialClasses'
import { ContractStatus, ContractType, DocumentType } from '../types/healthcare-contract'

interface ApiContractType {
  id: string
  name: string
  description?: string
}

// Define workflow steps
enum UploadStep {
  CONTRACT_INFO = 'contract_info',
  DOCUMENT_UPLOAD = 'document_upload'
}

interface ContractInfo {
  name: string
  description: string
  payor_id: string
  hospital_ids: string[]
  financial_class_ids: string[]
  start_date: string
  end_date: string
  is_evergreen: boolean
  contract_type: ContractType
  status: ContractStatus
  contract_number: string
  termination_notice_days: number
  auto_renewal: boolean
  renewal_terms: string
  tags: string[]
  // Providence contact information
  providence_contact_name: string
  providence_contact_title: string
  providence_contact_department: string
  providence_contact_email: string
  providence_contact_phone: string
  providence_signer_name: string
  providence_signer_title: string
  providence_sign_date: string
}

interface DocumentUpload {
  file: File
  document_type: DocumentType
  description: string
  version: number
}

interface UploadResult {
  success: boolean
  contract_id: string
  filename: string
  textExtracted: boolean
  embeddingsGenerated: boolean
  searchable: boolean
  wordCount: number
  characterCount: number
  error?: string
}

export default function UploadPage() {
  const { payors, loading: payorsLoading, error: payorsError } = usePayors()
  const { hospitals, loading: hospitalsLoading, error: hospitalsError } = useHospitals()
  const { financialClasses, loading: financialClassesLoading, error: financialClassesError } = useFinancialClasses()
  
  // Contract types from master data API
  const [contractTypes, setContractTypes] = useState<ApiContractType[]>([])
  const [contractTypesLoading, setContractTypesLoading] = useState(true)
  
  // Current workflow step
  const [currentStep, setCurrentStep] = useState<UploadStep>(UploadStep.CONTRACT_INFO)
  
  // Contract information form data
  const [contractInfo, setContractInfo] = useState<ContractInfo>({
    name: '',
    description: '',
    payor_id: '',
    hospital_ids: [],
    financial_class_ids: [],
    start_date: '',
    end_date: '',
    is_evergreen: false,
    contract_type: 'COMM_OUTPATIENT' as ContractType, // Use master data code
    status: ContractStatus.DRAFT,
    contract_number: '',
    termination_notice_days: 30,
    auto_renewal: false,
    renewal_terms: '',
    tags: [''],
    // Providence contact information
    providence_contact_name: '',
    providence_contact_title: '',
    providence_contact_department: '',
    providence_contact_email: '',
    providence_contact_phone: '',
    providence_signer_name: '',
    providence_signer_title: '',
    providence_sign_date: ''
  })

  // Document uploads
  const [documents, setDocuments] = useState<DocumentUpload[]>([])
  const [uploadResults, setUploadResults] = useState<UploadResult[]>([])
  const [currentlyUploading, setCurrentlyUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hospitalSearchTerm, setHospitalSearchTerm] = useState('')
  const [financialClassSearchTerm, setFinancialClassSearchTerm] = useState('')
  const [isSavingDraft, setIsSavingDraft] = useState(false)
  const [draftSaved, setDraftSaved] = useState(false)
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Filter hospitals based on search term
  const filteredHospitals = useMemo(() => {
    if (!hospitalSearchTerm.trim()) {
      return hospitals;
    }
    
    const searchLower = hospitalSearchTerm.toLowerCase().trim();
    const filtered = hospitals.filter(hospital => {
      const nameMatch = hospital.name.toLowerCase().includes(searchLower);
      const cityMatch = hospital.address.city.toLowerCase().includes(searchLower);
      const stateMatch = hospital.address.state.toLowerCase().includes(searchLower);
      const systemMatch = hospital.system_name && hospital.system_name.toLowerCase().includes(searchLower);
      
      return nameMatch || cityMatch || stateMatch || systemMatch;
    });
    
    return filtered;
  }, [hospitals, hospitalSearchTerm])

  // Filter financial classes based on search term
  const filteredFinancialClasses = useMemo(() => {
    if (!financialClassSearchTerm.trim()) {
      return financialClasses.filter(fc => fc.status === 'active');
    }
    
    const searchLower = financialClassSearchTerm.toLowerCase().trim();
    const filtered = financialClasses.filter(fc => {
      if (fc.status !== 'active') return false;
      
      const nameMatch = fc.name.toLowerCase().includes(searchLower);
      const codeMatch = fc.code.toLowerCase().includes(searchLower);
      const categoryMatch = fc.category.toLowerCase().includes(searchLower);
      const descriptionMatch = fc.description && fc.description.toLowerCase().includes(searchLower);
      
      return nameMatch || codeMatch || categoryMatch || descriptionMatch;
    });
    
    return filtered;
  }, [financialClasses, financialClassSearchTerm])

  // Fetch contract types from master data API
  useEffect(() => {
    const fetchContractTypes = async () => {
      try {
        // Try the backend API directly first
        const response = await fetch('http://localhost:8000/api/master-data/contract-types')
        if (!response.ok) {
          throw new Error('Failed to fetch contract types')
        }
        const data = await response.json()
        console.log('Fetched contract types:', data.length, 'types')
        setContractTypes(data)
        
        // Set default contract type to first available type if none selected
        if (data.length > 0 && contractInfo.contract_type === ('COMM_OUTPATIENT' as ContractType)) {
          setContractInfo(prev => ({ 
            ...prev, 
            contract_type: data[0].id as ContractType 
          }))
        }
      } catch (error) {
        console.error('Error fetching contract types:', error)
        // Fallback to static contract types if API fails
        setContractTypes([])
      } finally {
        setContractTypesLoading(false)
      }
    }

    fetchContractTypes()
  }, [])

  // Helper function to get contract type display name
  const getContractTypeDisplayName = (contractTypeId: string) => {
    const dynamicType = contractTypes.find(ct => ct.id === contractTypeId)
    if (dynamicType) {
      return dynamicType.name
    }
    // Fallback to static mapper
    return ContractTypeMapper.getDisplayName(contractTypeId as ContractType)
  }

  // Helper functions for managing form arrays
  const addToArray = (field: keyof ContractInfo, value: string = '') => {
    setContractInfo(prev => ({
      ...prev,
      [field]: [...(prev[field] as string[]), value]
    }))
  }

  // Save as draft function
  const saveDraft = async () => {
    try {
      setIsSavingDraft(true)
      setError(null)
      
      // Create draft contract data
      const draftData = {
        ...contractInfo,
        status: 'DRAFT' as ContractStatus,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      // Save to localStorage for now (in production, this would be an API call)
      const draftKey = `draft_contract_${Date.now()}`
      localStorage.setItem(draftKey, JSON.stringify(draftData))
      
      // Show success message
      setDraftSaved(true)
      setTimeout(() => setDraftSaved(false), 3000)
      
      console.log('Draft saved:', draftData)
      
    } catch (err) {
      console.error('Error saving draft:', err)
      setError('Failed to save draft. Please try again.')
    } finally {
      setIsSavingDraft(false)
    }
  }

  const removeFromArray = (field: keyof ContractInfo, index: number) => {
    setContractInfo(prev => ({
      ...prev,
      [field]: (prev[field] as string[]).filter((_, i) => i !== index)
    }))
  }

  const updateArrayItem = (field: keyof ContractInfo, index: number, value: string) => {
    setContractInfo(prev => ({
      ...prev,
      [field]: (prev[field] as string[]).map((item, i) => i === index ? value : item)
    }))
  }

  // Handle document file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    files.forEach(file => {
      const newDoc: DocumentUpload = {
        file,
        document_type: DocumentType.BASE_AGREEMENT,
        description: '',
        version: 1
      }
      setDocuments(prev => [...prev, newDoc])
    })
  }

  const removeDocument = (index: number) => {
    setDocuments(prev => prev.filter((_, i) => i !== index))
  }

  const updateDocument = (index: number, field: keyof DocumentUpload, value: any) => {
    setDocuments(prev => prev.map((doc, i) => 
      i === index ? { ...doc, [field]: value } : doc
    ))
  }

  // Validate contract information step
  const validateContractInfo = (): boolean => {
    if (!contractInfo.name.trim()) {
      setError('Contract name is required')
      return false
    }
    if (!contractInfo.payor_id) {
      setError('Please select a payor')
      return false
    }
    if (!contractInfo.start_date) {
      setError('Contract start date is required')
      return false
    }
    if (!contractInfo.is_evergreen && !contractInfo.end_date) {
      setError('End date is required for non-evergreen contracts')
      return false
    }
    return true
  }

  // Submit contract information and proceed to document upload
  const submitContractInfo = async () => {
    if (!validateContractInfo()) return

    setError(null)
    setCurrentStep(UploadStep.DOCUMENT_UPLOAD)
  }

  // Upload documents and create contract
  const uploadDocuments = async () => {
    if (documents.length === 0) {
      setError('Please add at least one document')
      return
    }

    setCurrentlyUploading(true)
    setError(null)

    try {
      // First create the contract with metadata
      const contractPayload = {
        ...contractInfo,
        hospital_ids: contractInfo.hospital_ids,
        financial_class_ids: contractInfo.financial_class_ids,
        tags: contractInfo.tags.filter(t => t.trim())
      }

      const contractResponse = await fetch('/api/contracts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(contractPayload)
      })

      if (!contractResponse.ok) {
        throw new Error(`Failed to create contract: ${contractResponse.statusText}`)
      }

      const contract = await contractResponse.json()
      const contractId = contract.id

      // Upload each document
      const results: UploadResult[] = []
      
      for (const doc of documents) {
        const formData = new FormData()
        formData.append('file', doc.file)
        formData.append('contract_id', contractId)
        formData.append('document_type', doc.document_type)
        formData.append('description', doc.description || '')
        formData.append('version', doc.version.toString())

        const uploadResponse = await fetch('/api/files/upload', {
          method: 'POST',
          body: formData
        })

        if (!uploadResponse.ok) {
          throw new Error(`Upload failed for ${doc.file.name}: ${uploadResponse.statusText}`)
        }

        const result = await uploadResponse.json()
        
        // Handle enhanced response format from comprehensive upload processing
        const processingResults = result.processing_results || {}
        const contractInfo = result.contract_info || {}
        
        results.push({
          success: result.success || true,
          contract_id: contractId,
          filename: contractInfo.fileName || result.fileName || doc.file.name,
          textExtracted: processingResults.text_extraction?.success || false,
          embeddingsGenerated: processingResults.embeddings?.generated || false,
          searchable: processingResults.searchable || false,
          wordCount: processingResults.text_extraction?.word_count || 0,
          characterCount: processingResults.text_extraction?.character_count || 0
        })
        
        // Log comprehensive processing results for debugging
        if (processingResults.comprehensive_analysis) {
          console.log('📊 Comprehensive analysis completed for', doc.file.name, {
            documentStructure: processingResults.comprehensive_analysis.document_structure,
            contentAnalysis: processingResults.comprehensive_analysis.content_analysis,
            contractIndicators: processingResults.comprehensive_analysis.contract_indicators,
            qualityScore: processingResults.quality_score
          })
        }
      }

      setUploadResults(results)
      setCurrentlyUploading(false)
      
    } catch (error) {
      setCurrentlyUploading(false)
      setError(error instanceof Error ? error.message : 'Upload failed')
    }
  }

  const resetForm = () => {
    setCurrentStep(UploadStep.CONTRACT_INFO)
    setContractInfo({
      name: '',
      description: '',
      payor_id: '',
      hospital_ids: [],
      financial_class_ids: [],
      start_date: '',
      end_date: '',
      is_evergreen: false,
      contract_type: 'COMM_OUTPATIENT' as ContractType, // Use master data code
      status: ContractStatus.DRAFT,
      contract_number: '',
      termination_notice_days: 30,
      auto_renewal: false,
      renewal_terms: '',
      tags: [''],
      // Providence contact information
      providence_contact_name: '',
      providence_contact_title: '',
      providence_contact_department: '',
      providence_contact_email: '',
      providence_contact_phone: '',
      providence_signer_name: '',
      providence_signer_title: '',
      providence_sign_date: ''
    })
    setDocuments([])
    setUploadResults([])
    setError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-8">
            <div className={`flex items-center space-x-2 ${
              currentStep === UploadStep.CONTRACT_INFO ? 'text-blue-600' : 'text-gray-400'
            }`}>
              <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center ${
                currentStep === UploadStep.CONTRACT_INFO 
                  ? 'border-blue-600 bg-blue-600 text-white' 
                  : 'border-gray-300 text-gray-400'
              }`}>
                1
              </div>
              <span className="font-medium">Contract Information</span>
            </div>
            
            <div className="w-12 h-0.5 bg-gray-300"></div>
            
            <div className={`flex items-center space-x-2 ${
              currentStep === UploadStep.DOCUMENT_UPLOAD ? 'text-blue-600' : 'text-gray-400'
            }`}>
              <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center ${
                currentStep === UploadStep.DOCUMENT_UPLOAD 
                  ? 'border-blue-600 bg-blue-600 text-white' 
                  : 'border-gray-300 text-gray-400'
              }`}>
                2
              </div>
              <span className="font-medium">Document Upload</span>
            </div>
          </div>
        </div>

        {/* Step 1: Contract Information */}
        {currentStep === UploadStep.CONTRACT_INFO && (
          <div className="space-y-8">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-4">Contract Management</h1>
              <p className="text-sm text-gray-600">Create and manage contract information with hospital selection, terms, and metadata</p>
            </div>

            {/* Section 1: Basic Information */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <FileText className="h-5 w-5 text-blue-600" />
                </div>
                <h2 className="text-xl font-semibold text-gray-900">Basic Information</h2>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contract Name *
                  </label>
                  <input
                    type="text"
                    value={contractInfo.name}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    placeholder="e.g., Blue Cross Blue Shield - General Hospital Contract 2024"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contract Type
                  </label>
                  <select
                    value={contractInfo.contract_type}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, contract_type: e.target.value as ContractType }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    disabled={contractTypesLoading}
                  >
                    {contractTypesLoading ? (
                      <option value="">Loading contract types...</option>
                    ) : contractTypes.length > 0 ? (
                      contractTypes.map(contractType => (
                        <option key={contractType.id} value={contractType.id}>
                          {contractType.name}
                        </option>
                      ))
                    ) : (
                      // Fallback to static contract types if API fails
                      ContractTypeMapper.getSelectOptions().map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={contractInfo.description}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    rows={3}
                    placeholder="Brief description of the contract scope and coverage"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contract Number
                  </label>
                  <input
                    type="text"
                    value={contractInfo.contract_number}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, contract_number: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Official contract number from payor"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contract Status
                  </label>
                  <select
                    value={contractInfo.status}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, status: e.target.value as ContractStatus }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                  >
                    {Object.values(ContractStatus).map(status => (
                      <option key={status} value={status}>
                        {status.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Payor Organization */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-green-100 p-2 rounded-lg">
                  <CreditCard className="h-5 w-5 text-green-600" />
                </div>
                <h2 className="text-xl font-semibold text-gray-900">Payor Organization</h2>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payor Organization *
                </label>
                {payorsError && (
                  <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
                    Failed to load payors: {payorsError}
                  </div>
                )}
                <div className="relative">
                  <select
                    value={contractInfo.payor_id}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, payor_id: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
                    required
                    disabled={payorsLoading}
                  >
                    <option value="">
                      {payorsLoading ? "Loading payors..." : "Select a payor"}
                    </option>
                    {payors.map((payor) => (
                      <option key={payor._id} value={payor._id}>
                        {payor.name} ({payor.code})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Section 3: Contract Terms & Dates */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-purple-100 p-2 rounded-lg">
                  <Calendar className="h-5 w-5 text-purple-600" />
                </div>
                <h2 className="text-xl font-semibold text-gray-900">Contract Terms & Dates</h2>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Start Date *
                  </label>
                  <input
                    type="date"
                    value={contractInfo.start_date}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, start_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={contractInfo.end_date}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, end_date: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    disabled={contractInfo.is_evergreen}
                  />
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="is_evergreen"
                    checked={contractInfo.is_evergreen}
                    onChange={(e) => setContractInfo(prev => ({ 
                      ...prev, 
                      is_evergreen: e.target.checked,
                      end_date: e.target.checked ? '' : prev.end_date
                    }))}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="is_evergreen" className="ml-2 text-sm text-gray-700">
                    Evergreen Contract (No end date)
                  </label>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="auto_renewal"
                    checked={contractInfo.auto_renewal}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, auto_renewal: e.target.checked }))}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="auto_renewal" className="ml-2 text-sm text-gray-700">
                    Auto Renewal
                  </label>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Termination Notice (Days)
                  </label>
                  <input
                    type="number"
                    value={contractInfo.termination_notice_days}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, termination_notice_days: parseInt(e.target.value) || 30 }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    min="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Renewal Terms
                  </label>
                  <textarea
                    value={contractInfo.renewal_terms}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, renewal_terms: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    rows={2}
                    placeholder="Contract renewal terms and conditions"
                  />
                </div>
              </div>
            </div>

            {/* Section 4: Providence Contact Information */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-orange-100 p-2 rounded-lg">
                  <Users className="h-5 w-5 text-orange-600" />
                </div>
                <h2 className="text-xl font-semibold text-gray-900">Providence Contact Information</h2>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contact Person Name
                  </label>
                  <input
                    type="text"
                    value={contractInfo.providence_contact_name}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, providence_contact_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Primary contact for this contract"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Contact Title
                  </label>
                  <input
                    type="text"
                    value={contractInfo.providence_contact_title}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, providence_contact_title: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Job title or position"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Department
                  </label>
                  <input
                    type="text"
                    value={contractInfo.providence_contact_department}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, providence_contact_department: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Department or division"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={contractInfo.providence_contact_email}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, providence_contact_email: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    placeholder="contact@providence.org"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={contractInfo.providence_contact_phone}
                    onChange={(e) => setContractInfo(prev => ({ ...prev, providence_contact_phone: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    placeholder="(555) 123-4567"
                  />
                </div>
              </div>

              {/* Contract Signing Information */}
              <div className="mt-8 pt-6 border-t border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Contract Signing Information</h3>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Authorized Signer Name
                    </label>
                    <input
                      type="text"
                      value={contractInfo.providence_signer_name}
                      onChange={(e) => setContractInfo(prev => ({ ...prev, providence_signer_name: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Person who signed the contract"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Signer Title
                    </label>
                    <input
                      type="text"
                      value={contractInfo.providence_signer_title}
                      onChange={(e) => setContractInfo(prev => ({ ...prev, providence_signer_title: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Signer's official title"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Signing Date
                    </label>
                    <input
                      type="date"
                      value={contractInfo.providence_sign_date}
                      onChange={(e) => setContractInfo(prev => ({ ...prev, providence_sign_date: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 5: Providence Facilities & Additional Details */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <Building2 className="h-5 w-5 text-blue-600" />
                </div>
                <h2 className="text-xl font-semibold text-gray-900">Providence Facilities & Additional Details</h2>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Search and Browse Hospitals (2/3 width) */}
                <div className="lg:col-span-2">
                  <div className="border border-gray-200 rounded-lg p-3">
                    <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
                      <Search className="h-4 w-4 text-blue-600" />
                      Browse & Search Hospitals
                    </h3>
                    
                    {hospitalsError && (
                      <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
                        Failed to load hospitals: {hospitalsError}
                      </div>
                    )}
                    
                    {/* Search Input */}
                    <div className="relative mb-3">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="h-4 w-4 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        placeholder="Search hospitals by name, city, or system..."
                        value={hospitalSearchTerm}
                        onChange={(e) => setHospitalSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm"
                      />
                      {hospitalSearchTerm && (
                        <button
                          onClick={() => setHospitalSearchTerm('')}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center hover:bg-gray-50 rounded-r-lg"
                          title="Clear search"
                        >
                          <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                        </button>
                      )}
                    </div>

                    {/* Search Results Info */}
                    {hospitalSearchTerm && (
                      <div className="mb-3 text-xs text-gray-600">
                        {filteredHospitals.length > 0 ? (
                          <span>Found {filteredHospitals.length} hospital{filteredHospitals.length !== 1 ? 's' : ''} matching "{hospitalSearchTerm}"</span>
                        ) : (
                          <span>No hospitals found matching "{hospitalSearchTerm}"</span>
                        )}
                      </div>
                    )}

                    {/* Hospital List */}
                    <div className="space-y-2">
                      {hospitalsLoading ? (
                        <div className="p-3 text-center text-gray-500">
                          <div className="inline-flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                            Loading hospitals...
                          </div>
                        </div>
                      ) : filteredHospitals.length === 0 ? (
                        <div className="p-3 text-center text-gray-500">
                          {hospitalSearchTerm ? 
                            `No hospitals found matching "${hospitalSearchTerm}"` : 
                            'No hospitals available'
                          }
                          {hospitalSearchTerm && (
                            <div className="mt-2">
                              <button
                                onClick={() => setHospitalSearchTerm('')}
                                className="text-blue-600 hover:text-blue-700 text-sm underline"
                              >
                                Clear search to see all hospitals
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="max-h-64 overflow-y-auto border border-gray-300 rounded-lg">
                          {filteredHospitals.map((hospital) => {
                            const isSelected = contractInfo.hospital_ids.includes(hospital.id);
                            return (
                              <label 
                                key={hospital.id} 
                                className={`flex items-start gap-3 p-3 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors ${
                                  isSelected 
                                    ? 'bg-blue-50 hover:bg-blue-100' 
                                    : 'hover:bg-gray-50'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setContractInfo(prev => ({
                                        ...prev,
                                        hospital_ids: [...prev.hospital_ids, hospital.id]
                                      }));
                                    } else {
                                      setContractInfo(prev => ({
                                        ...prev,
                                        hospital_ids: prev.hospital_ids.filter(id => id !== hospital.id)
                                      }));
                                    }
                                  }}
                                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mt-0.5"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <Building2 className="h-4 w-4 text-blue-600 flex-shrink-0" />
                                    <p className="text-sm font-medium text-gray-900">{hospital.name}</p>
                                    {isSelected && (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                        ✓ Selected
                                      </span>
                                    )}
                                  </div>
                                  {hospital.system_name && (
                                    <p className="text-xs text-blue-600 mt-1">{hospital.system_name}</p>
                                  )}
                                  <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                                    <span>{hospital.address.city}, {hospital.address.state}</span>
                                    {hospital.npi && <span>• NPI: {hospital.npi}</span>}
                                  </div>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Quick Selection Actions */}
                    {!hospitalsLoading && filteredHospitals.length > 0 && (
                      <div className="mt-3 flex gap-2">
                        <button
                          onClick={() => {
                            const allVisibleIds = filteredHospitals.map(h => h.id)
                            const newSelected = [...new Set([...contractInfo.hospital_ids, ...allVisibleIds])]
                            setContractInfo(prev => ({ ...prev, hospital_ids: newSelected }))
                          }}
                          className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                        >
                          Select all {hospitalSearchTerm ? 'visible' : ''}
                        </button>
                        {contractInfo.hospital_ids.length > 0 && (
                          <button
                            onClick={() => {
                              const visibleIds = filteredHospitals.map(h => h.id)
                              const newSelected = contractInfo.hospital_ids.filter(id => !visibleIds.includes(id))
                              setContractInfo(prev => ({ ...prev, hospital_ids: newSelected }))
                            }}
                            className="text-red-600 hover:text-red-700 text-sm font-medium"
                          >
                            Deselect all {hospitalSearchTerm ? 'visible' : ''}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column - Selected Hospitals Panel (1/3 width) */}
                <div className="lg:col-span-1">
                  <div className="border border-gray-200 rounded-lg p-3 bg-gray-50 sticky top-4">
                    <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        Selected for Contract
                      </span>
                      <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded-full">
                        {contractInfo.hospital_ids.length}
                      </span>
                    </h3>

                    {contractInfo.hospital_ids.length === 0 ? (
                      <div className="text-center py-6">
                        <Building2 className="h-6 w-6 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-500 mb-1">No hospitals selected</p>
                        <p className="text-xs text-gray-400">Select hospitals from the list</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {/* Clear All Button */}
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-xs text-gray-600">
                            {contractInfo.hospital_ids.length} hospital{contractInfo.hospital_ids.length !== 1 ? 's' : ''} selected
                          </span>
                          <button
                            onClick={() => setContractInfo(prev => ({ ...prev, hospital_ids: [] }))}
                            className="text-red-600 hover:text-red-700 text-xs font-medium"
                          >
                            Clear all
                          </button>
                        </div>

                        {/* Selected Hospitals List */}
                        <div className="max-h-64 overflow-y-auto space-y-2">
                          {contractInfo.hospital_ids.map(hospitalId => {
                            const hospital = hospitals.find(h => h.id === hospitalId);
                            return hospital ? (
                              <div
                                key={hospitalId}
                                className="bg-white border border-gray-200 rounded-lg p-2 shadow-sm"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                      <Building2 className="h-3 w-3 text-blue-600 flex-shrink-0" />
                                      <h4 className="text-xs font-medium text-gray-900 truncate">
                                        {hospital.name}
                                      </h4>
                                    </div>
                                    {hospital.system_name && (
                                      <p className="text-xs text-blue-600 mb-1">{hospital.system_name}</p>
                                    )}
                                    <p className="text-xs text-gray-500">
                                      {hospital.address.city}, {hospital.address.state}
                                    </p>
                                  </div>
                                  <button
                                    onClick={() => setContractInfo(prev => ({
                                      ...prev,
                                      hospital_ids: prev.hospital_ids.filter(id => id !== hospitalId)
                                    }))}
                                    className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 rounded"
                                    title="Remove from contract"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            ) : null;
                          })}
                        </div>

                        {/* Summary Stats */}
                        <div className="border-t border-gray-200 pt-3 mt-3">
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="text-center p-2 bg-blue-50 rounded">
                              <p className="font-medium text-blue-900">{contractInfo.hospital_ids.length}</p>
                              <p className="text-blue-700">Facilities</p>
                            </div>
                            <div className="text-center p-2 bg-green-50 rounded">
                              <p className="font-medium text-green-900">
                                {new Set(contractInfo.hospital_ids.map(id => {
                                  const hospital = hospitals.find(h => h.id === id);
                                  return hospital?.address.state;
                                }).filter(Boolean)).size}
                              </p>
                              <p className="text-green-700">States</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 6: Financial Classes & Contract Tags */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="bg-green-100 p-2 rounded-lg">
                  <CreditCard className="h-5 w-5 text-green-600" />
                </div>
                <h2 className="text-xl font-semibold text-gray-900">Financial Classes & Contract Tags</h2>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column - Search and Browse Financial Classes (2/3 width) */}
                <div className="lg:col-span-2">
                  <div className="border border-gray-200 rounded-lg p-3">
                    <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center gap-2">
                      <Search className="h-4 w-4 text-green-600" />
                      Browse & Search Financial Classes
                    </h3>
                    
                    {financialClassesError && (
                      <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
                        Failed to load financial classes: {financialClassesError}
                      </div>
                    )}
                    
                    {/* Search Input */}
                    <div className="relative mb-3">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="h-4 w-4 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        placeholder="Search financial classes by name, code, or category..."
                        value={financialClassSearchTerm}
                        onChange={(e) => setFinancialClassSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500 text-sm"
                      />
                      {financialClassSearchTerm && (
                        <button
                          onClick={() => setFinancialClassSearchTerm('')}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center hover:bg-gray-50 rounded-r-lg"
                          title="Clear search"
                        >
                          <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                        </button>
                      )}
                    </div>

                    {/* Search Results Info */}
                    {financialClassSearchTerm && (
                      <div className="mb-3 text-xs text-gray-600">
                        {filteredFinancialClasses.length > 0 ? (
                          <span>Found {filteredFinancialClasses.length} financial class{filteredFinancialClasses.length !== 1 ? 'es' : ''} matching "{financialClassSearchTerm}"</span>
                        ) : (
                          <span>No financial classes found matching "{financialClassSearchTerm}"</span>
                        )}
                      </div>
                    )}

                    {/* Financial Classes List */}
                    <div className="space-y-2">
                      {financialClassesLoading ? (
                        <div className="p-3 text-center text-gray-500">
                          <div className="inline-flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>
                            Loading financial classes...
                          </div>
                        </div>
                      ) : filteredFinancialClasses.length === 0 ? (
                        <div className="p-3 text-center text-gray-500">
                          {financialClassSearchTerm ? 
                            `No financial classes found matching "${financialClassSearchTerm}"` : 
                            'No financial classes available'
                          }
                          {financialClassSearchTerm && (
                            <div className="mt-2">
                              <button
                                onClick={() => setFinancialClassSearchTerm('')}
                                className="text-green-600 hover:text-green-700 text-sm underline"
                              >
                                Clear search to see all financial classes
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="max-h-64 overflow-y-auto border border-gray-300 rounded-lg">
                          {filteredFinancialClasses.map((financialClass) => {
                            const isSelected = contractInfo.financial_class_ids.includes(financialClass.id);
                            return (
                              <label 
                                key={financialClass.id} 
                                className={`flex items-start gap-3 p-3 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors ${
                                  isSelected 
                                    ? 'bg-green-50 hover:bg-green-100' 
                                    : 'hover:bg-gray-50'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      setContractInfo(prev => ({
                                        ...prev,
                                        financial_class_ids: [...prev.financial_class_ids, financialClass.id]
                                      }));
                                    } else {
                                      setContractInfo(prev => ({
                                        ...prev,
                                        financial_class_ids: prev.financial_class_ids.filter(id => id !== financialClass.id)
                                      }));
                                    }
                                  }}
                                  className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded mt-0.5"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <CreditCard className="h-4 w-4 text-green-600 flex-shrink-0" />
                                    <p className="text-sm font-medium text-gray-900">{financialClass.name}</p>
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                                      {financialClass.code}
                                    </span>
                                    {isSelected && (
                                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                                        ✓ Selected
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-green-600 mt-1">{financialClass.category}</p>
                                  {financialClass.description && (
                                    <p className="text-xs text-gray-500 mt-1">{financialClass.description}</p>
                                  )}
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Quick Selection Actions */}
                    {!financialClassesLoading && filteredFinancialClasses.length > 0 && (
                      <div className="mt-3 flex gap-2">
                        <button
                          onClick={() => {
                            const allVisibleIds = filteredFinancialClasses.map(fc => fc.id)
                            const newSelected = [...new Set([...contractInfo.financial_class_ids, ...allVisibleIds])]
                            setContractInfo(prev => ({ ...prev, financial_class_ids: newSelected }))
                          }}
                          className="text-green-600 hover:text-green-700 text-sm font-medium"
                        >
                          Select all {financialClassSearchTerm ? 'visible' : ''}
                        </button>
                        {contractInfo.financial_class_ids.length > 0 && (
                          <button
                            onClick={() => {
                              const visibleIds = filteredFinancialClasses.map(fc => fc.id)
                              const newSelected = contractInfo.financial_class_ids.filter(id => !visibleIds.includes(id))
                              setContractInfo(prev => ({ ...prev, financial_class_ids: newSelected }))
                            }}
                            className="text-red-600 hover:text-red-700 text-sm font-medium"
                          >
                            Deselect all {financialClassSearchTerm ? 'visible' : ''}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column - Selected Financial Classes Panel (1/3 width) */}
                <div className="lg:col-span-1">
                  <div className="border border-gray-200 rounded-lg p-3 bg-gray-50 sticky top-4">
                    <h3 className="text-sm font-medium text-gray-900 mb-3 flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        Selected Classes
                      </span>
                      <span className="text-xs text-gray-500 bg-white px-2 py-1 rounded-full">
                        {contractInfo.financial_class_ids.length}
                      </span>
                    </h3>

                    {contractInfo.financial_class_ids.length === 0 ? (
                      <div className="text-center py-6">
                        <CreditCard className="h-6 w-6 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-500 mb-1">No financial classes selected</p>
                        <p className="text-xs text-gray-400">Select classes from the list</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {/* Clear All Button */}
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-xs text-gray-600">
                            {contractInfo.financial_class_ids.length} class{contractInfo.financial_class_ids.length !== 1 ? 'es' : ''} selected
                          </span>
                          <button
                            onClick={() => setContractInfo(prev => ({ ...prev, financial_class_ids: [] }))}
                            className="text-red-600 hover:text-red-700 text-xs font-medium"
                          >
                            Clear all
                          </button>
                        </div>

                        {/* Selected Financial Classes List */}
                        <div className="max-h-64 overflow-y-auto space-y-2">
                          {contractInfo.financial_class_ids.map(financialClassId => {
                            const financialClass = financialClasses.find(fc => fc.id === financialClassId);
                            return financialClass ? (
                              <div
                                key={financialClassId}
                                className="bg-white border border-gray-200 rounded-lg p-2 shadow-sm"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                      <CreditCard className="h-3 w-3 text-green-600 flex-shrink-0" />
                                      <h4 className="text-xs font-medium text-gray-900 truncate">
                                        {financialClass.name}
                                      </h4>
                                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                                        {financialClass.code}
                                      </span>
                                    </div>
                                    <p className="text-xs text-green-600 mb-1">{financialClass.category}</p>
                                  </div>
                                  <button
                                    onClick={() => setContractInfo(prev => ({
                                      ...prev,
                                      financial_class_ids: prev.financial_class_ids.filter(id => id !== financialClassId)
                                    }))}
                                    className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 rounded"
                                    title="Remove from contract"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            ) : null;
                          })}
                        </div>

                        {/* Summary Stats */}
                        <div className="border-t border-gray-200 pt-3 mt-3">
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div className="text-center p-2 bg-green-50 rounded">
                              <p className="font-medium text-green-900">{contractInfo.financial_class_ids.length}</p>
                              <p className="text-green-700">Selected</p>
                            </div>
                            <div className="text-center p-2 bg-blue-50 rounded">
                              <p className="font-medium text-blue-900">
                                {new Set(contractInfo.financial_class_ids.map(id => {
                                  const fc = financialClasses.find(f => f.id === id);
                                  return fc?.category;
                                }).filter(Boolean)).size}
                              </p>
                              <p className="text-blue-700">Categories</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Contract Tags Section */}
              <div className="mt-8 pt-6 border-t border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Contract Tags</h3>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tags
                  </label>
                  {contractInfo.tags.map((tag, index) => (
                    <div key={index} className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={tag}
                        onChange={(e) => updateArrayItem('tags', index, e.target.value)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                        placeholder="e.g., urgent, specialty, outpatient"
                      />
                      {contractInfo.tags.length > 1 && (
                        <button
                          onClick={() => removeFromArray('tags', index)}
                          className="px-3 py-2 text-red-600 hover:text-red-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    onClick={() => addToArray('tags')}
                    className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                  >
                    + Add Tag
                  </button>
                </div>
              </div>
            </div>

            {/* Success message for draft save */}
            {draftSaved && (
              <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <p className="text-green-700 font-medium">Draft Saved Successfully</p>
                </div>
                <p className="text-green-600 mt-1">Your contract information has been saved as a draft.</p>
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-500" />
                  <p className="text-red-700 font-medium">Validation Error</p>
                </div>
                <p className="text-red-600 mt-1">{error}</p>
              </div>
            )}

            {/* Navigation */}
            <div className="mt-8 flex justify-between">
              <button
                onClick={saveDraft}
                disabled={isSavingDraft}
                className="bg-gray-100 text-gray-700 py-3 px-6 rounded-lg hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-semibold flex items-center gap-2"
              >
                {isSavingDraft ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving Draft...
                  </>
                ) : (
                  <>
                    <FileText className="h-4 w-4" />
                    Save as Draft
                  </>
                )}
              </button>
              
              <button
                onClick={submitContractInfo}
                className="bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors font-semibold flex items-center gap-2"
              >
                Continue to Document Upload
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

      {/* Step 2: Document Upload */}
      {currentStep === UploadStep.DOCUMENT_UPLOAD && (
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-4">Document Upload</h1>
              <p className="text-gray-600">Attach contract documents with their respective types and metadata</p>
            </div>

            {/* Contract Summary */}
            <div className="mb-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-semibold text-blue-900 mb-2">Contract: {contractInfo.name}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-blue-700">
                <div>
                  <span className="font-medium">Payor:</span> {payors.find(p => p._id === contractInfo.payor_id)?.name || 'Selected Payor'}
                </div>
                <div>
                  <span className="font-medium">Type:</span> {getContractTypeDisplayName(contractInfo.contract_type)}
                </div>
                <div>
                  <span className="font-medium">Start Date:</span> {contractInfo.start_date}
                </div>
                <div>
                  <span className="font-medium">Status:</span> {contractInfo.status}
                </div>
              </div>
              {contractInfo.hospital_ids.length > 0 && (
                <div className="mt-3 pt-3 border-t border-blue-200">
                  <span className="font-medium text-blue-900">Selected Hospitals:</span>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {contractInfo.hospital_ids.map(hospitalId => {
                      const hospital = hospitals.find(h => h.id === hospitalId)
                      return hospital ? (
                        <span key={hospitalId} className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                          <Building2 className="h-3 w-3 mr-1" />
                          {hospital.name}
                        </span>
                      ) : null
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* File Upload Area */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center mb-6">
              <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Upload Contract Documents</h3>
              <p className="text-gray-600 mb-4">Select multiple PDF, DOC, or DOCX files</p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileSelect}
                className="hidden"
                multiple
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Choose Files
              </button>
            </div>

            {/* Document List */}
            {documents.length > 0 && (
              <div className="space-y-4 mb-8">
                <h3 className="text-lg font-semibold text-gray-900">Selected Documents</h3>
                {documents.map((doc, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          File
                        </label>
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-900">{doc.file.name}</span>
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Document Type
                        </label>
                        <select
                          value={doc.document_type}
                          onChange={(e) => updateDocument(index, 'document_type', e.target.value as DocumentType)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm"
                        >
                          {Object.values(DocumentType).map(type => (
                            <option key={type} value={type}>
                              {type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}
                            </option>
                          ))}
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Description
                        </label>
                        <input
                          type="text"
                          value={doc.description}
                          onChange={(e) => updateDocument(index, 'description', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm"
                          placeholder="Optional description"
                        />
                      </div>
                      
                      <div className="flex items-end">
                        <button
                          onClick={() => removeDocument(index)}
                          className="text-red-600 hover:text-red-700 p-2"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Upload Results */}
            {uploadResults.length > 0 && (
              <div className="mb-8 space-y-4">
                <h3 className="text-lg font-semibold text-green-800">Upload Results</h3>
                {uploadResults.map((result, index) => (
                  <div key={index} className="p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <CheckCircle className="h-5 w-5 text-green-500" />
                      <span className="font-medium text-green-800">{result.filename}</span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-green-700">
                      <div>Text Extracted: {result.textExtracted ? '✓' : '✗'}</div>
                      <div>Embeddings: {result.embeddingsGenerated ? '✓' : '✗'}</div>
                      <div>Searchable: {result.searchable ? '✓' : '✗'}</div>
                      <div>Words: {result.wordCount.toLocaleString()}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-500" />
                  <p className="text-red-700 font-medium">Upload Error</p>
                </div>
                <p className="text-red-600 mt-1">{error}</p>
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between">
              <div className="flex gap-3">
                <button
                  onClick={() => setCurrentStep(UploadStep.CONTRACT_INFO)}
                  className="bg-gray-100 text-gray-700 py-3 px-6 rounded-lg hover:bg-gray-200 transition-colors font-semibold flex items-center gap-2"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Contract Info
                </button>
                
                <button
                  onClick={saveDraft}
                  disabled={isSavingDraft}
                  className="bg-gray-100 text-gray-700 py-3 px-6 rounded-lg hover:bg-gray-200 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-semibold flex items-center gap-2"
                >
                  {isSavingDraft ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <FileText className="h-4 w-4" />
                      Save Draft
                    </>
                  )}
                </button>
              </div>
              
              {uploadResults.length === 0 ? (
                <button
                  onClick={uploadDocuments}
                  disabled={currentlyUploading || documents.length === 0}
                  className="bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-semibold flex items-center gap-2"
                >
                  {currentlyUploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating Contract & Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Create Contract & Upload Documents
                    </>
                  )}
                </button>
              ) : (
                <button
                  onClick={resetForm}
                  className="bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors font-semibold"
                >
                  Upload Another Contract
                </button>
              )}
            </div>
          </div>
        )}

      {/* Info Cards */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="text-center">
          <div className="bg-blue-100 p-3 rounded-lg w-fit mx-auto mb-3">
            <FileText className="h-6 w-6 text-blue-600" />
          </div>
          <h4 className="font-semibold text-gray-900 mb-2">Comprehensive Metadata</h4>
          <p className="text-sm text-gray-600">Complete contract information with hospital selection, terms, and metadata</p>
        </div>
        
        <div className="text-center">
          <div className="bg-green-100 p-3 rounded-lg w-fit mx-auto mb-3">
            <Upload className="h-6 w-6 text-green-600" />
          </div>
          <h4 className="font-semibold text-gray-900 mb-2">Multi-Document Support</h4>
          <p className="text-sm text-gray-600">Upload base agreements, amendments, and supporting documents with proper classification</p>
        </div>
        
        <div className="text-center">
          <div className="bg-purple-100 p-3 rounded-lg w-fit mx-auto mb-3">
            <CheckCircle className="h-6 w-6 text-purple-600" />
          </div>
          <h4 className="font-semibold text-gray-900 mb-2">AI-Powered Processing</h4>
          <p className="text-sm text-gray-600">Automatic text extraction and vector embeddings for intelligent search and analysis</p>
        </div>
      </div>
    </div>
    </div>
  )
}
