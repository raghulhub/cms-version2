import { API_ENDPOINTS } from './api'

// Types
export interface ContractFile {
  file: string
  originalName: string
  fileName: string
  payor: string
  financialClasses: string[]
  taxonomies: string[]
  uploadDate: string
  fileSize: number
  filePath: string
  contract_id?: string
  _id?: string
}

export interface Contract {
  _id?: string
  contractId: string
  payor: string
  hospitalsInScope: string[]
  contractBeganDate: string
  lastRenewalDate: string
  renewalDueDate: string
  daysToExpiry: number
  status: 'critical' | 'warning' | 'upcoming'
  value: string
  type: string
  created_at?: string
  updated_at?: string
}

export interface UploadResponse {
  message: string
  fileName: string
  filePath: string
  metadata: any
  id: string
}

// File Service
export class FileService {
  static async uploadFile(
    file: File,
    payor: string,
    financialClasses: string[] = [],
    taxonomies: string[] = [],
    contractId?: string
  ): Promise<UploadResponse> {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('payor', payor)
    formData.append('financialClasses', JSON.stringify(financialClasses))
    formData.append('taxonomies', JSON.stringify(taxonomies))
    if (contractId) {
      formData.append('contract_id', contractId)
    }

    const response = await fetch(API_ENDPOINTS.UPLOAD_FILE, {
      method: 'POST',
      body: formData
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'Failed to upload file')
    }

    return response.json()
  }

  static async listFiles(): Promise<{ success: boolean; files: ContractFile[] }> {
    const response = await fetch(API_ENDPOINTS.LIST_FILES)
    
    if (!response.ok) {
      throw new Error('Failed to fetch files')
    }

    return response.json()
  }

  static async deleteFile(fileId: string): Promise<{ message: string }> {
    const response = await fetch(API_ENDPOINTS.DELETE_FILE(fileId), {
      method: 'DELETE'
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'Failed to delete file')
    }

    return response.json()
  }

  static async getFileMetadata(fileId: string): Promise<ContractFile> {
    const response = await fetch(API_ENDPOINTS.GET_FILE(fileId))
    
    if (!response.ok) {
      throw new Error('Failed to fetch file metadata')
    }

    return response.json()
  }
}

// Contract Service
export class ContractService {
  static async getContracts(
    status?: string,
    payor?: string,
    daysToExpiryMax?: number,
    skip: number = 0,
    limit: number = 100
  ): Promise<Contract[]> {
    const params = new URLSearchParams()
    if (status) params.append('status', status)
    if (payor) params.append('payor', payor)
    if (daysToExpiryMax) params.append('days_to_expiry_max', daysToExpiryMax.toString())
    params.append('skip', skip.toString())
    params.append('limit', limit.toString())

    const response = await fetch(`${API_ENDPOINTS.CONTRACTS}?${params}`)
    
    if (!response.ok) {
      throw new Error('Failed to fetch contracts')
    }

    return response.json()
  }

  static async getContract(contractId: string): Promise<Contract> {
    const response = await fetch(API_ENDPOINTS.GET_CONTRACT(contractId))
    
    if (!response.ok) {
      throw new Error('Failed to fetch contract')
    }

    return response.json()
  }

  static async createContract(contract: Omit<Contract, '_id' | 'created_at' | 'updated_at'>): Promise<Contract> {
    const response = await fetch(API_ENDPOINTS.CONTRACTS, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(contract)
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'Failed to create contract')
    }

    return response.json()
  }

  static async updateContract(
    contractId: string, 
    updates: Partial<Contract>
  ): Promise<Contract> {
    const response = await fetch(API_ENDPOINTS.UPDATE_CONTRACT(contractId), {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updates)
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'Failed to update contract')
    }

    return response.json()
  }

  static async deleteContract(contractId: string): Promise<{ message: string }> {
    const response = await fetch(API_ENDPOINTS.DELETE_CONTRACT(contractId), {
      method: 'DELETE'
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'Failed to delete contract')
    }

    return response.json()
  }

  static async getUpcomingRenewals(daysAhead: number = 90): Promise<{
    critical: Contract[]
    warning: Contract[]
    upcoming: Contract[]
  }> {
    const params = new URLSearchParams()
    params.append('days_ahead', daysAhead.toString())

    const response = await fetch(`${API_ENDPOINTS.UPCOMING_RENEWALS}?${params}`)
    
    if (!response.ok) {
      throw new Error('Failed to fetch upcoming renewals')
    }

    return response.json()
  }

  static async seedContracts(): Promise<{ message: string }> {
    const response = await fetch(API_ENDPOINTS.SEED_CONTRACTS, {
      method: 'POST'
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.detail || 'Failed to seed contracts')
    }

    return response.json()
  }
}

// Health Service
export class HealthService {
  static async checkHealth(): Promise<{ status: string; message: string }> {
    const response = await fetch(API_ENDPOINTS.HEALTH)
    
    if (!response.ok) {
      throw new Error('Health check failed')
    }

    return response.json()
  }
}
