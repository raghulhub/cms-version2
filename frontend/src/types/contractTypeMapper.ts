/**
 * Unified Contract Type Management System
 * 
 * This module provides a unified mapping system for contract types across the application.
 * It handles the conversion between:
 * - Master data codes (stored in database)
 * - Backend enum values (API responses)
 * - Frontend display names (user-facing labels)
 */

// Master Data Contract Type Definitions (from seed_master_data.py)
export const CONTRACT_TYPE_DEFINITIONS = {
  COMM_INPATIENT: {
    code: 'COMM_INPATIENT',
    name: 'Commercial Inpatient',
    description: 'Commercial payer inpatient services contract',
    display_name: 'Commercial Inpatient',
    category: 'commercial'
  },
  COMM_OUTPATIENT: {
    code: 'COMM_OUTPATIENT', 
    name: 'Commercial Outpatient',
    description: 'Commercial payer outpatient services contract',
    display_name: 'Commercial Outpatient',
    category: 'commercial'
  },
  MEDICARE_ADVANTAGE: {
    code: 'MEDICARE_ADVANTAGE',
    name: 'Medicare Advantage',
    description: 'Medicare Advantage managed care contract',
    display_name: 'Medicare Advantage',
    category: 'government'
  },
  MEDICAID_MCO: {
    code: 'MEDICAID_MCO',
    name: 'Medicaid MCO',
    description: 'Medicaid Managed Care Organization contract',
    display_name: 'Medicaid MCO',
    category: 'government'
  },
  CAPITATION: {
    code: 'CAPITATION',
    name: 'Capitation',
    description: 'Risk-based capitation payment contract',
    display_name: 'Capitation',
    category: 'risk_based'
  },
  VALUE_BASED: {
    code: 'VALUE_BASED',
    name: 'Value-Based Care',
    description: 'Value-based care arrangements with quality metrics',
    display_name: 'Value-Based Care',
    category: 'value_based'
  }
} as const;

// Type definitions for TypeScript
export type ContractTypeCode = keyof typeof CONTRACT_TYPE_DEFINITIONS;
export type ContractTypeDefinition = typeof CONTRACT_TYPE_DEFINITIONS[ContractTypeCode];

// Legacy backend enum mapping (for backwards compatibility)
const BACKEND_ENUM_MAPPING = {
  healthcare_provider: 'COMM_INPATIENT',
  managed_care: 'MEDICAID_MCO',
  capitation: 'CAPITATION',
  risk_sharing: 'VALUE_BASED',
  government: 'MEDICARE_ADVANTAGE'
} as const;

// Legacy frontend type mapping (for backwards compatibility)
const FRONTEND_TYPE_MAPPING = {
  'Ambulatory Surgery Center': 'COMM_OUTPATIENT',
  'Professional': 'COMM_OUTPATIENT',
  'Inpatient': 'COMM_INPATIENT',
  'Outpatient': 'COMM_OUTPATIENT',
  'Emergency': 'COMM_INPATIENT',
  'Specialty Care': 'COMM_OUTPATIENT'
} as const;

/**
 * Contract Type Mapper Class
 * Provides unified methods for converting between different contract type representations
 */
export class ContractTypeMapper {
  /**
   * Get display name for a contract type code
   */
  static getDisplayName(code: string): string {
    const definition = CONTRACT_TYPE_DEFINITIONS[code as ContractTypeCode];
    return definition?.display_name || code;
  }

  /**
   * Get contract type definition by code
   */
  static getDefinition(code: string): ContractTypeDefinition | null {
    return CONTRACT_TYPE_DEFINITIONS[code as ContractTypeCode] || null;
  }

  /**
   * Convert backend enum value to master data code
   */
  static fromBackendEnum(enumValue: string): string {
    return BACKEND_ENUM_MAPPING[enumValue as keyof typeof BACKEND_ENUM_MAPPING] || enumValue;
  }

  /**
   * Convert frontend type to master data code
   */
  static fromFrontendType(frontendType: string): string {
    return FRONTEND_TYPE_MAPPING[frontendType as keyof typeof FRONTEND_TYPE_MAPPING] || frontendType;
  }

  /**
   * Get all available contract type codes
   */
  static getAllCodes(): ContractTypeCode[] {
    return Object.keys(CONTRACT_TYPE_DEFINITIONS) as ContractTypeCode[];
  }

  /**
   * Get all contract type definitions
   */
  static getAllDefinitions(): ContractTypeDefinition[] {
    return Object.values(CONTRACT_TYPE_DEFINITIONS);
  }

  /**
   * Check if a code is valid
   */
  static isValidCode(code: string): boolean {
    return code in CONTRACT_TYPE_DEFINITIONS;
  }

  /**
   * Get contract types by category
   */
  static getByCategory(category: string): ContractTypeDefinition[] {
    return Object.values(CONTRACT_TYPE_DEFINITIONS).filter(def => def.category === category);
  }

  /**
   * Get formatted options for select dropdowns
   */
  static getSelectOptions(): Array<{ value: string; label: string }> {
    return Object.values(CONTRACT_TYPE_DEFINITIONS).map(def => ({
      value: def.code,
      label: def.display_name
    }));
  }

  /**
   * Normalize any contract type value to master data code
   */
  static normalize(value: string): string {
    // Check if it's already a valid master data code
    if (this.isValidCode(value)) {
      return value;
    }

    // Try backend enum conversion
    const fromBackend = this.fromBackendEnum(value);
    if (this.isValidCode(fromBackend)) {
      return fromBackend;
    }

    // Try frontend type conversion
    const fromFrontend = this.fromFrontendType(value);
    if (this.isValidCode(fromFrontend)) {
      return fromFrontend;
    }

    // Return as-is if no conversion found
    return value;
  }
}

// Export for convenience
export default ContractTypeMapper;
