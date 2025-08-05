import React from 'react'
import { 
  FileText, 
  CheckCircle, 
  Clock, 
  FileEdit, 
  TrendingUp, 
  AlertTriangle 
} from 'lucide-react'
import { CoreMetrics } from '../../types/analytics'

interface CoreMetricsTilesProps {
  metrics: CoreMetrics
  loading?: boolean
}

const CoreMetricsTiles: React.FC<CoreMetricsTilesProps> = ({ metrics, loading = false }) => {
  const tiles = [
    {
      title: 'Total Contracts',
      value: metrics.totalContracts,
      icon: FileText,
      color: 'blue',
      description: 'All contracts in system'
    },
    {
      title: 'Active Contracts',
      value: metrics.activeContracts,
      icon: CheckCircle,
      color: 'green',
      description: 'Currently active contracts'
    },
    {
      title: 'Pending Renewals',
      value: metrics.pendingRenewals,
      icon: Clock,
      color: 'yellow',
      description: 'Contracts awaiting renewal'
    },
    {
      title: 'With Amendments',
      value: `${metrics.percentageWithAmendments}%`,
      icon: FileEdit,
      color: 'purple',
      description: `${metrics.contractsWithAmendments} contracts have amendments`
    },
    {
      title: 'Avg. Cycle Time',
      value: `${metrics.averageCycleTimeDays} days`,
      icon: TrendingUp,
      color: 'indigo',
      description: 'Average draft to active time'
    },
    {
      title: 'Critical Alerts',
      value: metrics.criticalAlerts,
      icon: AlertTriangle,
      color: 'red',
      description: 'Require immediate attention'
    }
  ]

  const colorClasses = {
    blue: {
      bg: 'bg-blue-50',
      icon: 'text-blue-600',
      border: 'border-blue-200'
    },
    green: {
      bg: 'bg-green-50',
      icon: 'text-green-600',
      border: 'border-green-200'
    },
    yellow: {
      bg: 'bg-yellow-50',
      icon: 'text-yellow-600',
      border: 'border-yellow-200'
    },
    purple: {
      bg: 'bg-purple-50',
      icon: 'text-purple-600',
      border: 'border-purple-200'
    },
    indigo: {
      bg: 'bg-indigo-50',
      icon: 'text-indigo-600',
      border: 'border-indigo-200'
    },
    red: {
      bg: 'bg-red-50',
      icon: 'text-red-600',
      border: 'border-red-200'
    }
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="bg-white rounded-lg shadow-sm border p-6 animate-pulse">
            <div className="flex items-center justify-between mb-4">
              <div className="w-8 h-8 bg-gray-200 rounded"></div>
              <div className="w-4 h-4 bg-gray-200 rounded"></div>
            </div>
            <div className="space-y-2">
              <div className="w-16 h-8 bg-gray-200 rounded"></div>
              <div className="w-24 h-4 bg-gray-200 rounded"></div>
              <div className="w-32 h-3 bg-gray-200 rounded"></div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
      {tiles.map((tile, index) => {
        const colors = colorClasses[tile.color as keyof typeof colorClasses]
        const Icon = tile.icon
        
        return (
          <div
            key={index}
            className={`
              bg-white rounded-lg shadow-sm border-2 p-6 
              hover:shadow-md transition-all duration-200 cursor-pointer
              ${colors.border} hover:${colors.bg}
            `}
            role="button"
            tabIndex={0}
            aria-label={`${tile.title}: ${tile.value}. ${tile.description}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                // Handle click/drill-down action
                console.log(`Clicked on ${tile.title}`)
              }
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`
                p-3 rounded-lg transition-colors duration-200
                ${colors.bg}
              `}>
                <Icon className={`w-6 h-6 ${colors.icon}`} />
              </div>
              
              {/* Trend indicator - could be dynamic based on data */}
              <div className="text-xs text-gray-400">
                {tile.color === 'red' ? '↗' : '↗'}
              </div>
            </div>
            
            <div className="space-y-1">
              <p className="text-2xl font-bold text-gray-900">
                {tile.value}
              </p>
              <p className="text-sm font-medium text-gray-700">
                {tile.title}
              </p>
              <p className="text-xs text-gray-500">
                {tile.description}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default CoreMetricsTiles
