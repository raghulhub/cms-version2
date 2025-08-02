// Payor Claims Management Policy Types and Schema

export interface PayorNetwork {
  id: string
  name: string
  type: 'Commercial' | 'Medicare' | 'Medicaid' | 'Exchange'
  region: string[]
}

export interface Payor {
  id: string
  name: string
  shortName: string
  type: 'Commercial' | 'Government' | 'Exchange' | 'Medicaid'
  networks: PayorNetwork[]
  marketShare: number
  region: string[]
  logoUrl?: string
}

export interface PolicyCategory {
  id: string
  name: string
  description: string
  icon: string
  color: string
}

export interface ClaimsPolicy {
  id: string
  payorId: string
  networkId?: string
  categoryId: string
  title: string
  description: string
  policyNumber: string
  effectiveDate: string
  lastUpdated: string
  status: 'Active' | 'Draft' | 'Archived' | 'Under Review'
  priority: 'High' | 'Medium' | 'Low'
  
  // Policy Details
  coverageType: string[]
  specialtyAreas: string[]
  priorAuthRequired: boolean
  preAuthTimeframe?: string
  claimSubmissionDeadline: string
  appealTimeframe: string
  
  // Financial Terms
  copayAmount?: number
  deductibleAmount?: number
  coinsurancePercentage?: number
  maximumBenefit?: number
  
  // Requirements
  documentationRequired: string[]
  eligibilityCriteria: string[]
  exclusions: string[]
  
  // Compliance
  complianceStatus: 'Compliant' | 'Non-Compliant' | 'Needs Review'
  lastReviewDate: string
  nextReviewDate: string
  
  // Metadata
  tags: string[]
  relatedPolicies: string[]
}

export interface PolicyFilter {
  payors: string[]
  networks: string[]
  categories: string[]
  status: string[]
  priority: string[]
  coverageTypes: string[]
  specialties: string[]
  complianceStatus: string[]
}

export interface PolicySearchResult {
  policies: ClaimsPolicy[]
  totalCount: number
  filteredCount: number
}

// Policy Categories based on healthcare claims management
export const POLICY_CATEGORIES: PolicyCategory[] = [
  {
    id: 'prior-auth',
    name: 'Prior Authorization',
    description: 'Pre-approval requirements for treatments and procedures',
    icon: 'Shield',
    color: 'blue'
  },
  {
    id: 'coverage-determination',
    name: 'Coverage Determination',
    description: 'Medical necessity and coverage criteria',
    icon: 'CheckCircle',
    color: 'green'
  },
  {
    id: 'claims-processing',
    name: 'Claims Processing',
    description: 'Submission, review, and payment procedures',
    icon: 'FileText',
    color: 'purple'
  },
  {
    id: 'reimbursement',
    name: 'Reimbursement',
    description: 'Payment rates and fee schedules',
    icon: 'DollarSign',
    color: 'emerald'
  },
  {
    id: 'appeals-grievances',
    name: 'Appeals & Grievances',
    description: 'Dispute resolution and appeal processes',
    icon: 'AlertTriangle',
    color: 'orange'
  },
  {
    id: 'quality-measures',
    name: 'Quality Measures',
    description: 'Quality reporting and performance metrics',
    icon: 'BarChart3',
    color: 'indigo'
  },
  {
    id: 'fraud-abuse',
    name: 'Fraud & Abuse',
    description: 'Compliance and fraud prevention policies',
    icon: 'Shield',
    color: 'red'
  },
  {
    id: 'network-management',
    name: 'Network Management',
    description: 'Provider network and credentialing requirements',
    icon: 'Users',
    color: 'teal'
  }
]

// Coverage Types
export const COVERAGE_TYPES = [
  'Inpatient Services',
  'Outpatient Services', 
  'Emergency Services',
  'Preventive Care',
  'Specialist Care',
  'Mental Health',
  'Substance Abuse',
  'Rehabilitation',
  'Home Health',
  'Hospice Care',
  'Durable Medical Equipment',
  'Prescription Drugs',
  'Diagnostic Testing',
  'Laboratory Services',
  'Radiology/Imaging',
  'Surgical Procedures',
  'Maternity Care',
  'Pediatric Care',
  'Telehealth Services',
  'Chronic Care Management'
]

// Medical Specialties
export const MEDICAL_SPECIALTIES = [
  'Cardiology',
  'Oncology', 
  'Orthopedics',
  'Neurology',
  'Gastroenterology',
  'Pulmonology',
  'Endocrinology',
  'Rheumatology',
  'Dermatology',
  'Ophthalmology',
  'Psychiatry',
  'Emergency Medicine',
  'Family Medicine',
  'Internal Medicine',
  'Pediatrics',
  'Obstetrics/Gynecology',
  'Anesthesiology',
  'Radiology',
  'Pathology',
  'Surgery'
]
