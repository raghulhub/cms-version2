import { useState, useEffect } from 'react'
import { FinancialClass, FinancialClassCategory } from '../types/healthcare-contract'

interface CreateFinancialClassData {
  code: string
  name: string
  description?: string
  category: FinancialClassCategory
  priority?: number
  status: 'active' | 'inactive'
}

interface UpdateFinancialClassData extends CreateFinancialClassData {
  id: string
}

const useFinancialClasses = () => {
  const [financialClasses, setFinancialClasses] = useState<FinancialClass[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Sample financial classes data for demo
  const sampleFinancialClasses: FinancialClass[] = [
    {
      id: '1',
      code: 'COMM',
      name: 'Commercial Insurance',
      description: 'Private commercial health insurance plans',
      category: FinancialClassCategory.COMMERCIAL,
      priority: 1,
      status: 'active',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z'
    },
    {
      id: '2',
      code: 'MCARE',
      name: 'Medicare',
      description: 'Federal Medicare program',
      category: FinancialClassCategory.MEDICARE,
      priority: 2,
      status: 'active',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z'
    },
    {
      id: '3',
      code: 'MCAID',
      name: 'Medicaid',
      description: 'State Medicaid program',
      category: FinancialClassCategory.MEDICAID,
      priority: 3,
      status: 'active',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z'
    },
    {
      id: '4',
      code: 'MADVT',
      name: 'Medicare Advantage',
      description: 'Medicare Part C managed care plans',
      category: FinancialClassCategory.MEDICARE,
      priority: 4,
      status: 'active',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z'
    },
    {
      id: '5',
      code: 'SELFP',
      name: 'Self Pay',
      description: 'Patient responsibility, no insurance',
      category: FinancialClassCategory.SELF_PAY,
      priority: 5,
      status: 'active',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z'
    },
    {
      id: '6',
      code: 'WCOMP',
      name: 'Workers Compensation',
      description: 'Work-related injury coverage',
      category: FinancialClassCategory.WORKERS_COMP,
      priority: 6,
      status: 'active',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z'
    },
    {
      id: '7',
      code: 'CHRTY',
      name: 'Charity Care',
      description: 'Free or reduced cost care for low-income patients',
      category: FinancialClassCategory.CHARITY_CARE,
      priority: 7,
      status: 'active',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z'
    },
    {
      id: '8',
      code: 'TRICARE',
      name: 'TRICARE',
      description: 'Military health insurance program',
      category: FinancialClassCategory.GOVERNMENT,
      priority: 8,
      status: 'active',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z'
    },
    {
      id: '9',
      code: 'INDEMNITY',
      name: 'Indemnity Insurance',
      description: 'Traditional fee-for-service insurance',
      category: FinancialClassCategory.COMMERCIAL,
      priority: 9,
      status: 'active',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z'
    },
    {
      id: '10',
      code: 'HMO',
      name: 'Health Maintenance Organization',
      description: 'Managed care organization with network restrictions',
      category: FinancialClassCategory.COMMERCIAL,
      priority: 10,
      status: 'active',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-01T00:00:00Z'
    }
  ]

  const fetchFinancialClasses = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Try to fetch from API first
      const response = await fetch('/api/financial-classes')
      
      if (!response.ok) {
        throw new Error('Failed to fetch financial classes')
      }
      
      const data = await response.json()
      setFinancialClasses(data)
    } catch (err) {
      console.warn('API not available, using sample data:', err)
      // Fallback to sample data
      setFinancialClasses(sampleFinancialClasses)
      setError(null) // Don't show error since we have fallback data
    } finally {
      setLoading(false)
    }
  }

  const createFinancialClass = async (data: CreateFinancialClassData): Promise<FinancialClass> => {
    try {
      const response = await fetch('/api/financial-classes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })
      
      if (!response.ok) {
        throw new Error('Failed to create financial class')
      }
      
      const newFinancialClass = await response.json()
      setFinancialClasses(prev => [...prev, newFinancialClass])
      return newFinancialClass
    } catch (err) {
      // Simulate creation for demo
      const newFinancialClass: FinancialClass = {
        id: Date.now().toString(),
        ...data,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
      setFinancialClasses(prev => [...prev, newFinancialClass])
      return newFinancialClass
    }
  }

  const updateFinancialClass = async (data: UpdateFinancialClassData): Promise<FinancialClass> => {
    try {
      const response = await fetch(`/api/financial-classes/${data.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })
      
      if (!response.ok) {
        throw new Error('Failed to update financial class')
      }
      
      const updatedFinancialClass = await response.json()
      setFinancialClasses(prev => 
        prev.map(fc => fc.id === data.id ? updatedFinancialClass : fc)
      )
      return updatedFinancialClass
    } catch (err) {
      // Simulate update for demo
      const updatedFinancialClass: FinancialClass = {
        ...data,
        created_at: financialClasses.find(fc => fc.id === data.id)?.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
      setFinancialClasses(prev => 
        prev.map(fc => fc.id === data.id ? updatedFinancialClass : fc)
      )
      return updatedFinancialClass
    }
  }

  const deleteFinancialClass = async (id: string): Promise<void> => {
    try {
      const response = await fetch(`/api/financial-classes/${id}`, {
        method: 'DELETE',
      })
      
      if (!response.ok) {
        throw new Error('Failed to delete financial class')
      }
      
      setFinancialClasses(prev => prev.filter(fc => fc.id !== id))
    } catch (err) {
      // Simulate deletion for demo
      setFinancialClasses(prev => prev.filter(fc => fc.id !== id))
    }
  }

  useEffect(() => {
    fetchFinancialClasses()
  }, [])

  return {
    financialClasses,
    loading,
    error,
    createFinancialClass,
    updateFinancialClass,
    deleteFinancialClass,
    refetch: fetchFinancialClasses
  }
}

export default useFinancialClasses
