/**
 * Healthcare Contract Service
 * 
 * API service for interacting with the healthcare contracts backend.
 * Provides methods for searching, fetching, creating, and managing healthcare contracts.
 */

import { 
  HealthcareContract, 
  ContractSearchFilters, 
  ContractSearchResponse,
  ContractStatus,
  PaymentMethod,
  Payor,
  Hospital
} from '../types/healthcare-contract'

const API_BASE_URL = 'http://localhost:8001'

export class HealthcareContractService {
  /**
   * Search healthcare contracts with filters
   */
  static async searchContracts(filters: ContractSearchFilters = {}): Promise<ContractSearchResponse> {
    const params = new URLSearchParams()
    
    if (filters.query) params.append('q', filters.query)
    if (filters.payor_ids?.length) params.append('payor_ids', filters.payor_ids.join(','))
    if (filters.status?.length) params.append('status', filters.status.join(','))
    if (filters.hospital_names?.length) params.append('hospital_ids', filters.hospital_names.join(','))
    if (filters.tags?.length) params.append('tags', filters.tags.join(','))
    if (filters.is_evergreen !== undefined) params.append('is_evergreen', filters.is_evergreen.toString())
    if (filters.is_active !== undefined) params.append('is_active', filters.is_active.toString())
    if (filters.effective_date_from) params.append('effective_date_from', filters.effective_date_from)
    if (filters.effective_date_to) params.append('effective_date_to', filters.effective_date_to)
    if (filters.expiration_date_from) params.append('expiration_date_from', filters.expiration_date_from)
    if (filters.expiration_date_to) params.append('expiration_date_to', filters.expiration_date_to)
    
    // Add pagination and sorting params
    params.append('sort_by', 'updated_at')
    params.append('sort_order', 'desc')
    params.append('limit', '100')
    params.append('skip', '0')

    try {
      const response = await fetch(`${API_BASE_URL}/api/healthcare-contracts/search?${params}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          // Add authentication header when available
          // 'Authorization': `Bearer ${token}`
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const contracts = await response.json()
      
      // Transform backend response to match frontend interface
      const transformedContracts = contracts.map((contract: any) => ({
        id: contract.id,
        name: contract.name,
        description: contract.description,
        payor_id: contract.payor_organization_id,
        payor_name: this.getPayorNameById(contract.payor_organization_id) || 'Unknown Payor',
        effective_date: contract.start_date,
        expiration_date: contract.end_date,
        is_evergreen: contract.is_evergreen,
        contract_type: contract.contract_type || 'OTHER',
        status: contract.status,
        contract_terms: {
          payment_terms: {
            remit_address: '',
            payment_method: PaymentMethod.ACH,
            payment_schedule: '',
            net_payment_days: 30
          }
        },
        files: contract.files || [],
        tags: contract.tags || [],
        hospitals: contract.hospitals || [],
        created_at: contract.created_at,
        updated_at: contract.updated_at,
        created_by: contract.created_by || '',
        auto_renewal: contract.auto_renewal || false,
        is_active: contract.is_active || false,
        days_until_expiration: contract.days_until_expiration || 0
      }))

      return {
        contracts: transformedContracts,
        total_count: contracts.length,
        page: 1,
        page_size: 100,
        total_pages: 1
      }
    } catch (error) {
      console.error('Error searching healthcare contracts:', error)
      throw new Error('Failed to search healthcare contracts')
    }
  }

  /**
   * Helper method to get payor name by ID (would be replaced with actual API call)
   */
  private static getPayorNameById(payorId: string): string | null {
    const payorMap: { [key: string]: string } = {
      'payor-001': 'Blue Cross Blue Shield',
      'payor-002': 'Medicare Advantage', 
      'payor-003': 'Aetna',
      'payor-004': 'State Medicaid'
    }
    return payorMap[payorId] || null
  }

  /**
   * Get a single healthcare contract by ID
   */
  static async getContract(contractId: string): Promise<HealthcareContract> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/healthcare-contracts/${contractId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const contract = await response.json()
      
      // Transform to frontend format
      return {
        id: contract.id,
        name: contract.name,
        description: contract.description,
        payor_id: contract.payor_organization_id,
        payor_name: contract.payor_name || 'Unknown Payor',
        effective_date: contract.start_date,
        expiration_date: contract.end_date,
        is_evergreen: contract.is_evergreen,
        contract_type: contract.contract_type || 'OTHER',
        status: contract.status,
        contract_terms: {
          payment_terms: {
            remit_address: '',
            payment_method: PaymentMethod.ACH,
            payment_schedule: '',
            net_payment_days: 30
          }
        },
        files: contract.files || [],
        tags: contract.tags || [],
        hospitals: contract.hospitals || [],
        created_at: contract.created_at,
        updated_at: contract.updated_at,
        created_by: contract.created_by || '',
        auto_renewal: contract.auto_renewal || false,
        is_active: contract.is_active || false,
        days_until_expiration: contract.days_until_expiration || 0
      }
    } catch (error) {
      console.error('Error fetching healthcare contract:', error)
      throw new Error('Failed to fetch healthcare contract')
    }
  }

  /**
   * Toggle intelligence search for a contract
   */
  static async toggleIntelligenceSearch(contractId: string, enabled: boolean): Promise<HealthcareContract> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/healthcare-contracts/${contractId}/intelligence-search?enabled=${enabled}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const contract = await response.json()
      
      // Transform to frontend format
      return {
        id: contract.id,
        name: contract.name,
        description: contract.description,
        payor_id: contract.payor_organization_id,
        payor_name: this.getPayorNameById(contract.payor_organization_id) || 'Unknown Payor',
        effective_date: contract.start_date,
        expiration_date: contract.end_date,
        is_evergreen: contract.is_evergreen,
        contract_type: contract.contract_type || 'OTHER',
        status: contract.status,
        contract_terms: {
          payment_terms: {
            remit_address: '',
            payment_method: PaymentMethod.ACH,
            payment_schedule: '',
            net_payment_days: 30
          }
        },
        files: contract.files || [],
        tags: contract.tags || [],
        hospitals: contract.hospitals || [],
        created_at: contract.created_at,
        updated_at: contract.updated_at,
        created_by: contract.created_by || '',
        auto_renewal: contract.auto_renewal || false,
        is_active: contract.is_active || false,
        days_until_expiration: contract.days_until_expiration || 0
      }
    } catch (error) {
      console.error('Error toggling intelligence search:', error)
      throw new Error('Failed to toggle intelligence search')
    }
  }

  /**
   * Update contract status
   */
  static async updateContractStatus(
    contractId: string, 
    status: ContractStatus, 
    notes?: string
  ): Promise<HealthcareContract> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/healthcare-contracts/${contractId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          new_status: status,
          notes
        })
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.error('Error updating contract status:', error)
      throw new Error('Failed to update contract status')
    }
  }

  /**
   * Delete a healthcare contract
   */
  static async deleteContract(contractId: string): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/healthcare-contracts/${contractId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      return {
        success: true,
        message: 'Contract deleted successfully'
      }
    } catch (error) {
      console.error('Error deleting healthcare contract:', error)
      throw new Error('Failed to delete healthcare contract')
    }
  }

  /**
   * Get contracts expiring soon
   */
  static async getExpiringContracts(daysAhead: number = 90): Promise<HealthcareContract[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/healthcare-contracts/alerts/expiring?days_ahead=${daysAhead}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const contracts = await response.json()
      return contracts.map((contract: any) => ({
        id: contract.id,
        name: contract.name,
        description: contract.description,
        payor_id: contract.payor_organization_id,
        payor_name: contract.payor_name || 'Unknown Payor',
        effective_date: contract.start_date,
        expiration_date: contract.end_date,
        is_evergreen: contract.is_evergreen,
        contract_type: contract.contract_type || 'OTHER',
        status: contract.status,
        contract_terms: {
          payment_terms: {
            remit_address: '',
            payment_method: PaymentMethod.ACH
          }
        },
        files: contract.files || [],
        tags: contract.tags || [],
        hospitals: contract.hospitals || [],
        created_at: contract.created_at,
        updated_at: contract.updated_at,
        created_by: contract.created_by || '',
        auto_renewal: contract.auto_renewal || false,
        is_active: contract.is_active || false,
        days_until_expiration: contract.days_until_expiration || 0
      }))
    } catch (error) {
      console.error('Error fetching expiring contracts:', error)
      throw new Error('Failed to fetch expiring contracts')
    }
  }

  /**
   * Get contract statistics
   */
  static async getContractStatistics(): Promise<{
    total_contracts: number
    active_contracts: number
    expiring_soon: number
    by_status: { [key: string]: number }
    by_payor: { [key: string]: number }
  }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/healthcare-contracts/statistics/overview`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.error('Error fetching contract statistics:', error)
      throw new Error('Failed to fetch contract statistics')
    }
  }

  /**
   * Get available payors
   */
  static async getPayors(): Promise<Payor[]> {
    // Mock data for now - in real app, this would come from an API
    return [
      { id: '1', name: 'Blue Cross Blue Shield', code: 'BCBS', status: 'active', created_at: '', updated_at: '' },
      { id: '2', name: 'Medicare Advantage', code: 'MED-ADV', status: 'active', created_at: '', updated_at: '' },
      { id: '3', name: 'Aetna', code: 'AETNA', status: 'active', created_at: '', updated_at: '' },
      { id: '4', name: 'State Medicaid', code: 'MCD', status: 'active', created_at: '', updated_at: '' }
    ]
  }

  /**
   * Get available hospitals
   */
  static async getHospitals(): Promise<Hospital[]> {
    // Mock data for now - in real app, this would come from an API
    return [
      { 
        id: '1', 
        name: 'General Hospital', 
        system_name: 'General Health System',
        status: 'active',
        address: {
          street: '123 Main St',
          city: 'City',
          state: 'State',
          zip_code: '12345',
          country: 'US'
        }
      },
      { 
        id: '2', 
        name: 'Community Medical', 
        system_name: 'Community Health Network',
        status: 'active',
        address: {
          street: '456 Oak Ave',
          city: 'City',
          state: 'State',
          zip_code: '12345',
          country: 'US'
        }
      }
    ]
  }
}
