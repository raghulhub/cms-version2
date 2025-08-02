/**
 * Multi-Select Dropdown Component
 * 
 * A highly accessible and user-friendly multi-select dropdown with search
 * functionality. Features keyboard navigation, "Select All" option, and
 * clear visual feedback for selected items.
 */

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDownIcon, XMarkIcon, CheckIcon } from '@heroicons/react/24/outline';
import { OptionItem } from '../../types/healthcare-contract';

interface MultiSelectDropdownProps {
  options: OptionItem[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  label?: string;
  id?: string;
  disabled?: boolean;
  showSelectAll?: boolean;
  searchable?: boolean;
  maxDisplayItems?: number;
  className?: string;
}

export const MultiSelectDropdown: React.FC<MultiSelectDropdownProps> = ({
  options,
  selectedValues,
  onChange,
  placeholder = "Select options...",
  label,
  id,
  disabled = false,
  showSelectAll = true,
  searchable = true,
  maxDisplayItems = 3,
  className = ""
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Filter options based on search term
  const filteredOptions = searchTerm.trim()
    ? options.filter(option =>
        option.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        option.value.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : options;

  // Calculate select all state
  const availableOptions = filteredOptions.filter(opt => !opt.disabled);
  const isAllSelected = availableOptions.length > 0 && 
    availableOptions.every(opt => selectedValues.includes(opt.value));
  const isPartiallySelected = selectedValues.length > 0 && !isAllSelected;

  /**
   * Handle clicking outside the dropdown to close it
   */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
        setFocusedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /**
   * Focus search input when dropdown opens
   */
  useEffect(() => {
    if (isOpen && searchable && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen, searchable]);

  /**
   * Handle keyboard navigation
   */
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!isOpen) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    switch (event.key) {
      case 'Escape':
        setIsOpen(false);
        setFocusedIndex(-1);
        break;
      case 'ArrowDown':
        event.preventDefault();
        setFocusedIndex(prev => 
          prev < filteredOptions.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        event.preventDefault();
        setFocusedIndex(prev => 
          prev > 0 ? prev - 1 : filteredOptions.length - 1
        );
        break;
      case 'Enter':
        event.preventDefault();
        if (focusedIndex >= 0 && focusedIndex < filteredOptions.length) {
          const option = filteredOptions[focusedIndex];
          if (!option.disabled) {
            toggleOption(option.value);
          }
        }
        break;
    }
  };

  /**
   * Toggle individual option selection
   */
  const toggleOption = (value: string) => {
    const newValues = selectedValues.includes(value)
      ? selectedValues.filter(v => v !== value)
      : [...selectedValues, value];
    onChange(newValues);
  };

  /**
   * Handle select all functionality
   */
  const handleSelectAll = () => {
    if (isAllSelected) {
      // Deselect all filtered options
      const valuesToRemove = availableOptions.map(opt => opt.value);
      onChange(selectedValues.filter(val => !valuesToRemove.includes(val)));
    } else {
      // Select all filtered options
      const valuesToAdd = availableOptions
        .map(opt => opt.value)
        .filter(val => !selectedValues.includes(val));
      onChange([...selectedValues, ...valuesToAdd]);
    }
  };

  /**
   * Remove a specific selected item
   */
  const removeSelection = (value: string, event: React.MouseEvent) => {
    event.stopPropagation();
    onChange(selectedValues.filter(v => v !== value));
  };

  /**
   * Get selected option objects for chips display
   */
  const selectedOptions = selectedValues
    .map(value => options.find(opt => opt.value === value))
    .filter((opt): opt is OptionItem => opt !== undefined)
    .slice(0, maxDisplayItems);

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Label */}
      {label && (
        <label 
          htmlFor={id}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          {label}
        </label>
      )}

      {/* Main dropdown trigger */}
      <div
        id={id}
        className={`
          relative w-full bg-white border border-gray-300 rounded-md shadow-sm 
          cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary-500 
          focus:border-primary-500 transition-colors duration-200
          ${disabled ? 'bg-gray-50 cursor-not-allowed' : 'hover:border-gray-400'}
          ${isOpen ? 'ring-1 ring-primary-500 border-primary-500' : ''}
        `}
        onClick={() => !disabled && setIsOpen(!isOpen)}
        onKeyDown={handleKeyDown}
        tabIndex={disabled ? -1 : 0}
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-label={label || placeholder}
      >
        <div className="flex items-center justify-between px-3 py-2 min-h-[2.5rem]">
          {/* Selected items display */}
          <div className="flex-1 flex items-center gap-1 flex-wrap">
            {selectedValues.length === 0 ? (
              <span className="text-gray-500 truncate">{placeholder}</span>
            ) : selectedValues.length <= maxDisplayItems ? (
              selectedOptions.map((option) => (
                <span
                  key={option.value}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-primary-100 
                           text-primary-800 text-xs rounded-md"
                >
                  <span className="truncate max-w-[120px]">{option.label}</span>
                  {!disabled && (
                    <button
                      onClick={(e) => removeSelection(option.value, e)}
                      className="hover:bg-primary-200 rounded-full p-0.5"
                      aria-label={`Remove ${option.label}`}
                    >
                      <XMarkIcon className="h-3 w-3" />
                    </button>
                  )}
                </span>
              ))
            ) : (
              <span className="text-gray-700 font-medium">
                {selectedValues.length} items selected
              </span>
            )}
          </div>

          {/* Dropdown arrow */}
          <ChevronDownIcon 
            className={`h-5 w-5 text-gray-400 transition-transform duration-200 
                       ${isOpen ? 'rotate-180' : ''}`}
          />
        </div>
      </div>

      {/* Dropdown menu */}
      {isOpen && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-gray-300 
                       rounded-md shadow-lg max-h-60 overflow-hidden">
          {/* Search input */}
          {searchable && (
            <div className="p-2 border-b border-gray-200">
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search options..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md 
                         focus:outline-none focus:ring-1 focus:ring-primary-500 
                         focus:border-primary-500"
              />
            </div>
          )}

          <div className="max-h-48 overflow-y-auto">
            {/* Select All option */}
            {showSelectAll && availableOptions.length > 0 && (
              <div
                className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer 
                         border-b border-gray-100"
                onClick={handleSelectAll}
              >
                <div className="flex items-center justify-center w-4 h-4 mr-3">
                  {isAllSelected ? (
                    <CheckIcon className="h-4 w-4 text-primary-600" />
                  ) : isPartiallySelected ? (
                    <div className="w-2 h-2 bg-primary-600 rounded-sm" />
                  ) : null}
                </div>
                <span className="font-medium text-gray-700">
                  {isAllSelected ? 'Deselect All' : 'Select All'}
                </span>
              </div>
            )}

            {/* Options list */}
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option, index) => {
                const isSelected = selectedValues.includes(option.value);
                const isFocused = index === focusedIndex;
                
                return (
                  <div
                    key={option.value}
                    className={`
                      flex items-center px-3 py-2 cursor-pointer transition-colors
                      ${option.disabled 
                        ? 'text-gray-400 cursor-not-allowed' 
                        : 'text-gray-900 hover:bg-gray-50'
                      }
                      ${isFocused ? 'bg-primary-50' : ''}
                      ${isSelected ? 'bg-primary-50' : ''}
                    `}
                    onClick={() => !option.disabled && toggleOption(option.value)}
                    role="option"
                    aria-selected={isSelected}
                  >
                    <div className="flex items-center justify-center w-4 h-4 mr-3">
                      {isSelected && (
                        <CheckIcon className="h-4 w-4 text-primary-600" />
                      )}
                    </div>
                    <span className="truncate">{option.label}</span>
                  </div>
                );
              })
            ) : (
              <div className="px-3 py-2 text-gray-500 text-center">
                No options found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
