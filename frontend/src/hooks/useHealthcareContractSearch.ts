/**
 * Healthcare Contract Search Hook
 * 
 * Provides comprehensive search, filtering, and management capabilities
 * for healthcare contracts. Features debounced search, automatic result
 * updates, and seamless integration with the FastAPI backend.
 */

import { useState, useCallback, useEffect, useMemo } from 'react';
import { 
  HealthcareContract, 
  ContractSearchFilters, 
  ContractSearchResponse,
  SortOption 
} from '../types/healthcare-contract';

// Custom debounce hook for search optimization
const useDebounce = (value: string, delay: number) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

interface UseHealthcareContractSearchResult {
  // Data state
  contracts: HealthcareContract[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  
  // UI state
  loading: boolean;
  error: string | null;
  
  // Search and filter methods
  updateFilters: (filters: Partial<ContractSearchFilters>) => void;
  clearFilters: () => void;
  setSearchQuery: (query: string) => void;
  setSortOption: (sort: SortOption) => void;
  setPage: (page: number) => void;
  
  // Current filter state
  currentFilters: ContractSearchFilters;
  searchQuery: string;
  sortOption: SortOption;
  
  // Utility methods
  refreshSearch: () => void;
  getContractById: (id: string) => HealthcareContract | undefined;
}

export const useHealthcareContractSearch = (
  initialPageSize: number = 20
): UseHealthcareContractSearchResult => {
  // Core state management
  const [contracts, setContracts] = useState<HealthcareContract[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Search and filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [currentFilters, setCurrentFilters] = useState<ContractSearchFilters>({});
  const [sortOption, setSortOption] = useState<SortOption>({
    field: 'updated_at',
    direction: 'desc',
    label: 'Last Modified'
  });

  // Debounce search query to avoid excessive API calls
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  /**
   * Core search function that communicates with the FastAPI backend
   * Handles pagination, sorting, and comprehensive filtering
   */
  const performSearch = useCallback(async (
    filters: ContractSearchFilters,
    page: number = 1,
    sort: SortOption = sortOption
  ) => {
    setLoading(true);
    setError(null);

    try {
      // Build query parameters for the API request
      const queryParams = new URLSearchParams();
      
      // Add search query if present
      if (debouncedSearchQuery.trim()) {
        queryParams.append('query', debouncedSearchQuery.trim());
      }
      
      // Add pagination parameters
      queryParams.append('page', page.toString());
      queryParams.append('page_size', initialPageSize.toString());
      
      // Add sorting parameters
      queryParams.append('sort_by', sort.field);
      queryParams.append('sort_direction', sort.direction);

      // Add filter parameters
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            if (value.length > 0) {
              value.forEach(item => queryParams.append(key, item.toString()));
            }
          } else if (typeof value === 'boolean') {
            queryParams.append(key, value.toString());
          } else if (value !== '') {
            queryParams.append(key, value.toString());
          }
        }
      });

      // Make API request to healthcare contracts endpoint
      const response = await fetch(
        `http://localhost:8001/api/v1/healthcare-contracts/search?${queryParams.toString()}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Search failed: ${response.status} ${response.statusText}`);
      }

      const data: ContractSearchResponse = await response.json();
      
      // Update state with search results
      setContracts(data.contracts);
      setTotalCount(data.total_count);
      setCurrentPage(data.page);
      setTotalPages(data.total_pages);
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to search contracts';
      setError(errorMessage);
      console.error('Contract search error:', err);
      
      // Reset data on error
      setContracts([]);
      setTotalCount(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearchQuery, initialPageSize, sortOption]);

  /**
   * Update search filters and trigger new search
   * Merges new filters with existing ones for flexible filtering
   */
  const updateFilters = useCallback((newFilters: Partial<ContractSearchFilters>) => {
    const updatedFilters = { ...currentFilters, ...newFilters };
    setCurrentFilters(updatedFilters);
    setCurrentPage(1); // Reset to first page when filters change
  }, [currentFilters]);

  /**
   * Clear all filters and reset search state
   */
  const clearFilters = useCallback(() => {
    setCurrentFilters({});
    setSearchQuery('');
    setCurrentPage(1);
  }, []);

  /**
   * Set current page and trigger search
   */
  const setPage = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  /**
   * Manually refresh the current search
   * Useful for refreshing data after updates
   */
  const refreshSearch = useCallback(() => {
    performSearch(currentFilters, currentPage, sortOption);
  }, [performSearch, currentFilters, currentPage, sortOption]);

  /**
   * Find a specific contract by ID from current results
   * Useful for quick lookups without additional API calls
   */
  const getContractById = useCallback((id: string) => {
    return contracts.find(contract => contract.id === id);
  }, [contracts]);

  // Auto-trigger search when dependencies change
  useEffect(() => {
    performSearch(currentFilters, currentPage, sortOption);
  }, [performSearch, currentFilters, currentPage, sortOption]);

  // Memoized return object to prevent unnecessary re-renders
  return useMemo(() => ({
    // Data state
    contracts,
    totalCount,
    currentPage,
    totalPages,
    
    // UI state
    loading,
    error,
    
    // Search and filter methods
    updateFilters,
    clearFilters,
    setSearchQuery,
    setSortOption,
    setPage,
    
    // Current state
    currentFilters,
    searchQuery,
    sortOption,
    
    // Utility methods
    refreshSearch,
    getContractById,
  }), [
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
    searchQuery,
    sortOption,
    refreshSearch,
    getContractById,
  ]);
};
