import Header from '../components/Header'
import { Link } from 'react-router-dom'
import { 
  Users, 
  Shield, 
  Database, 
  Settings, 
  Building2, 
  DollarSign, 
  UserCheck, 
  Key, 
  Activity, 
  Server,
  BookOpen,
  Eye
} from 'lucide-react'

// Define admin app icons with their navigation and functionality
const adminIcons = [
  {
    id: 'user-management',
    icon: Users,
    title: 'User Management',
    description: 'Manage users, accounts, and profiles',
    route: '/admin/users',
    color: 'from-blue-500 to-blue-600',
    bgColor: 'bg-blue-50',
    hoverColor: 'hover:bg-blue-100'
  },
  {
    id: 'roles-management',
    icon: UserCheck,
    title: 'Roles & Permissions',
    description: 'Configure user roles and access controls',
    route: '/admin/roles',
    color: 'from-purple-500 to-purple-600',
    bgColor: 'bg-purple-50',
    hoverColor: 'hover:bg-purple-100'
  },
  {
    id: 'hospital-management',
    icon: Building2,
    title: 'Hospital Management',
    description: 'Manage hospital information and settings',
    route: '/administration',
    color: 'from-green-500 to-green-600',
    bgColor: 'bg-green-50',
    hoverColor: 'hover:bg-green-100'
  },
  {
    id: 'financial-classes',
    icon: DollarSign,
    title: 'Financial Classes',
    description: 'Manage financial class categories and codes',
    route: '/admin/financial-classes',
    color: 'from-emerald-500 to-emerald-600',
    bgColor: 'bg-emerald-50',
    hoverColor: 'hover:bg-emerald-100'
  },
  {
    id: 'security-settings',
    icon: Shield,
    title: 'Security & Compliance',
    description: 'Security policies and compliance settings',
    route: '/admin/security',
    color: 'from-red-500 to-red-600',
    bgColor: 'bg-red-50',
    hoverColor: 'hover:bg-red-100'
  },
  {
    id: 'authentication',
    icon: Key,
    title: 'Authentication',
    description: 'Configure login methods and SSO',
    route: '/admin/auth',
    color: 'from-orange-500 to-orange-600',
    bgColor: 'bg-orange-50',
    hoverColor: 'hover:bg-orange-100'
  },
  {
    id: 'system-settings',
    icon: Settings,
    title: 'System Settings',
    description: 'Global system configuration and preferences',
    route: '/admin/settings',
    color: 'from-gray-500 to-gray-600',
    bgColor: 'bg-gray-50',
    hoverColor: 'hover:bg-gray-100'
  },
  {
    id: 'data-management',
    icon: Database,
    title: 'Data Management',
    description: 'Database operations, backup, and maintenance',
    route: '/admin/data',
    color: 'from-teal-500 to-teal-600',
    bgColor: 'bg-teal-50',
    hoverColor: 'hover:bg-teal-100'
  },
  {
    id: 'audit-logs',
    icon: Eye,
    title: 'Audit & Monitoring',
    description: 'System logs, audit trails, and monitoring',
    route: '/admin/audit',
    color: 'from-indigo-500 to-indigo-600',
    bgColor: 'bg-indigo-50',
    hoverColor: 'hover:bg-indigo-100'
  },
  {
    id: 'system-health',
    icon: Activity,
    title: 'System Health',
    description: 'Server status, performance metrics, and alerts',
    route: '/admin/health',
    color: 'from-pink-500 to-pink-600',
    bgColor: 'bg-pink-50',
    hoverColor: 'hover:bg-pink-100'
  },
  {
    id: 'integration-settings',
    icon: Server,
    title: 'Integrations',
    description: 'API configurations and third-party integrations',
    route: '/admin/integrations',
    color: 'from-cyan-500 to-cyan-600',
    bgColor: 'bg-cyan-50',
    hoverColor: 'hover:bg-cyan-100'
  },
  {
    id: 'documentation',
    icon: BookOpen,
    title: 'Documentation',
    description: 'System documentation and help resources',
    route: '/admin/docs',
    color: 'from-violet-500 to-violet-600',
    bgColor: 'bg-violet-50',
    hoverColor: 'hover:bg-violet-100'
  }
]

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-3xl shadow-lg mb-6">
            <Settings className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Admin Panel</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Comprehensive system administration and data management tools
          </p>
        </div>

        {/* Apple-Style Icon Grid */}
        <div className="mb-12">
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-6 max-w-6xl mx-auto">
            {adminIcons.map((app) => {
              const IconComponent = app.icon
              
              return (
                <Link
                  key={app.id}
                  to={app.route}
                  className="group flex flex-col items-center"
                >
                  {/* Icon Container */}
                  <div className={`
                    relative w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br ${app.color} 
                    rounded-2xl shadow-lg mb-3 flex items-center justify-center
                    transition-all duration-300 ease-out
                    group-hover:scale-110 group-hover:shadow-xl
                    group-active:scale-95
                  `}>
                    <IconComponent className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
                    
                    {/* Hover Tooltip */}
                    <div className="
                      absolute -top-12 left-1/2 transform -translate-x-1/2
                      opacity-0 group-hover:opacity-100
                      transition-opacity duration-200
                      bg-gray-900 text-white text-xs px-3 py-2 rounded-lg
                      whitespace-nowrap z-10 pointer-events-none
                      before:content-[''] before:absolute before:top-full before:left-1/2
                      before:transform before:-translate-x-1/2 before:border-4
                      before:border-transparent before:border-t-gray-900
                    ">
                      {app.description}
                    </div>
                  </div>
                  
                  {/* App Title */}
                  <span className="text-sm font-medium text-gray-700 text-center leading-tight max-w-20 group-hover:text-gray-900 transition-colors">
                    {app.title}
                  </span>
                </Link>
              )
            })}
          </div>
        </div>

        {/* Quick Access Cards */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">Quick Access</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {/* User Management Quick Access */}
            <Link
              to="/admin/users"
              className="group bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100"
            >
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mr-4 group-hover:scale-105 transition-transform">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Active Users</h3>
                  <p className="text-2xl font-bold text-blue-600">247</p>
                </div>
              </div>
              <p className="text-sm text-gray-600">Manage user accounts and permissions</p>
            </Link>

            {/* Hospital Management Quick Access */}
            <Link
              to="/administration"
              className="group bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100"
            >
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center mr-4 group-hover:scale-105 transition-transform">
                  <Building2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Hospitals</h3>
                  <p className="text-2xl font-bold text-green-600">12</p>
                </div>
              </div>
              <p className="text-sm text-gray-600">Manage hospital configurations</p>
            </Link>

            {/* System Status Quick Access */}
            <Link
              to="/admin/health"
              className="group bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100"
            >
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-pink-600 rounded-xl flex items-center justify-center mr-4 group-hover:scale-105 transition-transform">
                  <Activity className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">System Health</h3>
                  <p className="text-2xl font-bold text-green-600">99.9%</p>
                </div>
              </div>
              <p className="text-sm text-gray-600">Monitor system performance</p>
            </Link>
          </div>
        </div>

        {/* Recent Admin Activity */}
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">Recent Admin Activity</h2>
          <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
            <div className="space-y-4">
              <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-xl">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <Users className="h-4 w-4 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">New user account created</p>
                  <p className="text-xs text-gray-600">Dr. Sarah Johnson added to Cardiology department - 2 hours ago</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-xl">
                <div className="bg-green-100 p-2 rounded-lg">
                  <Building2 className="h-4 w-4 text-green-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">Hospital configuration updated</p>
                  <p className="text-xs text-gray-600">Providence Health updated billing address - 5 hours ago</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-xl">
                <div className="bg-purple-100 p-2 rounded-lg">
                  <UserCheck className="h-4 w-4 text-purple-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">Role permissions modified</p>
                  <p className="text-xs text-gray-600">Contract Manager role updated with new permissions - 1 day ago</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-xl">
                <div className="bg-red-100 p-2 rounded-lg">
                  <Shield className="h-4 w-4 text-red-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">Security policy updated</p>
                  <p className="text-xs text-gray-600">Password complexity requirements enhanced - 2 days ago</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
