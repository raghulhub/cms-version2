import { useState, useEffect } from 'react'
import { useSearchParams, useLocation } from 'react-router-dom'
import Header from '../components/Header'
import { 
  AlertTriangle, 
  FileText,
  Download,
  Eye,
  Edit2,
  Search
} from 'lucide-react'

interface Contract {
  _id: string
  contract_number: string
  contract_name: string
  payer: string
  contracting_entity: string
  contract_type: string
  contract_state: string
  base_agreement_effective_date: string
  expiration_date?: string
  is_evergreen?: boolean
  status: string
  contract_value?: string
  description?: string
  hospitals_in_scope?: string[]
  financial_classes?: string[]
  document_count: number
}

interface DocumentMetadata {
  document_id: string
  original_filename: string
  stored_filename: string
  document_type: string
  file_size: number
  file_path: string
  content_type: string
  upload_date: string
  text_extraction?: any
  content_analysis?: any
  processing_status: string
  user_metadata?: any
}

interface ContractDocument {
  _id: string
  contract_id: string
  document_sequence: number
  document_type: string
  version: number
  metadata: DocumentMetadata
  status: string
  effective_date?: string
  expiration_date?: string
  uploaded_by?: string
  created_at: string
  updated_at: string
}

export default function ContractViewPage() {
  const [searchParams] = useSearchParams()
  const contractId = searchParams.get('id')
  
  // Alternative method to get contract ID
  const urlParams = new URLSearchParams(window.location.search)
  const contractIdFromUrl = urlParams.get('id')
  
  // Use whichever method returns a value, with fallback for testing
  const finalContractId = contractId || contractIdFromUrl || '688ff833a674cdda8ad8b4e2'
  
  const [contract, setContract] = useState<Contract | null>(null)
  const [documents, setDocuments] = useState<ContractDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [debugInfo, setDebugInfo] = useState<any[]>([])

  const addDebugInfo = (info: any) => {
    setDebugInfo(prev => [...prev, { timestamp: new Date().toISOString(), ...info }])
  }

  useEffect(() => {
    if (!finalContractId) {
      setError('No contract ID provided')
      setLoading(false)
      return
    }
    loadContractData()
  }, [finalContractId])

  const loadContractData = async () => {
    setLoading(true)
    setError(null)
    
    try {
      addDebugInfo({ action: 'Starting contract load', contractId: finalContractId })
      
      // Load contract details
      const contractUrl = `/api/contracts/${finalContractId}`
      addDebugInfo({ action: 'Contract URL created', url: contractUrl })
      
      const contractResponse = await fetch(contractUrl)
      addDebugInfo({ 
        action: 'Contract response received', 
        status: contractResponse.status,
        headers: Object.fromEntries(contractResponse.headers.entries())
      })
      
      if (!contractResponse.ok) {
        const errorText = await contractResponse.text()
        addDebugInfo({ action: 'Contract response error', errorText })
        throw new Error(`HTTP ${contractResponse.status}: ${contractResponse.statusText} - ${errorText}`)
      }
      
      const contractData = await contractResponse.json()
      addDebugInfo({ action: 'Contract data parsed', contractData })
      setContract(contractData)

      // Load contract documents
      const documentsUrl = `/api/contracts/${finalContractId}/documents`
      addDebugInfo({ action: 'Documents URL created', url: documentsUrl })
      
      const documentsResponse = await fetch(documentsUrl)
      addDebugInfo({ action: 'Documents response received', status: documentsResponse.status })
      
      if (documentsResponse.ok) {
        const documentsData = await documentsResponse.json()
        addDebugInfo({ action: 'Documents data parsed', documentsData })
        setDocuments(documentsData.documents || [])
      } else {
        addDebugInfo({ action: 'Documents request failed, continuing' })
      }
    } catch (err) {
      addDebugInfo({ action: 'Error caught', error: err })
      setError(err instanceof Error ? err.message : 'Failed to load contract')
    } finally {
      setLoading(false)
    }
  }

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800'
      case 'draft': return 'bg-gray-100 text-gray-800'
      case 'expired': return 'bg-red-100 text-red-800'
      case 'terminated': return 'bg-red-100 text-red-800'
      case 'pending_renewal': return 'bg-yellow-100 text-yellow-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Not specified'
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getDocumentTypeClass = (docType: string) => {
    switch (docType) {
      case 'base_contract': return 'bg-blue-100 text-blue-800'
      case 'amendment': return 'bg-yellow-100 text-yellow-800'
      case 'addendum': return 'bg-green-100 text-green-800'
      case 'exhibit': return 'bg-purple-100 text-purple-800'
      case 'schedule': return 'bg-indigo-100 text-indigo-800'
      case 'rate_sheet': return 'bg-orange-100 text-orange-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-24">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
            <p className="text-gray-600">Loading contract details...</p>
            <p className="text-sm text-gray-400 mt-2">Contract ID: {finalContractId}</p>
          </div>
        </div>
      </div>
    )
  }

  if (error || !contract) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-24">
          <div className="text-center">
            <AlertTriangle className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Error Loading Contract</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <p className="text-sm text-gray-400 mb-4">Contract ID: {finalContractId}</p>
            <button 
              onClick={loadContractData}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      {/* Debug info - can be removed later */}
      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 m-4">
        <div className="text-sm">
          <p><strong>Debug Info:</strong></p>
          <p>useSearchParams ID: {contractId || 'null'}</p>
          <p>URLSearchParams ID: {contractIdFromUrl || 'null'}</p>
          <p>Final Contract ID: {finalContractId || 'null'}</p>
          <p>Current URL: {window.location.href}</p>
          <p>Loading: {loading.toString()}</p>
          <p>Error: {error || 'none'}</p>
          <p>Contract loaded: {contract ? 'yes' : 'no'}</p>
          <p>Documents count: {documents.length}</p>
          <div className="mt-2 max-h-32 overflow-y-auto">
            <p><strong>Debug Log:</strong></p>
            {debugInfo.map((info, index) => (
              <div key={index} className="text-xs border-b border-gray-200 py-1">
                <span className="font-mono">{info.timestamp.split('T')[1].split('.')[0]}</span>: {info.action}
                {info.contractId && <span> - ID: {info.contractId}</span>}
                {info.url && <span> - URL: {info.url}</span>}
                {info.status && <span> - Status: {info.status}</span>}
                {info.error && <span> - Error: {JSON.stringify(info.error)}</span>}
              </div>
            ))}
          </div>
          <div className="mt-2">
            <button 
              onClick={() => {
                // Test direct API call
                fetch('/api/contracts/688ff833a674cdda8ad8b4e2')
                  .then(res => res.json())
                  .then(data => {
                    setContract(data)
                    setError(null)
                    setLoading(false)
                  })
                  .catch(err => {
                    setError('Direct API test failed: ' + err.message)
                    setLoading(false)
                  })
              }}
              className="bg-green-600 text-white px-3 py-1 rounded text-xs"
            >
              Test Direct API Call
            </button>
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-200px)]">
          {/* Left Pane - Contract Details */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 overflow-y-auto">
            <div className="flex items-start justify-between mb-6">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-4">
                  <h1 className="text-2xl font-bold text-gray-900">{contract.contract_name}</h1>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusClass(contract.status)}`}>
                    {contract.status.charAt(0).toUpperCase() + contract.status.slice(1)}
                  </span>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Contract Type</dt>
                    <dd className="mt-1 text-sm text-gray-900">{contract.contract_type}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Payor</dt>
                    <dd className="mt-1 text-sm text-gray-900">{contract.payer}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Provider</dt>
                    <dd className="mt-1 text-sm text-gray-900">{contract.contracting_entity}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Effective Date</dt>
                    <dd className="mt-1 text-sm text-gray-900">{formatDate(contract.base_agreement_effective_date)}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Expiration Date</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {contract.expiration_date ? formatDate(contract.expiration_date) : 
                       (contract.is_evergreen ? 'Evergreen' : 'Not specified')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Annual Value</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {contract.contract_value ? `$${contract.contract_value.toLocaleString()}` : 'Not specified'}
                    </dd>
                  </div>
                </div>
              </div>
              
              <div className="ml-6 flex flex-col gap-2">
                <button className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
                  <Edit2 className="h-4 w-4 mr-2" />
                  Edit
                </button>
                <button className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </button>
              </div>
            </div>
            
            {contract.description && (
              <div className="pt-6 border-t border-gray-200">
                <h3 className="text-lg font-medium text-gray-900 mb-2">Description</h3>
                <p className="text-sm text-gray-600">{contract.description}</p>
              </div>
            )}

            {/* Additional Details */}
            {(contract.hospitals_in_scope || contract.financial_classes) && (
              <div className="pt-6 border-t border-gray-200 mt-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Additional Details</h3>
                <div className="space-y-4">
                  {contract.hospitals_in_scope && contract.hospitals_in_scope.length > 0 && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500 mb-2">Hospitals in Scope</dt>
                      <dd className="flex flex-wrap gap-2">
                        {contract.hospitals_in_scope.map((hospital, index) => (
                          <span key={index} className="inline-block bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm">
                            {hospital}
                          </span>
                        ))}
                      </dd>
                    </div>
                  )}
                  
                  {contract.financial_classes && contract.financial_classes.length > 0 && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500 mb-2">Financial Classes</dt>
                      <dd className="flex flex-wrap gap-2">
                        {contract.financial_classes.map((fc, index) => (
                          <span key={index} className="inline-block bg-green-100 text-green-800 px-2 py-1 rounded-full text-sm">
                            {fc}
                          </span>
                        ))}
                      </dd>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Pane - Documents Timeline */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 overflow-y-auto">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <FileText className="h-5 w-5 mr-2" />
              Contract Documents
            </h2>
            
            <div className="relative">
              {documents && documents.length > 0 ? (
                <div className="space-y-6">
                  {documents.map((doc, index) => (
                    <div key={doc._id || index} className="relative pl-8 pb-6 last:pb-0">
                      {/* Timeline line */}
                      {index !== documents.length - 1 && (
                        <div className="absolute left-3 top-8 w-0.5 h-full bg-gray-200"></div>
                      )}
                      
                      {/* Timeline dot */}
                      <div className={`absolute left-0 top-2 w-6 h-6 rounded-full border-4 border-white shadow ${getDocumentTypeClass(doc.document_type)}`}></div>
                      
                      {/* Document content */}
                      <div className="ml-2">
                        <div className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <h3 className="text-sm font-semibold text-gray-900">
                                {doc.metadata?.original_filename || `Document ${doc.document_sequence}`}
                              </h3>
                              <p className="text-xs text-gray-500 mt-1">
                                Version {doc.version} • {formatDate(doc.created_at)}
                              </p>
                            </div>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDocumentTypeClass(doc.document_type)}`}>
                              {doc.document_type.replace('_', ' ').toUpperCase()}
                            </span>
                          </div>
                          
                          {/* Document metadata */}
                          <div className="grid grid-cols-2 gap-4 text-xs text-gray-500 mb-3">
                            <div>
                              <span className="font-medium">Size:</span> {formatFileSize(doc.metadata?.file_size || 0)}
                            </div>
                            <div>
                              <span className="font-medium">Format:</span> {doc.metadata?.content_type || 'Unknown'}
                            </div>
                            <div>
                              <span className="font-medium">Status:</span> 
                              <span className={`ml-1 px-1 py-0.5 rounded text-xs ${
                                doc.metadata?.processing_status === 'completed' ? 'bg-green-100 text-green-800' :
                                doc.metadata?.processing_status === 'processing' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {doc.metadata?.processing_status || 'unknown'}
                              </span>
                            </div>
                            <div>
                              <span className="font-medium">Text Available:</span> 
                              <span className={`ml-1 px-1 py-0.5 rounded text-xs ${
                                doc.metadata?.text_extraction ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                              }`}>
                                {doc.metadata?.text_extraction ? 'Yes' : 'No'}
                              </span>
                            </div>
                          </div>
                          
                          {/* Actions */}
                          <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                            <button className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800">
                              <Eye className="h-3 w-3" />
                              View
                            </button>
                            <button className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800">
                              <Download className="h-3 w-3" />
                              Download
                            </button>
                            {doc.metadata?.text_extraction && Object.keys(doc.metadata.text_extraction).length > 0 && (
                              <button className="flex items-center gap-1 text-xs text-green-600 hover:text-green-800">
                                <Search className="h-3 w-3" />
                                Search Text
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Documents</h3>
                  <p className="text-gray-600">No documents found for this contract.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
