/**
 * Date Range Picker Component
 * 
 * A clean and accessible date range picker with separate start and end date
 * inputs. Features validation, clear buttons, and proper labeling for
 * healthcare contract date filtering.
 */

import React from 'react';
import { XMarkIcon, CalendarDaysIcon } from '@heroicons/react/24/outline';

interface DateRangePickerProps {
  startDate?: string;
  endDate?: string;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  onClear: () => void;
  label?: string;
  startLabel?: string;
  endLabel?: string;
  disabled?: boolean;
  className?: string;
  minDate?: string;
  maxDate?: string;
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  startDate = '',
  endDate = '',
  onStartDateChange,
  onEndDateChange,
  onClear,
  label = 'Date Range',
  startLabel = 'Start Date',
  endLabel = 'End Date',
  disabled = false,
  className = '',
  minDate,
  maxDate
}) => {
  /**
   * Handle start date change with validation
   */
  const handleStartDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newStartDate = event.target.value;
    onStartDateChange(newStartDate);
    
    // If end date is before new start date, clear end date
    if (endDate && newStartDate && new Date(endDate) < new Date(newStartDate)) {
      onEndDateChange('');
    }
  };

  /**
   * Handle end date change with validation
   */
  const handleEndDateChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newEndDate = event.target.value;
    onEndDateChange(newEndDate);
  };

  /**
   * Clear both dates
   */
  const handleClear = () => {
    onClear();
  };

  /**
   * Check if clear button should be shown
   */
  const showClearButton = startDate || endDate;

  /**
   * Get minimum date for end date input (should be >= start date)
   */
  const getEndDateMin = () => {
    if (startDate) return startDate;
    return minDate;
  };

  return (
    <div className={`${className}`}>
      {/* Main label */}
      {label && (
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-gray-700">
            {label}
          </label>
          {showClearButton && (
            <button
              type="button"
              onClick={handleClear}
              disabled={disabled}
              className="inline-flex items-center px-2 py-1 text-xs text-gray-500 
                       hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors
                       disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Clear date range"
            >
              <XMarkIcon className="h-3 w-3 mr-1" />
              Clear
            </button>
          )}
        </div>
      )}

      {/* Date inputs container */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Start Date Input */}
        <div className="relative">
          <label 
            htmlFor="start-date"
            className="block text-xs font-medium text-gray-600 mb-1"
          >
            {startLabel}
          </label>
          <div className="relative">
            <input
              id="start-date"
              type="date"
              value={startDate}
              onChange={handleStartDateChange}
              disabled={disabled}
              min={minDate}
              max={endDate || maxDate}
              className={`
                w-full px-3 py-2 pl-10 border border-gray-300 rounded-md shadow-sm
                focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500
                disabled:bg-gray-50 disabled:cursor-not-allowed
                ${startDate ? 'text-gray-900' : 'text-gray-500'}
              `}
              aria-label={startLabel}
            />
            <CalendarDaysIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          </div>
        </div>

        {/* End Date Input */}
        <div className="relative">
          <label 
            htmlFor="end-date"
            className="block text-xs font-medium text-gray-600 mb-1"
          >
            {endLabel}
          </label>
          <div className="relative">
            <input
              id="end-date"
              type="date"
              value={endDate}
              onChange={handleEndDateChange}
              disabled={disabled}
              min={getEndDateMin()}
              max={maxDate}
              className={`
                w-full px-3 py-2 pl-10 border border-gray-300 rounded-md shadow-sm
                focus:outline-none focus:ring-1 focus:ring-primary-500 focus:border-primary-500
                disabled:bg-gray-50 disabled:cursor-not-allowed
                ${endDate ? 'text-gray-900' : 'text-gray-500'}
              `}
              aria-label={endLabel}
            />
            <CalendarDaysIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          </div>
        </div>
      </div>

      {/* Helper text */}
      {(startDate || endDate) && (
        <div className="mt-2 text-xs text-gray-500">
          {startDate && endDate ? (
            `Selected range: ${new Date(startDate).toLocaleDateString()} - ${new Date(endDate).toLocaleDateString()}`
          ) : startDate ? (
            `From: ${new Date(startDate).toLocaleDateString()}`
          ) : (
            `Until: ${new Date(endDate).toLocaleDateString()}`
          )}
        </div>
      )}
    </div>
  );
};
