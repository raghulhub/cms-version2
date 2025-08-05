import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import { usePayors } from '../hooks/usePayors'
import { useContracts, type ContractSearchFilters } from '../hooks/useContracts'
import { 
  Search, 
  ChevronDown, 
  FileText, 
  Calendar,
  CheckSquare,
  Square,
  Filter,
  Download,
  Eye,
  X,
  ChevronUp,
  Building2,
  CreditCard,
  Tags,
  SortAsc,
  SortDesc,
  Clock
} from 'lucide-react'

interface Payor {
  _id: string
  name: string
  code: string
  description: string
  status: string
  selected: boolean
}

interface FinancialClass {
  id: string
  name: string
  selected: boolean
}

interface Taxonomy {
  id: string
  name: string
  category: string
  selected: boolean
}

export default function InsightsPage() {
  const navigate = useNavigate()
  const [selectedContracts, setSelectedContracts] = useState<string[]>([])
  const [showResults, setShowResults] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedSections, setExpandedSections] = useState({
    payors: true,
    financial: true,
    taxonomy: true,
    geography: false,
    dates: false,
    amounts: false
  })
  
  // Enhanced search and sorting state
  const [sortBy, setSortBy] = useState<'name' | 'upload_date' | 'status' | 'payor'>('upload_date')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [isSearching, setIsSearching] = useState(false)
  
  // Get payors from MongoDB
  const { payors: mongoPayors, loading: payorsLoading, error: payorsError } = usePayors()
  
  // Get contracts functionality
  const { contracts, loading: contractsLoading, error: contractsError, searchContracts, getContractDownloadUrl } = useContracts()
  
  // Transform MongoDB payors to include selection state
  const [payors, setPayors] = useState<Payor[]>([])
  
  useEffect(() => {
    if (mongoPayors) {
      const payorsWithSelection = mongoPayors.map(payor => ({
        ...payor,
        selected: false
      }))
      setPayors(payorsWithSelection)
    }
  }, [mongoPayors])

  const [financialClasses, setFinancialClasses] = useState<FinancialClass[]>([
    { id: '1', name: 'Commercial', selected: false },
    { id: '2', name: 'Medicare Advantage', selected: false },
    { id: '3', name: 'Medicaid', selected: false },
    { id: '4', name: 'Medicare Supplement', selected: false },
    { id: '5', name: 'Exchange/ACA', selected: false },
    { id: '6', name: 'Self-Pay', selected: false },
    { id: '7', name: 'Workers Compensation', selected: false },
    { id: '8', name: 'Auto Insurance', selected: false },
    { id: '9', name: 'TRICARE', selected: false },
    { id: '10', name: 'VA Benefits', selected: false }
  ])

  const [taxonomies, setTaxonomies] = useState<Taxonomy[]>([
    { id: '1', name: 'Primary Care', category: 'Service Type', selected: false },
    { id: '2', name: 'Specialty Care', category: 'Service Type', selected: false },
    { id: '3', name: 'Inpatient', category: 'Service Type', selected: false },
    { id: '4', name: 'Outpatient', category: 'Service Type', selected: false },
    { id: '5', name: 'Emergency', category: 'Service Type', selected: false },
    { id: '6', name: 'Urgent Care', category: 'Service Type', selected: false },
    { id: '7', name: 'Telehealth', category: 'Service Type', selected: false },
    { id: '8', name: 'Mental Health', category: 'Service Type', selected: false },
    { id: '9', name: 'Annual', category: 'Contract Term', selected: false },
    { id: '10', name: 'Multi-year', category: 'Contract Term', selected: false },
    { id: '11', name: 'Evergreen', category: 'Contract Term', selected: false },
    { id: '12', name: 'Fee-for-Service', category: 'Payment Model', selected: false },
    { id: '13', name: 'Capitation', category: 'Payment Model', selected: false },
    { id: '14', name: 'Value-Based', category: 'Payment Model', selected: false },
    { id: '15', name: 'Bundled Payment', category: 'Payment Model', selected: false },
    { id: '16', name: 'Risk Sharing', category: 'Payment Model', selected: false }
  ])

  const [dateFilters, setDateFilters] = useState({
    contractStartFrom: '',
    contractStartTo: '',
    contractEndFrom: '',
    contractEndTo: '',
    renewalFrom: '',
    renewalTo: ''
  })

  const [amountFilters, setAmountFilters] = useState({
    minContractValue: '',
    maxContractValue: '',
    minMonthlyPremium: '',
    maxMonthlyPremium: ''
  })

  const handlePayorChange = (payorId: string) => {
    setPayors(prev => prev.map(p => 
      p._id === payorId ? { ...p, selected: !p.selected } : p
    ))
  }

  const handleFinancialClassChange = (classId: string) => {
    setFinancialClasses(prev => prev.map(fc => 
      fc.id === classId ? { ...fc, selected: !fc.selected } : fc
    ))
  }

  const handleTaxonomyChange = (taxonomyId: string) => {
    setTaxonomies(prev => prev.map(t => 
      t.id === taxonomyId ? { ...t, selected: !t.selected } : t
    ))
  }

  const handleContractSelection = (contractId: string) => {
    setSelectedContracts(prev => {
      if (prev.includes(contractId)) {
        return prev.filter(id => id !== contractId)
      } else if (prev.length < 10) {
        return [...prev, contractId]
      }
      return prev
    })
  }

  const handleSearchContracts = async () => {
    setShowResults(true)
    setIsSearching(true)
    
    // Build search filters based on selected criteria
    const searchFilters: ContractSearchFilters = {}
    
    // Add selected payors
    const selectedPayorNames = payors.filter(p => p.selected).map(p => p.name)
    if (selectedPayorNames.length > 0) {
      searchFilters.payors = selectedPayorNames
    }
    
    // Add selected financial classes
    const selectedFinancialClasses = financialClasses.filter(fc => fc.selected).map(fc => fc.name)
    if (selectedFinancialClasses.length > 0) {
      searchFilters.financial_classes = selectedFinancialClasses
    }
    
    // Add selected taxonomies
    const selectedTaxonomyNames = taxonomies.filter(t => t.selected).map(t => t.name)
    if (selectedTaxonomyNames.length > 0) {
      searchFilters.taxonomies = selectedTaxonomyNames
    }
    
    // Add date filters if any
    if (dateFilters.contractStartFrom) {
      searchFilters.upload_date_from = dateFilters.contractStartFrom
    }
    if (dateFilters.contractStartTo) {
      searchFilters.upload_date_to = dateFilters.contractStartTo
    }
    
    try {
      // Perform the search
      await searchContracts(searchFilters)
    } finally {
      setIsSearching(false)
    }
  }
  
  // Enhanced search with debouncing
  const debouncedSearch = useCallback(() => {
    const timeoutId = setTimeout(() => {
      if (showResults) {
        handleSearchContracts()
      }
    }, 300)
    
    return () => clearTimeout(timeoutId)
  }, [searchQuery, payors, financialClasses, taxonomies, dateFilters, sortBy, sortDirection])
  
  useEffect(() => {
    const cleanup = debouncedSearch()
    return cleanup
  }, [debouncedSearch])

  const handleGenerateInsights = () => {
    // Get selected contract objects from the contracts array
    const selectedContractObjects = contracts.filter(contract => 
      selectedContracts.includes(contract._id)
    )
    
    if (selectedContractObjects.length === 0) {
      alert('Please select at least one contract to generate insights.')
      return
    }
    
    // Navigate to conversational AI page with selected contracts
    navigate('/conversational-ai', {
      state: {
        selectedContracts: selectedContractObjects
      }
    })
  }

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }))
  }

  const clearAllFilters = () => {
    setPayors(prev => prev.map(p => ({ ...p, selected: false })))
    setFinancialClasses(prev => prev.map(fc => ({ ...fc, selected: false })))
    setTaxonomies(prev => prev.map(t => ({ ...t, selected: false })))
    setDateFilters({
      contractStartFrom: '',
      contractStartTo: '',
      contractEndFrom: '',
      contractEndTo: '',
      renewalFrom: '',
      renewalTo: ''
    })
    setAmountFilters({
      minContractValue: '',
      maxContractValue: '',
      minMonthlyPremium: '',
      maxMonthlyPremium: ''
    })
    setSearchQuery('')
  }

  const getSelectedFilters = () => {
    const selected = {
      payors: payors.filter(p => p.selected),
      financialClasses: financialClasses.filter(fc => fc.selected),
      taxonomies: taxonomies.filter(t => t.selected),
      dateFilters: Object.entries(dateFilters).filter(([_, value]) => value !== ''),
      amountFilters: Object.entries(amountFilters).filter(([_, value]) => value !== '')
    }
    return selected
  }

  const removeFilter = (type: string, id: string) => {
    switch(type) {
      case 'payor':
        handlePayorChange(id)
        break
      case 'financial':
        handleFinancialClassChange(id)
        break
      case 'taxonomy':
        handleTaxonomyChange(id)
        break
    }
  }

  const filteredPayors = payors.filter(payor => 
    payor.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const filteredFinancialClasses = financialClasses.filter(fc => 
    fc.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const groupedTaxonomies = taxonomies.reduce((acc, taxonomy) => {
    if (!acc[taxonomy.category]) {
      acc[taxonomy.category] = []
    }
    acc[taxonomy.category].push(taxonomy)
    return acc
  }, {} as Record<string, Taxonomy[]>)

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Selected Filters Summary */}
        {(getSelectedFilters().payors.length > 0 || 
          getSelectedFilters().financialClasses.length > 0 || 
          getSelectedFilters().taxonomies.length > 0 ||
          getSelectedFilters().dateFilters.length > 0 ||
          getSelectedFilters().amountFilters.length > 0) && (
          <div className="mb-8 bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                <Filter className="h-5 w-5 mr-2" />
                Selected Filters
              </h3>
              <button 
                onClick={clearAllFilters}
                className="text-sm text-red-600 hover:text-red-800 font-medium"
              >
                Clear All
              </button>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {getSelectedFilters().payors.map(payor => (
                <span key={payor._id} className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                  <Building2 className="h-3 w-3 mr-1" />
                  {payor.name}
                  <button 
                    onClick={() => removeFilter('payor', payor._id)}
                    className="ml-2 hover:text-blue-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              
              {getSelectedFilters().financialClasses.map(fc => (
                <span key={fc.id} className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-800">
                  <CreditCard className="h-3 w-3 mr-1" />
                  {fc.name}
                  <button 
                    onClick={() => removeFilter('financial', fc.id)}
                    className="ml-2 hover:text-purple-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              
              {getSelectedFilters().taxonomies.map(taxonomy => (
                <span key={taxonomy.id} className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                  <Tags className="h-3 w-3 mr-1" />
                  {taxonomy.name}
                  <button 
                    onClick={() => removeFilter('taxonomy', taxonomy.id)}
                    className="ml-2 hover:text-green-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-12 gap-8">
          {/* Left Sidebar - Enhanced Filters */}
          <div className="col-span-4">
            <div className="bg-white rounded-2xl shadow-lg sticky top-8 max-h-[calc(100vh-100px)] overflow-hidden flex flex-col">
              {/* Header with Search */}
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                  <Filter className="h-5 w-5 mr-2" />
                  Search Filters
                </h2>
                
                {/* Global Search Bar */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search all filters..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2"
                    >
                      <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                    </button>
                  )}
                </div>
              </div>

              {/* Scrollable Filter Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Payors Section */}
                <div className="border border-gray-200 rounded-lg">
                  <button
                    onClick={() => toggleSection('payors')}
                    className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center">
                      <Building2 className="h-5 w-5 text-blue-600 mr-2" />
                      <span className="font-medium text-gray-900">
                        Payors ({payors.filter(p => p.selected).length})
                        {payorsLoading && (
                          <span className="text-xs text-gray-500 ml-1">(Loading...)</span>
                        )}
                      </span>
                    </div>
                    {expandedSections.payors ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                  
                  {expandedSections.payors && (
                    <div className="px-4 pb-4 max-h-48 overflow-y-auto border-t border-gray-100">
                      {payorsLoading ? (
                        <div className="text-center py-4 text-gray-500">
                          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto mb-2"></div>
                          Loading payors...
                        </div>
                      ) : payorsError ? (
                        <div className="text-center py-4 text-red-500">
                          Error loading payors: {payorsError}
                        </div>
                      ) : (
                        <div className="space-y-2 pt-3">
                          {filteredPayors.map(payor => (
                            <label key={payor._id} className="flex items-center cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition-colors">
                              <div className="relative">
                                {payor.selected ? (
                                  <CheckSquare 
                                    className="h-4 w-4 text-blue-600" 
                                    onClick={() => handlePayorChange(payor._id)}
                                  />
                                ) : (
                                  <Square 
                                    className="h-4 w-4 text-gray-400" 
                                    onClick={() => handlePayorChange(payor._id)}
                                  />
                                )}
                              </div>
                              <span className="ml-3 text-sm text-gray-700">{payor.name}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Financial Classes Section */}
                <div className="border border-gray-200 rounded-lg">
                  <button
                    onClick={() => toggleSection('financial')}
                    className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center">
                      <CreditCard className="h-5 w-5 text-purple-600 mr-2" />
                      <span className="font-medium text-gray-900">Financial Classes ({financialClasses.filter(fc => fc.selected).length})</span>
                    </div>
                    {expandedSections.financial ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                  
                  {expandedSections.financial && (
                    <div className="px-4 pb-4 max-h-48 overflow-y-auto border-t border-gray-100">
                      <div className="space-y-2 pt-3">
                        {filteredFinancialClasses.map(fc => (
                          <label key={fc.id} className="flex items-center cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition-colors">
                            <div className="relative">
                              {fc.selected ? (
                                <CheckSquare 
                                  className="h-4 w-4 text-purple-600" 
                                  onClick={() => handleFinancialClassChange(fc.id)}
                                />
                              ) : (
                                <Square 
                                  className="h-4 w-4 text-gray-400" 
                                  onClick={() => handleFinancialClassChange(fc.id)}
                                />
                              )}
                            </div>
                            <span className="ml-3 text-sm text-gray-700">{fc.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Contract Taxonomies Section */}
                <div className="border border-gray-200 rounded-lg">
                  <button
                    onClick={() => toggleSection('taxonomy')}
                    className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center">
                      <Tags className="h-5 w-5 text-green-600 mr-2" />
                      <span className="font-medium text-gray-900">Contract Taxonomies ({taxonomies.filter(t => t.selected).length})</span>
                    </div>
                    {expandedSections.taxonomy ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                  
                  {expandedSections.taxonomy && (
                    <div className="px-4 pb-4 max-h-64 overflow-y-auto border-t border-gray-100">
                      <div className="space-y-4 pt-3">
                        {Object.entries(groupedTaxonomies).map(([category, taxonomyItems]) => (
                          <div key={category}>
                            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">{category}</h4>
                            <div className="space-y-2">
                              {taxonomyItems.filter(t => 
                                t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                t.category.toLowerCase().includes(searchQuery.toLowerCase())
                              ).map(taxonomy => (
                                <label key={taxonomy.id} className="flex items-center cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition-colors">
                                  <div className="relative">
                                    {taxonomy.selected ? (
                                      <CheckSquare 
                                        className="h-4 w-4 text-green-600" 
                                        onClick={() => handleTaxonomyChange(taxonomy.id)}
                                      />
                                    ) : (
                                      <Square 
                                        className="h-4 w-4 text-gray-400" 
                                        onClick={() => handleTaxonomyChange(taxonomy.id)}
                                      />
                                    )}
                                  </div>
                                  <span className="ml-3 text-sm text-gray-700">{taxonomy.name}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Enhanced Date Range Section */}
                <div className="border border-gray-200 rounded-lg">
                  <button
                    onClick={() => toggleSection('dates')}
                    className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center">
                      <Calendar className="h-5 w-5 text-indigo-600 mr-2" />
                      <span className="font-medium text-gray-900">
                        Date Range ({dateFilters.contractStartFrom || dateFilters.contractStartTo ? '1' : '0'} filter)
                      </span>
                    </div>
                    {expandedSections.dates ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                  
                  {expandedSections.dates && (
                    <div className="px-4 pb-4 border-t border-gray-100">
                      <div className="space-y-4 pt-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Contract Upload Date Range
                          </label>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">From</label>
                              <input
                                type="date"
                                value={dateFilters.contractStartFrom}
                                onChange={(e) => setDateFilters(prev => ({
                                  ...prev,
                                  contractStartFrom: e.target.value
                                }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">To</label>
                              <input
                                type="date"
                                value={dateFilters.contractStartTo}
                                onChange={(e) => setDateFilters(prev => ({
                                  ...prev,
                                  contractStartTo: e.target.value
                                }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                              />
                            </div>
                          </div>
                          {(dateFilters.contractStartFrom || dateFilters.contractStartTo) && (
                            <div className="mt-2 flex justify-between items-center">
                              <span className="text-xs text-gray-500">
                                {dateFilters.contractStartFrom && dateFilters.contractStartTo ? (
                                  `${new Date(dateFilters.contractStartFrom).toLocaleDateString()} - ${new Date(dateFilters.contractStartTo).toLocaleDateString()}`
                                ) : dateFilters.contractStartFrom ? (
                                  `From ${new Date(dateFilters.contractStartFrom).toLocaleDateString()}`
                                ) : (
                                  `Until ${new Date(dateFilters.contractStartTo).toLocaleDateString()}`
                                )}
                              </span>
                              <button
                                onClick={() => setDateFilters(prev => ({
                                  ...prev,
                                  contractStartFrom: '',
                                  contractStartTo: ''
                                }))}
                                className="text-xs text-red-600 hover:text-red-800"
                              >
                                Clear
                              </button>
                            </div>
                          )}
                        </div>
                        
                        {/* Quick Date Presets */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Quick Filters
                          </label>
                          <div className="grid grid-cols-2 gap-2">
                            {[
                              { label: 'Last 7 days', days: 7 },
                              { label: 'Last 30 days', days: 30 },
                              { label: 'Last 90 days', days: 90 },
                              { label: 'Last year', days: 365 }
                            ].map(preset => (
                              <button
                                key={preset.label}
                                onClick={() => {
                                  const toDate = new Date()
                                  const fromDate = new Date(toDate.getTime() - preset.days * 24 * 60 * 60 * 1000)
                                  setDateFilters(prev => ({
                                    ...prev,
                                    contractStartFrom: fromDate.toISOString().split('T')[0],
                                    contractStartTo: toDate.toISOString().split('T')[0]
                                  }))
                                }}
                                className="px-3 py-2 text-xs bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom Action */}
              <div className="p-6 border-t border-gray-200">
                <button 
                  onClick={handleSearchContracts}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors font-semibold flex items-center justify-center"
                >
                  <Search className="h-4 w-4 mr-2" />
                  Search Contracts
                </button>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="col-span-8">
            {!showResults ? (
              /* Welcome/Getting Started State */
              <div className="bg-white rounded-2xl shadow-lg p-8">
                <div className="text-center">
                  <div className="bg-blue-100 p-4 rounded-full w-20 h-20 mx-auto mb-6">
                    <Search className="h-12 w-12 text-blue-600" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">Advanced Contract Search & Insights</h2>
                  <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
                    Use our intelligent search system to find specific contracts, analyze patterns, and generate actionable insights. 
                    Select your criteria from the filters on the left and click "Search Contracts" to begin.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                    <div className="text-center p-4">
                      <Building2 className="h-8 w-8 text-blue-600 mx-auto mb-3" />
                      <h3 className="font-semibold text-gray-900 mb-2">Filter by Payors</h3>
                      <p className="text-sm text-gray-600">Search by insurance companies and healthcare payers</p>
                    </div>
                    
                    <div className="text-center p-4">
                      <CreditCard className="h-8 w-8 text-purple-600 mx-auto mb-3" />
                      <h3 className="font-semibold text-gray-900 mb-2">Financial Classes</h3>
                      <p className="text-sm text-gray-600">Filter by payment models and financial structures</p>
                    </div>
                    
                    <div className="text-center p-4">
                      <Tags className="h-8 w-8 text-green-600 mx-auto mb-3" />
                      <h3 className="font-semibold text-gray-900 mb-2">Contract Taxonomies</h3>
                      <p className="text-sm text-gray-600">Organize by service types and contract terms</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Search Results */
              <div className="space-y-6">
                {/* Enhanced Results Header */}
                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900 flex items-center">
                        Search Results
                        {isSearching && (
                          <div className="ml-3 animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                        )}
                      </h2>
                      <p className="text-gray-600">
                        Found {contracts.length} contracts matching your criteria
                        {searchQuery && (
                          <span className="ml-1">for "{searchQuery}"</span>
                        )}
                      </p>
                    </div>
                    
                    <div className="flex items-center space-x-3">
                      {/* Sort Controls */}
                      <div className="flex items-center space-x-2">
                        <label className="text-sm font-medium text-gray-700">Sort by:</label>
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as any)}
                          className="border border-gray-300 rounded-lg px-3 py-1 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="upload_date">Date</option>
                          <option value="name">Name</option>
                          <option value="payor">Payor</option>
                          <option value="status">Status</option>
                        </select>
                        <button
                          onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
                          className="p-1 text-gray-400 hover:text-gray-600 rounded"
                          title={`Sort ${sortDirection === 'asc' ? 'descending' : 'ascending'}`}
                        >
                          {sortDirection === 'asc' ? (
                            <SortAsc className="h-4 w-4" />
                          ) : (
                            <SortDesc className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      <button className="flex items-center px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors">
                        <Download className="h-4 w-4 mr-2" />
                        Export Results
                      </button>
                      
                      {selectedContracts.length > 0 && (
                        <button 
                          onClick={handleGenerateInsights}
                          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          Generate Insights ({selectedContracts.length} selected)
                        </button>
                      )}
                    </div>
                  </div>
                  
                  {/* Enhanced Selection Info */}
                  <div className="flex items-center justify-between text-sm">
                    <div className="text-gray-600">
                      Select up to 10 contracts to generate comparative insights. 
                      <span className={`ml-1 font-medium ${selectedContracts.length >= 10 ? 'text-red-600' : 'text-blue-600'}`}>
                        {selectedContracts.length}/10 selected
                      </span>
                    </div>
                    {selectedContracts.length > 0 && (
                      <button
                        onClick={() => setSelectedContracts([])}
                        className="text-red-600 hover:text-red-800 font-medium"
                      >
                        Clear Selection
                      </button>
                    )}
                  </div>
                </div>

                {/* Enhanced Contract Results */}
                <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
                  <div className="divide-y divide-gray-200">
                    {contractsLoading ? (
                      <div className="p-8 text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-600">Searching contracts...</p>
                      </div>
                    ) : contractsError ? (
                      <div className="p-8 text-center text-red-600">
                        <p>Error loading contracts: {contractsError}</p>
                        <button 
                          onClick={handleSearchContracts}
                          className="mt-3 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                        >
                          Retry Search
                        </button>
                      </div>
                    ) : contracts.length === 0 ? (
                      <div className="p-8 text-center text-gray-500">
                        <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                        <p className="text-lg font-medium">No contracts found</p>
                        <p className="text-sm mt-1">Try adjusting your filters or search different criteria.</p>
                        <button
                          onClick={clearAllFilters}
                          className="mt-4 px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                        >
                          Clear All Filters
                        </button>
                      </div>
                    ) : (
                      contracts.map((contract) => (
                        <div 
                          key={contract._id} 
                          className={`p-6 hover:bg-gray-50 transition-colors ${
                            selectedContracts.includes(contract._id) ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4">
                              <div 
                                className="cursor-pointer"
                                onClick={() => handleContractSelection(contract._id)}
                              >
                                {selectedContracts.includes(contract._id) ? (
                                  <CheckSquare className="h-5 w-5 text-blue-600" />
                                ) : (
                                  <Square className="h-5 w-5 text-gray-400 hover:text-gray-600" />
                                )}
                              </div>
                              
                              <div className="bg-blue-100 p-2 rounded-lg">
                                <FileText className="h-5 w-5 text-blue-600" />
                              </div>
                              
                              <div className="flex-1">
                                <h3 className="font-semibold text-gray-900 flex items-center">
                                  {contract.original_filename}
                                  <span className={`ml-2 px-2 py-1 text-xs font-medium rounded-full ${
                                    contract.embeddings.generated 
                                      ? 'bg-green-100 text-green-800' 
                                      : 'bg-yellow-100 text-yellow-800'
                                  }`}>
                                    {contract.embeddings.generated ? 'Ready' : 'Processing'}
                                  </span>
                                </h3>
                                <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                                  <span className="flex items-center">
                                    <Building2 className="h-4 w-4 mr-1" />
                                    {contract.payor}
                                  </span>
                                  <span className="flex items-center">
                                    <Calendar className="h-4 w-4 mr-1" />
                                    {new Date(contract.upload_date).toLocaleDateString()}
                                  </span>
                                  <span className="flex items-center text-xs bg-gray-100 px-2 py-1 rounded">
                                    <Clock className="h-3 w-3 mr-1" />
                                    {(contract.file_size / (1024 * 1024)).toFixed(2)} MB
                                  </span>
                                </div>
                                {contract.financial_classes.length > 0 && (
                                  <div className="flex items-center mt-2 space-x-1">
                                    <CreditCard className="h-3 w-3 text-purple-600" />
                                    <div className="flex flex-wrap gap-1">
                                      {contract.financial_classes.map((fc, idx) => (
                                        <span 
                                          key={idx}
                                          className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full"
                                        >
                                          {fc}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                {contract.taxonomies.length > 0 && (
                                  <div className="flex items-center mt-1 space-x-1">
                                    <Tags className="h-3 w-3 text-green-600" />
                                    <div className="flex flex-wrap gap-1">
                                      {contract.taxonomies.slice(0, 3).map((taxonomy, idx) => (
                                        <span 
                                          key={idx}
                                          className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full"
                                        >
                                          {taxonomy}
                                        </span>
                                      ))}
                                      {contract.taxonomies.length > 3 && (
                                        <span className="text-xs text-gray-500">
                                          +{contract.taxonomies.length - 3} more
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            <div className="flex items-center space-x-2">
                              <button 
                                onClick={async () => {
                                  const downloadUrl = await getContractDownloadUrl(contract.document_id)
                                  if (downloadUrl) {
                                    window.open(downloadUrl, '_blank')
                                  }
                                }}
                                className="p-2 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                                title="View PDF"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button 
                                onClick={async () => {
                                  const downloadUrl = await getContractDownloadUrl(contract.document_id)
                                  if (downloadUrl) {
                                    const link = document.createElement('a')
                                    link.href = downloadUrl
                                    link.download = contract.original_filename
                                    document.body.appendChild(link)
                                    link.click()
                                    document.body.removeChild(link)
                                  }
                                }}
                                className="p-2 text-gray-400 hover:text-green-600 rounded-lg hover:bg-green-50 transition-colors"
                                title="Download PDF"
                              >
                                <Download className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
