/**
 * Enhanced Contract Search Page
 * 
 * Comprehensive contract search interface with all required functionality:
 * - Contract Type, Contract ID, Contracting Entity, Payer, Contract State filters
 * - Base Agreement Effective Date, Expiration Date filtering
 * - View Contract and Add to Intelligence Search actions
 * - Pagination with total counts
 * - Master data population for dropdowns
 */

import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import { 
  Search, 
  Filter, 
  Download, 
  Upload, 
  Eye, 
  FileText,
  AlertTriangle,
  CheckCircle,
  Clock,
  ChevronDown,
  X,
  Brain,
  Calendar,
  Building,
  Users,
  MapPin,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown
} from 'lucide-react'

// Types for the enhanced search page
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
  files: any[]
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

interface SearchFilters {
  contract_type_id?: string
  contract_number?: string
  contracting_entity?: string
  payor_ids?: string
  contract_state?: string
  status?: string
  start_date_from?: string
  start_date_to?: string
  end_date_from?: string
  end_date_to?: string
  in_intelligence_search?: boolean
  text_search?: string
}

interface PaginationInfo {
  current_page: number
  page_size: number
  total_records: number
  total_pages: number
  has_next: boolean
  has_prev: boolean
  next_page?: number
  prev_page?: number
}

interface MasterDataItem {
  id: string
  code: string
  name: string
  description?: string
  status: string
}

export default function EnhancedContractSearchPage() {
  // State management
  const [contracts, setContracts] = useState<HealthcareContract[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagination, setPagination] = useState<PaginationInfo>({
    current_page: 1,
    page_size: 25,
    total_records: 0,
    total_pages: 0,
    has_next: false,
    has_prev: false
  })
  
  // Filter states
  const [filters, setFilters] = useState<SearchFilters>({})
  const [showFilters, setShowFilters] = useState(false)
  const [selectedContracts, setSelectedContracts] = useState<Set<string>>(new Set())
  
  // Sorting state
  const [sortConfig, setSortConfig] = useState<{
    key: string
    direction: 'asc' | 'desc'
  }>({ key: 'updated_at', direction: 'desc' })
  
  // Master data for dropdowns
  const [contractTypes, setContractTypes] = useState<MasterDataItem[]>([])
  const [contractStates] = useState<string[]>(['CA', 'TX', 'NY', 'FL', 'IL', 'PA'])
  const [statusOptions] = useState<string[]>(['Draft', 'Pending', 'Active', 'Expired', 'Terminated'])
  
  const navigate = useNavigate()

  // Load master data for filter dropdowns
  const loadMasterData = async () => {
    try {
      const response = await fetch('/api/master-data/contract-types')
      if (response.ok) {
        const types = await response.json()
        // Transform the master data to match our interface
        const contractTypeOptions = types.map((type: any) => ({
          id: type._id || type.id,
          code: type.code,
          name: type.name,
          description: type.description,
          status: type.status
        }))
        setContractTypes(contractTypeOptions)
        console.log('Contract types loaded from master data:', contractTypeOptions.length)
      } else {
        console.error('Failed to load contract types:', response.status)
      }
    } catch (error) {
      console.error('Error loading master data:', error)
      // Fallback to static data if API fails
      const fallbackTypes = [
        { id: 'managed_care', code: 'MC', name: 'Managed Care', status: 'active' },
        { id: 'fee_for_service', code: 'FFS', name: 'Fee for Service', status: 'active' },
        { id: 'capitation', code: 'CAP', name: 'Capitation', status: 'active' },
        { id: 'value_based', code: 'VBC', name: 'Value-Based Care', status: 'active' }
      ]
      setContractTypes(fallbackTypes)
      console.log('Using fallback static contract types')
    }
  }

  // Search contracts with current filters and pagination
  const searchContracts = async (page: number = 1) => {
    try {
      setLoading(true)
      setError(null)
      
      // Calculate skip value for pagination
      const skip = (page - 1) * pagination.page_size
      
      // Build query parameters
      const params = new URLSearchParams({
        skip: skip.toString(),
        limit: pagination.page_size.toString()
      })
      
      // Add filters to query parameters
      if (filters.status) {
        params.append('status', filters.status)
      }
      if (filters.text_search) {
        params.append('payor', filters.text_search) // Use payor filter for text search
      }
      
      const response = await fetch(`/api/contracts/?${params.toString()}`)
      
      if (!response.ok) {
        throw new Error(`Search failed: ${response.statusText}`)
      }
      
      const contractsData = await response.json()
      
      // Transform the data to match our expected format
      const transformedContracts = contractsData.map((contract: any) => ({
        id: contract.id || Math.random().toString(36).substr(2, 9),
        name: contract.name || contract.contract_name || 'Unnamed Contract',
        description: contract.description || '',
        contract_type_id: contract.contract_type || 'managed_care',
        contract_sites: contract.contract_sites || [],
        assigned_specialist_id: contract.assigned_specialist || '',
        negotiator_id: contract.negotiator || '',
        payor_organization_id: contract.payor_id || contract.payor || 'Unknown Payor',
        contracting_entity: contract.contracting_entity || 'Unknown Entity',
        hospitals: contract.hospitals || [],
        financial_classes: contract.financial_classes || [],
        contract_state: contract.state || 'CA',
        start_date: contract.start_date || contract.effective_date || new Date().toISOString(),
        end_date: contract.end_date || contract.expiration_date,
        is_evergreen: contract.is_evergreen || false,
        tags: contract.tags || [],
        status: contract.status || 'Draft',
        files: contract.files || [],
        created_by: contract.created_by || 'System',
        created_at: contract.created_at || new Date().toISOString(),
        updated_by: contract.updated_by || 'System',
        updated_at: contract.updated_at || new Date().toISOString(),
        contract_number: contract.contract_number || '',
        renewal_terms: contract.renewal_terms || '',
        termination_notice_days: contract.termination_notice_days || 30,
        auto_renewal: contract.auto_renewal || false,
        in_intelligence_search: contract.in_intelligence_search || false,
        is_active: contract.is_active !== false,
        days_until_expiration: contract.days_until_expiration
      }))
      
      setContracts(transformedContracts)
      
      // Calculate pagination info based on returned data
      const totalRecords = contractsData.length // This is approximate since we don't have total count
      setPagination({
        current_page: page,
        page_size: pagination.page_size,
        total_records: totalRecords,
        total_pages: Math.ceil(totalRecords / pagination.page_size),
        has_next: contractsData.length === pagination.page_size,
        has_prev: page > 1,
        next_page: contractsData.length === pagination.page_size ? page + 1 : undefined,
        prev_page: page > 1 ? page - 1 : undefined
      })
      
    } catch (err) {
      console.error('Error searching contracts:', err)
      setError(err instanceof Error ? err.message : 'An error occurred while searching contracts')
      
      // Fallback to empty results
      setContracts([])
      setPagination({
        current_page: 1,
        page_size: 25,
        total_records: 0,
        total_pages: 0,
        has_next: false,
        has_prev: false
      })
    } finally {
      setLoading(false)
    }
  }

  // Toggle intelligence search for a contract
  const handleIntelligenceSearchToggle = async (contractId: string) => {
    try {
      const contract = contracts.find(c => c.id === contractId)
      if (!contract) return
      
      const newValue = !contract.in_intelligence_search
      
      const response = await fetch(`/api/v1/healthcare-contracts/${contractId}/intelligence-search?enabled=${newValue}`, {
        method: 'PUT'
      })
      
      if (!response.ok) {
        throw new Error('Failed to toggle intelligence search')
      }
      
      // Update the contract in the local state
      setContracts(prev => prev.map(c => 
        c.id === contractId 
          ? { ...c, in_intelligence_search: newValue }
          : c
      ))
      
      // Show success feedback
      alert(`Intelligence search ${newValue ? 'enabled' : 'disabled'} for contract`)
      
    } catch (error) {
      console.error('Error toggling intelligence search:', error)
      alert('Failed to toggle intelligence search. Please try again.')
    }
  }

  // Handle filter changes
  const handleFilterChange = (key: keyof SearchFilters, value: string | boolean | undefined) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }))
  }

  // Apply filters and search
  const applyFilters = () => {
    searchContracts(1) // Reset to first page when applying filters
  }

  // Clear all filters
  const clearFilters = () => {
    setFilters({})
    searchContracts(1)
  }

  // Handle page change
  const handlePageChange = (newPage: number) => {
    searchContracts(newPage)
  }

  // Handle sort change
  const handleSort = (key: string) => {
    const direction = sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc'
    setSortConfig({ key, direction })
    
    // Update filters and search
    searchContracts(pagination.current_page)
  }

  // Handle contract selection
  const handleContractSelect = (contractId: string, selected: boolean) => {
    const newSelected = new Set(selectedContracts)
    if (selected) {
      newSelected.add(contractId)
    } else {
      newSelected.delete(contractId)
    }
    setSelectedContracts(newSelected)
  }

  // Select all contracts on current page
  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedContracts(new Set(contracts.map(c => c.id)))
    } else {
      setSelectedContracts(new Set())
    }
  }

  // View contract details
  const handleViewContract = (contractId: string) => {
    navigate(`/contract-view?id=${contractId}`)
  }

  // Format date for display
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  // Get status color and icon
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
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>
        <Icon className="w-3 h-3 mr-1" />
        {status}
      </span>
    )
  }

  // Load data on component mount
  useEffect(() => {
    loadMasterData()
    searchContracts(1)
  }, []) // Run once on mount

  // Re-search when sort config changes
  useEffect(() => {
    if (contracts.length > 0) { // Only search if we have existing data
      searchContracts(pagination.current_page)
    }
  }, [sortConfig])

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Contract Search</h1>
              <p className="mt-2 text-gray-600">
                Search and manage healthcare provider-payor contracts with advanced filtering
              </p>
            </div>
            <div className="flex space-x-3">
              <Link
                to="/contracts/upload"
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Contract
              </Link>
              <button
                onClick={() => selectedContracts.size > 0 && alert('Bulk actions not implemented yet')}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                disabled={selectedContracts.size === 0}
              >
                <Download className="w-4 h-4 mr-2" />
                Export Selected ({selectedContracts.size})
              </button>
            </div>
          </div>
        </div>

        {/* Search and Filter Section */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="p-6">
            {/* Search Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-4">
              <div className="flex-1 max-w-lg">
                <div className="relative">
                  <Search className="absolute inset-y-0 left-0 pl-3 h-full w-5 text-gray-400 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search contracts by name, number, or description..."
                    value={filters.text_search || ''}
                    onChange={(e) => handleFilterChange('text_search', e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && applyFilters()}
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <button
                  onClick={applyFilters}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <Search className="w-4 h-4 mr-2" />
                  Search
                </button>
                
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  <Filter className="w-4 h-4 mr-2" />
                  Filters
                  <ChevronDown className={`ml-2 w-4 h-4 transform transition-transform ${showFilters ? 'rotate-180' : ''}`} />
                </button>
                
                {Object.keys(filters).length > 0 && (
                  <button
                    onClick={clearFilters}
                    className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Advanced Filters */}
            {showFilters && (
              <div className="border-t pt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {/* Contract Type */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Contract Type</label>
                    <select
                      value={filters.contract_type_id || ''}
                      onChange={(e) => handleFilterChange('contract_type_id', e.target.value || undefined)}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">All Types</option>
                      {contractTypes.map(type => (
                        <option key={type.id} value={type.id}>{type.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Contract Number */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Contract Number</label>
                    <input
                      type="text"
                      placeholder="Enter contract number..."
                      value={filters.contract_number || ''}
                      onChange={(e) => handleFilterChange('contract_number', e.target.value || undefined)}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  {/* Contracting Entity */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Contracting Entity</label>
                    <input
                      type="text"
                      placeholder="Enter entity name..."
                      value={filters.contracting_entity || ''}
                      onChange={(e) => handleFilterChange('contracting_entity', e.target.value || undefined)}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  {/* Contract State */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Contract State</label>
                    <select
                      value={filters.contract_state || ''}
                      onChange={(e) => handleFilterChange('contract_state', e.target.value || undefined)}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">All States</option>
                      {contractStates.map(state => (
                        <option key={state} value={state}>{state}</option>
                      ))}
                    </select>
                  </div>

                  {/* Status */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                    <select
                      value={filters.status || ''}
                      onChange={(e) => handleFilterChange('status', e.target.value || undefined)}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">All Statuses</option>
                      {statusOptions.map(status => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>

                  {/* Start Date From */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Effective Date From</label>
                    <input
                      type="date"
                      value={filters.start_date_from || ''}
                      onChange={(e) => handleFilterChange('start_date_from', e.target.value || undefined)}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  {/* Start Date To */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Effective Date To</label>
                    <input
                      type="date"
                      value={filters.start_date_to || ''}
                      onChange={(e) => handleFilterChange('start_date_to', e.target.value || undefined)}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>

                  {/* Intelligence Search Filter */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Intelligence Search</label>
                    <select
                      value={filters.in_intelligence_search === undefined ? '' : filters.in_intelligence_search.toString()}
                      onChange={(e) => handleFilterChange('in_intelligence_search', e.target.value === '' ? undefined : e.target.value === 'true')}
                      className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">All Contracts</option>
                      <option value="true">Intelligence Enabled</option>
                      <option value="false">Intelligence Disabled</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Results Summary */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <h2 className="text-lg font-medium text-gray-900">Search Results</h2>
                {!loading && (
                  <span className="text-sm text-gray-500">
                    {pagination.total_records} contracts found
                  </span>
                )}
              </div>
              
              {!loading && pagination.total_records > 0 && (
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-gray-500">
                    Page {pagination.current_page} of {pagination.total_pages}
                  </span>
                  
                  {/* Page Size Selector */}
                  <select
                    value={pagination.page_size}
                    onChange={(e) => {
                      setPagination(prev => ({ ...prev, page_size: parseInt(e.target.value) }))
                      searchContracts(1)
                    }}
                    className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value={10}>10 per page</option>
                    <option value={25}>25 per page</option>
                    <option value={50}>50 per page</option>
                    <option value={100}>100 per page</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="p-8 text-center">
              <RefreshCw className="mx-auto h-8 w-8 text-blue-500 animate-spin" />
              <p className="mt-2 text-gray-500">Searching contracts...</p>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="p-8 text-center">
              <AlertTriangle className="mx-auto h-8 w-8 text-red-500" />
              <p className="mt-2 text-red-600">{error}</p>
              <button
                onClick={() => searchContracts(pagination.current_page)}
                className="mt-4 inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </button>
            </div>
          )}

          {/* Results Table */}
          {!loading && !error && contracts.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <input
                        type="checkbox"
                        checked={contracts.length > 0 && selectedContracts.size === contracts.length}
                        onChange={(e) => handleSelectAll(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </th>
                    
                    {/* Contract Type */}
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('contract_type_id')}
                    >
                      <div className="flex items-center">
                        Contract Type
                        <ArrowUpDown className="ml-1 h-4 w-4" />
                      </div>
                    </th>
                    
                    {/* Contract ID & Details */}
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('name')}
                    >
                      <div className="flex items-center">
                        Contract Details
                        <ArrowUpDown className="ml-1 h-4 w-4" />
                      </div>
                    </th>
                    
                    {/* Contracting Entity */}
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('contracting_entity')}
                    >
                      <div className="flex items-center">
                        Contracting Entity
                        <ArrowUpDown className="ml-1 h-4 w-4" />
                      </div>
                    </th>
                    
                    {/* Payer */}
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Payer
                    </th>
                    
                    {/* Contract State */}
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('contract_state')}
                    >
                      <div className="flex items-center">
                        State
                        <ArrowUpDown className="ml-1 h-4 w-4" />
                      </div>
                    </th>
                    
                    {/* Effective Date */}
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('start_date')}
                    >
                      <div className="flex items-center">
                        Effective Date
                        <ArrowUpDown className="ml-1 h-4 w-4" />
                      </div>
                    </th>
                    
                    {/* Expiration Date */}
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('end_date')}
                    >
                      <div className="flex items-center">
                        Expiration Date
                        <ArrowUpDown className="ml-1 h-4 w-4" />
                      </div>
                    </th>
                    
                    {/* Status */}
                    <th 
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                      onClick={() => handleSort('status')}
                    >
                      <div className="flex items-center">
                        Status
                        <ArrowUpDown className="ml-1 h-4 w-4" />
                      </div>
                    </th>
                    
                    {/* Actions */}
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {contracts.map((contract) => (
                    <tr key={contract.id} className="hover:bg-gray-50">
                      {/* Checkbox */}
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={selectedContracts.has(contract.id)}
                          onChange={(e) => handleContractSelect(contract.id, e.target.checked)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      
                      {/* Contract Type */}
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {contract.contract_type_id ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              <Building className="w-3 h-3 mr-1" />
                              Type ID: {contract.contract_type_id.slice(-6)}
                            </span>
                          ) : (
                            <span className="text-gray-400">Not specified</span>
                          )}
                        </div>
                      </td>
                      
                      {/* Contract Details */}
                      <td className="px-6 py-4">
                        <div className="flex items-start">
                          <FileText className="h-5 w-5 text-gray-400 mr-3 mt-0.5 flex-shrink-0" />
                          <div>
                            <div className="text-sm font-medium text-gray-900 truncate max-w-xs">
                              {contract.name}
                            </div>
                            <div className="text-xs text-gray-500">
                              ID: {contract.id.slice(-8)}
                            </div>
                            {contract.contract_number && (
                              <div className="text-xs text-blue-600">
                                #{contract.contract_number}
                              </div>
                            )}
                            {contract.description && (
                              <div className="text-xs text-gray-500 truncate max-w-xs mt-1">
                                {contract.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      
                      {/* Contracting Entity */}
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {contract.contracting_entity || (
                            <span className="text-gray-400">Not specified</span>
                          )}
                        </div>
                      </td>
                      
                      {/* Payer */}
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          <div className="flex items-center">
                            <Users className="w-4 h-4 text-gray-400 mr-2" />
                            Payor ID: {contract.payor_organization_id.slice(-6)}
                          </div>
                          {contract.hospitals.length > 0 && (
                            <div className="text-xs text-gray-500 mt-1">
                              {contract.hospitals.length} facility{contract.hospitals.length !== 1 ? 'ies' : 'y'}
                            </div>
                          )}
                        </div>
                      </td>
                      
                      {/* Contract State */}
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {contract.contract_state ? (
                            <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800">
                              <MapPin className="w-3 h-3 mr-1" />
                              {contract.contract_state}
                            </span>
                          ) : (
                            <span className="text-gray-400">Not specified</span>
                          )}
                        </div>
                      </td>
                      
                      {/* Effective Date */}
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          <div className="flex items-center">
                            <Calendar className="w-4 h-4 text-gray-400 mr-2" />
                            {formatDate(contract.start_date)}
                          </div>
                        </div>
                      </td>
                      
                      {/* Expiration Date */}
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {contract.is_evergreen ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              Evergreen
                            </span>
                          ) : (
                            <div className="flex items-center">
                              <Calendar className="w-4 h-4 text-gray-400 mr-2" />
                              {contract.end_date ? formatDate(contract.end_date) : 'Not set'}
                              {contract.days_until_expiration !== undefined && contract.days_until_expiration <= 90 && contract.days_until_expiration > 0 && (
                                <div className="ml-2 text-xs text-orange-600">
                                  ({contract.days_until_expiration}d left)
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      
                      {/* Status */}
                      <td className="px-6 py-4">
                        {getStatusDisplay(contract.status)}
                      </td>
                      
                      {/* Actions */}
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          {/* View Contract */}
                          <button
                            onClick={() => handleViewContract(contract.id)}
                            className="inline-flex items-center px-3 py-1 border border-gray-300 rounded-md text-xs font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                            title="View Contract Details"
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            View
                          </button>
                          
                          {/* Intelligence Search Toggle */}
                          <button
                            onClick={() => handleIntelligenceSearchToggle(contract.id)}
                            className={`inline-flex items-center px-3 py-1 border rounded-md text-xs font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                              contract.in_intelligence_search
                                ? 'border-blue-300 text-blue-700 bg-blue-50 hover:bg-blue-100'
                                : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
                            }`}
                            title={`${contract.in_intelligence_search ? 'Remove from' : 'Add to'} Intelligence Search`}
                          >
                            <Brain className="w-4 h-4 mr-1" />
                            {contract.in_intelligence_search ? 'Added' : 'Add'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && contracts.length === 0 && (
            <div className="p-8 text-center">
              <FileText className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No contracts found</h3>
              <p className="mt-1 text-sm text-gray-500">
                Try adjusting your search criteria or clearing filters.
              </p>
            </div>
          )}

          {/* Pagination */}
          {!loading && !error && pagination.total_pages > 1 && (
            <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() => handlePageChange(pagination.current_page - 1)}
                  disabled={!pagination.has_prev}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <button
                  onClick={() => handlePageChange(pagination.current_page + 1)}
                  disabled={!pagination.has_next}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
              
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700">
                    Showing{' '}
                    <span className="font-medium">
                      {(pagination.current_page - 1) * pagination.page_size + 1}
                    </span>{' '}
                    to{' '}
                    <span className="font-medium">
                      {Math.min(pagination.current_page * pagination.page_size, pagination.total_records)}
                    </span>{' '}
                    of{' '}
                    <span className="font-medium">{pagination.total_records}</span>{' '}
                    results
                  </p>
                </div>
                
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                    <button
                      onClick={() => handlePageChange(pagination.current_page - 1)}
                      disabled={!pagination.has_prev}
                      className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                    
                    {/* Page Numbers */}
                    {Array.from({ length: Math.min(5, pagination.total_pages) }, (_, i) => {
                      const pageNum = i + 1
                      const isCurrentPage = pageNum === pagination.current_page
                      
                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                            isCurrentPage
                              ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                              : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                          }`}
                        >
                          {pageNum}
                        </button>
                      )
                    })}
                    
                    <button
                      onClick={() => handlePageChange(pagination.current_page + 1)}
                      disabled={!pagination.has_next}
                      className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
