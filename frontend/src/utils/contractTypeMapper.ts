/**
 * Unified Contract Type Management
 * 
 * This file provides a centralized system for managing contract types across
 * the entire application, ensuring consistency between:
 * - Master data (backend database)
 * - Backend API enums
 * - Frontend display values
 * - Synthetic data
 */

// Master data contract type codes (from seed_master_data.py)
export const MASTER_CONTRACT_TYPE_CODES = {
  COMM_INPATIENT: 'COMM_INPATIENT',
  COMM_OUTPATIENT: 'COMM_OUTPATIENT', 
  MEDICARE_ADVANTAGE: 'MEDICARE_ADVANTAGE',
  MEDICAID_MCO: 'MEDICAID_MCO',
  CAPITATION: 'CAPITATION',
  VALUE_BASED: 'VALUE_BASED'
} as const;

// Backend API contract type values (from enhanced_contract.py)
export const BACKEND_CONTRACT_TYPES = {
  HEALTHCARE_PROVIDER: 'healthcare_provider',
  PAYOR_AGREEMENT: 'payor_agreement',
  MASTER_SERVICE_AGREEMENT: 'master_service_agreement',
  VENDOR_AGREEMENT: 'vendor_agreement',
  EMPLOYMENT_AGREEMENT: 'employment_agreement',
  MANAGED_CARE: 'managed_care',
  CAPITATION: 'capitation',
  FEE_FOR_SERVICE: 'fee_for_service',
  RISK_SHARING: 'risk_sharing',
  ANCILLARY_SERVICES: 'ancillary_services',
  PROFESSIONAL_SERVICES: 'professional_services',
  FACILITY_AGREEMENT: 'facility_agreement',
  OTHER: 'other'
} as const;

// Unified contract type interface
export interface ContractTypeDefinition {
  code: string;                    // Master data code
  backendValue: string;           // Backend enum value
  displayName: string;            // User-friendly display name
  description: string;            // Detailed description
  category: string;               // Category for grouping
  isEvergreen: boolean;          // Whether evergreen contracts are allowed
  defaultNoticeDays: number;     // Default renewal notice days
  typicalDurationMonths: number; // Typical contract duration
  sortOrder: number;             // Display sort order
}

// Unified contract type definitions
export const CONTRACT_TYPE_DEFINITIONS: ContractTypeDefinition[] = [
  {
    code: 'COMM_INPATIENT',
    backendValue: 'healthcare_provider',
    displayName: 'Commercial Inpatient',
    description: 'Commercial insurance contracts for inpatient services',
    category: 'Commercial',
    isEvergreen: true,
    defaultNoticeDays: 90,
    typicalDurationMonths: 12,
    sortOrder: 1
  },
  {
    code: 'COMM_OUTPATIENT',
    backendValue: 'healthcare_provider',
    displayName: 'Commercial Outpatient',
    description: 'Commercial insurance contracts for outpatient services',
    category: 'Commercial',
    isEvergreen: true,
    defaultNoticeDays: 90,
    typicalDurationMonths: 12,
    sortOrder: 2
  },
  {
    code: 'MEDICARE_ADVANTAGE',
    backendValue: 'managed_care',
    displayName: 'Medicare Advantage',
    description: 'Medicare Advantage managed care contracts',
    category: 'Government',
    isEvergreen: false,
    defaultNoticeDays: 120,
    typicalDurationMonths: 12,
    sortOrder: 3
  },
  {
    code: 'MEDICAID_MCO',
    backendValue: 'managed_care',
    displayName: 'Medicaid Managed Care',
    description: 'Medicaid managed care organization contracts',
    category: 'Managed Care',
    isEvergreen: false,
    defaultNoticeDays: 180,
    typicalDurationMonths: 24,
    sortOrder: 4
  },
  {
    code: 'CAPITATION',
    backendValue: 'capitation',
    displayName: 'Capitation Agreement',
    description: 'Capitated payment arrangements with risk sharing',
    category: 'Capitation',
    isEvergreen: true,
    defaultNoticeDays: 60,
    typicalDurationMonths: 36,
    sortOrder: 5
  },
  {
    code: 'VALUE_BASED',
    backendValue: 'risk_sharing',
    displayName: 'Value-Based Care',
    description: 'Value-based care contracts with quality metrics',
    category: 'Value-Based',
    isEvergreen: true,
    defaultNoticeDays: 90,
    typicalDurationMonths: 24,
    sortOrder: 6
  }
];

// Helper functions for contract type conversion
export class ContractTypeMapper {
  
  /**
   * Get contract type definition by master data code
   */
  static getByCode(code: string): ContractTypeDefinition | undefined {
    return CONTRACT_TYPE_DEFINITIONS.find(def => def.code === code);
  }
  
  /**
   * Get contract type definition by backend value
   */
  static getByBackendValue(backendValue: string): ContractTypeDefinition | undefined {
    return CONTRACT_TYPE_DEFINITIONS.find(def => def.backendValue === backendValue);
  }
  
  /**
   * Get contract type definition by display name
   */
  static getByDisplayName(displayName: string): ContractTypeDefinition | undefined {
    return CONTRACT_TYPE_DEFINITIONS.find(def => def.displayName === displayName);
  }
  
  /**
   * Convert master data code to display name
   */
  static codeToDisplayName(code: string): string {
    const def = this.getByCode(code);
    return def ? def.displayName : code;
  }
  
  /**
   * Convert backend value to display name
   */
  static backendValueToDisplayName(backendValue: string): string {
    const def = this.getByBackendValue(backendValue);
    return def ? def.displayName : backendValue;
  }
  
  /**
   * Convert display name to backend value
   */
  static displayNameToBackendValue(displayName: string): string {
    const def = this.getByDisplayName(displayName);
    return def ? def.backendValue : displayName;
  }
  
  /**
   * Convert master data code to backend value
   */
  static codeToBackendValue(code: string): string {
    const def = this.getByCode(code);
    return def ? def.backendValue : code;
  }
  
  /**
   * Get all contract types for dropdown/select components
   */
  static getAllForDropdown(): { value: string; label: string; description: string }[] {
    return CONTRACT_TYPE_DEFINITIONS
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(def => ({
        value: def.code,
        label: def.displayName,
        description: def.description
      }));
  }
  
  /**
   * Get all contract types grouped by category
   */
  static getAllGroupedByCategory(): Record<string, ContractTypeDefinition[]> {
    const grouped: Record<string, ContractTypeDefinition[]> = {};
    
    CONTRACT_TYPE_DEFINITIONS.forEach(def => {
      if (!grouped[def.category]) {
        grouped[def.category] = [];
      }
      grouped[def.category].push(def);
    });
    
    // Sort within each category
    Object.keys(grouped).forEach(category => {
      grouped[category].sort((a, b) => a.sortOrder - b.sortOrder);
    });
    
    return grouped;
  }
  
  /**
   * Validate if a contract type exists
   */
  static isValidCode(code: string): boolean {
    return CONTRACT_TYPE_DEFINITIONS.some(def => def.code === code);
  }
  
  /**
   * Validate if a backend value exists
   */
  static isValidBackendValue(backendValue: string): boolean {
    return CONTRACT_TYPE_DEFINITIONS.some(def => def.backendValue === backendValue);
  }
}

// Export the mapper as default for convenience
export default ContractTypeMapper;
