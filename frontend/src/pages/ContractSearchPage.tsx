import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Header from '../components/Header'
import { HealthcareContractService } from '../lib/healthcare-contract-service'
import { HealthcareContract, ContractSearchFilters } from '../types/healthcare-contract'
import { 
  Search, 
  Filter, 
  Download, 
  Upload, 
  Eye, 
  MoreVertical, 
  FileText,
  AlertTriangle,
  CheckCircle,
  Clock,
  ChevronDown,
  X,
  Brain
} from 'lucide-react'

export default function ContractSearchPage() {
  const [contracts, setContracts] = useState<HealthcareContract[]>([])
  const [loading, setLoading] = useState(true)
  const [error] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [selectedContracts, setSelectedContracts] = useState<Set<string>>(new Set())
  const [sortConfig, setSortConfig] = useState<{
    key: keyof HealthcareContract
    direction: 'asc' | 'desc'
  }>({ key: 'updated_at', direction: 'desc' })

  // Filter states
  const [filters, setFilters] = useState<ContractSearchFilters>({
    status: [],
    payor_ids: [],
    is_evergreen: undefined,
    is_active: undefined
  })

  // Load contracts from API
  useEffect(() => {
    const loadContracts = async () => {
      try {
        setLoading(true)
        const response = await HealthcareContractService.searchContracts({
          query: searchTerm || undefined,
          ...filters
        })
        setContracts(response.contracts)
      } catch (err) {
        console.error('Error loading contracts:', err)
        // Fallback to mock data if API fails
        const mockContracts: HealthcareContract[] = [
          {
            id: '1',
            name: 'Blue Cross Blue Shield - General Hospital Contract 2024',
            description: 'Primary payor contract covering inpatient and outpatient services',
            payor_id: 'payor-001',
            payor_name: 'Blue Cross Blue Shield',
            effective_date: '2024-01-01',
            expiration_date: '2024-12-31',
            is_evergreen: false,
            contract_type: 'Professional' as any,
            status: 'ACTIVE' as any,
            contract_terms: {
              payment_terms: {
                remit_address: '123 Payment St',
                payment_method: 'ACH' as any,
                payment_schedule: 'Monthly',
                net_payment_days: 30
              }
            },
            files: [
              { id: 'f1', filename: 'BCBS_Contract_2024.pdf', content_type: 'application/pdf', file_size: 1024000, file_type: 'BASE_AGREEMENT' as any, upload_date: '2024-01-01', checksum: 'abc123', storage_path: '/path/to/file' },
              { id: 'f2', filename: 'Amendment_Q2_2024.pdf', content_type: 'application/pdf', file_size: 512000, file_type: 'AMENDMENT' as any, upload_date: '2024-04-01', checksum: 'def456', storage_path: '/path/to/file2' }
            ],
            tags: ['BCBS', 'commercial', 'inpatient'],
            hospitals: ['General Hospital', 'Community Medical'],
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-07-15T00:00:00Z',
            created_by: 'user-001',
            auto_renewal: false,
            is_active: true,
            days_until_expiration: 120
          },
          {
            id: '2',
            name: 'Medicare Advantage - City Medical Center',
            description: 'Government payor contract for Medicare Advantage members',
            payor_id: 'payor-002',
            payor_name: 'Medicare Advantage',
            effective_date: '2024-03-01',
            expiration_date: '2025-02-28',
            is_evergreen: false,
            contract_type: 'Facility' as any,
            status: 'ACTIVE' as any,
            contract_terms: {
              payment_terms: {
                remit_address: '456 Government Way',
                payment_method: 'ACH' as any,
                payment_schedule: 'Bi-weekly',
                net_payment_days: 14
              }
            },
            files: [
              { id: 'f3', filename: 'Medicare_Contract_2024.pdf', content_type: 'application/pdf', file_size: 2048000, file_type: 'BASE_AGREEMENT' as any, upload_date: '2024-03-01', checksum: 'ghi789', storage_path: '/path/to/file3' }
            ],
            tags: ['Medicare', 'government', 'advantage'],
            hospitals: ['City Medical Center'],
            created_at: '2024-03-01T00:00:00Z',
            updated_at: '2024-06-22T00:00:00Z',
            created_by: 'user-002',
            auto_renewal: false,
            is_active: true,
            days_until_expiration: 45
          },
          {
            id: '3',
            name: 'Aetna Professional Services Agreement',
            description: 'Comprehensive professional services contract with Aetna',
            payor_id: 'payor-003',
            payor_name: 'Aetna',
            effective_date: '2023-01-01',
            expiration_date: undefined,
            is_evergreen: true,
            contract_type: 'Professional' as any,
            status: 'ACTIVE' as any,
            contract_terms: {
              payment_terms: {
                remit_address: '789 Insurance Ave',
                payment_method: 'ACH' as any,
                payment_schedule: 'Monthly',
                net_payment_days: 30
              }
            },
            files: [
              { id: 'f4', filename: 'Aetna_Evergreen_Contract.pdf', content_type: 'application/pdf', file_size: 1536000, file_type: 'BASE_AGREEMENT' as any, upload_date: '2023-01-01', checksum: 'jkl012', storage_path: '/path/to/file4' }
            ],
            tags: ['Aetna', 'commercial', 'evergreen'],
            hospitals: ['Regional Health System'],
            created_at: '2023-01-01T00:00:00Z',
            updated_at: '2024-05-10T00:00:00Z',
            created_by: 'user-003',
            auto_renewal: true,
            is_active: true,
            days_until_expiration: 0
          }
        ]
        setContracts(mockContracts)
      } finally {
        setLoading(false)
      }
    }

    loadContracts()
  }, [searchTerm, filters])

  // Filter and search logic
  const filteredContracts = contracts.filter(contract => {
    const matchesSearch = 
      contract.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      contract.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (contract.payor_name || '').toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = !filters.status?.length || filters.status.includes(contract.status)
    const matchesPayor = !filters.payor_ids?.length || filters.payor_ids.includes(contract.payor_id)
    const matchesEvergreen = filters.is_evergreen === undefined || contract.is_evergreen === filters.is_evergreen
    const matchesActive = filters.is_active === undefined || contract.is_active === filters.is_active

    return matchesSearch && matchesStatus && matchesPayor && matchesEvergreen && matchesActive
  })

  // Sorting logic
  const sortedContracts = [...filteredContracts].sort((a, b) => {
    const aValue = a[sortConfig.key]
    const bValue = b[sortConfig.key]
    
    if (aValue === null || aValue === undefined) return 1
    if (bValue === null || bValue === undefined) return -1
    
    if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1
    if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1
    return 0
  })

  const handleSort = (key: keyof HealthcareContract) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  const handleContractSelect = (contractId: string, checked: boolean) => {
    const newSelected = new Set(selectedContracts)
    if (checked) {
      newSelected.add(contractId)
    } else {
      newSelected.delete(contractId)
    }
    setSelectedContracts(newSelected)
  }

  const handleIntelligenceSearchToggle = async (contractId: string) => {
    try {
      const contract = contracts.find(c => c.id === contractId)
      if (!contract) return
      
      const enabled = !contract.tags.includes('ai-enabled')
      await HealthcareContractService.toggleIntelligenceSearch(contractId, enabled)
      
      // Update local state
      setContracts(prev => prev.map(c => 
        c.id === contractId 
          ? { ...c, tags: enabled 
              ? [...c.tags, 'ai-enabled']
              : c.tags.filter(tag => tag !== 'ai-enabled') }
          : c
      ))
    } catch (error) {
      console.error('Error toggling intelligence search:', error)
      // For now, just update local state as fallback
      setContracts(prev => prev.map(contract => 
        contract.id === contractId 
          ? { ...contract, tags: contract.tags.includes('ai-enabled') 
              ? contract.tags.filter(tag => tag !== 'ai-enabled')
              : [...contract.tags, 'ai-enabled'] }
          : contract
      ))
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'EXPIRED':
      case 'TERMINATED': 
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      case 'PENDING_REVIEW':
      case 'UNDER_NEGOTIATION':
      case 'PENDING_SIGNATURE': 
        return <Clock className="h-4 w-4 text-yellow-500" />
      case 'ACTIVE': 
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'SUSPENDED': 
        return <Clock className="h-4 w-4 text-blue-500" />
      default: 
        return <FileText className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'EXPIRED':
      case 'TERMINATED': 
        return 'bg-red-100 text-red-800 border-red-200'
      case 'PENDING_REVIEW':
      case 'UNDER_NEGOTIATION':
      case 'PENDING_SIGNATURE': 
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'ACTIVE': 
        return 'bg-green-100 text-green-800 border-green-200'
      case 'SUSPENDED': 
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'DRAFT': 
        return 'bg-gray-100 text-gray-800 border-gray-200'
      default: 
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'N/A'
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const clearAllFilters = () => {
    setFilters({
      status: [],
      payor_ids: [],
      is_evergreen: undefined,
      is_active: undefined
    })
    setSearchTerm('')
  }

  // Get unique values for filter dropdowns
  const uniquePayors = [...new Set(contracts.map(c => c.payor_name || 'Unknown'))]
  const uniqueStatuses = [...new Set(contracts.map(c => c.status))]

  const stats = {
    total: contracts.length,
    active: contracts.filter(c => c.status === 'ACTIVE').length,
    warning: contracts.filter(c => c.days_until_expiration > 0 && c.days_until_expiration <= 90).length,
    critical: contracts.filter(c => c.days_until_expiration > 0 && c.days_until_expiration <= 30).length,
    intelligence: contracts.filter(c => c.tags.includes('ai-enabled')).length
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Contract Search</h1>
              <p className="text-gray-600">Search and manage all healthcare contracts with advanced filtering</p>
            </div>
            <div className="flex gap-3">
              <Link 
                to="/contracts/upload"
                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload Contract
              </Link>
              <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                <Download className="h-4 w-4 mr-2" />
                Export Selected
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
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
              <CheckCircle className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Active</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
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
              <AlertTriangle className="h-8 w-8 text-red-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Critical</p>
                <p className="text-2xl font-bold text-red-600">{stats.critical}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <Brain className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">AI Search</p>
                <p className="text-2xl font-bold text-purple-600">{stats.intelligence}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow mb-6 p-6">
          <div className="flex flex-col gap-4">
            {/* Main search bar */}
            <div className="flex gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <input
                    type="text"
                    placeholder="Search by contract name, ID, or payor..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
              
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center px-4 py-2 border rounded-lg transition-colors ${
                  showFilters ? 'bg-blue-50 border-blue-200 text-blue-700' : 'border-gray-300 hover:bg-gray-50'
                }`}
              >
                <Filter className="h-4 w-4 mr-2" />
                Filters
                <ChevronDown className={`h-4 w-4 ml-2 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
              </button>

              {((filters.status?.length || 0) > 0 || (filters.payor_ids?.length || 0) > 0 || filters.is_evergreen !== undefined || searchTerm) && (
                <button
                  onClick={clearAllFilters}
                  className="flex items-center px-4 py-2 text-gray-600 hover:text-gray-800"
                >
                  <X className="h-4 w-4 mr-1" />
                  Clear All
                </button>
              )}
            </div>

            {/* Advanced filters */}
            {showFilters && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-gray-200">
                {/* Status filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <div className="space-y-2">
                    {uniqueStatuses.map(status => (
                      <label key={status} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={(filters.status || []).includes(status)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFilters(prev => ({ ...prev, status: [...(prev.status || []), status] }))
                            } else {
                              setFilters(prev => ({ ...prev, status: (prev.status || []).filter(s => s !== status) }))
                            }
                          }}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm capitalize">{status.toLowerCase().replace('_', ' ')}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Payor filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Payor</label>
                  <div className="space-y-2">
                    {uniquePayors.map(payor => (
                      <label key={payor} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={(filters.payor_ids || []).includes(payor)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFilters(prev => ({ ...prev, payor_ids: [...(prev.payor_ids || []), payor] }))
                            } else {
                              setFilters(prev => ({ ...prev, payor_ids: (prev.payor_ids || []).filter(p => p !== payor) }))
                            }
                          }}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm">{payor}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Evergreen filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Contract Type</label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="evergreen"
                        checked={filters.is_evergreen === true}
                        onChange={() => setFilters(prev => ({ ...prev, is_evergreen: true }))}
                        className="border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm">Evergreen</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="evergreen"
                        checked={filters.is_evergreen === false}
                        onChange={() => setFilters(prev => ({ ...prev, is_evergreen: false }))}
                        className="border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm">Fixed Term</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="evergreen"
                        checked={filters.is_evergreen === undefined}
                        onChange={() => setFilters(prev => ({ ...prev, is_evergreen: undefined }))}
                        className="border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm">All</span>
                    </label>
                  </div>
                </div>

                {/* Intelligence Search filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">AI Search Status</label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="intelligence"
                        checked={filters.is_active === true}
                        onChange={() => setFilters(prev => ({ ...prev, is_active: true }))}
                        className="border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm">Active Contracts</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="intelligence"
                        checked={filters.is_active === false}
                        onChange={() => setFilters(prev => ({ ...prev, is_active: false }))}
                        className="border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm">Inactive Contracts</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="intelligence"
                        checked={filters.is_active === undefined}
                        onChange={() => setFilters(prev => ({ ...prev, is_active: undefined }))}
                        className="border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="ml-2 text-sm">All</span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Results count */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-gray-600">
            Showing {sortedContracts.length} of {contracts.length} contracts
            {selectedContracts.size > 0 && (
              <span className="ml-2 font-medium">({selectedContracts.size} selected)</span>
            )}
          </p>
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
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={selectedContracts.size === sortedContracts.length && sortedContracts.length > 0}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedContracts(new Set(sortedContracts.map(c => c.id)))
                          } else {
                            setSelectedContracts(new Set())
                          }
                        }}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('name')}
                    >
                      Contract Name
                      {sortConfig.key === 'name' && (
                        <span className="ml-1">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                      )}
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('payor_name')}
                    >
                      Payor
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('effective_date')}
                    >
                      Start Date
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('expiration_date')}
                    >
                      Next Renew Date
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('updated_at')}
                    >
                      Last Update Date
                    </th>
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('status')}
                    >
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      View Contract
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Action
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Add to Intelligence Search
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {sortedContracts.map((contract) => (
                    <tr key={contract.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={selectedContracts.has(contract.id)}
                          onChange={(e) => handleContractSelect(contract.id, e.target.checked)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-start">
                          <FileText className="h-5 w-5 text-gray-400 mr-3 mt-0.5 flex-shrink-0" />
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {contract.name}
                            </div>
                            <div className="text-sm text-gray-500">
                              ID: {contract.id}
                            </div>
                            <div className="text-sm text-gray-500">
                              {contract.contract_type.replace('_', ' ')} • {contract.description || 'No description'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">{contract.payor_name || 'Unknown Payor'}</div>
                        <div className="text-sm text-gray-500">
                          {contract.hospitals.length} hospital{contract.hospitals.length !== 1 ? 's' : ''}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {formatDate(contract.effective_date)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {contract.is_evergreen ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Evergreen
                          </span>
                        ) : (
                          formatDate(contract.expiration_date)
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {formatDate(contract.updated_at)}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(contract.status)}`}>
                          {getStatusIcon(contract.status)}
                          <span className="ml-1 capitalize">{contract.status.toLowerCase().replace('_', ' ')}</span>
                        </span>
                        {!contract.is_evergreen && contract.days_until_expiration > 0 && contract.days_until_expiration <= 90 && (
                          <div className="text-xs text-gray-500 mt-1">
                            {contract.days_until_expiration} days to expiry
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          className="flex items-center px-3 py-1.5 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-md transition-colors"
                          onClick={() => {
                            // Handle view contract
                            console.log('View contract:', contract.id)
                          }}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </button>
                      </td>
                      <td className="px-6 py-4">
                        <div className="relative">
                          <button className="flex items-center p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-md">
                            <MoreVertical className="h-4 w-4" />
                          </button>
                          {/* Dropdown menu would go here */}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleIntelligenceSearchToggle(contract.id)}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 ${
                            contract.tags.includes('ai-enabled') ? 'bg-purple-600' : 'bg-gray-200'
                          }`}
                        >
                          <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            contract.tags.includes('ai-enabled') ? 'translate-x-6' : 'translate-x-1'
                          }`} />
                        </button>
                        {contract.tags.includes('ai-enabled') && (
                          <div className="flex items-center mt-1">
                            <Brain className="h-3 w-3 text-purple-600 mr-1" />
                            <span className="text-xs text-purple-600">AI Enabled</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {sortedContracts.length === 0 && !loading && !error && (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No contracts found</h3>
                  <p className="text-gray-600">Try adjusting your search or filter criteria</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
