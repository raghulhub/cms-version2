import Header from '../components/Header'
import { Link } from 'react-router-dom'
import { 
  Settings, 
  Search, 
  BarChart3, 
  FolderPlus,
  FileText,
  Calendar,
  MessageSquare,
  TrendingUp,
  GitCompare
} from 'lucide-react'

// Define app icons with their navigation and tooltip data
const appIcons = [
  {
    id: 'contract-management',
    icon: FolderPlus,
    title: 'Contract Management',
    description: 'Create and manage healthcare contracts',
    route: '/contract-upload',
    color: 'from-blue-500 to-blue-600',
    hoverColor: 'hover:from-blue-600 hover:to-blue-700'
  },
  {
    id: 'search-insights',
    icon: Search,
    title: 'Search & Insights',
    description: 'Find and analyze contract data',
    route: '/insights',
    color: 'from-green-500 to-green-600',
    hoverColor: 'hover:from-green-600 hover:to-green-700'
  },
  {
    id: 'analytics',
    icon: BarChart3,
    title: 'Analytics Dashboard',
    description: 'View contract analytics and reports',
    route: '/analytics',
    color: 'from-purple-500 to-purple-600',
    hoverColor: 'hover:from-purple-600 hover:to-purple-700'
  },
  {
    id: 'policies',
    icon: FileText,
    title: 'Payor Policies',
    description: 'Browse healthcare payor policies',
    route: '/policies',
    color: 'from-orange-500 to-orange-600',
    hoverColor: 'hover:from-orange-600 hover:to-orange-700'
  },
  {
    id: 'conversational-ai',
    icon: MessageSquare,
    title: 'AI Assistant',
    description: 'Chat with AI about your contracts',
    route: '/conversational-ai',
    color: 'from-pink-500 to-pink-600',
    hoverColor: 'hover:from-pink-600 hover:to-pink-700'
  },
  {
    id: 'upcoming-contracts',
    icon: Calendar,
    title: 'Contract Calendar',
    description: 'View upcoming contract renewals',
    route: '/upcoming-contracts',
    color: 'from-red-500 to-red-600',
    hoverColor: 'hover:from-red-600 hover:to-red-700'
  },
  {
    id: 'contracts',
    icon: TrendingUp,
    title: 'All Contracts',
    description: 'Browse all contract documents',
    route: '/contracts',
    color: 'from-teal-500 to-teal-600',
    hoverColor: 'hover:from-teal-600 hover:to-teal-700'
  },
  {
    id: 'payor-comparison',
    icon: GitCompare,
    title: 'Payor Policy Comparison',
    description: 'Compare policies across multiple payors',
    route: '/policy-comparison',
    color: 'from-cyan-500 to-cyan-600',
    hoverColor: 'hover:from-cyan-600 hover:to-cyan-700'
  },
  {
    id: 'admin-panel',
    icon: Settings,
    title: 'Admin Panel',
    description: 'System settings and configuration',
    route: '/admin',
    color: 'from-gray-500 to-gray-600',
    hoverColor: 'hover:from-gray-600 hover:to-gray-700'
  }
]

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      <Header />
      
      {/* Main Content */}
      <div className="py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header Section */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Contract Management Platform
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Streamline your healthcare contract workflow with our comprehensive suite of tools
            </p>
          </div>

          {/* App Icons Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-8 max-w-3xl mx-auto">
            {appIcons.map((app) => {
              const IconComponent = app.icon
              return (
                <Link
                  key={app.id}
                  to={app.route}
                  className="group relative flex flex-col items-center"
                >
                  {/* Icon Container */}
                  <div className={`w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br ${app.color} ${app.hoverColor} rounded-2xl shadow-lg group-hover:shadow-xl transition-all duration-300 flex items-center justify-center group-hover:scale-110 group-active:scale-95`}>
                    <IconComponent className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
                  </div>
                  
                  {/* App Title */}
                  <span className="mt-2 text-xs sm:text-sm font-medium text-gray-700 text-center leading-tight max-w-20">
                    {app.title}
                  </span>

                  {/* Tooltip on Hover */}
                  <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10">
                    <div className="bg-gray-900 text-white text-xs rounded-lg py-2 px-3 whitespace-nowrap shadow-lg">
                      {app.description}
                      <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>

          {/* Quick Actions Section */}
          <div className="mt-16 bg-white/70 backdrop-blur-sm rounded-3xl shadow-lg border border-white/20 p-8">
            <h2 className="text-2xl font-bold text-gray-900 text-center mb-6">Quick Actions</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Link
                to="/contract-upload"
                className="flex items-center p-4 bg-blue-50 hover:bg-blue-100 rounded-2xl transition-colors duration-200 group"
              >
                <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center mr-4 group-hover:scale-105 transition-transform">
                  <FolderPlus className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">New Contract</h3>
                  <p className="text-sm text-gray-600">Create a new contract</p>
                </div>
              </Link>

              <Link
                to="/insights"
                className="flex items-center p-4 bg-green-50 hover:bg-green-100 rounded-2xl transition-colors duration-200 group"
              >
                <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center mr-4 group-hover:scale-105 transition-transform">
                  <Search className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Search Contracts</h3>
                  <p className="text-sm text-gray-600">Find and analyze data</p>
                </div>
              </Link>

              <Link
                to="/upcoming-contracts"
                className="flex items-center p-4 bg-red-50 hover:bg-red-100 rounded-2xl transition-colors duration-200 group sm:col-span-2 lg:col-span-1"
              >
                <div className="w-12 h-12 bg-red-500 rounded-xl flex items-center justify-center mr-4 group-hover:scale-105 transition-transform">
                  <Calendar className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Upcoming Renewals</h3>
                  <p className="text-sm text-gray-600">View contract renewals</p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
