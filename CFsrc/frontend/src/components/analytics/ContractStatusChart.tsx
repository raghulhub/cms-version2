import React, { useState } from 'react'
import { ContractStatusData } from '../../types/analytics'
import { Filter, BarChart3, PieChart } from 'lucide-react'

interface ContractStatusChartProps {
  data: ContractStatusData[]
  loading?: boolean
  onStatusClick?: (status: string) => void
  viewType?: 'pie' | 'bar'
  onViewTypeChange?: (type: 'pie' | 'bar') => void
}

const ContractStatusChart: React.FC<ContractStatusChartProps> = ({
  data,
  loading = false,
  onStatusClick,
  viewType = 'pie',
  onViewTypeChange
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

  // Calculate total for percentages
  const total = data.reduce((sum, item) => sum + item.count, 0)

  // Create pie chart segments
  const createPieSegments = () => {
    let currentAngle = 0
    return data.map((item, index) => {
      const percentage = (item.count / total) * 100
      const angle = (percentage / 100) * 360
      const startAngle = currentAngle
      const endAngle = currentAngle + angle
      currentAngle = endAngle

      // Calculate path for SVG arc
      const centerX = 120
      const centerY = 120
      const radius = 80
      
      const startAngleRad = (startAngle * Math.PI) / 180
      const endAngleRad = (endAngle * Math.PI) / 180
      
      const x1 = centerX + radius * Math.cos(startAngleRad)
      const y1 = centerY + radius * Math.sin(startAngleRad)
      const x2 = centerX + radius * Math.cos(endAngleRad)
      const y2 = centerY + radius * Math.sin(endAngleRad)
      
      const largeArcFlag = angle > 180 ? 1 : 0
      
      const pathData = [
        `M ${centerX} ${centerY}`,
        `L ${x1} ${y1}`,
        `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
        'Z'
      ].join(' ')

      return {
        ...item,
        index,
        pathData,
        percentage,
        angle,
        startAngle,
        endAngle
      }
    })
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="w-48 h-6 bg-gray-200 rounded animate-pulse"></div>
          <div className="w-20 h-8 bg-gray-200 rounded animate-pulse"></div>
        </div>
        <div className="h-80 bg-gray-100 rounded-lg animate-pulse flex items-center justify-center">
          <div className="w-48 h-48 bg-gray-200 rounded-full"></div>
        </div>
      </div>
    )
  }

  const pieSegments = createPieSegments()

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-gray-200">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Contract Status Overview</h3>
          <p className="text-sm text-gray-600 mt-1">
            Distribution of contracts by current status
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          {/* View Type Toggle */}
          <div className="flex items-center bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => onViewTypeChange?.('pie')}
              className={`flex items-center gap-1 px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                viewType === 'pie' 
                  ? 'bg-white text-gray-900 shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
              aria-label="Pie chart view"
            >
              <PieChart className="w-4 h-4" />
              Pie
            </button>
            <button
              onClick={() => onViewTypeChange?.('bar')}
              className={`flex items-center gap-1 px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                viewType === 'bar' 
                  ? 'bg-white text-gray-900 shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
              }`}
              aria-label="Bar chart view"
            >
              <BarChart3 className="w-4 h-4" />
              Bar
            </button>
          </div>
          
          {/* Filter indicator */}
          {onStatusClick && (
            <button
              className="p-2 text-gray-400 hover:text-gray-600 rounded-md hover:bg-gray-100 transition-colors"
              aria-label="Filter options"
            >
              <Filter className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Chart Container */}
      <div className="p-6">
        {viewType === 'pie' ? (
          /* Pie Chart */
          <div className="flex items-center justify-center mb-6">
            <div className="relative">
              <svg width="240" height="240" className="transform -rotate-90">
                {pieSegments.map((segment, index) => (
                  <path
                    key={segment.status}
                    d={segment.pathData}
                    fill={segment.color}
                    stroke="white"
                    strokeWidth="2"
                    className={`cursor-pointer transition-all duration-200 ${
                      hoveredIndex === index ? 'opacity-90 stroke-4' : 'opacity-100'
                    }`}
                    onMouseEnter={() => setHoveredIndex(index)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onClick={() => onStatusClick?.(segment.status)}
                    role="button"
                    tabIndex={0}
                    aria-label={`${segment.status}: ${segment.count} contracts (${segment.percentage.toFixed(1)}%)`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        onStatusClick?.(segment.status)
                      }
                    }}
                  />
                ))}
              </svg>
              
              {/* Center label */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">{total}</div>
                  <div className="text-sm text-gray-600">Total</div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Bar Chart */
          <div className="space-y-4">
            {data.map((item, index) => {
              const widthPercentage = (item.count / Math.max(...data.map(d => d.count))) * 100
              return (
                <div key={item.status} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">{item.status}</span>
                    <span className="text-sm text-gray-600">{item.count} ({item.percentage}%)</span>
                  </div>
                  <div className="relative">
                    <div className="w-full bg-gray-200 rounded-full h-6">
                      <div
                        className="h-6 rounded-full transition-all duration-500 cursor-pointer hover:opacity-80"
                        style={{ 
                          width: `${widthPercentage}%`, 
                          backgroundColor: item.color 
                        }}
                        onClick={() => onStatusClick?.(item.status)}
                        role="button"
                        tabIndex={0}
                        aria-label={`${item.status}: ${item.count} contracts`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            onStatusClick?.(item.status)
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
        
        {/* Legend/Summary Stats */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {data.map((item, index) => (
            <div
              key={item.status}
              className="text-center p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer"
              onClick={() => onStatusClick?.(item.status)}
              role="button"
              tabIndex={0}
              aria-label={`${item.status}: ${item.count} contracts (${item.percentage}%)`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onStatusClick?.(item.status)
                }
              }}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              <div 
                className="w-3 h-3 rounded-full mx-auto mb-2"
                style={{ backgroundColor: item.color }}
              />
              <div className="text-sm font-medium text-gray-900">{item.count}</div>
              <div className="text-xs text-gray-600">{item.status}</div>
              <div className="text-xs text-gray-500">{item.percentage}%</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default ContractStatusChart
