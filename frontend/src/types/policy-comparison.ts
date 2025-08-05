// Payor Policy Comparison Types

export interface ComparisonMetric {
  id: string
  category: string
  label: string
  description: string
  type: 'boolean' | 'number' | 'text' | 'percentage' | 'currency' | 'timeframe'
  unit?: string
  importance: 'High' | 'Medium' | 'Low'
}

export interface PayorComparisonData {
  payorId: string
  payorName: string
  metrics: Record<string, any>
}

export interface ComparisonCategory {
  id: string
  name: string
  description: string
  metrics: ComparisonMetric[]
  color: string
}

// Comprehensive comparison metrics for CXO analysis
export const COMPARISON_CATEGORIES: ComparisonCategory[] = [
  {
    id: 'authorization',
    name: 'Prior Authorization',
    description: 'Pre-approval requirements and processes',
    color: 'blue',
    metrics: [
      {
        id: 'prior_auth_required_percentage',
        category: 'authorization',
        label: 'Services Requiring Prior Auth',
        description: 'Percentage of services requiring pre-authorization',
        type: 'percentage',
        importance: 'High'
      },
      {
        id: 'auth_response_time',
        category: 'authorization',
        label: 'Average Response Time',
        description: 'Average time for authorization decisions',
        type: 'timeframe',
        unit: 'business days',
        importance: 'High'
      },
      {
        id: 'auth_approval_rate',
        category: 'authorization',
        label: 'Approval Rate',
        description: 'Percentage of authorizations approved',
        type: 'percentage',
        importance: 'Medium'
      },
      {
        id: 'emergency_auth_required',
        category: 'authorization',
        label: 'Emergency Auth Required',
        description: 'Requires authorization for emergency services',
        type: 'boolean',
        importance: 'High'
      }
    ]
  },
  {
    id: 'financial',
    name: 'Financial Terms',
    description: 'Reimbursement rates and financial obligations',
    color: 'green',
    metrics: [
      {
        id: 'average_reimbursement_rate',
        category: 'financial',
        label: 'Average Reimbursement Rate',
        description: 'Average percentage of charges reimbursed',
        type: 'percentage',
        importance: 'High'
      },
      {
        id: 'typical_copay',
        category: 'financial',
        label: 'Typical Copay',
        description: 'Standard copayment amount',
        type: 'currency',
        unit: 'USD',
        importance: 'Medium'
      },
      {
        id: 'deductible_amount',
        category: 'financial',
        label: 'Annual Deductible',
        description: 'Annual deductible amount',
        type: 'currency',
        unit: 'USD',
        importance: 'Medium'
      },
      {
        id: 'coinsurance_rate',
        category: 'financial',
        label: 'Coinsurance Rate',
        description: 'Patient coinsurance percentage',
        type: 'percentage',
        importance: 'Medium'
      },
      {
        id: 'payment_timeframe',
        category: 'financial',
        label: 'Payment Timeframe',
        description: 'Average time to receive payment',
        type: 'timeframe',
        unit: 'days',
        importance: 'High'
      }
    ]
  },
  {
    id: 'claims',
    name: 'Claims Processing',
    description: 'Claims submission and processing requirements',
    color: 'purple',
    metrics: [
      {
        id: 'electronic_submission_rate',
        category: 'claims',
        label: 'Electronic Submission Rate',
        description: 'Percentage of claims submitted electronically',
        type: 'percentage',
        importance: 'Medium'
      },
      {
        id: 'claim_processing_time',
        category: 'claims',
        label: 'Processing Time',
        description: 'Average claim processing time',
        type: 'timeframe',
        unit: 'days',
        importance: 'High'
      },
      {
        id: 'first_pass_resolution_rate',
        category: 'claims',
        label: 'First Pass Resolution',
        description: 'Claims processed correctly on first submission',
        type: 'percentage',
        importance: 'High'
      },
      {
        id: 'claim_denial_rate',
        category: 'claims',
        label: 'Denial Rate',
        description: 'Percentage of claims initially denied',
        type: 'percentage',
        importance: 'High'
      },
      {
        id: 'submission_deadline',
        category: 'claims',
        label: 'Submission Deadline',
        description: 'Time limit for claim submission',
        type: 'timeframe',
        unit: 'days',
        importance: 'Medium'
      }
    ]
  },
  {
    id: 'appeals',
    name: 'Appeals Process',
    description: 'Appeal procedures and success rates',
    color: 'orange',
    metrics: [
      {
        id: 'appeal_timeframe',
        category: 'appeals',
        label: 'Appeal Timeframe',
        description: 'Time limit to file appeals',
        type: 'timeframe',
        unit: 'days',
        importance: 'Medium'
      },
      {
        id: 'appeal_success_rate',
        category: 'appeals',
        label: 'Appeal Success Rate',
        description: 'Percentage of successful appeals',
        type: 'percentage',
        importance: 'High'
      },
      {
        id: 'appeal_processing_time',
        category: 'appeals',
        label: 'Appeal Processing Time',
        description: 'Average time to process appeals',
        type: 'timeframe',
        unit: 'days',
        importance: 'Medium'
      },
      {
        id: 'external_review_available',
        category: 'appeals',
        label: 'External Review Available',
        description: 'External review process available',
        type: 'boolean',
        importance: 'Low'
      }
    ]
  },
  {
    id: 'network',
    name: 'Network Management',
    description: 'Provider network and credentialing requirements',
    color: 'teal',
    metrics: [
      {
        id: 'credentialing_time',
        category: 'network',
        label: 'Credentialing Time',
        description: 'Average provider credentialing time',
        type: 'timeframe',
        unit: 'days',
        importance: 'Medium'
      },
      {
        id: 'network_size',
        category: 'network',
        label: 'Network Size',
        description: 'Number of in-network providers',
        type: 'number',
        unit: 'providers',
        importance: 'Medium'
      },
      {
        id: 'referral_required',
        category: 'network',
        label: 'Referrals Required',
        description: 'Requires referrals for specialists',
        type: 'boolean',
        importance: 'High'
      },
      {
        id: 'out_of_network_coverage',
        category: 'network',
        label: 'Out-of-Network Coverage',
        description: 'Percentage coverage for out-of-network',
        type: 'percentage',
        importance: 'Medium'
      }
    ]
  },
  {
    id: 'quality',
    name: 'Quality & Compliance',
    description: 'Quality measures and compliance requirements',
    color: 'indigo',
    metrics: [
      {
        id: 'quality_reporting_required',
        category: 'quality',
        label: 'Quality Reporting Required',
        description: 'Requires quality measure reporting',
        type: 'boolean',
        importance: 'Medium'
      },
      {
        id: 'patient_satisfaction_weight',
        category: 'quality',
        label: 'Patient Satisfaction Weight',
        description: 'Weight of patient satisfaction in scoring',
        type: 'percentage',
        importance: 'Low'
      },
      {
        id: 'compliance_audit_frequency',
        category: 'quality',
        label: 'Audit Frequency',
        description: 'Compliance audit frequency',
        type: 'text',
        importance: 'Low'
      }
    ]
  }
]

// All metrics flattened for easy access
export const ALL_METRICS = COMPARISON_CATEGORIES.flatMap(category => category.metrics)
