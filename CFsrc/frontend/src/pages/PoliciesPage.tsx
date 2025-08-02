import { useState } from 'react'
import Header from '../components/Header'
import { usePayorPolicies } from '../hooks/usePayorPolicies'
import { 
  Search, 
  Filter, 
  X, 
  ChevronDown,
  Calendar,
  Shield,
  AlertTriangle,
  CheckCircle,
  FileText,
  DollarSign,
  BarChart3,
  Users,
  Clock,
  ExternalLink
} from 'lucide-react'

// Icon mapping for policy categories
const categoryIcons = {
  'Shield': Shield,
  'CheckCircle': CheckCircle,
  'FileText': FileText,
  'DollarSign': DollarSign,
  'AlertTriangle': AlertTriangle,
  'BarChart3': BarChart3,
  'Users': Users
}

const categoryColors = {
  'blue': { bg: 'bg-blue-100', text: 'text-blue-600' },
  'green': { bg: 'bg-green-100', text: 'text-green-600' },
  'purple': { bg: 'bg-purple-100', text: 'text-purple-600' },
  'emerald': { bg: 'bg-emerald-100', text: 'text-emerald-600' },
  'orange': { bg: 'bg-orange-100', text: 'text-orange-600' },
  'indigo': { bg: 'bg-indigo-100', text: 'text-indigo-600' },
  'red': { bg: 'bg-red-100', text: 'text-red-600' },
  'teal': { bg: 'bg-teal-100', text: 'text-teal-600' },
  'gray': { bg: 'bg-gray-100', text: 'text-gray-600' }
}

export default function PoliciesPage() {
  const {
    payors,
    policies,
    categories,
    coverageTypes,
    specialties,
    searchQuery,
    filters,
    setSearchQuery,
    updateFilter,
    clearFilters
  } = usePayorPolicies()

  const [showFilters, setShowFilters] = useState(false)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)

  // Get available networks based on selected payors
  const availableNetworks = payors
    .filter(payor => filters.payors.length === 0 || filters.payors.includes(payor.id))
    .flatMap(payor => payor.networks)

  const hasActiveFilters = Object.values(filters).some(filterArray => filterArray.length > 0)

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return 'bg-red-100 text-red-800'
      case 'Medium': return 'bg-yellow-100 text-yellow-800'
      case 'Low': return 'bg-green-100 text-green-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return 'bg-green-100 text-green-800'
      case 'Draft': return 'bg-yellow-100 text-yellow-800'
      case 'Under Review': return 'bg-blue-100 text-blue-800'
      case 'Archived': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getComplianceColor = (status: string) => {
    switch (status) {
      case 'Compliant': return 'bg-green-100 text-green-800'
      case 'Non-Compliant': return 'bg-red-100 text-red-800'
      case 'Needs Review': return 'bg-yellow-100 text-yellow-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const toggleFilter = (filterKey: keyof typeof filters, value: string) => {
    const currentValues = filters[filterKey]
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value]
    updateFilter(filterKey, newValues)
  }

  const FilterDropdown = ({ 
    title, 
    filterKey, 
    options, 
    getDisplayName 
  }: { 
    title: string
    filterKey: keyof typeof filters
    options: string[] | { id: string; name: string }[]
    getDisplayName?: (option: any) => string
  }) => {
    const isActive = activeDropdown === filterKey
    const selectedCount = filters[filterKey].length

    return (
      <div className="relative">
        <button
          onClick={() => setActiveDropdown(isActive ? null : filterKey)}
          className={`flex items-center px-4 py-2 text-sm border rounded-lg transition-colors ${
            selectedCount > 0 
              ? 'bg-blue-50 border-blue-200 text-blue-700' 
              : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
          }`}
        >
          {title}
          {selectedCount > 0 && (
            <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
              {selectedCount}
            </span>
          )}
          <ChevronDown className={`ml-2 h-4 w-4 transition-transform ${isActive ? 'rotate-180' : ''}`} />
        </button>

        {isActive && (
          <div className="absolute top-full left-0 mt-1 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-10 max-h-60 overflow-y-auto">
            <div className="p-2">
              {options.map((option) => {
                const value = typeof option === 'string' ? option : option.id
                const displayName = getDisplayName 
                  ? getDisplayName(option)
                  : typeof option === 'string' ? option : option.name
                const isSelected = filters[filterKey].includes(value)

                return (
                  <label
                    key={value}
                    className="flex items-center px-3 py-2 hover:bg-gray-50 rounded cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleFilter(filterKey, value)}
                      className="mr-3 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="text-sm text-gray-900 truncate">{displayName}</span>
                  </label>
                )
              })}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Payor Policies</h1>
          <p className="text-gray-600">Comprehensive claims management policies across all payors and networks</p>
        </div>

        {/* Search and Filter Bar */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <input
                type="text"
                placeholder="Search policies by title, description, or policy number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            {/* Filter Toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                hasActiveFilters || showFilters
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : 'bg-gray-50 text-gray-700 border border-gray-300 hover:bg-gray-100'
              }`}
            >
              <Filter className="h-4 w-4 mr-2" />
              Filters
              {hasActiveFilters && (
                <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                  {Object.values(filters).reduce((acc, arr) => acc + arr.length, 0)}
                </span>
              )}
            </button>

            {/* Clear Filters */}
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center px-4 py-3 text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >
                <X className="h-4 w-4 mr-2" />
                Clear All
              </button>
            )}
          </div>

          {/* Filters */}
          {showFilters && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <FilterDropdown
                  title="Payors"
                  filterKey="payors"
                  options={payors}
                  getDisplayName={(payor) => payor.shortName}
                />
                
                <FilterDropdown
                  title="Networks"
                  filterKey="networks"
                  options={availableNetworks}
                  getDisplayName={(network) => network.name}
                />
                
                <FilterDropdown
                  title="Categories"
                  filterKey="categories"
                  options={categories}
                  getDisplayName={(category) => category.name}
                />
                
                <FilterDropdown
                  title="Status"
                  filterKey="status"
                  options={['Active', 'Draft', 'Under Review', 'Archived']}
                />
                
                <FilterDropdown
                  title="Priority"
                  filterKey="priority"
                  options={['High', 'Medium', 'Low']}
                />
                
                <FilterDropdown
                  title="Coverage Types"
                  filterKey="coverageTypes"
                  options={coverageTypes}
                />
                
                <FilterDropdown
                  title="Specialties"
                  filterKey="specialties"
                  options={specialties}
                />
                
                <FilterDropdown
                  title="Compliance"
                  filterKey="complianceStatus"
                  options={['Compliant', 'Non-Compliant', 'Needs Review']}
                />
              </div>
            </div>
          )}
        </div>

        {/* Results Summary */}
        <div className="flex items-center justify-between mb-6">
          <div className="text-sm text-gray-600">
            Showing <span className="font-medium text-gray-900">{policies.filteredCount}</span> of{' '}
            <span className="font-medium text-gray-900">{policies.totalCount}</span> policies
          </div>
          
          {hasActiveFilters && (
            <div className="text-sm text-blue-600">
              {policies.filteredCount} results match your filters
            </div>
          )}
        </div>

        {/* Policies Grid */}
        <div className="space-y-4">
          {policies.policies.map((policy) => {
            const payor = payors.find(p => p.id === policy.payorId)
            const network = payor?.networks.find(n => n.id === policy.networkId)
            const category = categories.find(c => c.id === policy.categoryId)
            const IconComponent = category ? categoryIcons[category.icon as keyof typeof categoryIcons] || FileText : FileText

            return (
              <div
                key={policy.id}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start space-x-4">
                    <div className={`p-3 rounded-xl ${categoryColors[category?.color as keyof typeof categoryColors]?.bg || 'bg-gray-100'}`}>
                      <IconComponent className={`h-6 w-6 ${categoryColors[category?.color as keyof typeof categoryColors]?.text || 'text-gray-600'}`} />
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{policy.title}</h3>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(policy.priority)}`}>
                          {policy.priority}
                        </span>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(policy.status)}`}>
                          {policy.status}
                        </span>
                      </div>
                      
                      <p className="text-gray-600 mb-3">{policy.description}</p>
                      
                      <div className="flex items-center space-x-6 text-sm text-gray-500">
                        <span className="font-medium">{payor?.shortName}</span>
                        {network && <span>{network.name}</span>}
                        <span>Policy #{policy.policyNumber}</span>
                        <span className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          Updated {new Date(policy.lastUpdated).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <span className={`px-3 py-1 text-xs font-medium rounded-full ${getComplianceColor(policy.complianceStatus)}`}>
                      {policy.complianceStatus}
                    </span>
                    
                    <button className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                      <ExternalLink className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Policy Details */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4 border-t border-gray-100">
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Coverage Areas</h4>
                    <div className="flex flex-wrap gap-1">
                      {policy.coverageType.slice(0, 3).map((type) => (
                        <span key={type} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                          {type}
                        </span>
                      ))}
                      {policy.coverageType.length > 3 && (
                        <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                          +{policy.coverageType.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Specialties</h4>
                    <div className="flex flex-wrap gap-1">
                      {policy.specialtyAreas.slice(0, 3).map((specialty) => (
                        <span key={specialty} className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                          {specialty}
                        </span>
                      ))}
                      {policy.specialtyAreas.length > 3 && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
                          +{policy.specialtyAreas.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Key Info</h4>
                    <div className="space-y-1 text-sm text-gray-600">
                      {policy.priorAuthRequired && (
                        <div className="flex items-center">
                          <Clock className="h-3 w-3 mr-2 text-orange-500" />
                          Prior Auth Required
                        </div>
                      )}
                      <div>Submission: {policy.claimSubmissionDeadline}</div>
                      <div>Appeals: {policy.appealTimeframe}</div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Empty State */}
        {policies.filteredCount === 0 && (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No policies found</h3>
            <p className="text-gray-600 mb-4">
              {hasActiveFilters 
                ? 'Try adjusting your filters or search terms.'
                : 'No policies match your search criteria.'
              }
            </p>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-blue-600 hover:text-blue-700 font-medium"
              >
                Clear all filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Close dropdown overlay */}
      {activeDropdown && (
        <div
          className="fixed inset-0 z-5"
          onClick={() => setActiveDropdown(null)}
        />
      )}
    </div>
  )
}
