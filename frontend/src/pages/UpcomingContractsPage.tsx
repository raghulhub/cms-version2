import { useState, useMemo, useEffect } from 'react'
import Header from '../components/Header'
import { ContractService, Contract } from '../lib/services'
import { 
  Calendar, 
  Clock, 
  AlertTriangle, 
  Search, 
  Filter, 
  Download, 
  RefreshCw,
  Eye,
  Edit,
  Bell,
  FileText,
  Building2,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react'

export default function UpcomingContractsPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [sortBy, setSortBy] = useState('daysToExpiry')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)
  const [contracts, setContracts] = useState<Contract[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load contracts from API
  useEffect(() => {
    loadContracts()
  }, [])

  const loadContracts = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Try to get contracts from API
      const apiContracts = await ContractService.getContracts()
      
      if (apiContracts.length === 0) {
        // If no contracts exist, seed with sample data
        await ContractService.seedContracts()
        const seededContracts = await ContractService.getContracts()
        setContracts(seededContracts)
      } else {
        setContracts(apiContracts)
      }
    } catch (err) {
      console.error('Failed to load contracts:', err)
      setError('Failed to load contracts. Using fallback data.')
      
      // Fallback to static data
      setContracts([
        {
          contractId: 'CTR-2024-001',
          payor: 'Aetna Commercial',
          hospitalsInScope: ['City General Hospital', 'Memorial Medical Center'],
          contractBeganDate: '2021-01-15',
          lastRenewalDate: '2024-01-15',
          renewalDueDate: '2025-01-15',
          daysToExpiry: 45,
          status: 'warning',
          value: '$2.5M',
          type: 'Commercial'
        },
        {
          contractId: 'CTR-2024-002',
          payor: 'BCBS Medicare Advantage',
          hospitalsInScope: ['Regional Health System', 'Valley Medical'],
          contractBeganDate: '2020-03-01',
          lastRenewalDate: '2024-03-01',
          renewalDueDate: '2025-02-28',
          daysToExpiry: 30,
          status: 'critical',
          value: '$4.2M',
          type: 'Medicare'
        },
        {
          contractId: 'CTR-2024-003',
          payor: 'UnitedHealthcare',
          hospitalsInScope: ['Metro Hospital'],
          contractBeganDate: '2022-06-15',
          lastRenewalDate: '2024-06-15',
          renewalDueDate: '2025-06-15',
          daysToExpiry: 138,
          status: 'upcoming',
          value: '$1.8M',
          type: 'Commercial'
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  const refreshContracts = () => {
    loadContracts()
  }

  // Filter and sort contracts
  const filteredAndSortedContracts = useMemo(() => {
    let filtered = contracts.filter(contract => {
      const matchesSearch = contract.payor.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           contract.contractId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           contract.hospitalsInScope.some(hospital => 
                             hospital.toLowerCase().includes(searchTerm.toLowerCase())
                           )
      
      const matchesStatus = filterStatus === 'all' || contract.status === filterStatus
      
      return matchesSearch && matchesStatus
    })

    // Sort contracts
    filtered.sort((a, b) => {
      let aValue, bValue
      
      switch (sortBy) {
        case 'daysToExpiry':
          aValue = a.daysToExpiry
          bValue = b.daysToExpiry
          break
        case 'payor':
          aValue = a.payor
          bValue = b.payor
          break
        case 'value':
          aValue = parseFloat(a.value.replace(/[$M,]/g, ''))
          bValue = parseFloat(b.value.replace(/[$M,]/g, ''))
          break
        case 'renewalDate':
          aValue = new Date(a.renewalDueDate).getTime()
          bValue = new Date(b.renewalDueDate).getTime()
          break
        default:
          aValue = a.daysToExpiry
          bValue = b.daysToExpiry
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortOrder === 'asc' ? aValue.localeCompare(bValue) : bValue.localeCompare(aValue)
      }
      
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortOrder === 'asc' ? aValue - bValue : bValue - aValue
      }
      
      return 0
    })

    return filtered
  }, [contracts, searchTerm, filterStatus, sortBy, sortOrder])

  // Pagination
  const totalPages = Math.ceil(filteredAndSortedContracts.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedContracts = filteredAndSortedContracts.slice(startIndex, startIndex + itemsPerPage)

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)))
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200'
      case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'upcoming': return 'bg-blue-100 text-blue-800 border-blue-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'critical': return <AlertTriangle className="h-4 w-4" />
      case 'warning': return <Clock className="h-4 w-4" />
      case 'upcoming': return <Calendar className="h-4 w-4" />
      default: return <FileText className="h-4 w-4" />
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <RefreshCw className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading contracts...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Contract Renewals</h1>
              <p className="text-gray-600 mt-2">Track and manage upcoming contract renewals</p>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={refreshContracts}
                className="flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </button>
              <button className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                <Download className="h-4 w-4 mr-2" />
                Export
              </button>
            </div>
          </div>

          {error && (
            <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <div className="flex items-center">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mr-2" />
                <p className="text-yellow-800">{error}</p>
              </div>
            </div>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Contracts</p>
                <p className="text-2xl font-bold text-gray-900">{contracts.length}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-lg">
                <FileText className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Critical (≤30 days)</p>
                <p className="text-2xl font-bold text-red-600">
                  {contracts.filter(c => c.status === 'critical').length}
                </p>
              </div>
              <div className="bg-red-100 p-3 rounded-lg">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Warning (31-90 days)</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {contracts.filter(c => c.status === 'warning').length}
                </p>
              </div>
              <div className="bg-yellow-100 p-3 rounded-lg">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Upcoming (91+ days)</p>
                <p className="text-2xl font-bold text-blue-600">
                  {contracts.filter(c => c.status === 'upcoming').length}
                </p>
              </div>
              <div className="bg-blue-100 p-3 rounded-lg">
                <Calendar className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search contracts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Status Filter */}
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
              >
                <option value="all">All Status</option>
                <option value="critical">Critical</option>
                <option value="warning">Warning</option>
                <option value="upcoming">Upcoming</option>
              </select>
            </div>

            {/* Sort By */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="daysToExpiry">Days to Expiry</option>
              <option value="payor">Payor</option>
              <option value="value">Contract Value</option>
              <option value="renewalDate">Renewal Date</option>
            </select>

            {/* Sort Order */}
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </div>
        </div>

        {/* Contracts Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left py-4 px-6 font-semibold text-gray-900">Contract</th>
                  <th className="text-left py-4 px-6 font-semibold text-gray-900">Payor</th>
                  <th className="text-left py-4 px-6 font-semibold text-gray-900">Hospitals</th>
                  <th className="text-left py-4 px-6 font-semibold text-gray-900">Value</th>
                  <th className="text-left py-4 px-6 font-semibold text-gray-900">Renewal Date</th>
                  <th className="text-left py-4 px-6 font-semibold text-gray-900">Days to Expiry</th>
                  <th className="text-left py-4 px-6 font-semibold text-gray-900">Status</th>
                  <th className="text-left py-4 px-6 font-semibold text-gray-900">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {paginatedContracts.map((contract) => (
                  <tr key={contract.contractId} className="hover:bg-gray-50">
                    <td className="py-4 px-6">
                      <div>
                        <p className="font-medium text-gray-900">{contract.contractId}</p>
                        <p className="text-sm text-gray-500">{contract.type}</p>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center">
                        <Building2 className="h-4 w-4 text-gray-400 mr-2" />
                        <span className="text-gray-900">{contract.payor}</span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center">
                        <MapPin className="h-4 w-4 text-gray-400 mr-2" />
                        <div>
                          <p className="text-gray-900">{contract.hospitalsInScope[0]}</p>
                          {contract.hospitalsInScope.length > 1 && (
                            <p className="text-sm text-gray-500">
                              +{contract.hospitalsInScope.length - 1} more
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="font-semibold text-gray-900">{contract.value}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-gray-900">{formatDate(contract.renewalDueDate)}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`font-semibold ${
                        contract.daysToExpiry <= 30 ? 'text-red-600' :
                        contract.daysToExpiry <= 90 ? 'text-yellow-600' : 'text-blue-600'
                      }`}>
                        {contract.daysToExpiry} days
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(contract.status)}`}>
                        {getStatusIcon(contract.status)}
                        <span className="ml-1 capitalize">{contract.status}</span>
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-2">
                        <button className="p-1 text-gray-400 hover:text-blue-600 transition-colors">
                          <Eye className="h-4 w-4" />
                        </button>
                        <button className="p-1 text-gray-400 hover:text-green-600 transition-colors">
                          <Edit className="h-4 w-4" />
                        </button>
                        <button className="p-1 text-gray-400 hover:text-orange-600 transition-colors">
                          <Bell className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="border-t border-gray-200 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-700">
                    Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, filteredAndSortedContracts.length)} of {filteredAndSortedContracts.length} results
                  </span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => goToPage(1)}
                    disabled={currentPage === 1}
                    className="p-2 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="p-2 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  
                  <div className="flex items-center space-x-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const page = i + Math.max(1, currentPage - 2)
                      if (page <= totalPages) {
                        return (
                          <button
                            key={page}
                            onClick={() => goToPage(page)}
                            className={`px-3 py-1 rounded-md text-sm ${
                              page === currentPage
                                ? 'bg-blue-600 text-white'
                                : 'text-gray-700 hover:bg-gray-100'
                            }`}
                          >
                            {page}
                          </button>
                        )
                      }
                      return null
                    })}
                  </div>
                  
                  <button
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="p-2 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => goToPage(totalPages)}
                    disabled={currentPage === totalPages}
                    className="p-2 text-gray-400 hover:text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
