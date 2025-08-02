import React, { useState } from 'react'
import Header from '../components/Header'
import { analyticsBreadcrumbs } from '../utils/breadcrumbs'
import { ArrowLeft, Download, RefreshCw, Settings, Filter } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAnalyticsDashboard } from '../hooks/useAnalyticsDashboard'
import CoreMetricsTiles from '../components/analytics/CoreMetricsTiles'
import ContractStatusChart from '../components/analytics/ContractStatusChart'
import DocumentTypesChart from '../components/analytics/DocumentTypesChart'
import UpcomingExpirations from '../components/analytics/UpcomingExpirations'

const AnalyticsPage: React.FC = () => {
  const navigate = useNavigate()
  const {
    dashboardData,
    chartData,
    alertsBySeverity,
    expirationsByPeriod,
    filters,
    filterPresets,
    selectedPreset,
    updateFilters,
    applyFilterPreset,
    clearFilters,
    activeTab,
    setActiveTab,
    loading,
    error,
    refresh
  } = useAnalyticsDashboard()

  const [showFilters, setShowFilters] = useState(false)
  const [chartViewType, setChartViewType] = useState<'pie' | 'bar'>('pie')

  // Tab configuration
  const tabs = [
    {
      id: 'overview',
      name: 'Overview',
      description: 'Key metrics and status overview'
    },
    {
      id: 'contracts',
      name: 'Contract Status',
      description: 'Contract distribution and status analysis'
    },
    {
      id: 'documents',
      name: 'Document Types',
      description: 'Document type distribution and complexity'
    },
    {
      id: 'expirations',
      name: 'Expirations',
      description: 'Upcoming contract expirations and renewals'
    },
    {
      id: 'cycle-time',
      name: 'Cycle Time',
      description: 'Contract processing and approval timelines'
    },
    {
      id: 'coverage',
      name: 'Coverage Matrix',
      description: 'Hospital and payor coverage analysis'
    },
    {
      id: 'compliance',
      name: 'Compliance',
      description: 'Risk alerts and compliance monitoring'
    },
    {
      id: 'activity',
      name: 'Recent Activity',
      description: 'Latest amendments and changes'
    }
  ]

  // Handle contract status filter
  const handleStatusClick = (status: string) => {
    updateFilters({
      contractStatus: [status]
    })
    // Could also navigate to a detailed contract list
    console.log(`Filtering by status: ${status}`)
  }

  // Handle export functionality
  const handleExport = (format: 'CSV' | 'PDF' | 'Excel') => {
    console.log(`Exporting ${activeTab} data as ${format}`)
    // Implement export logic
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-xl mb-4">Error loading dashboard</div>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={refresh}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header customBreadcrumbs={analyticsBreadcrumbs.main()} />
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
                <h1 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h1>
                <p className="text-sm text-gray-600">Contract management insights and metrics</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={refresh}
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                <Filter className="w-4 h-4" />
                Filters
              </button>
              
              <div className="relative">
                <button
                  onClick={() => {/* Show export menu */}}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
                >
                  <Download className="w-4 h-4" />
                  Export
                </button>
              </div>
              
              <button
                onClick={() => {/* Show settings */}}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-100"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filter Panel */}
        {showFilters && (
          <div className="bg-white rounded-lg shadow-sm border mb-8 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Filters & Presets</h3>
              <button
                onClick={clearFilters}
                className="text-sm text-gray-500 hover:text-gray-700"
              >
                Clear All
              </button>
            </div>
            
            {/* Filter Presets */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Quick Filters</label>
              <div className="flex flex-wrap gap-2">
                {filterPresets.map(preset => (
                  <button
                    key={preset.id}
                    onClick={() => applyFilterPreset(preset.id)}
                    className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                      selectedPreset === preset.id
                        ? 'bg-blue-100 text-blue-800 border border-blue-200'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
            
            {/* Custom Filters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date Range</label>
                <div className="space-y-2">
                  <input
                    type="date"
                    value={filters.dateRange.start}
                    onChange={(e) => updateFilters({
                      dateRange: { ...filters.dateRange, start: e.target.value }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <input
                    type="date"
                    value={filters.dateRange.end}
                    onChange={(e) => updateFilters({
                      dateRange: { ...filters.dateRange, end: e.target.value }
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Contract Status</label>
                <select
                  multiple
                  value={filters.contractStatus}
                  onChange={(e) => {
                    const selected = Array.from(e.target.selectedOptions, option => option.value)
                    updateFilters({ contractStatus: selected })
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="Active">Active</option>
                  <option value="Pending">Pending</option>
                  <option value="Draft">Draft</option>
                  <option value="Expired">Expired</option>
                  <option value="Terminated">Terminated</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Tabs Navigation */}
        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm transition-colors
                    ${activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }
                  `}
                >
                  {tab.name}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Tab Content */}
        <div className="space-y-8">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* Core Metrics */}
              <CoreMetricsTiles metrics={dashboardData.coreMetrics} loading={loading} />
              
              {/* Main Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <ContractStatusChart
                  data={dashboardData.contractStatus}
                  loading={loading}
                  onStatusClick={handleStatusClick}
                  viewType={chartViewType}
                  onViewTypeChange={setChartViewType}
                />
                
                {/* Compliance Alerts Summary */}
                <div className="bg-white rounded-lg shadow-sm border p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Compliance Alerts</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-200">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                        <span className="text-sm font-medium text-red-800">Critical</span>
                      </div>
                      <span className="text-xl font-bold text-red-900">{alertsBySeverity.critical}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border border-orange-200">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                        <span className="text-sm font-medium text-orange-800">High</span>
                      </div>
                      <span className="text-xl font-bold text-orange-900">{alertsBySeverity.high}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                        <span className="text-sm font-medium text-yellow-800">Medium</span>
                      </div>
                      <span className="text-xl font-bold text-yellow-900">{alertsBySeverity.medium}</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                        <span className="text-sm font-medium text-blue-800">Low</span>
                      </div>
                      <span className="text-xl font-bold text-blue-900">{alertsBySeverity.low}</span>
                    </div>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <button
                      onClick={() => setActiveTab('compliance')}
                      className="w-full text-center text-blue-600 hover:text-blue-700 font-medium text-sm"
                    >
                      View All Compliance Issues →
                    </button>
                  </div>
                </div>
              </div>
              
              {/* Secondary Widgets Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Quick Expirations Overview */}
                <div className="bg-white rounded-lg shadow-sm border p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Upcoming Expirations</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Next 30 days</span>
                      <span className="font-bold text-red-600">{expirationsByPeriod.next30Days}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Next 60 days</span>
                      <span className="font-bold text-yellow-600">{expirationsByPeriod.next60Days}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Next 90 days</span>
                      <span className="font-bold text-blue-600">{expirationsByPeriod.next90Days}</span>
                    </div>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <button
                      onClick={() => setActiveTab('expirations')}
                      className="w-full text-center text-blue-600 hover:text-blue-700 font-medium text-sm"
                    >
                      View All Expirations →
                    </button>
                  </div>
                </div>
                
                {/* Document Types Quick View */}
                <div className="bg-white rounded-lg shadow-sm border p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Document Distribution</h3>
                  <div className="space-y-3">
                    {dashboardData.documentTypes.map((doc, index) => {
                      const colors = [
                        'text-blue-600',
                        'text-green-600', 
                        'text-yellow-600',
                        'text-purple-600'
                      ]
                      return (
                        <div key={doc.type} className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">{doc.type}</span>
                          <span className={`font-bold ${colors[index] || 'text-gray-600'}`}>
                            {doc.count}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <button
                      onClick={() => setActiveTab('documents')}
                      className="w-full text-center text-blue-600 hover:text-blue-700 font-medium text-sm"
                    >
                      View Document Analysis →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'contracts' && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
              <div className="xl:col-span-2">
                <ContractStatusChart
                  data={dashboardData.contractStatus}
                  loading={loading}
                  onStatusClick={handleStatusClick}
                  viewType={chartViewType}
                  onViewTypeChange={setChartViewType}
                />
              </div>
              
              <div className="space-y-6">
                {/* Status breakdown */}
                <div className="bg-white rounded-lg shadow-sm border p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Status Breakdown</h3>
                  <div className="space-y-3">
                    {dashboardData.contractStatus.map(status => (
                      <div key={status.status} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: status.color }}
                          />
                          <span className="text-sm text-gray-700">{status.status}</span>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-gray-900">{status.count}</div>
                          <div className="text-xs text-gray-500">{status.percentage}%</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'documents' && (
            <DocumentTypesChart
              data={dashboardData.documentTypes}
              loading={loading}
              onTypeClick={(type) => {
                updateFilters({ documentTypes: [type] })
                console.log(`Filtering by document type: ${type}`)
              }}
            />
          )}

          {activeTab === 'expirations' && (
            <UpcomingExpirations
              data={dashboardData.upcomingExpirations}
              loading={loading}
              onContractClick={(contractId) => {
                console.log(`Viewing contract: ${contractId}`)
                // Navigate to contract details
              }}
            />
          )}

          {/* Placeholder content for other tabs */}
          {!['overview', 'contracts', 'documents', 'expirations'].includes(activeTab) && (
            <div className="bg-white rounded-lg shadow-sm border p-12 text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {tabs.find(tab => tab.id === activeTab)?.name} Dashboard
              </h3>
              <p className="text-gray-600 mb-4">
                {tabs.find(tab => tab.id === activeTab)?.description}
              </p>
              <p className="text-sm text-gray-500">
                This section is under development. Content will be available soon.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default AnalyticsPage
