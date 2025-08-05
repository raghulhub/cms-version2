/**
 * Document Type Icon Component
 * 
 * Displays appropriate icons for different document types with tooltips.
 * Provides visual context for contract file types and categorization.
 */

import React from 'react';
import { 
  DocumentTextIcon, 
  PencilSquareIcon, 
  ArrowPathRoundedSquareIcon,
  PaperClipIcon 
} from '@heroicons/react/24/outline';
import { DocumentType } from '../../types/healthcare-contract';

interface DocumentTypeIconProps {
  type: DocumentType;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export const DocumentTypeIcon: React.FC<DocumentTypeIconProps> = ({
  type,
  size = 'md',
  showLabel = false,
  className = ''
}) => {
  /**
   * Get icon and styling based on document type
   */
  const getDocumentTypeInfo = (type: DocumentType) => {
    switch (type) {
      case DocumentType.BASE_AGREEMENT:
        return {
          icon: DocumentTextIcon,
          label: 'Base Agreement',
          color: 'text-blue-600',
          bgColor: 'bg-blue-50',
          description: 'Primary contract document'
        };
      case DocumentType.AMENDMENT:
        return {
          icon: PencilSquareIcon,
          label: 'Amendment',
          color: 'text-green-600',
          bgColor: 'bg-green-50',
          description: 'Contract modification'
        };
      case DocumentType.RENEGOTIATION:
        return {
          icon: ArrowPathRoundedSquareIcon,
          label: 'Renegotiation',
          color: 'text-purple-600',
          bgColor: 'bg-purple-50',
          description: 'Contract renegotiation'
        };
      case DocumentType.SUPPORT_DOCUMENT:
        return {
          icon: PaperClipIcon,
          label: 'Support Document',
          color: 'text-gray-600',
          bgColor: 'bg-gray-50',
          description: 'Supporting documentation'
        };
      default:
        return {
          icon: DocumentTextIcon,
          label: 'Document',
          color: 'text-gray-600',
          bgColor: 'bg-gray-50',
          description: 'Contract document'
        };
    }
  };

  /**
   * Get size-specific styling
   */
  const getSizeClass = (size: 'sm' | 'md' | 'lg') => {
    switch (size) {
      case 'sm':
        return 'h-4 w-4';
      case 'lg':
        return 'h-8 w-8';
      default:
        return 'h-5 w-5';
    }
  };

  const { icon: Icon, label, color, bgColor, description } = getDocumentTypeInfo(type);
  const sizeClass = getSizeClass(size);

  if (showLabel) {
    return (
      <div 
        className={`inline-flex items-center gap-2 ${className}`}
        title={description}
      >
        <div className={`p-1 rounded ${bgColor}`}>
          <Icon className={`${sizeClass} ${color}`} />
        </div>
        <span className="text-sm font-medium text-gray-700">{label}</span>
      </div>
    );
  }

  return (
    <div 
      className={`inline-flex items-center justify-center p-1 rounded ${bgColor} ${className}`}
      title={`${label}: ${description}`}
    >
      <Icon className={`${sizeClass} ${color}`} />
    </div>
  );
};
