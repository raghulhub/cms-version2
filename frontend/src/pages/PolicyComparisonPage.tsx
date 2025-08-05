import React, { useState } from 'react'
import Header from '../components/Header'
import { policyBreadcrumbs } from '../utils/breadcrumbs'
import { ArrowLeft, Filter, Search, Download, BarChart3, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { usePayorComparison } from '../hooks/usePayorComparison'
import { COMPARISON_CATEGORIES } from '../types/policy-comparison'

const PolicyComparisonPage: React.FC = () => {
  const navigate = useNavigate()
  const {
    selectedPayors,
    availablePayors,
    comparisonData,
    filteredMetrics,
    filters,
    categories,
    togglePayor,
    clearSelections,
    selectAllPayors,
    updateFilters,
    formatMetricValue,
    getComparativeAnalysis
  } = usePayorComparison()

  const [showFilters, setShowFilters] = useState(false)
  const [viewMode, setViewMode] = useState<'table' | 'analytics'>('table')

  const selectedPayorData = availablePayors.filter(payor => 
    selectedPayors.includes(payor.id)
  )

  const renderPayorSelectionCard = (payor: any) => {
    const isSelected = selectedPayors.includes(payor.id)
    const payorTypeColors = {
      'Commercial': 'bg-blue-50 border-blue-200 text-blue-800',
      'Government': 'bg-green-50 border-green-200 text-green-800',
      'Medicaid': 'bg-purple-50 border-purple-200 text-purple-800',
      'Exchange': 'bg-orange-50 border-orange-200 text-orange-800'
    }

    return (
      <div
        key={payor.id}
        onClick={() => togglePayor(payor.id)}
        className={`
          relative p-4 rounded-lg border-2 cursor-pointer transition-all duration-200
          ${isSelected 
            ? 'border-blue-500 bg-blue-50 shadow-md ring-2 ring-blue-200' 
            : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
          }
        `}
      >
        {isSelected && (
          <div className="absolute -top-2 -right-2 w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
            <span className="text-white text-xs font-bold">✓</span>
          </div>
        )}
        
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold text-gray-900">{payor.name}</h3>
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${payorTypeColors[payor.type as keyof typeof payorTypeColors] || 'bg-gray-50 border-gray-200 text-gray-800'}`}>
            {payor.type}
          </span>
        </div>
        
        <div className="space-y-1 text-sm text-gray-600">
          <div className="flex justify-between">
            <span>Market Share:</span>
            <span className="font-medium">{payor.marketShare}%</span>
          </div>
          <div className="flex justify-between">
            <span>Networks:</span>
            <span className="font-medium">{payor.networks.length}</span>
          </div>
          <div className="flex justify-between">
            <span>Region:</span>
            <span className="font-medium">{payor.region.join(', ')}</span>
          </div>
        </div>
      </div>
    )
  }

  const renderComparisonTable = () => {
    if (selectedPayors.length === 0) {
      return (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <BarChart3 className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Select Payors to Compare</h3>
          <p className="text-gray-600">Choose at least one payor from the selection panel to view comparisons</p>
        </div>
      )
    }

    const groupedMetrics = categories.reduce((acc, category) => {
      acc[category.id] = filteredMetrics.filter(metric => metric.category === category.id)
      return acc
    }, {} as Record<string, any[]>)

    return (
      <div className="space-y-8">
        {categories.map(category => {
          const categoryMetrics = groupedMetrics[category.id]
          if (categoryMetrics.length === 0) return null

          const categoryColors = {
            'blue': 'bg-blue-500',
            'green': 'bg-green-500',
            'purple': 'bg-purple-500',
            'orange': 'bg-orange-500',
            'teal': 'bg-teal-500',
            'indigo': 'bg-indigo-500'
          }

          return (
            <div key={category.id} className="bg-white rounded-lg shadow-sm border">
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex items-center gap-3">
                  <div className={`w-4 h-4 rounded ${categoryColors[category.color as keyof typeof categoryColors] || 'bg-gray-500'}`}></div>
                  <h3 className="text-lg font-semibold text-gray-900">{category.name}</h3>
                </div>
                <p className="text-sm text-gray-600 mt-1">{category.description}</p>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="sticky left-0 bg-gray-50 px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[250px]">
                        Metric
                      </th>
                      {selectedPayorData.map(payor => (
                        <th key={payor.id} className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[150px]">
                          {payor.shortName}
                        </th>
                      ))}
                      <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[120px]">
                        Best Value
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {categoryMetrics.map((metric, index) => {
                      const analysis = getComparativeAnalysis(metric.id)
                      
                      return (
                        <tr key={metric.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                          <td className="sticky left-0 bg-inherit px-6 py-4 text-sm font-medium text-gray-900 border-r border-gray-200">
                            <div>
                              <div className="font-medium">{metric.label}</div>
                              <div className="text-xs text-gray-500 mt-1">{metric.description}</div>
                              <div className="flex items-center gap-2 mt-1">
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  metric.importance === 'High' ? 'bg-red-100 text-red-800' :
                                  metric.importance === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-gray-100 text-gray-800'
                                }`}>
                                  {metric.importance}
                                </span>
                              </div>
                            </div>
                          </td>
                          
                          {selectedPayorData.map(payor => {
                            const payorData = comparisonData.find(data => data.payorId === payor.id)
                            const value = payorData?.metrics[metric.id]
                            const formattedValue = formatMetricValue(metric, value)
                            const isBest = analysis?.best.payorName === payor.name
                            const isWorst = analysis?.worst.payorName === payor.name
                            
                            return (
                              <td key={payor.id} className="px-6 py-4 text-center text-sm">
                                <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-md ${
                                  isBest ? 'bg-green-100 text-green-800 font-medium' :
                                  isWorst ? 'bg-red-100 text-red-800 font-medium' :
                                  'text-gray-900'
                                }`}>
                                  {isBest && <TrendingUp className="w-4 h-4" />}
                                  {isWorst && <TrendingDown className="w-4 h-4" />}
                                  {!isBest && !isWorst && <Minus className="w-4 h-4 text-gray-400" />}
                                  {formattedValue}
                                </div>
                              </td>
                            )
                          })}
                          
                          <td className="px-6 py-4 text-center text-sm">
                            {analysis && (
                              <div className="text-green-700 font-medium">
                                {analysis.best.payorName}
                              </div>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  const renderAnalyticsView = () => {
    if (selectedPayors.length === 0) {
      return (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <BarChart3 className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Select Payors for Analytics</h3>
          <p className="text-gray-600">Choose payors to view analytics and insights</p>
        </div>
      )
    }

    const highImportanceMetrics = filteredMetrics.filter(m => m.importance === 'High')
    const analytics = highImportanceMetrics.map(metric => ({
      metric,
      analysis: getComparativeAnalysis(metric.id)
    })).filter(item => item.analysis)

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {analytics.slice(0, 6).map(({ metric, analysis }) => (
            <div key={metric.id} className="bg-white rounded-lg shadow-sm border p-6">
              <h4 className="font-semibold text-gray-900 mb-2">{metric.label}</h4>
              <p className="text-sm text-gray-600 mb-4">{metric.description}</p>
              
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-md">
                  <span className="text-sm font-medium text-green-800">Best Performer</span>
                  <div className="text-right">
                    <div className="font-bold text-green-900">{analysis!.best.payorName}</div>
                    <div className="text-sm text-green-700">{formatMetricValue(metric, analysis!.best.value)}</div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-red-50 rounded-md">
                  <span className="text-sm font-medium text-red-800">Needs Improvement</span>
                  <div className="text-right">
                    <div className="font-bold text-red-900">{analysis!.worst.payorName}</div>
                    <div className="text-sm text-red-700">{formatMetricValue(metric, analysis!.worst.value)}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header customBreadcrumbs={policyBreadcrumbs.comparison()} />
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/dashboard')}
                className="p-2 hover:bg-gray-100 rounded-md transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Payor Policy Comparison</h1>
                <p className="text-sm text-gray-600">Compare payor policies and metrics side-by-side</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-gray-100 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('table')}
                  className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                    viewMode === 'table' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Table View
                </button>
                <button
                  onClick={() => setViewMode('analytics')}
                  className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                    viewMode === 'analytics' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Analytics
                </button>
              </div>
              
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                <Filter className="w-4 h-4" />
                Filters
              </button>
              
              <button className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors">
                <Download className="w-4 h-4" />
                Export
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Payor Selection Panel */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-gray-900">Select Payors</h2>
                  <span className="text-sm text-gray-500">{selectedPayors.length} selected</span>
                </div>
                
                <div className="flex gap-2 mb-4">
                  <button
                    onClick={selectAllPayors}
                    className="flex-1 px-3 py-2 text-xs border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    Select All
                  </button>
                  <button
                    onClick={clearSelections}
                    className="flex-1 px-3 py-2 text-xs border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
                  >
                    Clear
                  </button>
                </div>
                
                {/* Search */}
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search payors..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={filters.searchTerm}
                    onChange={(e) => updateFilters({ searchTerm: e.target.value })}
                  />
                </div>
              </div>
              
              <div className="p-6 space-y-4 max-h-[600px] overflow-y-auto">
                {availablePayors
                  .filter(payor => !filters.searchTerm || 
                    payor.name.toLowerCase().includes(filters.searchTerm.toLowerCase()) ||
                    payor.type.toLowerCase().includes(filters.searchTerm.toLowerCase())
                  )
                  .map(renderPayorSelectionCard)}
              </div>
            </div>
          </div>

          {/* Comparison Content */}
          <div className="lg:col-span-3">
            {/* Filters Panel */}
            {showFilters && (
              <div className="bg-white rounded-lg shadow-sm border mb-6 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Filters</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Categories */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Categories</label>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {COMPARISON_CATEGORIES.map(category => (
                        <label key={category.id} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={filters.selectedCategories.includes(category.id)}
                            onChange={(e) => {
                              const updatedCategories = e.target.checked
                                ? [...filters.selectedCategories, category.id]
                                : filters.selectedCategories.filter(id => id !== category.id)
                              updateFilters({ selectedCategories: updatedCategories })
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="ml-2 text-sm text-gray-700">{category.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  
                  {/* Importance */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Importance</label>
                    <div className="space-y-2">
                      {(['High', 'Medium', 'Low'] as const).map(importance => (
                        <label key={importance} className="flex items-center">
                          <input
                            type="checkbox"
                            checked={filters.importanceFilter.includes(importance)}
                            onChange={(e) => {
                              const updatedImportance = e.target.checked
                                ? [...filters.importanceFilter, importance]
                                : filters.importanceFilter.filter(i => i !== importance)
                              updateFilters({ importanceFilter: updatedImportance })
                            }}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="ml-2 text-sm text-gray-700">{importance}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Comparison Results */}
            {viewMode === 'table' ? renderComparisonTable() : renderAnalyticsView()}
          </div>
        </div>
      </div>
    </div>
  )
}

export default PolicyComparisonPage
