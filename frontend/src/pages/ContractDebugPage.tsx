import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'

export default function ContractDebugPage() {
  const [searchParams] = useSearchParams()
  const contractId = searchParams.get('id')
  const [debugInfo, setDebugInfo] = useState<any>({})

  useEffect(() => {
    const debug = async () => {
      const info: any = {
        contractId,
        searchParams: Object.fromEntries(searchParams.entries()),
        timestamp: new Date().toISOString()
      }

      try {
        if (contractId) {
          const response = await fetch(`/api/contracts/${contractId}`)
          info.apiResponse = {
            status: response.status,
            statusText: response.statusText,
            ok: response.ok
          }
          
          if (response.ok) {
            const data = await response.json()
            info.contractData = data
          } else {
            info.errorText = await response.text()
          }
        }
      } catch (error) {
        info.error = error instanceof Error ? error.message : String(error)
      }

      setDebugInfo(info)
    }

    debug()
  }, [contractId, searchParams])

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Contract Debug Page</h1>
      <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
        {JSON.stringify(debugInfo, null, 2)}
      </pre>
    </div>
  )
}
