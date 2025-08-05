/**
 * Contract Status Badge Component
 * 
 * Displays contract status with appropriate colors and styling.
 * Provides visual differentiation for different contract states
 * with accessibility considerations.
 */

import React from 'react';
import { ContractStatus } from '../../types/healthcare-contract';

interface StatusBadgeProps {
  status: ContractStatus;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'md',
  className = ''
}) => {
  /**
   * Get styling based on contract status
   */
  const getStatusStyling = (status: ContractStatus) => {
    switch (status) {
      case ContractStatus.ACTIVE:
        return {
          bgColor: 'bg-green-100',
          textColor: 'text-green-800',
          borderColor: 'border-green-200',
          label: 'Active'
        };
      case ContractStatus.DRAFT:
        return {
          bgColor: 'bg-gray-100',
          textColor: 'text-gray-800',
          borderColor: 'border-gray-200',
          label: 'Draft'
        };
      case ContractStatus.PENDING_REVIEW:
        return {
          bgColor: 'bg-yellow-100',
          textColor: 'text-yellow-800',
          borderColor: 'border-yellow-200',
          label: 'Pending Review'
        };
      case ContractStatus.UNDER_NEGOTIATION:
        return {
          bgColor: 'bg-blue-100',
          textColor: 'text-blue-800',
          borderColor: 'border-blue-200',
          label: 'Under Negotiation'
        };
      case ContractStatus.PENDING_SIGNATURE:
        return {
          bgColor: 'bg-purple-100',
          textColor: 'text-purple-800',
          borderColor: 'border-purple-200',
          label: 'Pending Signature'
        };
      case ContractStatus.EXPIRED:
        return {
          bgColor: 'bg-orange-100',
          textColor: 'text-orange-800',
          borderColor: 'border-orange-200',
          label: 'Expired'
        };
      case ContractStatus.TERMINATED:
        return {
          bgColor: 'bg-red-100',
          textColor: 'text-red-800',
          borderColor: 'border-red-200',
          label: 'Terminated'
        };
      case ContractStatus.SUSPENDED:
        return {
          bgColor: 'bg-red-100',
          textColor: 'text-red-800',
          borderColor: 'border-red-200',
          label: 'Suspended'
        };
      default:
        return {
          bgColor: 'bg-gray-100',
          textColor: 'text-gray-800',
          borderColor: 'border-gray-200',
          label: status
        };
    }
  };

  /**
   * Get size-specific styling
   */
  const getSizeStyling = (size: 'sm' | 'md' | 'lg') => {
    switch (size) {
      case 'sm':
        return 'px-2 py-1 text-xs';
      case 'lg':
        return 'px-4 py-2 text-base';
      default:
        return 'px-3 py-1 text-sm';
    }
  };

  const { bgColor, textColor, borderColor, label } = getStatusStyling(status);
  const sizeClass = getSizeStyling(size);

  return (
    <span
      className={`
        inline-flex items-center rounded-full border font-medium
        ${bgColor} ${textColor} ${borderColor} ${sizeClass} ${className}
      `}
      aria-label={`Contract status: ${label}`}
    >
      {label}
    </span>
  );
};
