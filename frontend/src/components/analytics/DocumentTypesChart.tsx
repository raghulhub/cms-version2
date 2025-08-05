import React, { useState } from 'react'
import { FileText, FileEdit, RotateCcw, Archive, Info, TrendingUp } from 'lucide-react'
import { DocumentTypeData } from '../../types/analytics'

interface DocumentTypesChartProps {
  data: DocumentTypeData[]
  loading?: boolean
  onTypeClick?: (type: string) => void
}

const DocumentTypesChart: React.FC<DocumentTypesChartProps> = ({
  data,
  loading = false,
  onTypeClick
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)

  // Get icon for document type
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'Base':
        return <FileText className="w-5 h-5" />
      case 'Amendment':
        return <FileEdit className="w-5 h-5" />
      case 'Renegotiation':
        return <RotateCcw className="w-5 h-5" />
      case 'Supporting':
        return <Archive className="w-5 h-5" />
      default:
        return <FileText className="w-5 h-5" />
    }
  }

  // Get color for document type
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'Base':
        return {
          bg: 'bg-blue-500',
          hover: 'hover:bg-blue-600',
          light: 'bg-blue-50',
          text: 'text-blue-700',
          border: 'border-blue-200'
        }
      case 'Amendment':
        return {
          bg: 'bg-green-500',
          hover: 'hover:bg-green-600',
          light: 'bg-green-50',
          text: 'text-green-700',
          border: 'border-green-200'
        }
      case 'Renegotiation':
        return {
          bg: 'bg-yellow-500',
          hover: 'hover:bg-yellow-600',
          light: 'bg-yellow-50',
          text: 'text-yellow-700',
          border: 'border-yellow-200'
        }
      case 'Supporting':
        return {
          bg: 'bg-purple-500',
          hover: 'hover:bg-purple-600',
          light: 'bg-purple-50',
          text: 'text-purple-700',
          border: 'border-purple-200'
        }
      default:
        return {
          bg: 'bg-gray-500',
          hover: 'hover:bg-gray-600',
          light: 'bg-gray-50',
          text: 'text-gray-700',
          border: 'border-gray-200'
        }
    }
  }

  // Calculate totals
  const totalContracts = data.reduce((sum, item) => sum + item.count, 0)
  const maxCount = Math.max(...data.map(item => item.count))

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-6 border-b border-gray-200">
          <div className="w-48 h-6 bg-gray-200 rounded animate-pulse"></div>
          <div className="w-64 h-4 bg-gray-200 rounded animate-pulse mt-2"></div>
        </div>
        <div className="p-6 space-y-6">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-3 animate-pulse">
              <div className="flex items-center justify-between">
                <div className="w-24 h-4 bg-gray-200 rounded"></div>
                <div className="w-16 h-4 bg-gray-200 rounded"></div>
              </div>
              <div className="w-full h-6 bg-gray-200 rounded"></div>
              <div className="w-32 h-3 bg-gray-200 rounded"></div>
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
            <h3 className="text-lg font-semibold text-gray-900">Document Type Distribution</h3>
            <p className="text-sm text-gray-600 mt-1">
              Contract breakdown by document type and complexity
            </p>
          </div>
          
          {/* Total Count */}
          <div className="text-right">
            <div className="text-2xl font-bold text-gray-900">{totalContracts}</div>
            <div className="text-sm text-gray-600">Total Documents</div>
          </div>
        </div>
      </div>

      {/* Chart Content */}
      <div className="p-6">
        <div className="space-y-6">
          {data.map((item, index) => {
            const colors = getTypeColor(item.type)
            const percentage = totalContracts > 0 ? (item.count / totalContracts) * 100 : 0
            const barWidth = maxCount > 0 ? (item.count / maxCount) * 100 : 0
            const isHovered = hoveredIndex === index

            return (
              <div
                key={item.type}
                className="space-y-3 cursor-pointer group"
                onClick={() => onTypeClick?.(item.type)}
                onMouseEnter={() => setHoveredIndex(index)}
                onMouseLeave={() => setHoveredIndex(null)}
                role="button"
                tabIndex={0}
                aria-label={`${item.type}: ${item.count} documents (${percentage.toFixed(1)}%)`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onTypeClick?.(item.type)
                  }
                }}
              >
                {/* Type Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg transition-colors ${colors.light} ${colors.border} border`}>
                      <div className={colors.text}>
                        {getTypeIcon(item.type)}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900 group-hover:text-gray-700">
                        {item.type}
                      </h4>
                      <p className="text-sm text-gray-600">
                        {item.count} documents ({percentage.toFixed(1)}%)
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <div className="text-xl font-bold text-gray-900">{item.count}</div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="relative">
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className={`
                        h-4 rounded-full transition-all duration-500 group-hover:shadow-lg
                        ${colors.bg} ${colors.hover}
                        ${isHovered ? 'transform scale-y-110' : ''}
                      `}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>

                {/* Complexity Metrics */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className={`p-3 rounded-lg ${colors.light} ${colors.border} border`}>
                    <div className="flex items-center gap-2 mb-1">
                      <TrendingUp className={`w-4 h-4 ${colors.text}`} />
                      <span className={`font-medium ${colors.text}`}>Complexity</span>
                    </div>
                    <div className="text-lg font-bold text-gray-900">
                      {item.complexity.toFixed(1)}%
                    </div>
                    <div className="text-xs text-gray-600">
                      Contracts with {'>'}1 amendment
                    </div>
                  </div>
                  
                  <div className={`p-3 rounded-lg ${colors.light} ${colors.border} border`}>
                    <div className="flex items-center gap-2 mb-1">
                      <Info className={`w-4 h-4 ${colors.text}`} />
                      <span className={`font-medium ${colors.text}`}>Avg. Amendments</span>
                    </div>
                    <div className="text-lg font-bold text-gray-900">
                      {item.averageAmendments.toFixed(1)}
                    </div>
                    <div className="text-xs text-gray-600">
                      Per contract
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Summary Stats */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <h4 className="font-medium text-gray-900 mb-4">Summary Insights</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="font-medium text-blue-900">Most Common</div>
              <div className="text-blue-700">
                {data.sort((a, b) => b.count - a.count)[0]?.type || 'N/A'} documents
              </div>
            </div>
            
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="font-medium text-yellow-900">Highest Complexity</div>
              <div className="text-yellow-700">
                {data.sort((a, b) => b.complexity - a.complexity)[0]?.type || 'N/A'} ({data.sort((a, b) => b.complexity - a.complexity)[0]?.complexity.toFixed(1) || '0'}%)
              </div>
            </div>
            
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <div className="font-medium text-green-900">Avg. Amendments</div>
              <div className="text-green-700">
                {(data.reduce((sum, item) => sum + item.averageAmendments, 0) / data.length).toFixed(1)} per contract
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DocumentTypesChart
