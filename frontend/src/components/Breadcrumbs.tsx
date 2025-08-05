import { Link, useLocation } from 'react-router-dom'
import { ChevronRight, Home } from 'lucide-react'

export interface BreadcrumbItem {
  label: string
  path: string
  isActive?: boolean
}

interface BreadcrumbsProps {
  customBreadcrumbs?: BreadcrumbItem[]
  className?: string
}

// Route mapping for automatic breadcrumb generation
const routeMap: Record<string, string> = {
  '/': 'Home',
  '/login': 'Login',
  '/dashboard': 'Dashboard',
  '/insights': 'Search & Insights',
  '/contract-upload': 'Contract Management',
  '/contracts': 'All Contracts',
  '/contract-view': 'Contract Details',
  '/policies': 'Payor Policies',
  '/policy-comparison': 'Payor Policy Comparison',
  '/conversational-ai': 'AI Assistant',
  '/upcoming-contracts': 'Contract Calendar',
  '/admin': 'Admin Panel',
  '/admin/users': 'User Management',
  '/admin/roles': 'Roles & Permissions',
  '/admin/security': 'Security & Compliance',
  '/admin/auth': 'Authentication',
  '/admin/settings': 'System Settings',
  '/admin/financial-classes': 'Financial Classes',
  '/admin/data': 'Data Management',
  '/admin/audit': 'Audit & Monitoring',
  '/admin/health': 'System Health',
  '/admin/integrations': 'Integrations',
  '/admin/docs': 'Documentation',
  '/administration': 'Administration',
  '/profile': 'Profile',
  '/settings': 'Settings',
  '/contract-search': 'Contract Search',
  '/analytics': 'Analytics Dashboard',
  '/reports': 'Reports',
  '/documents': 'Document Library',
  '/support': 'Support',
  '/notifications': 'Notifications'
}

// Parent route mapping for hierarchical breadcrumbs
const parentRoutes: Record<string, string> = {
  '/admin/users': '/admin',
  '/admin/roles': '/admin',
  '/admin/security': '/admin',
  '/admin/auth': '/admin',
  '/admin/settings': '/admin',
  '/admin/financial-classes': '/admin',
  '/admin/data': '/admin',
  '/admin/audit': '/admin',
  '/admin/health': '/admin',
  '/admin/integrations': '/admin',
  '/admin/docs': '/admin'
}

export default function Breadcrumbs({ customBreadcrumbs, className = '' }: BreadcrumbsProps) {
  const location = useLocation()
  
  // Generate breadcrumbs automatically if not provided
  const generateBreadcrumbs = (): BreadcrumbItem[] => {
    if (customBreadcrumbs) {
      return customBreadcrumbs
    }

    const breadcrumbs: BreadcrumbItem[] = []
    const currentPath = location.pathname

    // Always start with Dashboard (except for login page)
    if (currentPath !== '/login' && currentPath !== '/') {
      breadcrumbs.push({
        label: 'Dashboard',
        path: '/dashboard'
      })
    }

    // Add parent routes for hierarchical paths
    const parentPath = parentRoutes[currentPath]
    if (parentPath && parentPath !== '/dashboard') {
      breadcrumbs.push({
        label: routeMap[parentPath] || 'Unknown',
        path: parentPath
      })
    }

    // Add current page (if not dashboard and not login)
    if (currentPath !== '/dashboard' && currentPath !== '/login' && currentPath !== '/') {
      breadcrumbs.push({
        label: routeMap[currentPath] || 'Unknown Page',
        path: currentPath,
        isActive: true
      })
    }

    return breadcrumbs
  }

  const breadcrumbs = generateBreadcrumbs()

  // Don't show breadcrumbs on login page or if only one item
  if (location.pathname === '/login' || location.pathname === '/' || breadcrumbs.length <= 0) {
    return null
  }

  return (
    <nav className={`flex items-center space-x-2 text-sm ${className}`} aria-label="Breadcrumb">
      <ol className="flex items-center space-x-1 sm:space-x-2 overflow-x-auto scrollbar-hide">
        {/* Home/Dashboard icon */}
        <li className="flex-shrink-0">
          <Link
            to="/dashboard"
            className="flex items-center text-gray-500 hover:text-blue-600 transition-colors duration-200 p-1 rounded hover:bg-blue-50"
            aria-label="Go to Dashboard"
            title="Dashboard"
          >
            <Home className="h-4 w-4" />
          </Link>
        </li>

        {breadcrumbs.map((item) => (
          <li key={item.path} className="flex items-center flex-shrink-0">
            {/* Separator */}
            <ChevronRight className="h-3 w-3 text-gray-400 mx-1 sm:mx-2" />
            
            {/* Breadcrumb item */}
            {item.isActive ? (
              <span className="text-gray-900 font-medium px-1 sm:px-2 py-1 rounded bg-blue-50 truncate max-w-32 sm:max-w-none" aria-current="page" title={item.label}>
                <span className="sm:hidden">{item.label.length > 15 ? `${item.label.substring(0, 15)}...` : item.label}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </span>
            ) : (
              <Link
                to={item.path}
                className="text-gray-600 hover:text-blue-600 transition-colors duration-200 px-1 sm:px-2 py-1 rounded hover:bg-blue-50 hover:underline truncate max-w-32 sm:max-w-none"
                title={`Go to ${item.label}`}
              >
                <span className="sm:hidden">{item.label.length > 15 ? `${item.label.substring(0, 15)}...` : item.label}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
