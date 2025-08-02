import React, { useState, useRef, useMemo } from 'react'
import Header from '../components/Header'
import { 
  Upload, FileText, CheckCircle, AlertCircle, X, Loader2, ChevronDown, 
  ArrowLeft, ChevronRight, Building2, CreditCard, Calendar, Users, Search
} from 'lucide-react'
import usePayors from '../hooks/usePayors'
import useHospitals from '../hooks/useHospitals'
import { ContractStatus, ContractType, DocumentType } from '../types/healthcare-contract'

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
  financial_classes: string[]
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
  
  // Current workflow step
  const [currentStep, setCurrentStep] = useState<UploadStep>(UploadStep.CONTRACT_INFO)
  
  // Contract information form data
  const [contractInfo, setContractInfo] = useState<ContractInfo>({
    name: '',
    description: '',
    payor_id: '',
    hospital_ids: [],
    financial_classes: [''],
    start_date: '',
    end_date: '',
    is_evergreen: false,
    contract_type: ContractType.PROFESSIONAL_SERVICES,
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
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Filter hospitals based on search term
  const filteredHospitals = useMemo(() => {
    if (!hospitalSearchTerm.trim()) {
      return hospitals
    }
    
    const searchLower = hospitalSearchTerm.toLowerCase()
    return hospitals.filter(hospital => 
      hospital.name.toLowerCase().includes(searchLower) ||
      hospital.address.city.toLowerCase().includes(searchLower) ||
      hospital.address.state.toLowerCase().includes(searchLower) ||
      (hospital.system_name && hospital.system_name.toLowerCase().includes(searchLower))
    )
  }, [hospitals, hospitalSearchTerm])

  // Helper functions for managing form arrays
  const addToArray = (field: keyof ContractInfo, value: string = '') => {
    setContractInfo(prev => ({
      ...prev,
      [field]: [...(prev[field] as string[]), value]
    }))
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
        financial_classes: contractInfo.financial_classes.filter(fc => fc.trim()),
        tags: contractInfo.tags.filter(t => t.trim())
      }

      const contractResponse = await fetch('http://localhost:8001/api/contracts', {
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

        const uploadResponse = await fetch('http://localhost:8001/api/files/upload', {
          method: 'POST',
          body: formData
        })

        if (!uploadResponse.ok) {
          throw new Error(`Upload failed for ${doc.file.name}: ${uploadResponse.statusText}`)
        }

        const result = await uploadResponse.json()
        
        results.push({
          success: true,
          contract_id: contractId,
          filename: result.fileName || doc.file.name,
          textExtracted: result.metadata?.textExtraction?.success || false,
          embeddingsGenerated: result.metadata?.embeddings?.generated || false,
          searchable: result.metadata?.embeddings?.generated || false,
          wordCount: result.metadata?.textExtraction?.wordCount || 0,
          characterCount: result.metadata?.textExtraction?.characterCount || 0
        })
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
      financial_classes: [''],
      start_date: '',
      end_date: '',
      is_evergreen: false,
      contract_type: ContractType.PROFESSIONAL_SERVICES,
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
              <h1 className="text-3xl font-bold text-gray-900 mb-4">Contract Information</h1>
              <p className="text-sm text-gray-600">Complete contract information with hospital selection, terms, and metadata</p>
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
                  >
                    {Object.values(ContractType).map(type => (
                      <option key={type} value={type}>
                        {type.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}
                      </option>
                    ))}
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
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Providence Facilities/Hospitals */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Providence Facilities & Hospitals
                  </label>
                  {hospitalsError && (
                    <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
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
                      className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 text-sm"
                    />
                    {hospitalSearchTerm && (
                      <button
                        onClick={() => setHospitalSearchTerm('')}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      >
                        <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                      </button>
                    )}
                  </div>

                  {/* Selected Hospitals Summary */}
                  {contractInfo.hospital_ids.length > 0 && (
                    <div className="mb-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-blue-900">
                          {contractInfo.hospital_ids.length} hospital{contractInfo.hospital_ids.length !== 1 ? 's' : ''} selected
                        </span>
                        <button
                          onClick={() => setContractInfo(prev => ({ ...prev, hospital_ids: [] }))}
                          className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                        >
                          Clear all
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {contractInfo.hospital_ids.map(hospitalId => {
                          const hospital = hospitals.find(h => h.id === hospitalId)
                          return hospital ? (
                            <span
                              key={hospitalId}
                              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                            >
                              {hospital.name}
                              <button
                                onClick={() => setContractInfo(prev => ({
                                  ...prev,
                                  hospital_ids: prev.hospital_ids.filter(id => id !== hospitalId)
                                }))}
                                className="ml-1 text-blue-600 hover:text-blue-800"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ) : null
                        })}
                      </div>
                    </div>
                  )}

                  {/* Hospital List */}
                  <div className="space-y-2">
                    {hospitalsLoading ? (
                      <div className="p-3 text-center text-gray-500">Loading hospitals...</div>
                    ) : filteredHospitals.length === 0 ? (
                      <div className="p-3 text-center text-gray-500">
                        {hospitalSearchTerm ? 
                          `No hospitals found matching "${hospitalSearchTerm}"` : 
                          'No hospitals available'
                        }
                      </div>
                    ) : (
                      <div className="max-h-60 overflow-y-auto border border-gray-300 rounded-lg">
                        {filteredHospitals.map((hospital) => (
                          <label key={hospital.id} className="flex items-start gap-3 p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0">
                            <input
                              type="checkbox"
                              checked={contractInfo.hospital_ids.includes(hospital.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setContractInfo(prev => ({
                                    ...prev,
                                    hospital_ids: [...prev.hospital_ids, hospital.id]
                                  }))
                                } else {
                                  setContractInfo(prev => ({
                                    ...prev,
                                    hospital_ids: prev.hospital_ids.filter(id => id !== hospital.id)
                                  }))
                                }
                              }}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mt-0.5"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-blue-600 flex-shrink-0" />
                                <p className="text-sm font-medium text-gray-900">{hospital.name}</p>
                              </div>
                              {hospital.system_name && (
                                <p className="text-xs text-blue-600 mt-1">{hospital.system_name}</p>
                              )}
                              <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                                <span>{hospital.address.city}, {hospital.address.state}</span>
                              </div>
                            </div>
                          </label>
                        ))}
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

                {/* Financial Classes and Tags */}
                <div className="space-y-6">
                  {/* Financial Classes */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Financial Classes
                    </label>
                    {contractInfo.financial_classes.map((fc, index) => (
                      <div key={index} className="flex gap-2 mb-2">
                        <input
                          type="text"
                          value={fc}
                          onChange={(e) => updateArrayItem('financial_classes', index, e.target.value)}
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                          placeholder="e.g., COMMERCIAL, MEDICARE_ADVANTAGE"
                        />
                        {contractInfo.financial_classes.length > 1 && (
                          <button
                            onClick={() => removeFromArray('financial_classes', index)}
                            className="px-3 py-2 text-red-600 hover:text-red-700"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      onClick={() => addToArray('financial_classes')}
                      className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      + Add Financial Class
                    </button>
                  </div>

                  {/* Tags */}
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
            </div>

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
            <div className="mt-8 flex justify-end">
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
                  <span className="font-medium">Type:</span> {contractInfo.contract_type.replace(/_/g, ' ')}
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
              <button
                onClick={() => setCurrentStep(UploadStep.CONTRACT_INFO)}
                className="bg-gray-100 text-gray-700 py-3 px-6 rounded-lg hover:bg-gray-200 transition-colors font-semibold flex items-center gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Contract Info
              </button>
              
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
