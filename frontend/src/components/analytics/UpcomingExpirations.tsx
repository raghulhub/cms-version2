import React from 'react'
import { 
  Calendar, 
  AlertTriangle, 
  Clock, 
  CheckCircle, 
  ArrowRight 
} from 'lucide-react'
import { ExpirationData } from '../../types/analytics'

interface UpcomingExpirationsProps {
  data: ExpirationData[]
  loading?: boolean
  onContractClick?: (contractId: string) => void
}

const UpcomingExpirations: React.FC<UpcomingExpirationsProps> = ({
  data,
  loading = false,
  onContractClick
}) => {
  // Group expirations by time period
  const groupedData = {
    critical: data.filter(item => item.daysUntilExpiration <= 30 && item.status === 'Critical'),
    warning: data.filter(item => item.daysUntilExpiration <= 60 && item.status === 'Warning'),
    normal: data.filter(item => item.daysUntilExpiration <= 90 && item.status === 'Normal'),
    evergreen: data.filter(item => item.isEvergreen)
  }

  const getStatusIcon = (status: string, isEvergreen: boolean) => {
    if (isEvergreen) return <CheckCircle className="w-4 h-4 text-green-500" />
    
    switch (status) {
      case 'Critical':
        return <AlertTriangle className="w-4 h-4 text-red-500" />
      case 'Warning':
        return <Clock className="w-4 h-4 text-yellow-500" />
      default:
        return <Calendar className="w-4 h-4 text-blue-500" />
    }
  }

  const getStatusColor = (status: string, isEvergreen: boolean) => {
    if (isEvergreen) return 'border-l-green-500 bg-green-50'
    
    switch (status) {
      case 'Critical':
        return 'border-l-red-500 bg-red-50'
      case 'Warning':
        return 'border-l-yellow-500 bg-yellow-50'
      default:
        return 'border-l-blue-500 bg-blue-50'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-6 border-b border-gray-200">
          <div className="w-48 h-6 bg-gray-200 rounded animate-pulse"></div>
          <div className="w-64 h-4 bg-gray-200 rounded animate-pulse mt-2"></div>
        </div>
        <div className="p-6 space-y-4">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="border-l-4 border-gray-200 bg-gray-50 p-4 animate-pulse">
              <div className="flex items-center justify-between mb-2">
                <div className="w-48 h-4 bg-gray-200 rounded"></div>
                <div className="w-20 h-4 bg-gray-200 rounded"></div>
              </div>
              <div className="w-32 h-3 bg-gray-200 rounded mb-1"></div>
              <div className="w-24 h-3 bg-gray-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      {/* Header */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Upcoming Expirations</h3>
            <p className="text-sm text-gray-600 mt-1">
              Contracts requiring attention in the next 90 days
            </p>
          </div>
          
          {/* Summary Stats */}
          <div className="flex items-center gap-4 text-sm">
            <div className="text-center">
              <div className="text-red-600 font-bold text-lg">{groupedData.critical.length}</div>
              <div className="text-gray-600">Critical</div>
            </div>
            <div className="text-center">
              <div className="text-yellow-600 font-bold text-lg">{groupedData.warning.length}</div>
              <div className="text-gray-600">Warning</div>
            </div>
            <div className="text-center">
              <div className="text-green-600 font-bold text-lg">{groupedData.evergreen.length}</div>
              <div className="text-gray-600">Evergreen</div>
            </div>
          </div>
        </div>
      </div>

      {/* Expirations List */}
      <div className="p-6">
        {data.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Upcoming Expirations</h3>
            <p className="text-gray-600">All contracts are current with no upcoming expirations.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {data.map((contract) => (
              <div
                key={contract.contractId}
                className={`
                  border-l-4 p-4 rounded-md cursor-pointer transition-all duration-200
                  hover:shadow-md ${getStatusColor(contract.status, contract.isEvergreen)}
                `}
                onClick={() => onContractClick?.(contract.contractId)}
                role="button"
                tabIndex={0}
                aria-label={`Contract ${contract.contractName} expires in ${contract.daysUntilExpiration} days`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onContractClick?.(contract.contractId)
                  }
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(contract.status, contract.isEvergreen)}
                    <h4 className="font-medium text-gray-900">{contract.contractName}</h4>
                    {contract.isEvergreen && (
                      <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full font-medium">
                        Evergreen
                      </span>
                    )}
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Hospital:</span>
                    <div className="font-medium text-gray-900">{contract.hospitalName}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Payor:</span>
                    <div className="font-medium text-gray-900">{contract.payorName}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Expires:</span>
                    <div className="font-medium text-gray-900">{formatDate(contract.expirationDate)}</div>
                  </div>
                  <div>
                    <span className="text-gray-600">Days Left:</span>
                    <div className={`font-medium ${
                      contract.daysUntilExpiration <= 30 ? 'text-red-600' :
                      contract.daysUntilExpiration <= 60 ? 'text-yellow-600' :
                      'text-green-600'
                    }`}>
                      {contract.daysUntilExpiration} days
                    </div>
                  </div>
                </div>
                
                {!contract.hasRenewalAction && !contract.isEvergreen && (
                  <div className="mt-3 flex items-center gap-2 text-sm">
                    <AlertTriangle className="w-4 h-4 text-orange-500" />
                    <span className="text-orange-700">No renewal action initiated</span>
                  </div>
                )}
                
                {contract.isEvergreen && (
                  <div className="mt-3 text-sm text-gray-600">
                    <strong>Next Review:</strong> Schedule periodic review for evergreen contract
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      
      {/* Action Footer */}
      {data.length > 0 && (
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 rounded-b-lg">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">
              Showing {data.length} upcoming expirations
            </span>
            <button
              onClick={() => {/* Navigate to full expirations list */}}
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              View All Expirations →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default UpcomingExpirations
