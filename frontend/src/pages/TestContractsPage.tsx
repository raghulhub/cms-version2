import { useState } from 'react'
import { useContracts } from '../hooks/useContracts'

export default function TestContractsPage() {
  const { contracts, loading, error, searchContracts } = useContracts()
  const [testResults, setTestResults] = useState<string>('')

  const runTest = async () => {
    setTestResults('Testing...')
    try {
      const results = await searchContracts({})
      setTestResults(`✅ Success! Found ${results.length} contracts:\n${JSON.stringify(results, null, 2)}`)
    } catch (err) {
      setTestResults(`❌ Error: ${err instanceof Error ? err.message : 'Unknown error'}`)
    }
  }

  const runTestWithFilters = async () => {
    setTestResults('Testing with filters...')
    try {
      const results = await searchContracts({
        payors: ['Aetna'],
        financial_classes: ['Commercial']
      })
      setTestResults(`✅ Filtered Success! Found ${results.length} contracts:\n${JSON.stringify(results, null, 2)}`)
    } catch (err) {
      setTestResults(`❌ Filtered Error: ${err instanceof Error ? err.message : 'Unknown error'}`)
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Contract Search Test</h1>
      
      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Test Controls</h2>
        <div className="space-x-4">
          <button 
            onClick={runTest}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Test Search (No Filters)'}
          </button>
          
          <button 
            onClick={runTestWithFilters}
            className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700"
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Test Search (With Filters)'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Current State</h2>
        <div className="space-y-2">
          <p><strong>Loading:</strong> {loading ? 'Yes' : 'No'}</p>
          <p><strong>Error:</strong> {error || 'None'}</p>
          <p><strong>Contracts Count:</strong> {contracts.length}</p>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Test Results</h2>
        <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto max-h-96">
          {testResults || 'No tests run yet'}
        </pre>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-xl font-semibold mb-4">Current Contracts</h2>
        <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto max-h-96">
          {JSON.stringify(contracts, null, 2)}
        </pre>
      </div>
    </div>
  )
}
