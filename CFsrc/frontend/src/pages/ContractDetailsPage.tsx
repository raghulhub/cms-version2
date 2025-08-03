/**
 * Contract Details Page
 * 
 * Display detailed information about a specific healthcare contract
 */

import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import Header from '../components/Header'
import { 
  ArrowLeft,
  Building,
  Calendar,
  Users,
  MapPin,
  FileText,
  AlertTriangle,
  CheckCircle,
  Clock,
  Brain,
  Download,
  Edit,
  Trash2,
  RefreshCw,
  X,
  DollarSign,
  BarChart3,
  Eye,
  FileX
} from 'lucide-react'

// Contract interface matching the enhanced model
interface HealthcareContract {
  id: string
  name: string
  description?: string
  contract_type_id?: string
  contract_sites: string[]
  assigned_specialist_id?: string
  negotiator_id?: string
  payor_organization_id: string
  contracting_entity?: string
  hospitals: string[]
  financial_classes: string[]
  contract_state?: string
  start_date: string
  end_date?: string
  is_evergreen: boolean
  tags: string[]
  status: 'Draft' | 'Pending' | 'Active' | 'Expired' | 'Terminated'
  files: Array<{
    id: string
    filename: string
    size: number
    upload_date: string
    mime_type: string
  }>
  created_by?: string
  created_at: string
  updated_by?: string
  updated_at: string
  contract_number?: string
  renewal_terms?: string
  termination_notice_days?: number
  auto_renewal: boolean
  in_intelligence_search: boolean
  is_active: boolean
  days_until_expiration?: number
}

export default function ContractDetailsPage() {
  const { contractId } = useParams<{ contractId: string }>()
  
  const [contract, setContract] = useState<HealthcareContract | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isToggling, setIsToggling] = useState(false)

  // Load contract details
  const loadContract = async () => {
    if (!contractId) {
      setError('Contract ID is required')
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch(`/api/v1/healthcare-contracts/${contractId}`)
      
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Contract not found')
        }
        throw new Error(`Failed to load contract: ${response.statusText}`)
      }
      
      const contractData = await response.json()
      setContract(contractData)
      
    } catch (err) {
      console.error('Error loading contract:', err)
      setError(err instanceof Error ? err.message : 'An error occurred while loading the contract')
    } finally {
      setLoading(false)
    }
  }

  // Toggle intelligence search
  const handleIntelligenceSearchToggle = async () => {
    if (!contract) return

    try {
      setIsToggling(true)
      const newValue = !contract.in_intelligence_search
      
      const response = await fetch(`/api/v1/healthcare-contracts/${contract.id}/intelligence-search?enabled=${newValue}`, {
        method: 'PUT'
      })
      
      if (!response.ok) {
        throw new Error('Failed to toggle intelligence search')
      }
      
      setContract(prev => prev ? { ...prev, in_intelligence_search: newValue } : null)
      
    } catch (error) {
      console.error('Error toggling intelligence search:', error)
      alert('Failed to toggle intelligence search. Please try again.')
    } finally {
      setIsToggling(false)
    }
  }

  // Format date for display
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  // Get status display
  const getStatusDisplay = (status: string) => {
    const statusConfig = {
      'Active': { color: 'bg-green-100 text-green-800 border-green-200', icon: CheckCircle },
      'Draft': { color: 'bg-gray-100 text-gray-800 border-gray-200', icon: FileText },
      'Pending': { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: Clock },
      'Expired': { color: 'bg-red-100 text-red-800 border-red-200', icon: AlertTriangle },
      'Terminated': { color: 'bg-red-100 text-red-800 border-red-200', icon: X }
    }
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.Draft
    const Icon = config.icon
    
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${config.color}`}>
        <Icon className="w-4 h-4 mr-2" />
        {status}
      </span>
    )
  }

  // Load contract on mount
  useEffect(() => {
    loadContract()
  }, [contractId])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <RefreshCw className="mx-auto h-12 w-12 text-blue-500 animate-spin" />
            <p className="mt-4 text-gray-600">Loading contract details...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <AlertTriangle className="mx-auto h-12 w-12 text-red-500" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">Error Loading Contract</h3>
            <p className="mt-2 text-gray-600">{error}</p>
            <div className="mt-6 flex justify-center space-x-4">
              <button
                onClick={loadContract}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </button>
              <Link
                to="/contracts"
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Contracts
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!contract) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <FileX className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900">Contract Not Found</h3>
            <p className="mt-2 text-gray-600">The requested contract could not be found.</p>
            <Link
              to="/contracts"
              className="mt-6 inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Contracts
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link
                to="/contracts"
                className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Contracts
              </Link>
              
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{contract.name}</h1>
                <div className="mt-2 flex items-center space-x-4">
                  {contract.contract_number && (
                    <span className="text-sm text-gray-600">
                      Contract #{contract.contract_number}
                    </span>
                  )}
                  <span className="text-sm text-gray-600">
                    ID: {contract.id.slice(-8)}
                  </span>
                  {getStatusDisplay(contract.status)}
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={handleIntelligenceSearchToggle}
                disabled={isToggling}
                className={`inline-flex items-center px-4 py-2 border rounded-md text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                  contract.in_intelligence_search
                    ? 'border-blue-300 text-blue-700 bg-blue-50 hover:bg-blue-100'
                    : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
                } ${isToggling ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <Brain className="w-4 h-4 mr-2" />
                {isToggling ? 'Updating...' : (contract.in_intelligence_search ? 'Remove from Intelligence' : 'Add to Intelligence')}
              </button>
              
              <button className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
                <Edit className="w-4 h-4 mr-2" />
                Edit Contract
              </button>
              
              <button className="inline-flex items-center px-4 py-2 border border-red-300 rounded-md shadow-sm text-sm font-medium text-red-700 bg-white hover:bg-red-50">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </button>
            </div>
          </div>
        </div>

        {/* Contract Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Information */}
          <div className="lg:col-span-2 space-y-6">
            {/* Overview */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Contract Overview</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contract Type</label>
                  <div className="flex items-center text-sm text-gray-900">
                    <Building className="w-4 h-4 text-gray-400 mr-2" />
                    {contract.contract_type_id ? `Type ID: ${contract.contract_type_id.slice(-6)}` : 'Not specified'}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contracting Entity</label>
                  <div className="flex items-center text-sm text-gray-900">
                    <Building className="w-4 h-4 text-gray-400 mr-2" />
                    {contract.contracting_entity || 'Not specified'}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Payer Organization</label>
                  <div className="flex items-center text-sm text-gray-900">
                    <Users className="w-4 h-4 text-gray-400 mr-2" />
                    Payor ID: {contract.payor_organization_id.slice(-6)}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contract State</label>
                  <div className="flex items-center text-sm text-gray-900">
                    <MapPin className="w-4 h-4 text-gray-400 mr-2" />
                    {contract.contract_state || 'Not specified'}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                  <div className="flex items-center text-sm text-gray-900">
                    <Calendar className="w-4 h-4 text-gray-400 mr-2" />
                    {formatDate(contract.start_date)}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                  <div className="flex items-center text-sm text-gray-900">
                    <Calendar className="w-4 h-4 text-gray-400 mr-2" />
                    {contract.is_evergreen ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Evergreen Contract
                      </span>
                    ) : (
                      contract.end_date ? formatDate(contract.end_date) : 'Not set'
                    )}
                  </div>
                </div>
              </div>
              
              {contract.description && (
                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                  <p className="text-sm text-gray-900">{contract.description}</p>
                </div>
              )}
            </div>

            {/* Contract Terms */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Contract Terms</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Auto Renewal</label>
                  <div className="text-sm text-gray-900">
                    {contract.auto_renewal ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Enabled
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        Disabled
                      </span>
                    )}
                  </div>
                </div>
                
                {contract.termination_notice_days && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Termination Notice</label>
                    <div className="text-sm text-gray-900">
                      {contract.termination_notice_days} days
                    </div>
                  </div>
                )}
                
                {contract.renewal_terms && (
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Renewal Terms</label>
                    <p className="text-sm text-gray-900">{contract.renewal_terms}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Associated Entities */}
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Associated Entities</h2>
              
              <div className="space-y-4">
                {contract.hospitals.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Hospitals ({contract.hospitals.length})</label>
                    <div className="flex flex-wrap gap-2">
                      {contract.hospitals.map((hospital, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                        >
                          {hospital}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {contract.contract_sites.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Contract Sites ({contract.contract_sites.length})</label>
                    <div className="flex flex-wrap gap-2">
                      {contract.contract_sites.map((site, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
                        >
                          {site}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {contract.financial_classes.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Financial Classes ({contract.financial_classes.length})</label>
                    <div className="flex flex-wrap gap-2">
                      {contract.financial_classes.map((fc, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800"
                        >
                          <DollarSign className="w-3 h-3 mr-1" />
                          {fc}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                
                {contract.tags.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Tags ({contract.tags.length})</label>
                    <div className="flex flex-wrap gap-2">
                      {contract.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h3>
              
              <div className="space-y-3">
                <button className="w-full inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700">
                  <BarChart3 className="w-4 h-4 mr-2" />
                  View Analytics
                </button>
                
                <button className="w-full inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
                  <Download className="w-4 h-4 mr-2" />
                  Download Contract
                </button>
                
                <button className="w-full inline-flex items-center justify-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50">
                  <Eye className="w-4 h-4 mr-2" />
                  View Documents
                </button>
              </div>
            </div>

            {/* Contract Files */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Documents ({contract.files.length})</h3>
              
              {contract.files.length > 0 ? (
                <div className="space-y-3">
                  {contract.files.map((file) => (
                    <div key={file.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-md">
                      <div className="flex items-center min-w-0 flex-1">
                        <FileText className="w-4 h-4 text-gray-400 mr-3 flex-shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {file.filename}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatFileSize(file.size)} • {formatDate(file.upload_date)}
                          </p>
                        </div>
                      </div>
                      <button className="ml-3 inline-flex items-center px-2 py-1 border border-gray-300 rounded text-xs font-medium text-gray-700 bg-white hover:bg-gray-50">
                        <Download className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No documents uploaded</p>
              )}
            </div>

            {/* Metadata */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Contract Metadata</h3>
              
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Created</label>
                  <p className="text-sm text-gray-900">
                    {formatDate(contract.created_at)}
                    {contract.created_by && <span className="text-gray-500"> by {contract.created_by}</span>}
                  </p>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Last Updated</label>
                  <p className="text-sm text-gray-900">
                    {formatDate(contract.updated_at)}
                    {contract.updated_by && <span className="text-gray-500"> by {contract.updated_by}</span>}
                  </p>
                </div>
                
                {contract.assigned_specialist_id && (
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Assigned Specialist</label>
                    <p className="text-sm text-gray-900">ID: {contract.assigned_specialist_id.slice(-6)}</p>
                  </div>
                )}
                
                {contract.negotiator_id && (
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Negotiator</label>
                    <p className="text-sm text-gray-900">ID: {contract.negotiator_id.slice(-6)}</p>
                  </div>
                )}
                
                {contract.days_until_expiration !== undefined && (
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Days Until Expiration</label>
                    <p className={`text-sm font-medium ${
                      contract.days_until_expiration <= 30 ? 'text-red-600' :
                      contract.days_until_expiration <= 90 ? 'text-yellow-600' :
                      'text-green-600'
                    }`}>
                      {contract.days_until_expiration} days
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
