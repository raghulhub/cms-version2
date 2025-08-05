/**
 * Healthcare Contract Search Demo Page
 * 
 * Demonstrates the comprehensive healthcare contract search component
 * with proper integration and event handling.
 */

import React from 'react';
import Header from '../components/Header';
import { HealthcareContractSearch } from '../components/HealthcareContractSearch';
import { HealthcareContract } from '../types/healthcare-contract';

export const ContractSearchDemo: React.FC = () => {
  /**
   * Handle contract selection for detailed view
   */
  const handleContractSelect = (contract: HealthcareContract) => {
    console.log('Selected contract:', contract);
    // TODO: Navigate to contract detail page
    alert(`Selected contract: ${contract.name}`);
  };

  /**
   * Handle contract view action
   */
  const handleContractView = (contract: HealthcareContract) => {
    console.log('View contract:', contract);
    // TODO: Open contract in modal or new tab
    alert(`Viewing contract: ${contract.name}`);
  };

  /**
   * Handle contract download action
   */
  const handleContractDownload = (contract: HealthcareContract) => {
    console.log('Download contract:', contract);
    // TODO: Implement download functionality
    if (contract.files && contract.files.length > 0) {
      alert(`Downloading contract: ${contract.name} (${contract.files.length} files)`);
    } else {
      alert(`No files available for download: ${contract.name}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      {/* Page Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">
            Healthcare Contract Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Search and manage healthcare contracts with advanced filtering and real-time results
          </p>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-lg shadow">
          <HealthcareContractSearch
            onContractSelect={handleContractSelect}
            onContractView={handleContractView}
            onContractDownload={handleContractDownload}
          />
        </div>

        {/* Footer */}
        <footer className="bg-white border-t border-gray-200 mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="text-center text-sm text-gray-500">
              Healthcare Contract Management System - Built with React, TypeScript, and Tailwind CSS
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
