// Analytics Dashboard Types for Healthcare Contract Management

export interface ContractStatusData {
  status: 'Active' | 'Pending' | 'Draft' | 'Expired' | 'Terminated'
  count: number
  percentage: number
  color: string
}

export interface DocumentTypeData {
  type: 'Base' | 'Amendment' | 'Renegotiation' | 'Supporting'
  count: number
  complexity: number // percentage with >1 amendment
  averageAmendments: number
}

export interface ExpirationData {
  contractId: string
  contractName: string
  hospitalName: string
  payorName: string
  expirationDate: string
  daysUntilExpiration: number
  isEvergreen: boolean
  hasRenewalAction: boolean
  status: 'Critical' | 'Warning' | 'Normal'
}

export interface CycleTimeData {
  period: string // month/quarter
  averageDays: number
  payorBreakdown: Array<{
    payorName: string
    averageDays: number
    contractCount: number
  }>
  typeBreakdown: Array<{
    contractType: string
    averageDays: number
    contractCount: number
  }>
}

export interface CoverageMatrixData {
  hospitalId: string
  hospitalName: string
  payors: Array<{
    payorId: string
    payorName: string
    hasActiveContract: boolean
    contractCount: number
    lastContractDate: string | null
    status: 'Active' | 'Expired' | 'Missing'
  }>
}

export interface ComplianceAlert {
  id: string
  type: 'Missing_Signature' | 'Expiration_No_Renewal' | 'Legal_Hold' | 'Document_Missing' | 'Approval_Overdue'
  severity: 'Critical' | 'High' | 'Medium' | 'Low'
  contractId: string
  contractName: string
  hospitalName: string
  payorName: string
  description: string
  actionRequired: string
  dueDate: string | null
  createdDate: string
}

export interface RecentActivity {
  id: string
  contractId: string
  contractName: string
  hospitalName: string
  payorName: string
  activityType: 'Amendment' | 'Renegotiation' | 'New_Version' | 'Status_Change'
  documentType: string
  description: string
  date: string
  userName: string
  version: string
}

export interface CoreMetrics {
  totalContracts: number
  activeContracts: number
  pendingRenewals: number
  contractsWithAmendments: number
  percentageWithAmendments: number
  averageCycleTimeDays: number
  criticalAlerts: number
  expiringSoon: number // next 30 days
}

export interface AnalyticsFilters {
  hospitals: string[]
  payors: string[]
  documentTypes: string[]
  dateRange: {
    start: string
    end: string
  }
  contractStatus: string[]
}

export interface DashboardData {
  contractStatus: ContractStatusData[]
  documentTypes: DocumentTypeData[]
  upcomingExpirations: ExpirationData[]
  cycleTime: CycleTimeData[]
  coverageMatrix: CoverageMatrixData[]
  complianceAlerts: ComplianceAlert[]
  recentActivity: RecentActivity[]
  coreMetrics: CoreMetrics
  lastUpdated: string
}

// Chart configuration types
export interface ChartConfig {
  responsive: boolean
  maintainAspectRatio: boolean
  plugins: {
    legend: {
      display: boolean
      position: 'top' | 'bottom' | 'left' | 'right'
    }
    tooltip: {
      enabled: boolean
      backgroundColor: string
      titleColor: string
      bodyColor: string
    }
  }
}

// Filter preset types
export interface FilterPreset {
  id: string
  name: string
  description: string
  filters: AnalyticsFilters
  isDefault: boolean
  createdBy: string
  createdDate: string
}

// Export options
export type ExportFormat = 'CSV' | 'PDF' | 'Excel'
export type ExportScope = 'Dashboard' | 'ContractList' | 'Compliance' | 'Expirations'

export interface ExportRequest {
  format: ExportFormat
  scope: ExportScope
  filters: AnalyticsFilters
  includeCharts: boolean
  fileName?: string
}
