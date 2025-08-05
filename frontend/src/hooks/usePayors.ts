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

      // Try to fetch from backend first
      try {
        const response = await fetch('http://localhost:8001/api/payors/')
        
        if (response.ok) {
          const data = await response.json()
          
          if (data.success && data.payors?.length > 0) {
            setPayors(data.payors)
            return
          }
        }
      } catch (backendError) {
        console.warn('Backend not available, using sample data:', backendError)
      }

      // Fallback to sample data if backend is not available or has no data
      const samplePayors: Payor[] = [
        {
          _id: '1',
          name: 'Blue Cross Blue Shield',
          code: 'BCBS',
          description: 'Leading healthcare insurance provider',
          status: 'active',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        {
          _id: '2',
          name: 'Aetna',
          code: 'AETNA',
          description: 'CVS Health insurance division',
          status: 'active',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        {
          _id: '3',
          name: 'Cigna',
          code: 'CIGNA',
          description: 'Global health services company',
          status: 'active',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        {
          _id: '4',
          name: 'UnitedHealthcare',
          code: 'UHC',
          description: 'UnitedHealth Group insurance arm',
          status: 'active',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        {
          _id: '5',
          name: 'Humana',
          code: 'HUM',
          description: 'Health and well-being company',
          status: 'active',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        {
          _id: '6',
          name: 'Kaiser Permanente',
          code: 'KAISER',
          description: 'Integrated managed care consortium',
          status: 'active',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        {
          _id: '7',
          name: 'Medicare',
          code: 'CMS',
          description: 'Federal health insurance program',
          status: 'active',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        {
          _id: '8',
          name: 'Medicaid',
          code: 'MCD',
          description: 'State and federal health program',
          status: 'active',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      ]

      setPayors(samplePayors)
      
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
