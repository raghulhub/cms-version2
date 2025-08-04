import Header from '../components/Header'
import { Link } from 'react-router-dom'
import { 
  Settings, 
  Search, 
  BarChart3, 
  FolderPlus,
  FileText,
  GitCompare,
  TrendingUp,
  Users,
  Clock,
  CheckCircle,
  AlertTriangle,
  ArrowRight
} from 'lucide-react'

// Define business app icons
const businessApps = [
  {
    id: 'contract-management',
    icon: FolderPlus,
    title: 'Contract Management',
    description: 'View and manage healthcare contracts',
    route: '/contracts',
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
    id: 'payor-comparison',
    icon: GitCompare,
    title: 'Payor Policy Comparison',
    description: 'Compare policies across multiple payors',
    route: '/policy-comparison',
    color: 'from-cyan-500 to-cyan-600',
    hoverColor: 'hover:from-cyan-600 hover:to-cyan-700'
  },
  {
    id: 'policies',
    icon: FileText,
    title: 'Payor Policies',
    description: 'Browse healthcare payor policies',
    route: '/policies',
    color: 'from-orange-500 to-orange-600',
    hoverColor: 'hover:from-orange-600 hover:to-orange-700'
  }
]

// Define admin app icons
const adminApps = [
  {
    id: 'admin-panel',
    icon: Settings,
    title: 'Admin Panel',
    description: 'System settings and configuration',
    route: '/admin',
    color: 'from-gray-500 to-gray-600',
    hoverColor: 'hover:from-gray-600 hover:to-gray-700'
  },
  {
    id: 'analytics',
    icon: BarChart3,
    title: 'Analytics Dashboard',
    description: 'View contract analytics and reports',
    route: '/analytics',
    color: 'from-purple-500 to-purple-600',
    hoverColor: 'hover:from-purple-600 hover:to-purple-700'
  }
]

// Mock analytics data
const mockAnalytics = {
  totalContracts: 247,
  activeContracts: 189,
  pendingRenewals: 23,
  criticalIssues: 5,
  averageProcessingTime: "12 days",
  contractsThisMonth: 18,
  expiringIn30Days: 12,
  totalValue: "$45.2M"
}

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <Header />
      
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-purple-600/10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <h1 className="text-5xl font-bold text-gray-900 mb-6">
              Contract Management
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
                Platform
              </span>
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8 leading-relaxed">
              Streamline your healthcare contract workflow with intelligent automation, 
              comprehensive analytics, and seamless collaboration tools designed for modern healthcare organizations.
            </p>
          </div>
        </div>
      </div>

      {/* Main Application Sections */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        
        {/* Business Applications Section */}
        <div className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Core Business Applications</h2>
            <p className="text-lg text-gray-600">Essential tools for contract lifecycle management</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {businessApps.map((app) => {
              const IconComponent = app.icon
              return (
                <Link
                  key={app.id}
                  to={app.route}
                  className="group relative bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100 hover:border-blue-200 transform hover:-translate-y-2"
                >
                  <div className={`w-16 h-16 bg-gradient-to-br ${app.color} rounded-2xl shadow-lg group-hover:shadow-xl transition-all duration-300 flex items-center justify-center mb-6 group-hover:scale-110`}>
                    <IconComponent className="w-8 h-8 text-white" />
                  </div>
                  
                  <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-blue-700 transition-colors">
                    {app.title}
                  </h3>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    {app.description}
                  </p>
                  
                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ArrowRight className="w-5 h-5 text-blue-600" />
                  </div>
                </Link>
              )
            })}
          </div>
        </div>

        {/* Administrative Tools Section */}
        <div className="mb-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Administrative Tools</h2>
            <p className="text-lg text-gray-600">System management and advanced analytics</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {adminApps.map((app) => {
              const IconComponent = app.icon
              return (
                <Link
                  key={app.id}
                  to={app.route}
                  className="group relative bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100 hover:border-purple-200 transform hover:-translate-y-2"
                >
                  <div className={`w-16 h-16 bg-gradient-to-br ${app.color} rounded-2xl shadow-lg group-hover:shadow-xl transition-all duration-300 flex items-center justify-center mb-6 group-hover:scale-110`}>
                    <IconComponent className="w-8 h-8 text-white" />
                  </div>
                  
                  <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-purple-700 transition-colors">
                    {app.title}
                  </h3>
                  <p className="text-gray-600 text-sm leading-relaxed">
                    {app.description}
                  </p>
                  
                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ArrowRight className="w-5 h-5 text-purple-600" />
                  </div>
                </Link>
              )
            })}
          </div>
        </div>

        {/* Analytics Overview Section */}
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Key Performance Metrics</h2>
            <p className="text-lg text-gray-600">Real-time insights into your contract portfolio</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6 border border-blue-200">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-blue-600 rounded-xl p-3">
                  <FileText className="w-6 h-6 text-white" />
                </div>
                <span className="text-2xl font-bold text-blue-700">{mockAnalytics.totalContracts}</span>
              </div>
              <h3 className="font-semibold text-blue-900 mb-1">Total Contracts</h3>
              <p className="text-blue-700 text-sm">All contracts in system</p>
            </div>
            
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6 border border-green-200">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-green-600 rounded-xl p-3">
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
                <span className="text-2xl font-bold text-green-700">{mockAnalytics.activeContracts}</span>
              </div>
              <h3 className="font-semibold text-green-900 mb-1">Active Contracts</h3>
              <p className="text-green-700 text-sm">Currently effective</p>
            </div>
            
            <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-2xl p-6 border border-yellow-200">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-yellow-600 rounded-xl p-3">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <span className="text-2xl font-bold text-yellow-700">{mockAnalytics.pendingRenewals}</span>
              </div>
              <h3 className="font-semibold text-yellow-900 mb-1">Pending Renewals</h3>
              <p className="text-yellow-700 text-sm">Require attention</p>
            </div>
            
            <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-2xl p-6 border border-red-200">
              <div className="flex items-center justify-between mb-4">
                <div className="bg-red-600 rounded-xl p-3">
                  <AlertTriangle className="w-6 h-6 text-white" />
                </div>
                <span className="text-2xl font-bold text-red-700">{mockAnalytics.criticalIssues}</span>
              </div>
              <h3 className="font-semibold text-red-900 mb-1">Critical Issues</h3>
              <p className="text-red-700 text-sm">Need immediate action</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-6 bg-gray-50 rounded-2xl">
              <TrendingUp className="w-8 h-8 text-gray-600 mx-auto mb-3" />
              <div className="text-2xl font-bold text-gray-900 mb-1">{mockAnalytics.averageProcessingTime}</div>
              <div className="text-sm text-gray-600">Avg. Processing Time</div>
            </div>
            
            <div className="text-center p-6 bg-gray-50 rounded-2xl">
              <Users className="w-8 h-8 text-gray-600 mx-auto mb-3" />
              <div className="text-2xl font-bold text-gray-900 mb-1">{mockAnalytics.contractsThisMonth}</div>
              <div className="text-sm text-gray-600">New This Month</div>
            </div>
            
            <div className="text-center p-6 bg-gray-50 rounded-2xl">
              <Clock className="w-8 h-8 text-gray-600 mx-auto mb-3" />
              <div className="text-2xl font-bold text-gray-900 mb-1">{mockAnalytics.expiringIn30Days}</div>
              <div className="text-sm text-gray-600">Expiring in 30 Days</div>
            </div>
          </div>
          
          <div className="text-center mt-8">
            <Link
              to="/analytics"
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-600 to-purple-700 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-purple-800 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              <BarChart3 className="w-5 h-5 mr-2" />
              View Detailed Analytics
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
