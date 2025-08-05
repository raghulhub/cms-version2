/**
 * Reference Data Hooks
 * 
 * Provides hooks for fetching and managing reference data like hospitals
 * and payors. These hooks support caching, error handling, and provide
 * formatted data suitable for dropdown components.
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Payor, Hospital, OptionItem } from '../types/healthcare-contract';

// Base configuration for API requests
const API_BASE_URL = 'http://localhost:8001/api/v1';

/**
 * Hook for managing hospital data
 * Provides searchable hospital options for multi-select dropdowns
 */
interface UseHospitalsResult {
  hospitals: Hospital[];
  hospitalOptions: OptionItem[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  searchHospitals: (query: string) => OptionItem[];
}

export const useHospitals = (): UseHospitalsResult => {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch hospitals from the API
   * TODO: Replace with actual hospital endpoint when available
   */
  const fetchHospitals = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // For now, using mock data - replace with actual API call
      // const response = await fetch(`${API_BASE_URL}/hospitals/`);
      
      // Mock hospital data until backend endpoint is available
      const mockHospitals: Hospital[] = [
        {
          id: '1',
          name: 'General Hospital',
          system_name: 'Metro Health System',
          npi: '1234567890',
          tax_id: '12-3456789',
          address: {
            street: '123 Health St',
            city: 'Medical City',
            state: 'CA',
            zip_code: '90210',
            country: 'USA'
          },
          status: 'active'
        },
        {
          id: '2',
          name: 'University Medical Center',
          system_name: 'University Health',
          npi: '0987654321',
          tax_id: '98-7654321',
          address: {
            street: '456 University Ave',
            city: 'College Town',
            state: 'CA',
            zip_code: '90211',
            country: 'USA'
          },
          status: 'active'
        },
        {
          id: '3',
          name: 'Regional Medical Center',
          system_name: 'Regional Health Network',
          npi: '1122334455',
          tax_id: '11-2233445',
          address: {
            street: '789 Regional Blvd',
            city: 'Metro City',
            state: 'CA',
            zip_code: '90212',
            country: 'USA'
          },
          status: 'active'
        },
        {
          id: '4',
          name: 'Community Hospital',
          system_name: 'Community Care',
          npi: '5566778899',
          tax_id: '55-6677889',
          address: {
            street: '321 Community Dr',
            city: 'Hometown',
            state: 'CA',
            zip_code: '90213',
            country: 'USA'
          },
          status: 'active'
        }
      ];

      setHospitals(mockHospitals.filter(h => h.status === 'active'));
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch hospitals';
      setError(errorMessage);
      console.error('Error fetching hospitals:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Convert hospitals to option format for dropdowns
   */
  const hospitalOptions = useMemo((): OptionItem[] => {
    return hospitals.map(hospital => ({
      value: hospital.name, // Using name as value since contracts store hospital names
      label: hospital.system_name 
        ? `${hospital.name} (${hospital.system_name})`
        : hospital.name,
      disabled: hospital.status !== 'active'
    }));
  }, [hospitals]);

  /**
   * Search hospitals by name or system name
   */
  const searchHospitals = useCallback((query: string): OptionItem[] => {
    if (!query.trim()) return hospitalOptions;
    
    const searchTerm = query.toLowerCase();
    return hospitalOptions.filter(option =>
      option.label.toLowerCase().includes(searchTerm) ||
      option.value.toLowerCase().includes(searchTerm)
    );
  }, [hospitalOptions]);

  // Fetch hospitals on mount
  useEffect(() => {
    fetchHospitals();
  }, [fetchHospitals]);

  return {
    hospitals,
    hospitalOptions,
    loading,
    error,
    refetch: fetchHospitals,
    searchHospitals
  };
};

/**
 * Enhanced hook for managing payor data
 * Extends the existing usePayors with additional functionality
 */
interface UseEnhancedPayorsResult {
  payors: Payor[];
  payorOptions: OptionItem[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  searchPayors: (query: string) => OptionItem[];
}

export const useEnhancedPayors = (): UseEnhancedPayorsResult => {
  const [payors, setPayors] = useState<Payor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch payors from the API
   * Uses the existing payor endpoint
   */
  const fetchPayors = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`${API_BASE_URL}/payors/`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch payors: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.success) {
        // Transform the data to match our interface
        const transformedPayors: Payor[] = (data.payors || []).map((payor: any) => ({
          id: payor._id || payor.id,
          name: payor.name,
          code: payor.code,
          description: payor.description,
          status: payor.status,
          created_at: payor.created_at,
          updated_at: payor.updated_at
        }));
        
        setPayors(transformedPayors.filter(p => p.status === 'active'));
      } else {
        throw new Error('Failed to fetch payors from server');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch payors';
      setError(errorMessage);
      console.error('Error fetching payors:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Convert payors to option format for dropdowns
   */
  const payorOptions = useMemo((): OptionItem[] => {
    return payors.map(payor => ({
      value: payor.id,
      label: `${payor.name}${payor.code ? ` (${payor.code})` : ''}`,
      disabled: payor.status !== 'active'
    }));
  }, [payors]);

  /**
   * Search payors by name or code
   */
  const searchPayors = useCallback((query: string): OptionItem[] => {
    if (!query.trim()) return payorOptions;
    
    const searchTerm = query.toLowerCase();
    return payorOptions.filter(option =>
      option.label.toLowerCase().includes(searchTerm) ||
      option.value.toLowerCase().includes(searchTerm)
    );
  }, [payorOptions]);

  // Fetch payors on mount
  useEffect(() => {
    fetchPayors();
  }, [fetchPayors]);

  return {
    payors,
    payorOptions,
    loading,
    error,
    refetch: fetchPayors,
    searchPayors
  };
};

/**
 * Hook for contract status options
 * Provides formatted status options for dropdowns
 */
export const useContractStatusOptions = () => {
  return useMemo((): OptionItem[] => [
    { value: 'DRAFT', label: 'Draft' },
    { value: 'PENDING_REVIEW', label: 'Pending Review' },
    { value: 'UNDER_NEGOTIATION', label: 'Under Negotiation' },
    { value: 'PENDING_SIGNATURE', label: 'Pending Signature' },
    { value: 'ACTIVE', label: 'Active' },
    { value: 'EXPIRED', label: 'Expired' },
    { value: 'TERMINATED', label: 'Terminated' },
    { value: 'SUSPENDED', label: 'Suspended' }
  ], []);
};

/**
 * Hook for document type options
 * Provides formatted document type options for dropdowns
 */
export const useDocumentTypeOptions = () => {
  return useMemo((): OptionItem[] => [
    { value: 'BASE_AGREEMENT', label: 'Base Agreement' },
    { value: 'AMENDMENT', label: 'Amendment' },
    { value: 'RENEGOTIATION', label: 'Renegotiation' },
    { value: 'SUPPORT_DOCUMENT', label: 'Support Document' }
  ], []);
};
