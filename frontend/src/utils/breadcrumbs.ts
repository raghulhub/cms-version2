import { BreadcrumbItem } from '../components/Breadcrumbs'

/**
 * Utility functions for generating custom breadcrumbs
 */

export const createBreadcrumb = (label: string, path: string, isActive = false): BreadcrumbItem => ({
  label,
  path,
  isActive
})

export const createBreadcrumbChain = (...breadcrumbs: Array<[string, string, boolean?]>): BreadcrumbItem[] => {
  return breadcrumbs.map(([label, path, isActive = false]) => createBreadcrumb(label, path, isActive))
}

// Common breadcrumb patterns
export const adminBreadcrumbs = {
  users: (): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Admin Panel', '/admin'),
    createBreadcrumb('User Management', '/admin/users', true)
  ],
  
  roles: (): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Admin Panel', '/admin'),
    createBreadcrumb('Roles & Permissions', '/admin/roles', true)
  ],
  
  settings: (): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Admin Panel', '/admin'),
    createBreadcrumb('System Settings', '/admin/settings', true)
  ],
  
  financialClasses: (): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Admin Panel', '/admin'),
    createBreadcrumb('Financial Classes', '/admin/financial-classes', true)
  ]
}

export const analyticsBreadcrumbs = {
  main: (): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Analytics Dashboard', '/analytics', true)
  ],
  
  withFilter: (filterName: string): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Analytics Dashboard', '/analytics'),
    createBreadcrumb(`${filterName} Analytics`, '/analytics', true)
  ]
}

export const contractBreadcrumbs = {
  main: (): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Contract Management', '/contracts', true)
  ],
  
  search: (): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Contract Management', '/contracts'),
    createBreadcrumb('Contract Search', '/contract-search', true)
  ],
  
  upload: (): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Contract Management', '/contracts'),
    createBreadcrumb('Upload Contract', '/contracts/upload', true)
  ],
  
  withContract: (contractName: string, contractId: string): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Contract Management', '/contracts'),
    createBreadcrumb(contractName, `/contracts/${contractId}`, true)
  ]
}

export const policyBreadcrumbs = {
  main: (): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Payor Policies', '/policies', true)
  ],
  
  comparison: (): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Payor Policies', '/policies'),
    createBreadcrumb('Policy Comparison', '/policy-comparison', true)
  ],
  
  withPayor: (payorName: string): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Payor Policies', '/policies'),
    createBreadcrumb(`${payorName} Policies`, '/policies', true)
  ]
}

export const profileBreadcrumbs = {
  main: (): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Profile', '/profile', true)
  ],
  
  settings: (): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('Settings', '/settings', true)
  ]
}

export const aiBreadcrumbs = {
  main: (): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('AI Assistant', '/conversational-ai', true)
  ],
  
  withContext: (contextName: string): BreadcrumbItem[] => [
    createBreadcrumb('Dashboard', '/dashboard'),
    createBreadcrumb('AI Assistant', '/conversational-ai'),
    createBreadcrumb(`Chat: ${contextName}`, '/conversational-ai', true)
  ]
}
