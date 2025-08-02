import { useState, useEffect, useMemo } from 'react'
import { 
  DashboardData, 
  AnalyticsFilters, 
  FilterPreset,
  ContractStatusData,
  DocumentTypeData,
  ExpirationData,
  CycleTimeData,
  CoverageMatrixData,
  ComplianceAlert,
  RecentActivity,
  CoreMetrics
} from '../types/analytics'

// Sample data for demonstration - in production, this would come from FastAPI endpoints
const SAMPLE_DASHBOARD_DATA: DashboardData = {
  contractStatus: [
    { status: 'Active', count: 245, percentage: 68.2, color: '#10B981' },
    { status: 'Pending', count: 42, percentage: 11.7, color: '#F59E0B' },
    { status: 'Draft', count: 28, percentage: 7.8, color: '#6B7280' },
    { status: 'Expired', count: 31, percentage: 8.6, color: '#EF4444' },
    { status: 'Terminated', count: 13, percentage: 3.6, color: '#991B1B' }
  ],
  
  documentTypes: [
    { type: 'Base', count: 198, complexity: 45.5, averageAmendments: 2.3 },
    { type: 'Amendment', count: 89, complexity: 78.2, averageAmendments: 3.8 },
    { type: 'Renegotiation', count: 34, complexity: 92.1, averageAmendments: 4.2 },
    { type: 'Supporting', count: 38, complexity: 23.7, averageAmendments: 1.1 }
  ],
  
  upcomingExpirations: [
    {
      contractId: 'CNT-2024-0156',
      contractName: 'Kaiser Permanente - Primary Care Services',
      hospitalName: 'City General Hospital',
      payorName: 'Kaiser Permanente',
      expirationDate: '2025-08-15',
      daysUntilExpiration: 12,
      isEvergreen: false,
      hasRenewalAction: false,
      status: 'Critical'
    },
    {
      contractId: 'CNT-2024-0198',
      contractName: 'Aetna - Specialty Services Agreement',
      hospitalName: 'Regional Medical Center',
      payorName: 'Aetna',
      expirationDate: '2025-08-28',
      daysUntilExpiration: 25,
      isEvergreen: false,
      hasRenewalAction: true,
      status: 'Warning'
    },
    {
      contractId: 'CNT-2024-0203',
      contractName: 'BCBS - Emergency Services',
      hospitalName: 'Metro Health System',
      payorName: 'Blue Cross Blue Shield',
      expirationDate: '2025-09-10',
      daysUntilExpiration: 38,
      isEvergreen: true,
      hasRenewalAction: false,
      status: 'Normal'
    }
  ],
  
  cycleTime: [
    {
      period: '2025-Q2',
      averageDays: 45.2,
      payorBreakdown: [
        { payorName: 'Kaiser Permanente', averageDays: 32.1, contractCount: 12 },
        { payorName: 'Aetna', averageDays: 48.7, contractCount: 8 },
        { payorName: 'BCBS', averageDays: 52.3, contractCount: 15 },
        { payorName: 'UnitedHealth', averageDays: 38.9, contractCount: 11 }
      ],
      typeBreakdown: [
        { contractType: 'Base', averageDays: 58.4, contractCount: 23 },
        { contractType: 'Amendment', averageDays: 28.7, contractCount: 18 },
        { contractType: 'Renegotiation', averageDays: 72.1, contractCount: 5 }
      ]
    }
  ],
  
  coverageMatrix: [
    {
      hospitalId: 'HSP-001',
      hospitalName: 'City General Hospital',
      payors: [
        { payorId: 'PAY-001', payorName: 'Kaiser Permanente', hasActiveContract: true, contractCount: 3, lastContractDate: '2024-12-15', status: 'Active' },
        { payorId: 'PAY-002', payorName: 'Aetna', hasActiveContract: true, contractCount: 2, lastContractDate: '2025-01-10', status: 'Active' },
        { payorId: 'PAY-003', payorName: 'BCBS', hasActiveContract: false, contractCount: 0, lastContractDate: '2023-11-30', status: 'Expired' },
        { payorId: 'PAY-004', payorName: 'UnitedHealth', hasActiveContract: false, contractCount: 0, lastContractDate: null, status: 'Missing' }
      ]
    },
    {
      hospitalId: 'HSP-002',
      hospitalName: 'Regional Medical Center',
      payors: [
        { payorId: 'PAY-001', payorName: 'Kaiser Permanente', hasActiveContract: true, contractCount: 2, lastContractDate: '2025-02-20', status: 'Active' },
        { payorId: 'PAY-002', payorName: 'Aetna', hasActiveContract: true, contractCount: 4, lastContractDate: '2025-03-05', status: 'Active' },
        { payorId: 'PAY-003', payorName: 'BCBS', hasActiveContract: true, contractCount: 3, lastContractDate: '2024-10-12', status: 'Active' },
        { payorId: 'PAY-004', payorName: 'UnitedHealth', hasActiveContract: true, contractCount: 2, lastContractDate: '2024-11-08', status: 'Active' }
      ]
    }
  ],
  
  complianceAlerts: [
    {
      id: 'ALERT-001',
      type: 'Missing_Signature',
      severity: 'Critical',
      contractId: 'CNT-2024-0234',
      contractName: 'Humana - Cardiac Services',
      hospitalName: 'Heart Institute',
      payorName: 'Humana',
      description: 'Contract missing required legal signature',
      actionRequired: 'Obtain legal department signature',
      dueDate: '2025-08-05',
      createdDate: '2025-07-20'
    },
    {
      id: 'ALERT-002',
      type: 'Expiration_No_Renewal',
      severity: 'High',
      contractId: 'CNT-2024-0156',
      contractName: 'Kaiser Permanente - Primary Care',
      hospitalName: 'City General Hospital',
      payorName: 'Kaiser Permanente',
      description: 'Contract expires in 12 days with no renewal initiated',
      actionRequired: 'Initiate renewal process',
      dueDate: '2025-08-15',
      createdDate: '2025-07-25'
    }
  ],
  
  recentActivity: [
    {
      id: 'ACT-001',
      contractId: 'CNT-2024-0198',
      contractName: 'Aetna - Specialty Services',
      hospitalName: 'Regional Medical Center',
      payorName: 'Aetna',
      activityType: 'Amendment',
      documentType: 'Amendment',
      description: 'Added telehealth services provision',
      date: '2025-08-01',
      userName: 'Sarah Johnson',
      version: '1.2'
    },
    {
      id: 'ACT-002',
      contractId: 'CNT-2024-0245',
      contractName: 'BCBS - Surgical Services',
      hospitalName: 'Metro Surgical Center',
      payorName: 'Blue Cross Blue Shield',
      activityType: 'New_Version',
      documentType: 'Base',
      description: 'Updated reimbursement rates for 2025',
      date: '2025-07-30',
      userName: 'Michael Chen',
      version: '2.0'
    }
  ],
  
  coreMetrics: {
    totalContracts: 359,
    activeContracts: 245,
    pendingRenewals: 28,
    contractsWithAmendments: 163,
    percentageWithAmendments: 45.4,
    averageCycleTimeDays: 45.2,
    criticalAlerts: 8,
    expiringSoon: 12
  },
  
  lastUpdated: '2025-08-03T10:30:00Z'
}

// Sample filter presets
const DEFAULT_FILTER_PRESETS: FilterPreset[] = [
  {
    id: 'preset-all',
    name: 'All Contracts',
    description: 'View all contracts across all hospitals and payors',
    filters: {
      hospitals: [],
      payors: [],
      documentTypes: [],
      dateRange: { start: '', end: '' },
      contractStatus: []
    },
    isDefault: true,
    createdBy: 'System',
    createdDate: '2025-01-01'
  },
  {
    id: 'preset-active',
    name: 'Active Contracts Only',
    description: 'Show only currently active contracts',
    filters: {
      hospitals: [],
      payors: [],
      documentTypes: [],
      dateRange: { start: '', end: '' },
      contractStatus: ['Active']
    },
    isDefault: false,
    createdBy: 'System',
    createdDate: '2025-01-01'
  },
  {
    id: 'preset-expiring',
    name: 'Expiring Soon',
    description: 'Contracts expiring in the next 90 days',
    filters: {
      hospitals: [],
      payors: [],
      documentTypes: [],
      dateRange: { start: '2025-08-03', end: '2025-11-01' },
      contractStatus: ['Active']
    },
    isDefault: false,
    createdBy: 'System',
    createdDate: '2025-01-01'
  }
]

export const useAnalyticsDashboard = () => {
  const [dashboardData, setDashboardData] = useState<DashboardData>(SAMPLE_DASHBOARD_DATA)
  const [filters, setFilters] = useState<AnalyticsFilters>({
    hospitals: [],
    payors: [],
    documentTypes: [],
    dateRange: { start: '', end: '' },
    contractStatus: []
  })
  const [selectedPreset, setSelectedPreset] = useState<string>('preset-all')
  const [filterPresets] = useState<FilterPreset[]>(DEFAULT_FILTER_PRESETS)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<string>('overview')

  // Simulated data fetching - replace with actual API calls
  const fetchDashboardData = async (currentFilters: AnalyticsFilters) => {
    setLoading(true)
    setError(null)
    
    try {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500))
      
      // In production, this would be:
      // const response = await fetch('/api/analytics/dashboard', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(currentFilters)
      // })
      // const data = await response.json()
      
      // For now, return sample data with some filtering applied
      const filteredData = applyFiltersToSampleData(SAMPLE_DASHBOARD_DATA, currentFilters)
      setDashboardData(filteredData)
    } catch (err) {
      setError('Failed to load dashboard data')
      console.error('Dashboard data fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  // Apply filters to sample data (in production, filtering would happen on backend)
  const applyFiltersToSampleData = (data: DashboardData, currentFilters: AnalyticsFilters): DashboardData => {
    // This is a simplified version - real implementation would be more complex
    let filteredData = { ...data }
    
    if (currentFilters.contractStatus.length > 0) {
      filteredData.contractStatus = data.contractStatus.filter(status => 
        currentFilters.contractStatus.includes(status.status)
      )
    }
    
    if (currentFilters.hospitals.length > 0) {
      filteredData.upcomingExpirations = data.upcomingExpirations.filter(exp => 
        currentFilters.hospitals.includes(exp.hospitalName)
      )
      filteredData.coverageMatrix = data.coverageMatrix.filter(matrix => 
        currentFilters.hospitals.includes(matrix.hospitalName)
      )
    }
    
    return filteredData
  }

  // Update filters and refetch data
  const updateFilters = (newFilters: Partial<AnalyticsFilters>) => {
    const updatedFilters = { ...filters, ...newFilters }
    setFilters(updatedFilters)
    fetchDashboardData(updatedFilters)
  }

  // Apply filter preset
  const applyFilterPreset = (presetId: string) => {
    const preset = filterPresets.find(p => p.id === presetId)
    if (preset) {
      setSelectedPreset(presetId)
      setFilters(preset.filters)
      fetchDashboardData(preset.filters)
    }
  }

  // Clear all filters
  const clearFilters = () => {
    const defaultFilters: AnalyticsFilters = {
      hospitals: [],
      payors: [],
      documentTypes: [],
      dateRange: { start: '', end: '' },
      contractStatus: []
    }
    setFilters(defaultFilters)
    setSelectedPreset('preset-all')
    fetchDashboardData(defaultFilters)
  }

  // Get filtered contract status data for charts
  const chartData = useMemo(() => {
    return {
      contractStatusChart: {
        labels: dashboardData.contractStatus.map(item => item.status),
        datasets: [{
          data: dashboardData.contractStatus.map(item => item.count),
          backgroundColor: dashboardData.contractStatus.map(item => item.color),
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      documentTypeChart: {
        labels: dashboardData.documentTypes.map(item => item.type),
        datasets: [{
          label: 'Contract Count',
          data: dashboardData.documentTypes.map(item => item.count),
          backgroundColor: ['#3B82F6', '#10B981', '#F59E0B', '#8B5CF6'],
          borderWidth: 1
        }]
      },
      cycleTimeChart: {
        labels: dashboardData.cycleTime.flatMap(ct => ct.payorBreakdown.map(p => p.payorName)),
        datasets: [{
          label: 'Average Days',
          data: dashboardData.cycleTime.flatMap(ct => ct.payorBreakdown.map(p => p.averageDays)),
          backgroundColor: '#3B82F6',
          borderColor: '#1D4ED8',
          borderWidth: 1
        }]
      }
    }
  }, [dashboardData])

  // Get compliance alerts by severity
  const alertsBySeverity = useMemo(() => {
    const alerts = dashboardData.complianceAlerts
    return {
      critical: alerts.filter(alert => alert.severity === 'Critical').length,
      high: alerts.filter(alert => alert.severity === 'High').length,
      medium: alerts.filter(alert => alert.severity === 'Medium').length,
      low: alerts.filter(alert => alert.severity === 'Low').length
    }
  }, [dashboardData.complianceAlerts])

  // Get upcoming expirations by time period
  const expirationsByPeriod = useMemo(() => {
    const expirations = dashboardData.upcomingExpirations
    return {
      next30Days: expirations.filter(exp => exp.daysUntilExpiration <= 30).length,
      next60Days: expirations.filter(exp => exp.daysUntilExpiration <= 60 && exp.daysUntilExpiration > 30).length,
      next90Days: expirations.filter(exp => exp.daysUntilExpiration <= 90 && exp.daysUntilExpiration > 60).length
    }
  }, [dashboardData.upcomingExpirations])

  // Initial data load
  useEffect(() => {
    fetchDashboardData(filters)
  }, [])

  return {
    // Data
    dashboardData,
    chartData,
    alertsBySeverity,
    expirationsByPeriod,
    
    // Filters
    filters,
    filterPresets,
    selectedPreset,
    updateFilters,
    applyFilterPreset,
    clearFilters,
    
    // UI State
    activeTab,
    setActiveTab,
    loading,
    error,
    
    // Actions
    fetchDashboardData,
    refresh: () => fetchDashboardData(filters)
  }
}
