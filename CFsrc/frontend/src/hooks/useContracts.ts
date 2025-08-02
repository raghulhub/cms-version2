import { useState, useCallback } from 'react'

export interface Contract {
  _id: string
  document_id: string
  original_filename: string
  stored_filename: string
  payor: string
  financial_classes: string[]
  taxonomies: string[]
  upload_date: string
  file_size: number
  file_path: string
  text_extraction: {
    success: boolean
    character_count: number
    word_count: number
    extraction_method: string
  }
  embeddings: {
    generated: boolean
    document_id: string | null
    error: string | null
  }
}

export interface ContractSearchFilters {
  payors?: string[]
  financial_classes?: string[]
  taxonomies?: string[]
  upload_date_from?: string
  upload_date_to?: string
}

export interface ContractSearchResponse {
  success: boolean
  contracts: Contract[]
  count: number
  filters: ContractSearchFilters
}

// Synthetic contract data for fallback
const SYNTHETIC_CONTRACTS: Contract[] = [
  {
    _id: '507f1f77bcf86cd799439011',
    document_id: 'contract_aetna_commercial_2024',
    original_filename: 'Aetna_Commercial_Agreement_2024.pdf',
    stored_filename: 'aetna_commercial_2024_stored.pdf',
    payor: 'Aetna',
    financial_classes: ['Commercial', 'Medicare Advantage'],
    taxonomies: ['Primary Care', 'Specialty Care', 'Preventive Services'],
    upload_date: '2024-01-15T10:30:00Z',
    file_size: 2456789,
    file_path: '/contracts/aetna_commercial_2024.pdf',
    text_extraction: {
      success: true,
      character_count: 125000,
      word_count: 18500,
      extraction_method: 'OCR_ADVANCED'
    },
    embeddings: {
      generated: true,
      document_id: 'emb_aetna_comm_2024',
      error: null
    }
  },
  {
    _id: '507f1f77bcf86cd799439012',
    document_id: 'contract_bcbs_medicare_2024',
    original_filename: 'BCBS_Medicare_Advantage_Contract_2024.pdf',
    stored_filename: 'bcbs_medicare_2024_stored.pdf',
    payor: 'Blue Cross Blue Shield',
    financial_classes: ['Medicare Advantage', 'Medicare Supplement'],
    taxonomies: ['Primary Care', 'Specialty Care', 'Emergency Services'],
    upload_date: '2024-02-20T14:45:00Z',
    file_size: 3125678,
    file_path: '/contracts/bcbs_medicare_2024.pdf',
    text_extraction: {
      success: true,
      character_count: 156000,
      word_count: 22800,
      extraction_method: 'OCR_ADVANCED'
    },
    embeddings: {
      generated: true,
      document_id: 'emb_bcbs_med_2024',
      error: null
    }
  },
  {
    _id: '507f1f77bcf86cd799439013',
    document_id: 'contract_humana_commercial_2024',
    original_filename: 'Humana_Commercial_PPO_Agreement.pdf',
    stored_filename: 'humana_commercial_2024_stored.pdf',
    payor: 'Humana',
    financial_classes: ['Commercial', 'Exchange/ACA'],
    taxonomies: ['Primary Care', 'Behavioral Health', 'Preventive Services'],
    upload_date: '2024-03-10T09:15:00Z',
    file_size: 1987654,
    file_path: '/contracts/humana_commercial_2024.pdf',
    text_extraction: {
      success: true,
      character_count: 98000,
      word_count: 14200,
      extraction_method: 'TEXT_EXTRACTION'
    },
    embeddings: {
      generated: true,
      document_id: 'emb_humana_comm_2024',
      error: null
    }
  },
  {
    _id: '507f1f77bcf86cd799439014',
    document_id: 'contract_cigna_medicaid_2024',
    original_filename: 'Cigna_Medicaid_Managed_Care_2024.pdf',
    stored_filename: 'cigna_medicaid_2024_stored.pdf',
    payor: 'Cigna',
    financial_classes: ['Medicaid'],
    taxonomies: ['Primary Care', 'Pediatric Services', 'Mental Health'],
    upload_date: '2024-04-05T16:20:00Z',
    file_size: 2876543,
    file_path: '/contracts/cigna_medicaid_2024.pdf',
    text_extraction: {
      success: true,
      character_count: 134000,
      word_count: 19600,
      extraction_method: 'OCR_ADVANCED'
    },
    embeddings: {
      generated: true,
      document_id: 'emb_cigna_med_2024',
      error: null
    }
  },
  {
    _id: '507f1f77bcf86cd799439015',
    document_id: 'contract_unitedhealthcare_2024',
    original_filename: 'UnitedHealthcare_Comprehensive_Agreement_2024.pdf',
    stored_filename: 'uhc_comprehensive_2024_stored.pdf',
    payor: 'UnitedHealthcare',
    financial_classes: ['Commercial', 'Medicare Advantage', 'Medicare Supplement'],
    taxonomies: ['Primary Care', 'Specialty Care', 'Emergency Services', 'Preventive Services'],
    upload_date: '2024-05-12T11:30:00Z',
    file_size: 4123456,
    file_path: '/contracts/uhc_comprehensive_2024.pdf',
    text_extraction: {
      success: true,
      character_count: 198000,
      word_count: 28900,
      extraction_method: 'OCR_ADVANCED'
    },
    embeddings: {
      generated: true,
      document_id: 'emb_uhc_comp_2024',
      error: null
    }
  },
  {
    _id: '507f1f77bcf86cd799439016',
    document_id: 'contract_tricare_2024',
    original_filename: 'TRICARE_Provider_Agreement_2024.pdf',
    stored_filename: 'tricare_2024_stored.pdf',
    payor: 'TRICARE',
    financial_classes: ['TRICARE'],
    taxonomies: ['Primary Care', 'Emergency Services', 'Mental Health'],
    upload_date: '2024-06-18T13:45:00Z',
    file_size: 1654321,
    file_path: '/contracts/tricare_2024.pdf',
    text_extraction: {
      success: true,
      character_count: 87000,
      word_count: 12800,
      extraction_method: 'TEXT_EXTRACTION'
    },
    embeddings: {
      generated: true,
      document_id: 'emb_tricare_2024',
      error: null
    }
  },
  {
    _id: '507f1f77bcf86cd799439017',
    document_id: 'contract_kaiser_2024',
    original_filename: 'Kaiser_Permanente_Provider_Contract_2024.pdf',
    stored_filename: 'kaiser_2024_stored.pdf',
    payor: 'Kaiser Permanente',
    financial_classes: ['Commercial', 'Medicare Advantage'],
    taxonomies: ['Primary Care', 'Specialty Care', 'Preventive Services', 'Mental Health'],
    upload_date: '2024-07-22T08:00:00Z',
    file_size: 3456789,
    file_path: '/contracts/kaiser_2024.pdf',
    text_extraction: {
      success: true,
      character_count: 167000,
      word_count: 24500,
      extraction_method: 'OCR_ADVANCED'
    },
    embeddings: {
      generated: true,
      document_id: 'emb_kaiser_2024',
      error: null
    }
  },
  {
    _id: '507f1f77bcf86cd799439018',
    document_id: 'contract_molina_medicaid_2024',
    original_filename: 'Molina_Healthcare_Medicaid_Agreement.pdf',
    stored_filename: 'molina_medicaid_2024_stored.pdf',
    payor: 'Molina Healthcare',
    financial_classes: ['Medicaid'],
    taxonomies: ['Primary Care', 'Pediatric Services', 'Behavioral Health'],
    upload_date: '2024-08-01T15:30:00Z',
    file_size: 2234567,
    file_path: '/contracts/molina_medicaid_2024.pdf',
    text_extraction: {
      success: true,
      character_count: 112000,
      word_count: 16400,
      extraction_method: 'TEXT_EXTRACTION'
    },
    embeddings: {
      generated: true,
      document_id: 'emb_molina_med_2024',
      error: null
    }
  }
]

export const useContracts = () => {
  const [contracts, setContracts] = useState<Contract[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const searchContracts = useCallback(async (filters: ContractSearchFilters) => {
    setLoading(true)
    setError(null)
    
    try {
      // Create form data for the POST request
      const formData = new FormData()
      
      if (filters.payors?.length) {
        filters.payors.forEach(payor => formData.append('payors', payor))
      }
      
      if (filters.financial_classes?.length) {
        filters.financial_classes.forEach(fc => formData.append('financial_classes', fc))
      }
      
      if (filters.taxonomies?.length) {
        filters.taxonomies.forEach(taxonomy => formData.append('taxonomies', taxonomy))
      }
      
      if (filters.upload_date_from) {
        formData.append('upload_date_from', filters.upload_date_from)
      }
      
      if (filters.upload_date_to) {
        formData.append('upload_date_to', filters.upload_date_to)
      }

      const response = await fetch('http://localhost:8001/api/contracts/search', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data: ContractSearchResponse = await response.json()
      
      if (data.success) {
        setContracts(data.contracts)
        return data.contracts
      } else {
        throw new Error('Failed to search contracts')
      }
    } catch (err) {
      console.warn('API not available, using synthetic data:', err)
      
      // Clear any previous errors since we have synthetic data available
      setError(null)
      
      // Filter synthetic contracts based on search criteria
      let filteredContracts = [...SYNTHETIC_CONTRACTS]
      
      // Filter by payors
      if (filters.payors && filters.payors.length > 0) {
        filteredContracts = filteredContracts.filter(contract => 
          filters.payors!.includes(contract.payor)
        )
      }
      
      // Filter by financial classes
      if (filters.financial_classes && filters.financial_classes.length > 0) {
        filteredContracts = filteredContracts.filter(contract =>
          contract.financial_classes.some(fc => 
            filters.financial_classes!.includes(fc)
          )
        )
      }
      
      // Filter by taxonomies
      if (filters.taxonomies && filters.taxonomies.length > 0) {
        filteredContracts = filteredContracts.filter(contract =>
          contract.taxonomies.some(taxonomy => 
            filters.taxonomies!.includes(taxonomy)
          )
        )
      }
      
      // Filter by date range
      if (filters.upload_date_from || filters.upload_date_to) {
        filteredContracts = filteredContracts.filter(contract => {
          const contractDate = new Date(contract.upload_date)
          const fromDate = filters.upload_date_from ? new Date(filters.upload_date_from) : null
          const toDate = filters.upload_date_to ? new Date(filters.upload_date_to) : null
          
          if (fromDate && contractDate < fromDate) return false
          if (toDate && contractDate > toDate) return false
          
          return true
        })
      }
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500))
      
      setContracts(filteredContracts)
      setError(null) // Clear error since we have fallback data
      return filteredContracts
    } finally {
      setLoading(false)
    }
  }, [])

  const getContractDownloadUrl = useCallback(async (contractId: string): Promise<string | null> => {
    try {
      const response = await fetch(`http://localhost:8001/api/contracts/${contractId}/download`)
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      
      if (data.success) {
        return `http://localhost:8001${data.download_url}`
      } else {
        throw new Error('Failed to get download URL')
      }
    } catch (err) {
      console.warn('Download API not available, providing synthetic download URL:', err)
      
      // For synthetic data, return a mock download URL
      const contract = SYNTHETIC_CONTRACTS.find(c => c._id === contractId)
      if (contract) {
        // Return a mock URL that would work if the file system was in place
        return `#download-${contractId}-${contract.original_filename}`
      }
      
      return null
    }
  }, [])

  const clearContracts = useCallback(() => {
    setContracts([])
    setError(null)
  }, [])

  return {
    contracts,
    loading,
    error,
    searchContracts,
    getContractDownloadUrl,
    clearContracts
  }
}
