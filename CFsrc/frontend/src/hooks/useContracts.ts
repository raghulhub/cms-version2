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
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred'
      setError(errorMessage)
      setContracts([])
      return []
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
      console.error('Error getting download URL:', err)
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
