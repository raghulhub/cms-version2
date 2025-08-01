import { useState, useEffect } from 'react'

export interface Payor {
  _id: string
  name: string
  code: string
  description: string
  status: 'active' | 'inactive'
  created_at: string
  updated_at: string
}

interface UsePayorsResult {
  payors: Payor[]
  loading: boolean
  error: string | null
  refetch: () => Promise<void>
}

export const usePayors = (): UsePayorsResult => {
  const [payors, setPayors] = useState<Payor[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPayors = async () => {
    try {
      setLoading(true)
      setError(null)

      const response = await fetch('http://localhost:8001/api/payors/')
      
      if (!response.ok) {
        throw new Error(`Failed to fetch payors: ${response.statusText}`)
      }

      const data = await response.json()
      
      if (data.success) {
        setPayors(data.payors || [])
      } else {
        throw new Error('Failed to fetch payors from server')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch payors'
      setError(errorMessage)
      console.error('Error fetching payors:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPayors()
  }, [])

  return {
    payors,
    loading,
    error,
    refetch: fetchPayors
  }
}

export default usePayors
