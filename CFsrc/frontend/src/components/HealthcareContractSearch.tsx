/**
 * Healthcare Contract Search Component
 * 
 * A comprehensive search interface for healthcare contracts featuring:
 * - Real-time search with debouncing
 * - Advanced filtering with multi-select dropdowns
 * - Date range selection
 * - Responsive grid layout
 * - Accessible keyboard navigation
 * - Minimal clicks UX with auto-search
 */

import React, { useState, useCallback } from 'react';
import { 
  MagnifyingGlassIcon, 
  XMarkIcon,
  AdjustmentsHorizontalIcon,
  DocumentTextIcon,
  EyeIcon,
  ArrowDownTrayIcon,
  ChevronRightIcon,
  CalendarDaysIcon,
  BuildingOfficeIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline';

import { useHealthcareContractSearch } from '../hooks/useHealthcareContractSearch';
import { 
  useEnhancedPayors, 
  useHospitals, 
  useContractStatusOptions, 
  useDocumentTypeOptions 
} from '../hooks/useReferenceData';

import { MultiSelectDropdown } from './ui/MultiSelectDropdown';
import { DateRangePicker } from './ui/DateRangePicker';
import { StatusBadge } from './ui/StatusBadge';
import { DocumentTypeIcon } from './ui/DocumentTypeIcon';

import { 
  HealthcareContract, 
  ContractStatus,
  DocumentType 
} from '../types/healthcare-contract';

interface HealthcareContractSearchProps {
  onContractSelect?: (contract: HealthcareContract) => void;
  onContractView?: (contract: HealthcareContract) => void;
  onContractDownload?: (contract: HealthcareContract) => void;
  className?: string;
}

export const HealthcareContractSearch: React.FC<HealthcareContractSearchProps> = ({
  onContractSelect,
  onContractView,
  onContractDownload,
  className = ''
}) => {
  // Search and filter state
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [selectedSortField, setSelectedSortField] = useState('updated_at');
  const [selectedSortDirection, setSelectedSortDirection] = useState<'asc' | 'desc'>('desc');

  // Hooks for data fetching and search
  const {
    contracts,
    totalCount,
    currentPage,
    totalPages,
    loading,
    error,
    updateFilters,
    clearFilters,
    setSearchQuery,
    setSortOption,
    setPage,
    currentFilters,
    searchQuery
  } = useHealthcareContractSearch();

  const { payorOptions, loading: payorsLoading } = useEnhancedPayors();
  const { hospitalOptions, loading: hospitalsLoading } = useHospitals();
  const statusOptions = useContractStatusOptions();
  const documentTypeOptions = useDocumentTypeOptions();

  /**
   * Handle search query changes with immediate effect
   */
  const handleSearchChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const query = event.target.value;
    setSearchQuery(query);
  }, [setSearchQuery]);

  /**
   * Handle filter updates for different filter types
   */
  const handleStatusChange = useCallback((values: string[]) => {
    updateFilters({ status: values as ContractStatus[] });
  }, [updateFilters]);

  const handleDocumentTypeChange = useCallback((values: string[]) => {
    updateFilters({ document_type: values as DocumentType[] });
  }, [updateFilters]);

  const handlePayorChange = useCallback((values: string[]) => {
    updateFilters({ payor_ids: values });
  }, [updateFilters]);

  const handleHospitalChange = useCallback((values: string[]) => {
    updateFilters({ hospital_names: values });
  }, [updateFilters]);

  /**
   * Handle date range changes
   */
  const handleEffectiveDateChange = useCallback((startDate: string, endDate: string) => {
    updateFilters({
      effective_date_from: startDate || undefined,
      effective_date_to: endDate || undefined
    });
  }, [updateFilters]);

  const handleExpirationDateChange = useCallback((startDate: string, endDate: string) => {
    updateFilters({
      expiration_date_from: startDate || undefined,
      expiration_date_to: endDate || undefined
    });
  }, [updateFilters]);

  /**
   * Handle sorting changes
   */
  const handleSortChange = useCallback((field: string, direction: 'asc' | 'desc') => {
    setSelectedSortField(field);
    setSelectedSortDirection(direction);
    setSortOption({
      field: field as keyof HealthcareContract,
      direction,
      label: `${field} (${direction})`
    });
  }, [setSortOption]);

  /**
   * Clear all filters and reset search
   */
  const handleClearAll = useCallback(() => {
    clearFilters();
    setShowAdvancedFilters(false);
  }, [clearFilters]);

  /**
   * Format date for display
   */
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  /**
   * Get contract expiration status
   */
  const getExpirationStatus = (contract: HealthcareContract) => {
    if (contract.is_evergreen) {
      return { type: 'evergreen', text: 'Evergreen', className: 'text-green-600 bg-green-50' };
    }
    
    if (contract.days_until_expiration <= 0) {
      return { type: 'expired', text: 'Expired', className: 'text-red-600 bg-red-50' };
    }
    
    if (contract.days_until_expiration <= 30) {
      return { type: 'expiring', text: `${contract.days_until_expiration} days`, className: 'text-orange-600 bg-orange-50' };
    }
    
    return { type: 'active', text: formatDate(contract.expiration_date!), className: 'text-gray-600 bg-gray-50' };
  };

  return (
    <div className={`bg-white ${className}`}>
      {/* Search Header */}
      <div className="border-b border-gray-200 bg-gray-50 px-6 py-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Healthcare Contracts</h2>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">
              {totalCount} contract{totalCount !== 1 ? 's' : ''} found
            </span>
          </div>
        </div>
      </div>

      {/* Search and Filter Controls */}
      <div className="p-6 border-b border-gray-200">
        {/* Main Search Input */}
        <div className="relative mb-4">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <MagnifyingGlassIcon className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search contracts by name, payor, hospital, tags..."
            className="block w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg 
                     focus:ring-2 focus:ring-primary-500 focus:border-primary-500
                     text-sm placeholder-gray-500"
            aria-label="Search healthcare contracts"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 
                       hover:text-gray-600"
              aria-label="Clear search"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Quick Filters Row */}
        <div className="flex flex-wrap items-center gap-3 mb-4">
          {/* Status Filter */}
          <MultiSelectDropdown
            options={statusOptions}
            selectedValues={currentFilters.status || []}
            onChange={handleStatusChange}
            placeholder="All Statuses"
            label="Status"
            className="min-w-[200px]"
            maxDisplayItems={2}
          />

          {/* Document Type Filter */}
          <MultiSelectDropdown
            options={documentTypeOptions}
            selectedValues={currentFilters.document_type || []}
            onChange={handleDocumentTypeChange}
            placeholder="All Document Types"
            label="Document Type"
            className="min-w-[200px]"
            maxDisplayItems={2}
          />

          {/* Advanced Filters Toggle */}
          <button
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className={`inline-flex items-center px-3 py-2 border rounded-md text-sm font-medium
                      transition-colors ${showAdvancedFilters 
                        ? 'border-primary-300 bg-primary-50 text-primary-700' 
                        : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}
          >
            <AdjustmentsHorizontalIcon className="h-4 w-4 mr-2" />
            Advanced Filters
          </button>

          {/* Clear All Button */}
          {(Object.keys(currentFilters).length > 0 || searchQuery) && (
            <button
              onClick={handleClearAll}
              className="inline-flex items-center px-3 py-2 text-sm text-gray-500 
                       hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            >
              <XMarkIcon className="h-4 w-4 mr-1" />
              Clear All
            </button>
          )}
        </div>

        {/* Advanced Filters Panel */}
        {showAdvancedFilters && (
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Payor Filter */}
              <MultiSelectDropdown
                options={payorOptions}
                selectedValues={currentFilters.payor_ids || []}
                onChange={handlePayorChange}
                placeholder="All Payors"
                label="Payor"
                disabled={payorsLoading}
                searchable={true}
              />

              {/* Hospital Filter */}
              <MultiSelectDropdown
                options={hospitalOptions}
                selectedValues={currentFilters.hospital_names || []}
                onChange={handleHospitalChange}
                placeholder="All Hospitals"
                label="Hospital"
                disabled={hospitalsLoading}
                searchable={true}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Effective Date Range */}
              <DateRangePicker
                startDate={currentFilters.effective_date_from || ''}
                endDate={currentFilters.effective_date_to || ''}
                onStartDateChange={(date: string) => handleEffectiveDateChange(date, currentFilters.effective_date_to || '')}
                onEndDateChange={(date: string) => handleEffectiveDateChange(currentFilters.effective_date_from || '', date)}
                onClear={() => handleEffectiveDateChange('', '')}
                label="Effective Date Range"
                startLabel="Effective From"
                endLabel="Effective To"
              />

              {/* Expiration Date Range */}
              <DateRangePicker
                startDate={currentFilters.expiration_date_from || ''}
                endDate={currentFilters.expiration_date_to || ''}
                onStartDateChange={(date: string) => handleExpirationDateChange(date, currentFilters.expiration_date_to || '')}
                onEndDateChange={(date: string) => handleExpirationDateChange(currentFilters.expiration_date_from || '', date)}
                onClear={() => handleExpirationDateChange('', '')}
                label="Expiration Date Range"
                startLabel="Expires From"
                endLabel="Expires To"
              />
            </div>
          </div>
        )}

        {/* Sort Options */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Sort by:</label>
            <select
              value={`${selectedSortField}-${selectedSortDirection}`}
              onChange={(e) => {
                const [field, direction] = e.target.value.split('-');
                handleSortChange(field, direction as 'asc' | 'desc');
              }}
              className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:ring-1 
                       focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="updated_at-desc">Last Modified (Newest)</option>
              <option value="updated_at-asc">Last Modified (Oldest)</option>
              <option value="name-asc">Contract Name (A-Z)</option>
              <option value="name-desc">Contract Name (Z-A)</option>
              <option value="effective_date-desc">Effective Date (Newest)</option>
              <option value="effective_date-asc">Effective Date (Oldest)</option>
              <option value="expiration_date-asc">Expiration Date (Soonest)</option>
              <option value="expiration_date-desc">Expiration Date (Latest)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Section */}
      <div className="p-6">
        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            <span className="ml-3 text-gray-600">Searching contracts...</span>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <XMarkIcon className="h-5 w-5 text-red-400" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Search Error</h3>
                <p className="mt-1 text-sm text-red-700">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* No Results State */}
        {!loading && !error && contracts.length === 0 && (
          <div className="text-center py-12">
            <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No contracts found</h3>
            <p className="mt-1 text-sm text-gray-500">
              Try adjusting your search terms or filters to find what you're looking for.
            </p>
          </div>
        )}

        {/* Results Grid */}
        {!loading && !error && contracts.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {contracts.map((contract: HealthcareContract) => {
                const expirationInfo = getExpirationStatus(contract);
                const documentTypes = [...new Set(contract.files.map((f: any) => f.file_type))];
                
                return (
                  <div
                    key={contract.id}
                    className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md 
                             transition-shadow duration-200 cursor-pointer"
                    onClick={() => onContractSelect?.(contract)}
                  >
                    {/* Card Header */}
                    <div className="p-4 border-b border-gray-100">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-medium text-gray-900 truncate">
                            {contract.name}
                          </h3>
                          {contract.description && (
                            <p className="mt-1 text-xs text-gray-500 line-clamp-2">
                              {contract.description}
                            </p>
                          )}
                        </div>
                        <StatusBadge status={contract.status} size="sm" />
                      </div>

                      {/* Document Types */}
                      {documentTypes.length > 0 && (
                        <div className="flex items-center gap-1 mt-2">
                          {documentTypes.slice(0, 3).map((type) => (
                            <DocumentTypeIcon key={type} type={type} size="sm" />
                          ))}
                          {documentTypes.length > 3 && (
                            <span className="text-xs text-gray-500 ml-1">
                              +{documentTypes.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Card Body */}
                    <div className="p-4 space-y-3">
                      {/* Payor */}
                      <div className="flex items-center text-sm">
                        <UserGroupIcon className="h-4 w-4 text-gray-400 mr-2 flex-shrink-0" />
                        <span className="text-gray-600 truncate">
                          {contract.payor_name || 'Unknown Payor'}
                        </span>
                      </div>

                      {/* Hospitals */}
                      {contract.hospitals.length > 0 && (
                        <div className="flex items-center text-sm">
                          <BuildingOfficeIcon className="h-4 w-4 text-gray-400 mr-2 flex-shrink-0" />
                          <span className="text-gray-600 truncate">
                            {contract.hospitals.slice(0, 2).join(', ')}
                            {contract.hospitals.length > 2 && ` +${contract.hospitals.length - 2}`}
                          </span>
                        </div>
                      )}

                      {/* Dates */}
                      <div className="flex items-center text-sm">
                        <CalendarDaysIcon className="h-4 w-4 text-gray-400 mr-2 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-gray-600">
                            Effective: {formatDate(contract.effective_date)}
                          </div>
                          <div className={`text-xs px-2 py-1 rounded-full inline-block mt-1 ${expirationInfo.className}`}>
                            {expirationInfo.text}
                          </div>
                        </div>
                      </div>

                      {/* Tags */}
                      {contract.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {contract.tags.slice(0, 3).map((tag: string) => (
                            <span
                              key={tag}
                              className="inline-block px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded"
                            >
                              {tag}
                            </span>
                          ))}
                          {contract.tags.length > 3 && (
                            <span className="inline-block px-2 py-1 text-xs bg-gray-100 text-gray-500 rounded">
                              +{contract.tags.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Card Actions */}
                    <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onContractView?.(contract);
                          }}
                          className="inline-flex items-center px-2 py-1 text-xs text-primary-600 
                                   hover:text-primary-700 hover:bg-primary-50 rounded transition-colors"
                          aria-label={`View ${contract.name}`}
                        >
                          <EyeIcon className="h-3 w-3 mr-1" />
                          View
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onContractDownload?.(contract);
                          }}
                          className="inline-flex items-center px-2 py-1 text-xs text-gray-600 
                                   hover:text-gray-700 hover:bg-gray-100 rounded transition-colors"
                          aria-label={`Download ${contract.name}`}
                        >
                          <ArrowDownTrayIcon className="h-3 w-3 mr-1" />
                          Download
                        </button>
                      </div>
                      <ChevronRightIcon className="h-4 w-4 text-gray-400" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing page {currentPage} of {totalPages} ({totalCount} total contracts)
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(currentPage - 1)}
                    disabled={currentPage <= 1}
                    className="px-3 py-2 text-sm border border-gray-300 rounded-md 
                             hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  
                  {/* Page Numbers */}
                  {[...Array(Math.min(5, totalPages))].map((_, idx) => {
                    const pageNum = Math.max(1, currentPage - 2) + idx;
                    if (pageNum > totalPages) return null;
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`px-3 py-2 text-sm border rounded-md ${
                          pageNum === currentPage
                            ? 'bg-primary-600 text-white border-primary-600'
                            : 'border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  
                  <button
                    onClick={() => setPage(currentPage + 1)}
                    disabled={currentPage >= totalPages}
                    className="px-3 py-2 text-sm border border-gray-300 rounded-md 
                             hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
