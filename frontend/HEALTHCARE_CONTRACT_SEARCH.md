# Healthcare Contract Search Component

A comprehensive, responsive, and accessible React component for searching and browsing healthcare contracts. Built with React, TypeScript, Tailwind CSS, and following modern UX principles for minimal clicks and instant feedback.

## 🎯 Features

### ✨ **Minimal Clicks UX**
- **Real-time search**: Results update automatically as you type (300ms debounce)
- **Auto-filtering**: No need to click "Search" - all filters apply instantly
- **Quick filters**: Most common filters readily accessible
- **Clear all**: One-click to reset all filters and search

### 🔍 **Advanced Search & Filtering**
- **Text search**: Search across contract names, payors, hospitals, tags, and descriptions
- **Multi-select dropdowns**: Filter by status, document types, payors, and hospitals
- **Date range pickers**: Filter by effective dates and expiration dates
- **Sorting options**: Sort by various fields with ascending/descending order
- **"Select All" functionality**: Quickly select/deselect all options in dropdowns

### 📱 **Responsive Design**
- **Mobile-first**: Optimized for all screen sizes
- **Grid layout**: Responsive contract cards that adapt to screen width
- **Touch-friendly**: Proper touch targets and mobile interactions
- **Accessible**: Full keyboard navigation and screen reader support

### 🎨 **Visual Design**
- **Status badges**: Color-coded contract status indicators
- **Document type icons**: Visual indicators for different document types
- **Expiration indicators**: Clear visual cues for contract expiration status
- **Clean layout**: Modern, uncluttered interface with proper spacing

### ⚡ **Performance**
- **Debounced search**: Prevents excessive API calls
- **Memoized components**: Optimized re-rendering
- **Pagination**: Efficient handling of large result sets
- **Async operations**: Non-blocking UI for all API calls

## 📁 Project Structure

```
src/
├── components/
│   ├── HealthcareContractSearch.tsx     # Main search component
│   └── ui/
│       ├── MultiSelectDropdown.tsx     # Reusable multi-select component
│       ├── DateRangePicker.tsx          # Date range selection component
│       ├── StatusBadge.tsx              # Contract status indicator
│       └── DocumentTypeIcon.tsx         # Document type visual indicators
├── hooks/
│   ├── useHealthcareContractSearch.ts   # Main search logic and state management
│   └── useReferenceData.ts              # Hooks for payors, hospitals, and options
├── types/
│   └── healthcare-contract.ts           # TypeScript interfaces and enums
└── pages/
    └── ContractSearchDemo.tsx           # Demo page showcasing the component
```

## 🚀 Usage

### Basic Implementation

```tsx
import { HealthcareContractSearch } from './components/HealthcareContractSearch';
import { HealthcareContract } from './types/healthcare-contract';

function MyPage() {
  const handleContractSelect = (contract: HealthcareContract) => {
    // Handle contract selection for detailed view
    console.log('Selected:', contract);
  };

  const handleContractView = (contract: HealthcareContract) => {
    // Handle view action (modal, new tab, etc.)
    console.log('View:', contract);
  };

  const handleContractDownload = (contract: HealthcareContract) => {
    // Handle download action
    console.log('Download:', contract);
  };

  return (
    <HealthcareContractSearch
      onContractSelect={handleContractSelect}
      onContractView={handleContractView}
      onContractDownload={handleContractDownload}
    />
  );
}
```

### Custom Styling

```tsx
<HealthcareContractSearch
  className="custom-search-container"
  onContractSelect={handleSelect}
  // ... other props
/>
```

## 🔧 Component API

### HealthcareContractSearch Props

| Prop | Type | Description |
|------|------|-------------|
| `onContractSelect?` | `(contract: HealthcareContract) => void` | Called when a contract card is clicked |
| `onContractView?` | `(contract: HealthcareContract) => void` | Called when the "View" button is clicked |
| `onContractDownload?` | `(contract: HealthcareContract) => void` | Called when the "Download" button is clicked |
| `className?` | `string` | Additional CSS classes for the root container |

### Key Types

```typescript
interface HealthcareContract {
  id: string;
  name: string;
  description?: string;
  payor_id: string;
  payor_name?: string;
  effective_date: string;
  expiration_date?: string;
  is_evergreen: boolean;
  contract_type: ContractType;
  status: ContractStatus;
  files: ContractFile[];
  hospitals: string[];
  tags: string[];
  // ... additional fields
}

interface ContractSearchFilters {
  query?: string;
  status?: ContractStatus[];
  contract_type?: ContractType[];
  document_type?: DocumentType[];
  payor_ids?: string[];
  hospital_names?: string[];
  effective_date_from?: string;
  effective_date_to?: string;
  expiration_date_from?: string;
  expiration_date_to?: string;
  // ... additional filters
}
```

## 🎛️ Filter Options

### Status Filter
- Draft
- Pending Review
- Under Negotiation
- Pending Signature
- Active
- Expired
- Terminated
- Suspended

### Document Type Filter
- Base Agreement
- Amendment
- Renegotiation
- Support Document

### Date Filters
- **Effective Date Range**: Filter by contract effective dates
- **Expiration Date Range**: Filter by contract expiration dates

### Advanced Filters
- **Payor**: Multi-select dropdown with search functionality
- **Hospital**: Multi-select dropdown with search functionality

## 🎨 Styling & Theming

The component uses Tailwind CSS with a predefined color scheme:

```javascript
// tailwind.config.js
theme: {
  extend: {
    colors: {
      primary: {
        50: '#eff6ff',
        100: '#dbeafe',
        // ... full color scale
        900: '#1e3a8a',
      }
    }
  }
}
```

### Status Badge Colors
- **Active**: Green (`bg-green-100`, `text-green-800`)
- **Draft**: Gray (`bg-gray-100`, `text-gray-800`)
- **Pending**: Yellow (`bg-yellow-100`, `text-yellow-800`)
- **Expired/Terminated**: Red (`bg-red-100`, `text-red-800`)
- **Under Negotiation**: Blue (`bg-blue-100`, `text-blue-800`)

## 📡 API Integration

The component expects the following API endpoints:

### Search Endpoint
```
GET /api/v1/healthcare-contracts/search
```

**Query Parameters:**
- `query`: Text search term
- `page`: Page number (default: 1)
- `page_size`: Items per page (default: 20)
- `sort_by`: Field to sort by
- `sort_direction`: 'asc' or 'desc'
- `status[]`: Array of status values
- `document_type[]`: Array of document types
- `payor_ids[]`: Array of payor IDs
- `hospital_names[]`: Array of hospital names
- `effective_date_from`: Start date (YYYY-MM-DD)
- `effective_date_to`: End date (YYYY-MM-DD)
- `expiration_date_from`: Start date (YYYY-MM-DD)
- `expiration_date_to`: End date (YYYY-MM-DD)

**Response:**
```typescript
interface ContractSearchResponse {
  contracts: HealthcareContract[];
  total_count: number;
  page: number;
  page_size: number;
  total_pages: number;
}
```

### Reference Data Endpoints
```
GET /api/v1/payors/           # Get all payors
GET /api/v1/hospitals/        # Get all hospitals (if available)
```

## ♿ Accessibility

The component follows WCAG 2.1 guidelines:

- **Keyboard Navigation**: Full keyboard support for all interactive elements
- **Screen Reader Support**: Proper ARIA labels and descriptions
- **Focus Management**: Clear focus indicators and logical tab order
- **Color Contrast**: Meets WCAG AA standards
- **Semantic HTML**: Proper heading hierarchy and landmarks

### Keyboard Shortcuts
- `Tab` / `Shift+Tab`: Navigate between elements
- `Enter` / `Space`: Activate buttons and toggle dropdowns
- `Arrow Keys`: Navigate within dropdown options
- `Escape`: Close dropdowns and modals

## 🔄 State Management

The component uses React hooks for state management:

- **useHealthcareContractSearch**: Main search logic, filters, and pagination
- **useEnhancedPayors**: Payor data fetching and management
- **useHospitals**: Hospital data fetching and management
- **useDebounce**: Search query debouncing (300ms)

## 🧪 Testing

### Component Testing
```bash
npm run test
```

### Visual Testing
The component includes comprehensive visual states:
- Loading states with spinners
- Error states with clear messaging
- Empty states with helpful guidance
- Pagination controls
- Filter states

### Accessibility Testing
- Screen reader compatibility
- Keyboard navigation testing
- Color contrast validation
- Focus management verification

## 🚀 Performance Optimizations

1. **Debounced Search**: 300ms delay prevents excessive API calls
2. **Memoized Components**: React.memo and useMemo prevent unnecessary re-renders
3. **Virtualization Ready**: Component structure supports virtual scrolling for large lists
4. **Lazy Loading**: Images and non-critical resources load on demand
5. **Efficient Filtering**: Client-side filtering for quick interactions

## 📱 Mobile Considerations

- **Touch Targets**: Minimum 44px touch targets
- **Responsive Breakpoints**: 
  - `sm`: 640px+
  - `md`: 768px+
  - `lg`: 1024px+
- **Mobile-First CSS**: All styles optimized for mobile first
- **Gesture Support**: Swipe gestures for card interactions (future enhancement)

## 🔮 Future Enhancements

1. **Export Functionality**: CSV/Excel export of filtered results
2. **Saved Searches**: Save and recall frequently used filter combinations
3. **Bulk Actions**: Select multiple contracts for bulk operations
4. **Advanced Text Search**: Full-text search within contract documents
5. **Real-time Updates**: WebSocket integration for live contract updates
6. **Contract Comparison**: Side-by-side contract comparison view
7. **Quick Actions**: Context menus for rapid contract operations

## 📝 Code Quality

### TypeScript
- Full type safety with strict mode
- Comprehensive interfaces for all data structures
- Generic types for reusable components

### ESLint Configuration
```json
{
  "extends": [
    "@typescript-eslint/recommended",
    "plugin:react-hooks/recommended"
  ]
}
```

### Code Style
- Consistent naming conventions (camelCase for variables, PascalCase for components)
- Comprehensive JSDoc comments
- Modular component structure
- Single responsibility principle

## 🤝 Contributing

1. Follow the established code style and patterns
2. Add comprehensive comments for complex logic
3. Include TypeScript types for all new interfaces
4. Test accessibility features
5. Update documentation for new features

## 📄 License

This component is part of the Healthcare Contract Management System and follows the project's licensing terms.

---

**Built with ❤️ using React, TypeScript, Tailwind CSS, and modern web standards.**
