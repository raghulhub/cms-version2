import { useState, useEffect } from 'react'
import Header from '../components/Header'
import { Link } from 'react-router-dom'
import { ContractTypeMapper } from '../types/contractTypeMapper'
import { 
  FileText, 
  Calendar, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  Search,
  Download,
  Upload,
  Eye
} from 'lucide-react'

// Enhanced Contract interface to match our backend schema
interface EnhancedContract {
  id?: string // primary ID field
  _id?: string
  contract_number: string
  contract_name?: string
  payer: string
  payor?: string // legacy field
  contracting_entity: string
  contract_type: string
  contract_state?: string
  base_agreement_effective_date: string
  expiration_date?: string
  is_evergreen?: boolean
  status: string
  contract_value?: string
  description?: string
  hospitals_in_scope?: string[]
  financial_classes?: string[]
  document_count?: number
  daysToExpiry?: number
  value?: string
  type?: string
  renewalDueDate?: string
  contractId?: string // legacy field
}

export default function ContractsPage() {
  const [contracts, setContracts] = useState<EnhancedContract[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'critical' | 'warning' | 'upcoming'>('all')

  useEffect(() => {
    fetchContracts()
  }, [])

  const fetchContracts = async () => {
    try {
      setLoading(true)
      
      // Fetch real data from the API
      const response = await fetch('/api/contracts/')
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      const data = await response.json()
      
      // Transform the API data to match our frontend interface
      const transformedContracts: EnhancedContract[] = data.map((contract: any) => {
        // Calculate days to expiry
        let daysToExpiry = 0
        let status = 'upcoming'
        
        if (contract.expiration_date) {
          const expiryDate = new Date(contract.expiration_date)
          const today = new Date()
          daysToExpiry = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
          
          if (daysToExpiry <= 30) {
            status = 'critical'
          } else if (daysToExpiry <= 90) {
            status = 'warning'
          } else {
            status = 'upcoming'
          }
        }
        
        return {
          id: contract._id || contract.id,
          contractId: contract.contract_number,
          contract_number: contract.contract_number,
          payer: contract.payor_name || contract.payer,
          payor: contract.payor_name || contract.payer,
          contracting_entity: contract.contracting_entity,
          contract_type: contract.contract_type,
          type: contract.contract_type,
          status: contract.urgency_status || status,
          value: contract.contract_value,
          contract_value: contract.contract_value,
          renewalDueDate: contract.expiration_date || contract.renewal_due_date,
          expiration_date: contract.expiration_date,
          base_agreement_effective_date: contract.base_agreement_effective_date || contract.effective_date,
          daysToExpiry: contract.days_to_expiry || daysToExpiry,
          hospitals_in_scope: contract.hospitals_in_scope || [],
          financial_classes: contract.financial_classes || []
        }
      })
      
      setContracts(transformedContracts)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch contracts')
      console.error('Error fetching contracts:', err)
    } finally {
      setLoading(false)
    }
  }

  const filteredContracts = contracts.filter(contract => {
    const matchesSearch = (contract.payer || contract.payor || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (contract.contract_number || contract.contractId || '').toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || contract.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'critical': return 'bg-red-100 text-red-800'
      case 'warning': return 'bg-yellow-100 text-yellow-800'
      case 'upcoming': return 'bg-blue-100 text-blue-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'critical': return <AlertTriangle className="h-4 w-4" />
      case 'warning': return <Clock className="h-4 w-4" />
      case 'upcoming': return <Calendar className="h-4 w-4" />
      default: return <CheckCircle className="h-4 w-4" />
    }
  }

  const stats = {
    total: contracts.length,
    critical: contracts.filter(c => c.status === 'critical').length,
    warning: contracts.filter(c => c.status === 'warning').length,
    upcoming: contracts.filter(c => c.status === 'upcoming').length
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Contract Management</h1>
          <p className="text-gray-600">Monitor and manage all your healthcare contracts</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <FileText className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Contracts</p>
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <AlertTriangle className="h-8 w-8 text-red-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Critical</p>
                <p className="text-2xl font-bold text-red-600">{stats.critical}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <Clock className="h-8 w-8 text-yellow-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Warning</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.warning}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <Calendar className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Upcoming</p>
                <p className="text-2xl font-bold text-blue-600">{stats.upcoming}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-lg shadow mb-6 p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Search by payor or contract ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            
            <div className="flex gap-4">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Status</option>
                <option value="critical">Critical</option>
                <option value="warning">Warning</option>
                <option value="upcoming">Upcoming</option>
              </select>
              
              <Link 
                to="/contracts/upload"
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload Contract
              </Link>
              
              <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                <Download className="h-4 w-4 mr-2" />
                Export
              </button>
            </div>
          </div>
        </div>

        {/* Contracts Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-3 text-gray-600">Loading contracts...</span>
            </div>
          ) : error ? (
            <div className="p-6 text-center">
              <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Contracts</h3>
              <p className="text-gray-600 mb-4">{error}</p>
              <button 
                onClick={fetchContracts}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
              >
                Retry
              </button>
            </div>
          ) : (
            <>
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">
                  Contracts ({filteredContracts.length})
                </h3>
              </div>
              
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Contract
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Payor
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Value
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Renewal Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Days to Expiry
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredContracts.map((contract) => (
                      <tr key={contract._id || contract.contractId || contract.contract_number} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <FileText className="h-5 w-5 text-gray-400 mr-3" />
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {contract.contract_number || contract.contractId}
                              </div>
                              <div className="text-sm text-gray-500">
                                {ContractTypeMapper.getDisplayName(contract.contract_type || contract.type || '')}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {contract.payer || contract.payor}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">
                          {contract.contract_value || contract.value || 'Not specified'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {(contract.expiration_date || contract.renewalDueDate) ? 
                            new Date(contract.expiration_date || contract.renewalDueDate!).toLocaleDateString() : 
                            'Not specified'
                          }
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(contract.status)}`}>
                            {getStatusIcon(contract.status)}
                            <span className="ml-1 capitalize">{contract.status}</span>
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          <div className="flex items-center">
                            <span className={`font-medium ${
                              (contract.daysToExpiry || 0) <= 30 ? 'text-red-600' :
                              (contract.daysToExpiry || 0) <= 90 ? 'text-yellow-600' : 'text-green-600'
                            }`}>
                              {contract.daysToExpiry || 'N/A'}
                            </span>
                            <span className="ml-1 text-gray-500">days</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <Link 
                            to={`/contract-view?id=${contract.id || contract._id || contract.contractId}`}
                            className="text-blue-600 hover:text-blue-900 inline-flex items-center p-2 rounded-full hover:bg-blue-50 transition-colors"
                            title="View Contract Timeline"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {filteredContracts.length === 0 && !loading && !error && (
                  <div className="text-center py-12">
                    <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No contracts found</h3>
                    <p className="text-gray-600">Try adjusting your search or filter criteria</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
