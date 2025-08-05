import { useState, useMemo } from 'react'
import { type PayorComparisonData, type ComparisonMetric, COMPARISON_CATEGORIES, ALL_METRICS } from '../types/policy-comparison'
import { type Payor } from '../types/payor-policies'

// Sample comparison data for major payors
const SAMPLE_COMPARISON_DATA: PayorComparisonData[] = [
  {
    payorId: 'aetna',
    payorName: 'Aetna',
    metrics: {
      prior_auth_required_percentage: 35,
      auth_response_time: 3,
      auth_approval_rate: 78,
      emergency_auth_required: false,
      average_reimbursement_rate: 85,
      typical_copay: 25,
      deductible_amount: 1500,
      coinsurance_rate: 20,
      payment_timeframe: 14,
      electronic_submission_rate: 95,
      claim_processing_time: 7,
      first_pass_resolution_rate: 82,
      claim_denial_rate: 12,
      submission_deadline: 90,
      appeal_timeframe: 180,
      appeal_success_rate: 45,
      appeal_processing_time: 30,
      external_review_available: true,
      credentialing_time: 90,
      network_size: 125000,
      referral_required: false,
      out_of_network_coverage: 60,
      quality_reporting_required: true,
      patient_satisfaction_weight: 15,
      compliance_audit_frequency: 'Annual'
    }
  },
  {
    payorId: 'bcbs',
    payorName: 'Blue Cross Blue Shield',
    metrics: {
      prior_auth_required_percentage: 42,
      auth_response_time: 2,
      auth_approval_rate: 82,
      emergency_auth_required: false,
      average_reimbursement_rate: 88,
      typical_copay: 20,
      deductible_amount: 1200,
      coinsurance_rate: 15,
      payment_timeframe: 12,
      electronic_submission_rate: 98,
      claim_processing_time: 5,
      first_pass_resolution_rate: 87,
      claim_denial_rate: 8,
      submission_deadline: 365,
      appeal_timeframe: 60,
      appeal_success_rate: 52,
      appeal_processing_time: 25,
      external_review_available: true,
      credentialing_time: 75,
      network_size: 180000,
      referral_required: true,
      out_of_network_coverage: 50,
      quality_reporting_required: true,
      patient_satisfaction_weight: 20,
      compliance_audit_frequency: 'Quarterly'
    }
  },
  {
    payorId: 'unitedhealth',
    payorName: 'UnitedHealth',
    metrics: {
      prior_auth_required_percentage: 38,
      auth_response_time: 4,
      auth_approval_rate: 75,
      emergency_auth_required: false,
      average_reimbursement_rate: 83,
      typical_copay: 30,
      deductible_amount: 2000,
      coinsurance_rate: 25,
      payment_timeframe: 16,
      electronic_submission_rate: 92,
      claim_processing_time: 8,
      first_pass_resolution_rate: 79,
      claim_denial_rate: 15,
      submission_deadline: 120,
      appeal_timeframe: 365,
      appeal_success_rate: 41,
      appeal_processing_time: 35,
      external_review_available: true,
      credentialing_time: 120,
      network_size: 200000,
      referral_required: false,
      out_of_network_coverage: 40,
      quality_reporting_required: true,
      patient_satisfaction_weight: 10,
      compliance_audit_frequency: 'Semi-Annual'
    }
  },
  {
    payorId: 'humana',
    payorName: 'Humana',
    metrics: {
      prior_auth_required_percentage: 28,
      auth_response_time: 3,
      auth_approval_rate: 85,
      emergency_auth_required: false,
      average_reimbursement_rate: 87,
      typical_copay: 20,
      deductible_amount: 1000,
      coinsurance_rate: 20,
      payment_timeframe: 10,
      electronic_submission_rate: 96,
      claim_processing_time: 6,
      first_pass_resolution_rate: 85,
      claim_denial_rate: 10,
      submission_deadline: 180,
      appeal_timeframe: 180,
      appeal_success_rate: 48,
      appeal_processing_time: 28,
      external_review_available: true,
      credentialing_time: 60,
      network_size: 95000,
      referral_required: true,
      out_of_network_coverage: 55,
      quality_reporting_required: false,
      patient_satisfaction_weight: 25,
      compliance_audit_frequency: 'Annual'
    }
  },
  {
    payorId: 'cigna',
    payorName: 'Cigna',
    metrics: {
      prior_auth_required_percentage: 45,
      auth_response_time: 5,
      auth_approval_rate: 72,
      emergency_auth_required: true,
      average_reimbursement_rate: 80,
      typical_copay: 35,
      deductible_amount: 2500,
      coinsurance_rate: 30,
      payment_timeframe: 18,
      electronic_submission_rate: 89,
      claim_processing_time: 10,
      first_pass_resolution_rate: 75,
      claim_denial_rate: 18,
      submission_deadline: 90,
      appeal_timeframe: 180,
      appeal_success_rate: 38,
      appeal_processing_time: 40,
      external_review_available: false,
      credentialing_time: 150,
      network_size: 110000,
      referral_required: false,
      out_of_network_coverage: 30,
      quality_reporting_required: true,
      patient_satisfaction_weight: 5,
      compliance_audit_frequency: 'Annual'
    }
  },
  {
    payorId: 'kaiser',
    payorName: 'Kaiser Permanente',
    metrics: {
      prior_auth_required_percentage: 25,
      auth_response_time: 1,
      auth_approval_rate: 92,
      emergency_auth_required: false,
      average_reimbursement_rate: 95,
      typical_copay: 15,
      deductible_amount: 500,
      coinsurance_rate: 10,
      payment_timeframe: 7,
      electronic_submission_rate: 100,
      claim_processing_time: 3,
      first_pass_resolution_rate: 95,
      claim_denial_rate: 3,
      submission_deadline: 365,
      appeal_timeframe: 60,
      appeal_success_rate: 65,
      appeal_processing_time: 15,
      external_review_available: true,
      credentialing_time: 45,
      network_size: 75000,
      referral_required: true,
      out_of_network_coverage: 0,
      quality_reporting_required: true,
      patient_satisfaction_weight: 30,
      compliance_audit_frequency: 'Monthly'
    }
  },
  {
    payorId: 'medicare',
    payorName: 'Medicare',
    metrics: {
      prior_auth_required_percentage: 15,
      auth_response_time: 2,
      auth_approval_rate: 88,
      emergency_auth_required: false,
      average_reimbursement_rate: 80,
      typical_copay: 0,
      deductible_amount: 1600,
      coinsurance_rate: 20,
      payment_timeframe: 14,
      electronic_submission_rate: 99,
      claim_processing_time: 14,
      first_pass_resolution_rate: 90,
      claim_denial_rate: 6,
      submission_deadline: 365,
      appeal_timeframe: 120,
      appeal_success_rate: 55,
      appeal_processing_time: 60,
      external_review_available: true,
      credentialing_time: 90,
      network_size: 150000,
      referral_required: false,
      out_of_network_coverage: 80,
      quality_reporting_required: true,
      patient_satisfaction_weight: 20,
      compliance_audit_frequency: 'Annual'
    }
  },
  {
    payorId: 'medicaid',
    payorName: 'Medicaid',
    metrics: {
      prior_auth_required_percentage: 50,
      auth_response_time: 7,
      auth_approval_rate: 85,
      emergency_auth_required: false,
      average_reimbursement_rate: 65,
      typical_copay: 5,
      deductible_amount: 0,
      coinsurance_rate: 0,
      payment_timeframe: 30,
      electronic_submission_rate: 85,
      claim_processing_time: 21,
      first_pass_resolution_rate: 70,
      claim_denial_rate: 20,
      submission_deadline: 365,
      appeal_timeframe: 60,
      appeal_success_rate: 60,
      appeal_processing_time: 45,
      external_review_available: true,
      credentialing_time: 180,
      network_size: 200000,
      referral_required: true,
      out_of_network_coverage: 0,
      quality_reporting_required: true,
      patient_satisfaction_weight: 35,
      compliance_audit_frequency: 'Quarterly'
    }
  }
]

// Available payors for selection
export const AVAILABLE_PAYORS: Payor[] = [
  { 
    id: 'aetna', 
    name: 'Aetna', 
    shortName: 'Aetna',
    type: 'Commercial',
    networks: [
      { id: 'aetna-commercial', name: 'Aetna Commercial', type: 'Commercial', region: ['National'] },
      { id: 'aetna-medicare', name: 'Aetna Medicare', type: 'Medicare', region: ['National'] }
    ],
    marketShare: 12.5,
    region: ['National']
  },
  { 
    id: 'bcbs', 
    name: 'Blue Cross Blue Shield', 
    shortName: 'BCBS',
    type: 'Commercial',
    networks: [
      { id: 'bcbs-commercial', name: 'BCBS Commercial', type: 'Commercial', region: ['National'] },
      { id: 'bcbs-medicare', name: 'BCBS Medicare', type: 'Medicare', region: ['National'] }
    ],
    marketShare: 18.2,
    region: ['National']
  },
  { 
    id: 'unitedhealth', 
    name: 'UnitedHealth', 
    shortName: 'UHC',
    type: 'Commercial',
    networks: [
      { id: 'uhc-commercial', name: 'UHC Commercial', type: 'Commercial', region: ['National'] },
      { id: 'uhc-medicare', name: 'UHC Medicare', type: 'Medicare', region: ['National'] }
    ],
    marketShare: 22.1,
    region: ['National']
  },
  { 
    id: 'humana', 
    name: 'Humana', 
    shortName: 'Humana',
    type: 'Commercial',
    networks: [
      { id: 'humana-commercial', name: 'Humana Commercial', type: 'Commercial', region: ['National'] },
      { id: 'humana-medicare', name: 'Humana Medicare', type: 'Medicare', region: ['National'] }
    ],
    marketShare: 8.7,
    region: ['Southeast']
  },
  { 
    id: 'cigna', 
    name: 'Cigna', 
    shortName: 'Cigna',
    type: 'Commercial',
    networks: [
      { id: 'cigna-commercial', name: 'Cigna Commercial', type: 'Commercial', region: ['National'] }
    ],
    marketShare: 6.4,
    region: ['National']
  },
  { 
    id: 'kaiser', 
    name: 'Kaiser Permanente', 
    shortName: 'Kaiser',
    type: 'Commercial',
    networks: [
      { id: 'kaiser-hmo', name: 'Kaiser HMO', type: 'Commercial', region: ['West Coast'] }
    ],
    marketShare: 15.3,
    region: ['West Coast']
  },
  { 
    id: 'medicare', 
    name: 'Medicare', 
    shortName: 'Medicare',
    type: 'Government',
    networks: [
      { id: 'medicare-original', name: 'Original Medicare', type: 'Medicare', region: ['National'] }
    ],
    marketShare: 65.2,
    region: ['National']
  },
  { 
    id: 'medicaid', 
    name: 'Medicaid', 
    shortName: 'Medicaid',
    type: 'Medicaid',
    networks: [
      { id: 'medicaid-standard', name: 'Medicaid Standard', type: 'Medicaid', region: ['National'] }
    ],
    marketShare: 23.1,
    region: ['National']
  }
]

export interface ComparisonFilters {
  selectedCategories: string[]
  importanceFilter: ('High' | 'Medium' | 'Low')[]
  searchTerm: string
}

export const usePayorComparison = () => {
  const [selectedPayors, setSelectedPayors] = useState<string[]>([])
  const [filters, setFilters] = useState<ComparisonFilters>({
    selectedCategories: COMPARISON_CATEGORIES.map(cat => cat.id),
    importanceFilter: ['High', 'Medium', 'Low'],
    searchTerm: ''
  })

  // Get comparison data for selected payors
  const comparisonData = useMemo(() => {
    return SAMPLE_COMPARISON_DATA.filter(data => 
      selectedPayors.includes(data.payorId)
    )
  }, [selectedPayors])

  // Get filtered metrics based on current filters
  const filteredMetrics = useMemo(() => {
    let metrics = ALL_METRICS.filter(metric => {
      // Filter by category
      if (!filters.selectedCategories.includes(metric.category)) {
        return false
      }
      
      // Filter by importance
      if (!filters.importanceFilter.includes(metric.importance)) {
        return false
      }
      
      // Filter by search term
      if (filters.searchTerm) {
        const searchLower = filters.searchTerm.toLowerCase()
        return (
          metric.label.toLowerCase().includes(searchLower) ||
          metric.description.toLowerCase().includes(searchLower)
        )
      }
      
      return true
    })
    
    return metrics
  }, [filters])

  // Toggle payor selection
  const togglePayor = (payorId: string) => {
    setSelectedPayors(prev => {
      if (prev.includes(payorId)) {
        return prev.filter(id => id !== payorId)
      } else {
        return [...prev, payorId]
      }
    })
  }

  // Clear all selections
  const clearSelections = () => {
    setSelectedPayors([])
  }

  // Select all payors
  const selectAllPayors = () => {
    setSelectedPayors(AVAILABLE_PAYORS.map(payor => payor.id))
  }

  // Update filters
  const updateFilters = (newFilters: Partial<ComparisonFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }))
  }

  // Format metric value for display
  const formatMetricValue = (metric: ComparisonMetric, value: any) => {
    if (value === null || value === undefined) {
      return 'N/A'
    }

    switch (metric.type) {
      case 'boolean':
        return value ? 'Yes' : 'No'
      case 'percentage':
        return `${value}%`
      case 'currency':
        return `$${value.toLocaleString()}`
      case 'timeframe':
        return `${value} ${metric.unit || 'days'}`
      case 'number':
        return value.toLocaleString() + (metric.unit ? ` ${metric.unit}` : '')
      case 'text':
      default:
        return String(value)
    }
  }

  // Get comparative analysis (best/worst performers)
  const getComparativeAnalysis = (metricId: string) => {
    if (comparisonData.length === 0) return null

    const values = comparisonData.map(data => ({
      payorName: data.payorName,
      value: data.metrics[metricId]
    })).filter(item => item.value !== null && item.value !== undefined)

    if (values.length === 0) return null

    const metric = ALL_METRICS.find(m => m.id === metricId)
    if (!metric) return null

    // Determine if higher is better based on metric type and name
    const higherIsBetter = determineIfHigherIsBetter(metric)
    
    const sorted = [...values].sort((a, b) => {
      if (higherIsBetter) {
        return b.value - a.value
      } else {
        return a.value - b.value
      }
    })

    return {
      best: sorted[0],
      worst: sorted[sorted.length - 1],
      higherIsBetter
    }
  }

  const determineIfHigherIsBetter = (metric: ComparisonMetric): boolean => {
    // Define metrics where higher values are better
    const higherIsBetterMetrics = [
      'auth_approval_rate',
      'average_reimbursement_rate',
      'electronic_submission_rate',
      'first_pass_resolution_rate',
      'appeal_success_rate',
      'network_size',
      'out_of_network_coverage',
      'patient_satisfaction_weight'
    ]

    // Define metrics where lower values are better
    const lowerIsBetterMetrics = [
      'prior_auth_required_percentage',
      'auth_response_time',
      'typical_copay',
      'deductible_amount',
      'coinsurance_rate',
      'payment_timeframe',
      'claim_processing_time',
      'claim_denial_rate',
      'appeal_timeframe',
      'appeal_processing_time',
      'credentialing_time'
    ]

    if (higherIsBetterMetrics.includes(metric.id)) {
      return true
    } else if (lowerIsBetterMetrics.includes(metric.id)) {
      return false
    }

    // Default based on type
    return metric.type !== 'timeframe'
  }

  return {
    selectedPayors,
    availablePayors: AVAILABLE_PAYORS,
    comparisonData,
    filteredMetrics,
    filters,
    categories: COMPARISON_CATEGORIES,
    togglePayor,
    clearSelections,
    selectAllPayors,
    updateFilters,
    formatMetricValue,
    getComparativeAnalysis
  }
}
