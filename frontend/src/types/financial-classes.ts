// Financial Classes Management Types for Healthcare Admin

export interface FinancialClass {
  id: string
  code: string
  name: string
  description: string
  category: 'Commercial' | 'Government' | 'Self-Pay' | 'Charity' | 'Workers-Comp' | 'Other'
  isActive: boolean
  priority: number
  
  // Billing Configuration
  billingSettings: {
    requiresPreAuth: boolean
    copayRequired: boolean
    deductibleApplies: boolean
    coinsurancePercentage: number
    maxBenefitAmount?: number
    billingCycle: 'Immediate' | 'Monthly' | 'Quarterly' | 'Annual'
  }
  
  // Reimbursement Settings
  reimbursement: {
    method: 'Fee-for-Service' | 'Capitation' | 'DRG' | 'Bundled' | 'Value-Based'
    standardRate: number
    contractedRate?: number
    writeOffPercentage: number
    paymentTerms: number // days
  }
  
  // Eligibility Rules
  eligibilityRules: {
    ageRestrictions?: {
      minAge?: number
      maxAge?: number
    }
    incomeThresholds?: {
      maxIncome?: number
      householdSizeConsidered: boolean
    }
    geographicRestrictions?: string[]
    serviceTypeRestrictions?: string[]
  }
  
  // Compliance & Reporting
  compliance: {
    regulatoryRequirements: string[]
    reportingFrequency: 'Daily' | 'Weekly' | 'Monthly' | 'Quarterly' | 'Annual'
    auditRequired: boolean
    retentionPeriodYears: number
  }
  
  // Metadata
  createdBy: string
  createdDate: string
  lastModifiedBy: string
  lastModifiedDate: string
  version: number
  
  // Usage Statistics
  stats?: {
    totalPatients: number
    totalRevenue: number
    averageClaimAmount: number
    collectionRate: number
    daysInAR: number
  }
}

export interface FinancialClassFilter {
  categories: string[]
  status: ('Active' | 'Inactive')[]
  reimbursementMethods: string[]
  searchTerm: string
  sortBy: 'name' | 'code' | 'category' | 'priority' | 'createdDate'
  sortOrder: 'asc' | 'desc'
}

export interface FinancialClassFormData {
  code: string
  name: string
  description: string
  category: FinancialClass['category']
  isActive: boolean
  priority: number
  billingSettings: FinancialClass['billingSettings']
  reimbursement: FinancialClass['reimbursement']
  eligibilityRules: FinancialClass['eligibilityRules']
  compliance: FinancialClass['compliance']
}

export interface FinancialClassValidation {
  isValid: boolean
  errors: {
    field: string
    message: string
  }[]
}

// Predefined options for dropdowns
export const FINANCIAL_CLASS_CATEGORIES = [
  'Commercial',
  'Government', 
  'Self-Pay',
  'Charity',
  'Workers-Comp',
  'Other'
] as const

export const REIMBURSEMENT_METHODS = [
  'Fee-for-Service',
  'Capitation',
  'DRG',
  'Bundled',
  'Value-Based'
] as const

export const BILLING_CYCLES = [
  'Immediate',
  'Monthly',
  'Quarterly',
  'Annual'
] as const

export const REPORTING_FREQUENCIES = [
  'Daily',
  'Weekly',
  'Monthly',
  'Quarterly',
  'Annual'
] as const

// Common regulatory requirements by category
export const REGULATORY_REQUIREMENTS = {
  Commercial: [
    'HIPAA Compliance',
    'State Insurance Regulations',
    'ACA Requirements'
  ],
  Government: [
    'CMS Guidelines',
    'Medicare/Medicaid Compliance',
    'Federal Audit Requirements',
    'HITECH Act'
  ],
  'Self-Pay': [
    'Fair Debt Collection Practices',
    'Charity Care Guidelines',
    'Financial Hardship Policies'
  ],
  Charity: [
    'IRS Section 501(r)',
    'Charity Care Documentation',
    'Community Benefit Reporting'
  ],
  'Workers-Comp': [
    'State Workers Comp Regulations',
    'DOL Reporting Requirements',
    'Injury Documentation'
  ],
  Other: [
    'HIPAA Compliance',
    'State Healthcare Regulations'
  ]
}
