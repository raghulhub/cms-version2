/**
 * Healthcare Contract Search Demo Page
 * 
 * Demonstrates the comprehensive healthcare contract search component
 * with proper integration and event handling.
 */

import React from 'react';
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
      {/* Page Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Healthcare Contract Management
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Search and manage healthcare contracts with advanced filtering and real-time results
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button className="inline-flex items-center px-4 py-2 border border-transparent 
                               text-sm font-medium rounded-md text-white bg-primary-600 
                               hover:bg-primary-700 focus:outline-none focus:ring-2 
                               focus:ring-offset-2 focus:ring-primary-500">
                New Contract
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow">
          <HealthcareContractSearch
            onContractSelect={handleContractSelect}
            onContractView={handleContractView}
            onContractDownload={handleContractDownload}
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-sm text-gray-500">
            Healthcare Contract Management System - Built with React, TypeScript, and Tailwind CSS
          </div>
        </div>
      </footer>
    </div>
  );
};
