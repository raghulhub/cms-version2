import { useState, useMemo } from 'react'
import { 
  Payor, 
  ClaimsPolicy, 
  PolicyFilter, 
  PolicySearchResult,
  POLICY_CATEGORIES,
  COVERAGE_TYPES,
  MEDICAL_SPECIALTIES
} from '../types/payor-policies'

// Sample Payors and Networks (based on major US health insurers)
const SAMPLE_PAYORS: Payor[] = [
  {
    id: 'aetna',
    name: 'Aetna Inc.',
    shortName: 'Aetna',
    type: 'Commercial',
    marketShare: 12.5,
    region: ['National'],
    networks: [
      { id: 'aetna-better-health', name: 'Aetna Better Health', type: 'Medicaid', region: ['Multi-State'] },
      { id: 'aetna-medicare', name: 'Aetna Medicare Advantage', type: 'Medicare', region: ['National'] },
      { id: 'aetna-commercial', name: 'Aetna Commercial', type: 'Commercial', region: ['National'] }
    ]
  },
  {
    id: 'anthem',
    name: 'Anthem Inc.',
    shortName: 'Anthem',
    type: 'Commercial',
    marketShare: 14.2,
    region: ['Multi-State'],
    networks: [
      { id: 'anthem-bcbs', name: 'Anthem Blue Cross Blue Shield', type: 'Commercial', region: ['Multi-State'] },
      { id: 'anthem-medicaid', name: 'Anthem Medicaid', type: 'Medicaid', region: ['Multi-State'] },
      { id: 'anthem-medicare', name: 'Anthem Medicare Advantage', type: 'Medicare', region: ['Multi-State'] }
    ]
  },
  {
    id: 'humana',
    name: 'Humana Inc.',
    shortName: 'Humana',
    type: 'Commercial',
    marketShare: 8.9,
    region: ['National'],
    networks: [
      { id: 'humana-medicare', name: 'Humana Medicare Advantage', type: 'Medicare', region: ['National'] },
      { id: 'humana-commercial', name: 'Humana Commercial', type: 'Commercial', region: ['National'] },
      { id: 'humana-medicaid', name: 'Humana Medicaid', type: 'Medicaid', region: ['Multi-State'] }
    ]
  },
  {
    id: 'cigna',
    name: 'Cigna Corporation',
    shortName: 'Cigna',
    type: 'Commercial',
    marketShare: 6.8,
    region: ['National'],
    networks: [
      { id: 'cigna-healthcare', name: 'Cigna HealthCare', type: 'Commercial', region: ['National'] },
      { id: 'cigna-medicare', name: 'Cigna Medicare Advantage', type: 'Medicare', region: ['National'] }
    ]
  },
  {
    id: 'kaiser',
    name: 'Kaiser Permanente',
    shortName: 'Kaiser',
    type: 'Commercial',
    marketShare: 8.1,
    region: ['California', 'Oregon', 'Washington', 'Colorado', 'Georgia', 'Hawaii', 'Maryland', 'Virginia', 'DC'],
    networks: [
      { id: 'kaiser-hmo', name: 'Kaiser Permanente HMO', type: 'Commercial', region: ['West Coast'] },
      { id: 'kaiser-medicare', name: 'Kaiser Permanente Medicare', type: 'Medicare', region: ['West Coast'] }
    ]
  },
  {
    id: 'bcbs',
    name: 'Blue Cross Blue Shield Association',
    shortName: 'BCBS',
    type: 'Commercial',
    marketShare: 36.0,
    region: ['National'],
    networks: [
      { id: 'bcbs-federal', name: 'BCBS Federal Employee Program', type: 'Commercial', region: ['National'] },
      { id: 'bcbs-medicare', name: 'BCBS Medicare Advantage', type: 'Medicare', region: ['National'] },
      { id: 'bcbs-exchange', name: 'BCBS Marketplace', type: 'Exchange', region: ['National'] }
    ]
  },
  {
    id: 'molina',
    name: 'Molina Healthcare',
    shortName: 'Molina',
    type: 'Medicaid',
    marketShare: 3.2,
    region: ['Multi-State'],
    networks: [
      { id: 'molina-medicaid', name: 'Molina Medicaid', type: 'Medicaid', region: ['Multi-State'] },
      { id: 'molina-exchange', name: 'Molina Marketplace', type: 'Exchange', region: ['Multi-State'] }
    ]
  },
  {
    id: 'centene',
    name: 'Centene Corporation',
    shortName: 'Centene',
    type: 'Medicaid',
    marketShare: 7.5,
    region: ['Multi-State'],
    networks: [
      { id: 'centene-medicaid', name: 'Centene Medicaid', type: 'Medicaid', region: ['Multi-State'] },
      { id: 'centene-exchange', name: 'Centene Marketplace', type: 'Exchange', region: ['Multi-State'] },
      { id: 'centene-medicare', name: 'Centene Medicare Advantage', type: 'Medicare', region: ['Multi-State'] }
    ]
  }
]

// Sample Claims Policies (comprehensive healthcare scenarios)
const SAMPLE_POLICIES: ClaimsPolicy[] = [
  {
    id: 'aetna-prior-auth-001',
    payorId: 'aetna',
    networkId: 'aetna-commercial',
    categoryId: 'prior-auth',
    title: 'Advanced Imaging Prior Authorization',
    description: 'Prior authorization requirements for MRI, CT, and PET scans',
    policyNumber: 'PA-IMG-2025-001',
    effectiveDate: '2025-01-01',
    lastUpdated: '2025-07-15',
    status: 'Active',
    priority: 'High',
    coverageType: ['Diagnostic Testing', 'Radiology/Imaging'],
    specialtyAreas: ['Radiology', 'Neurology', 'Orthopedics'],
    priorAuthRequired: true,
    preAuthTimeframe: '2 business days',
    claimSubmissionDeadline: '180 days from service date',
    appealTimeframe: '60 days',
    copayAmount: 50,
    coinsurancePercentage: 20,
    documentationRequired: ['Clinical notes', 'Medical necessity documentation', 'Previous imaging results'],
    eligibilityCriteria: ['Member must be active', 'Provider must be in-network', 'Medical necessity criteria met'],
    exclusions: ['Routine screening', 'Elective procedures without medical necessity'],
    complianceStatus: 'Compliant',
    lastReviewDate: '2025-06-01',
    nextReviewDate: '2025-12-01',
    tags: ['imaging', 'prior-auth', 'high-value'],
    relatedPolicies: ['aetna-appeals-001']
  },
  {
    id: 'bcbs-coverage-001',
    payorId: 'bcbs',
    networkId: 'bcbs-federal',
    categoryId: 'coverage-determination',
    title: 'Telehealth Services Coverage',
    description: 'Coverage criteria for virtual healthcare services and remote patient monitoring',
    policyNumber: 'COV-TEL-2025-003',
    effectiveDate: '2025-03-01',
    lastUpdated: '2025-07-20',
    status: 'Active',
    priority: 'Medium',
    coverageType: ['Telehealth Services', 'Preventive Care', 'Mental Health'],
    specialtyAreas: ['Family Medicine', 'Internal Medicine', 'Psychiatry', 'Endocrinology'],
    priorAuthRequired: false,
    claimSubmissionDeadline: '365 days from service date',
    appealTimeframe: '180 days',
    copayAmount: 25,
    coinsurancePercentage: 10,
    documentationRequired: ['Service documentation', 'Patient consent for telehealth'],
    eligibilityCriteria: ['Established patient relationship', 'Appropriate technology access'],
    exclusions: ['Emergency services', 'Procedures requiring physical examination'],
    complianceStatus: 'Compliant',
    lastReviewDate: '2025-07-01',
    nextReviewDate: '2026-01-01',
    tags: ['telehealth', 'virtual-care', 'covid-adaptation'],
    relatedPolicies: ['bcbs-mental-health-001']
  },
  {
    id: 'humana-reimbursement-001',
    payorId: 'humana',
    networkId: 'humana-medicare',
    categoryId: 'reimbursement',
    title: 'Medicare Advantage Reimbursement Schedule',
    description: 'Payment rates and fee schedule for Medicare Advantage services',
    policyNumber: 'REIMB-MA-2025-002',
    effectiveDate: '2025-01-01',
    lastUpdated: '2025-06-30',
    status: 'Active',
    priority: 'High',
    coverageType: ['Inpatient Services', 'Outpatient Services', 'Specialist Care'],
    specialtyAreas: ['Cardiology', 'Oncology', 'Orthopedics', 'Surgery'],
    priorAuthRequired: true,
    preAuthTimeframe: '5 business days',
    claimSubmissionDeadline: '12 months from service date',
    appealTimeframe: '60 days',
    coinsurancePercentage: 20,
    maximumBenefit: 100000,
    documentationRequired: ['Detailed procedure notes', 'Medical necessity justification'],
    eligibilityCriteria: ['Medicare eligibility verified', 'Provider credentialed with Humana'],
    exclusions: ['Experimental treatments', 'Cosmetic procedures'],
    complianceStatus: 'Compliant',
    lastReviewDate: '2025-05-15',
    nextReviewDate: '2025-11-15',
    tags: ['medicare', 'reimbursement', 'fee-schedule'],
    relatedPolicies: ['humana-quality-001']
  },
  {
    id: 'cigna-appeals-001',
    payorId: 'cigna',
    networkId: 'cigna-healthcare',
    categoryId: 'appeals-grievances',
    title: 'Claims Appeals and Grievance Process',
    description: 'Procedures for appealing denied claims and filing grievances',
    policyNumber: 'APP-GRIEV-2025-001',
    effectiveDate: '2025-02-01',
    lastUpdated: '2025-07-10',
    status: 'Active',
    priority: 'Medium',
    coverageType: ['All Services'],
    specialtyAreas: ['All Specialties'],
    priorAuthRequired: false,
    claimSubmissionDeadline: 'N/A',
    appealTimeframe: '180 days from denial notice',
    documentationRequired: ['Original denial letter', 'Supporting medical documentation', 'Appeal form'],
    eligibilityCriteria: ['Valid claim denial', 'Timely submission'],
    exclusions: ['Frivolous appeals', 'Duplicate submissions'],
    complianceStatus: 'Compliant',
    lastReviewDate: '2025-06-15',
    nextReviewDate: '2025-12-15',
    tags: ['appeals', 'grievances', 'dispute-resolution'],
    relatedPolicies: ['cigna-coverage-001']
  },
  {
    id: 'kaiser-quality-001',
    payorId: 'kaiser',
    networkId: 'kaiser-hmo',
    categoryId: 'quality-measures',
    title: 'Quality Reporting and Performance Metrics',
    description: 'Requirements for quality measure reporting and performance benchmarks',
    policyNumber: 'QUAL-RPT-2025-001',
    effectiveDate: '2025-01-01',
    lastUpdated: '2025-07-01',
    status: 'Active',
    priority: 'High',
    coverageType: ['Preventive Care', 'Chronic Care Management'],
    specialtyAreas: ['Family Medicine', 'Internal Medicine', 'Cardiology', 'Endocrinology'],
    priorAuthRequired: false,
    claimSubmissionDeadline: 'Quarterly reporting',
    appealTimeframe: 'N/A',
    documentationRequired: ['Quality metrics data', 'Patient outcome measures'],
    eligibilityCriteria: ['Contracted provider', 'Minimum patient volume'],
    exclusions: ['Non-contracted providers', 'Incomplete data submissions'],
    complianceStatus: 'Compliant',
    lastReviewDate: '2025-06-01',
    nextReviewDate: '2025-12-01',
    tags: ['quality', 'reporting', 'performance', 'outcomes'],
    relatedPolicies: ['kaiser-network-001']
  },
  {
    id: 'anthem-fraud-001',
    payorId: 'anthem',
    networkId: 'anthem-bcbs',
    categoryId: 'fraud-abuse',
    title: 'Fraud Prevention and Compliance',
    description: 'Anti-fraud measures and compliance monitoring procedures',
    policyNumber: 'FRAUD-PREV-2025-001',
    effectiveDate: '2025-01-01',
    lastUpdated: '2025-07-25',
    status: 'Active',
    priority: 'High',
    coverageType: ['All Services'],
    specialtyAreas: ['All Specialties'],
    priorAuthRequired: false,
    claimSubmissionDeadline: 'Immediate reporting of suspected fraud',
    appealTimeframe: 'N/A',
    documentationRequired: ['Incident report', 'Supporting evidence', 'Investigation findings'],
    eligibilityCriteria: ['Credible evidence of fraud', 'Provider cooperation'],
    exclusions: ['Unsubstantiated claims', 'Billing errors'],
    complianceStatus: 'Compliant',
    lastReviewDate: '2025-07-01',
    nextReviewDate: '2026-01-01',
    tags: ['fraud', 'compliance', 'investigation', 'prevention'],
    relatedPolicies: ['anthem-network-001']
  },
  {
    id: 'molina-network-001',
    payorId: 'molina',
    networkId: 'molina-medicaid',
    categoryId: 'network-management',
    title: 'Provider Network and Credentialing',
    description: 'Requirements for provider network participation and credentialing',
    policyNumber: 'NET-CRED-2025-001',
    effectiveDate: '2025-01-01',
    lastUpdated: '2025-06-20',
    status: 'Active',
    priority: 'Medium',
    coverageType: ['All Services'],
    specialtyAreas: ['All Specialties'],
    priorAuthRequired: false,
    claimSubmissionDeadline: 'N/A',
    appealTimeframe: 'N/A',
    documentationRequired: ['Credentialing application', 'License verification', 'Malpractice insurance'],
    eligibilityCriteria: ['Valid medical license', 'Board certification', 'Clean background check'],
    exclusions: ['Sanctioned providers', 'Unlicensed practitioners'],
    complianceStatus: 'Compliant',
    lastReviewDate: '2025-05-01',
    nextReviewDate: '2025-11-01',
    tags: ['network', 'credentialing', 'provider-relations'],
    relatedPolicies: ['molina-quality-001']
  },
  {
    id: 'centene-claims-001',
    payorId: 'centene',
    networkId: 'centene-medicaid',
    categoryId: 'claims-processing',
    title: 'Electronic Claims Submission and Processing',
    description: 'Requirements and procedures for electronic claims submission',
    policyNumber: 'CLAIMS-PROC-2025-002',
    effectiveDate: '2025-02-15',
    lastUpdated: '2025-07-30',
    status: 'Active',
    priority: 'Medium',
    coverageType: ['All Services'],
    specialtyAreas: ['All Specialties'],
    priorAuthRequired: false,
    claimSubmissionDeadline: '90 days from service date',
    appealTimeframe: '365 days',
    documentationRequired: ['Clean claim format', 'Valid member ID', 'Appropriate procedure codes'],
    eligibilityCriteria: ['Valid provider enrollment', 'Member eligibility verified'],
    exclusions: ['Paper claims (with exceptions)', 'Duplicate submissions'],
    complianceStatus: 'Compliant',
    lastReviewDate: '2025-07-15',
    nextReviewDate: '2026-01-15',
    tags: ['claims', 'electronic', 'processing', 'edi'],
    relatedPolicies: ['centene-reimbursement-001']
  }
]

export function usePayorPolicies() {
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<PolicyFilter>({
    payors: [],
    networks: [],
    categories: [],
    status: [],
    priority: [],
    coverageTypes: [],
    specialties: [],
    complianceStatus: []
  })

  // Filter and search logic
  const filteredPolicies = useMemo(() => {
    let result = SAMPLE_POLICIES

    // Apply filters
    if (filters.payors.length > 0) {
      result = result.filter(policy => filters.payors.includes(policy.payorId))
    }
    
    if (filters.networks.length > 0) {
      result = result.filter(policy => 
        policy.networkId && filters.networks.includes(policy.networkId)
      )
    }

    if (filters.categories.length > 0) {
      result = result.filter(policy => filters.categories.includes(policy.categoryId))
    }

    if (filters.status.length > 0) {
      result = result.filter(policy => filters.status.includes(policy.status))
    }

    if (filters.priority.length > 0) {
      result = result.filter(policy => filters.priority.includes(policy.priority))
    }

    if (filters.coverageTypes.length > 0) {
      result = result.filter(policy => 
        policy.coverageType.some(type => filters.coverageTypes.includes(type))
      )
    }

    if (filters.specialties.length > 0) {
      result = result.filter(policy => 
        policy.specialtyAreas.some(specialty => filters.specialties.includes(specialty))
      )
    }

    if (filters.complianceStatus.length > 0) {
      result = result.filter(policy => filters.complianceStatus.includes(policy.complianceStatus))
    }

    // Apply search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      result = result.filter(policy => 
        policy.title.toLowerCase().includes(query) ||
        policy.description.toLowerCase().includes(query) ||
        policy.policyNumber.toLowerCase().includes(query) ||
        policy.tags.some(tag => tag.toLowerCase().includes(query))
      )
    }

    return result
  }, [filters, searchQuery])

  const searchResult: PolicySearchResult = {
    policies: filteredPolicies,
    totalCount: SAMPLE_POLICIES.length,
    filteredCount: filteredPolicies.length
  }

  const updateFilter = (key: keyof PolicyFilter, value: string[]) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }))
  }

  const clearFilters = () => {
    setFilters({
      payors: [],
      networks: [],
      categories: [],
      status: [],
      priority: [],
      coverageTypes: [],
      specialties: [],
      complianceStatus: []
    })
    setSearchQuery('')
  }

  return {
    // Data
    payors: SAMPLE_PAYORS,
    policies: searchResult,
    categories: POLICY_CATEGORIES,
    coverageTypes: COVERAGE_TYPES,
    specialties: MEDICAL_SPECIALTIES,
    
    // State
    searchQuery,
    filters,
    
    // Actions
    setSearchQuery,
    updateFilter,
    clearFilters
  }
}
