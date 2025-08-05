/**
 * Hospitals Management Hook
 * 
 * Provides CRUD operations for hospital/facility management
 * with proper API integration and state management.
 */

import { useState, useEffect, useCallback } from 'react';
import { Hospital } from '../types/healthcare-contract';

// const API_BASE_URL = 'http://localhost:8001/api';

interface UseHospitalsResult {
  hospitals: Hospital[];
  loading: boolean;
  error: string | null;
  createHospital: (hospital: Omit<Hospital, 'id'>) => Promise<Hospital>;
  updateHospital: (id: string, hospital: Partial<Hospital>) => Promise<Hospital>;
  deleteHospital: (id: string) => Promise<void>;
  refetch: () => Promise<void>;
}

export const useHospitals = (): UseHospitalsResult => {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch hospitals from API
  const fetchHospitals = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // For now, using mock data - replace with actual API call when backend is ready
      // const response = await fetch(`${API_BASE_URL}/hospitals`);
      // if (!response.ok) throw new Error('Failed to fetch hospitals');
      // const data = await response.json();
      
      // Mock data for development
      const mockHospitals: Hospital[] = [
        {
          id: '1',
          name: 'Providence Regional Medical Center',
          system_name: 'Providence Health System',
          npi: '1234567890',
          tax_id: '12-3456789',
          address: {
            street: '500 17th Avenue',
            city: 'Seattle',
            state: 'WA',
            zip_code: '98122',
            country: 'USA'
          },
          status: 'active'
        },
        {
          id: '2',
          name: 'Providence St. Mary Medical Center',
          system_name: 'Providence Health System',
          npi: '0987654321',
          tax_id: '98-7654321',
          address: {
            street: '18300 Highway 18',
            city: 'Apple Valley',
            state: 'CA',
            zip_code: '92307',
            country: 'USA'
          },
          status: 'active'
        },
        {
          id: '3',
          name: 'Providence Portland Medical Center',
          system_name: 'Providence Health System',
          npi: '1122334455',
          tax_id: '11-2233445',
          address: {
            street: '4805 NE Glisan Street',
            city: 'Portland',
            state: 'OR',
            zip_code: '97213',
            country: 'USA'
          },
          status: 'active'
        },
        {
          id: '4',
          name: 'Providence Sacred Heart Medical Center',
          system_name: 'Providence Health System',
          npi: '5566778899',
          tax_id: '55-6677889',
          address: {
            street: '101 W 8th Ave',
            city: 'Spokane',
            state: 'WA',
            zip_code: '99204',
            country: 'USA'
          },
          status: 'active'
        },
        {
          id: '5',
          name: 'Providence Milwaukie Hospital',
          system_name: 'Providence Health System',
          npi: '2233445566',
          tax_id: '22-3344556',
          address: {
            street: '10150 SE 32nd Avenue',
            city: 'Milwaukie',
            state: 'OR',
            zip_code: '97222',
            country: 'USA'
          },
          status: 'active'
        },
        {
          id: '6',
          name: 'Providence Centralia Hospital',
          system_name: 'Providence Health System',
          npi: '3344556677',
          tax_id: '33-4455667',
          address: {
            street: '914 S Scheuber Rd',
            city: 'Centralia',
            state: 'WA',
            zip_code: '98531',
            country: 'USA'
          },
          status: 'active'
        },
        {
          id: '7',
          name: 'Providence Hood River Memorial Hospital',
          system_name: 'Providence Health System',
          npi: '4455667788',
          tax_id: '44-5566778',
          address: {
            street: '810 12th Street',
            city: 'Hood River',
            state: 'OR',
            zip_code: '97031',
            country: 'USA'
          },
          status: 'active'
        },
        {
          id: '8',
          name: 'Providence Newberg Medical Center',
          system_name: 'Providence Health System',
          npi: '6677889900',
          tax_id: '66-7788990',
          address: {
            street: '1001 Providence Drive',
            city: 'Newberg',
            state: 'OR',
            zip_code: '97132',
            country: 'USA'
          },
          status: 'active'
        }
      ];
      
      setHospitals(mockHospitals);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch hospitals');
    } finally {
      setLoading(false);
    }
  }, []);

  // Create new hospital
  const createHospital = useCallback(async (hospitalData: Omit<Hospital, 'id'>): Promise<Hospital> => {
    try {
      // For now, create mock ID - replace with actual API call
      // const response = await fetch(`${API_BASE_URL}/hospitals`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(hospitalData)
      // });
      // if (!response.ok) throw new Error('Failed to create hospital');
      // const newHospital = await response.json();
      
      const newHospital: Hospital = {
        ...hospitalData,
        id: (hospitals.length + 1).toString()
      };
      
      setHospitals(prev => [...prev, newHospital]);
      return newHospital;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create hospital';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  }, [hospitals.length]);

  // Update hospital
  const updateHospital = useCallback(async (id: string, hospitalData: Partial<Hospital>): Promise<Hospital> => {
    try {
      // For now, update locally - replace with actual API call
      // const response = await fetch(`${API_BASE_URL}/hospitals/${id}`, {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(hospitalData)
      // });
      // if (!response.ok) throw new Error('Failed to update hospital');
      // const updatedHospital = await response.json();
      
      const updatedHospital = { ...hospitals.find(h => h.id === id)!, ...hospitalData };
      
      setHospitals(prev => prev.map(h => h.id === id ? updatedHospital : h));
      return updatedHospital;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update hospital';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  }, [hospitals]);

  // Delete hospital
  const deleteHospital = useCallback(async (id: string): Promise<void> => {
    try {
      // For now, delete locally - replace with actual API call
      // const response = await fetch(`${API_BASE_URL}/hospitals/${id}`, {
      //   method: 'DELETE'
      // });
      // if (!response.ok) throw new Error('Failed to delete hospital');
      
      setHospitals(prev => prev.filter(h => h.id !== id));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete hospital';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  }, []);

  // Refetch hospitals
  const refetch = useCallback(() => fetchHospitals(), [fetchHospitals]);

  useEffect(() => {
    fetchHospitals();
  }, [fetchHospitals]);

  return {
    hospitals,
    loading,
    error,
    createHospital,
    updateHospital,
    deleteHospital,
    refetch
  };
};

export default useHospitals;
