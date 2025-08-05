/**
 * Healthcare Contract Types
 * 
 * Defines the TypeScript interfaces that match our healthcare contract models
 * from the FastAPI backend, ensuring type safety and consistency across
 * the frontend application.
 */

export interface HealthcareContract {
  id: string;
  name: string;
  description?: string;
  payor_id: string;
  payor_name?: string;
  effective_date: string;
  expiration_date?: string;
  is_evergreen: boolean;
  contract_type: ContractType;
  status: ContractStatus;
  contract_terms: ContractTerms;
  files: ContractFile[];
  tags: string[];
  hospitals: string[];
  created_at: string;
  updated_at: string;
  created_by: string;
  auto_renewal: boolean;
  is_active: boolean;
  days_until_expiration: number;
}

export interface ContractFile {
  id: string;
  filename: string;
  content_type: string;
  file_size: number;
  file_type: DocumentType;
  upload_date: string;
  checksum: string;
  storage_path: string;
}

export interface ContractTerms {
  payment_terms: PaymentTerms;
  coverage_terms?: CoverageTerms;
  compliance_terms?: ComplianceTerms;
  termination_terms?: TerminationTerms;
}

export interface PaymentTerms {
  remit_address: string;
  payment_method: PaymentMethod;
  payment_schedule?: string;
  net_payment_days?: number;
}

export interface CoverageTerms {
  covered_services: string[];
  exclusions: string[];
  prior_authorization_required: boolean;
}

export interface ComplianceTerms {
  hipaa_compliant: boolean;
  state_requirements: string[];
  federal_requirements: string[];
}

export interface TerminationTerms {
  notice_period_days: number;
  termination_for_cause: boolean;
  automatic_renewal: boolean;
}

// Enums matching backend models
export enum ContractType {
  AMBULATORY_SURGERY_CENTER = "Ambulatory Surgery Center",
  AMBULATORY_SURGERY_CENTER_ANCILLARY = "Ambulatory Surgery Center / Ancillary",
  AMBULATORY_SURGERY_CENTER_FACILITY_PROFESSIONAL_ANCILLARY = "Ambulatory Surgery Center / Facility / Professional / Ancillary",
  AMBULATORY_SURGERY_CENTER_PROFESSIONAL = "Ambulatory Surgery Center / Professional",
  ANCILLARY = "Ancillary",
  ANCILLARY_PROFESSIONAL = "Ancillary / Professional",
  DOWNSTREAM_AMBULATORY_SURGERY_CENTER = "Downstream / Ambulatory Surgery Center",
  DOWNSTREAM_ANCILLARY = "Downstream / Ancillary",
  DOWNSTREAM_FACILITY = "Downstream / Facility",
  DOWNSTREAM_PROFESSIONAL = "Downstream / Professional",
  FACILITY = "Facility",
  FACILITY_AMBULATORY_SURGERY_CENTER = "Facility / Ambulatory Surgery Center",
  FACILITY_AMBULATORY_SURGERY_CENTER_ANCILLARY = "Facility / Ambulatory Surgery Center / Ancillary",
  FACILITY_AMBULATORY_SURGERY_CENTER_ANCILLARY_PROFESSIONAL = "Facility / Ambulatory Surgery Center / Ancillary / Professional",
  FACILITY_AMBULATORY_SURGERY_CENTER_PROFESSIONAL = "Facility / Ambulatory Surgery Center / Professional",
  FACILITY_ANCILLARY = "Facility / Ancillary",
  FACILITY_ANCILLARY_PROFESSIONAL = "Facility / Ancillary / Professional",
  FACILITY_PROFESSIONAL = "Facility / Professional",
  FOUNDATION_FACILITY_PROFESSIONAL = "Foundation / Facility / Professional",
  FOUNDATION_FACILITY_PROFESSIONAL_CAP = "Foundation / Facility / Professional / CAP",
  FOUNDATION_PROFESSIONAL = "Foundation / Professional",
  GLOBAL_RISK = "Global Risk",
  PLAN_TO_PLAN = "Plan to Plan",
  PROFESSIONAL = "Professional"
}

export enum ContractStatus {
  DRAFT = "DRAFT",
  PENDING_REVIEW = "PENDING_REVIEW",
  UNDER_NEGOTIATION = "UNDER_NEGOTIATION",
  PENDING_SIGNATURE = "PENDING_SIGNATURE",
  ACTIVE = "ACTIVE",
  EXPIRED = "EXPIRED",
  TERMINATED = "TERMINATED",
  SUSPENDED = "SUSPENDED"
}

export enum DocumentType {
  BASE_AGREEMENT = "BASE_AGREEMENT",
  AMENDMENT = "AMENDMENT",
  RENEGOTIATION = "RENEGOTIATION",
  SUPPORT_DOCUMENT = "SUPPORT_DOCUMENT"
}

export enum PaymentMethod {
  ACH = "ACH",
  CHECK = "CHECK",
  WIRE_TRANSFER = "WIRE_TRANSFER",
  EFT = "EFT",
  VIRTUAL_CARD = "VIRTUAL_CARD"
}

// Search and Filter interfaces
export interface ContractSearchFilters {
  query?: string;
  status?: ContractStatus[];
  contract_type?: ContractType[];
  document_type?: DocumentType[];
  payor_ids?: string[];
  hospital_names?: string[];
  effective_date_from?: string;
  effective_date_to?: string;
  expiration_date_from?: string;
  expiration_date_to?: string;
  is_evergreen?: boolean;
  is_active?: boolean;
  tags?: string[];
}

export interface ContractSearchResponse {
  contracts: HealthcareContract[];
  total_count: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Payor {
  id: string;
  name: string;
  code: string;
  description?: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export interface Hospital {
  id: string;
  name: string;
  system_name?: string;
  npi?: string;
  tax_id?: string;
  address: HospitalAddress;
  status: 'active' | 'inactive';
}

export interface HospitalAddress {
  street: string;
  city: string;
  state: string;
  zip_code: string;
  country: string;
}

export interface FinancialClass {
  id: string;
  code: string;
  name: string;
  description?: string;
  category: FinancialClassCategory;
  priority?: number;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
}

export enum FinancialClassCategory {
  COMMERCIAL = "COMMERCIAL",
  GOVERNMENT = "GOVERNMENT",
  MEDICAID = "MEDICAID",
  MEDICARE = "MEDICARE",
  SELF_PAY = "SELF_PAY",
  CHARITY_CARE = "CHARITY_CARE",
  WORKERS_COMP = "WORKERS_COMP",
  OTHER = "OTHER"
}

// UI-specific interfaces
export interface SortOption {
  field: keyof HealthcareContract;
  direction: 'asc' | 'desc';
  label: string;
}

export interface OptionItem {
  value: string;
  label: string;
  disabled?: boolean;
}
