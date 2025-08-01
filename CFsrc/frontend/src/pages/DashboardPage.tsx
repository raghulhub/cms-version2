import Header from '../components/Header'
import { Link } from 'react-router-dom'
import { 
  Upload, 
  Settings, 
  Search, 
  BarChart3, 
  ChevronRight,
  CheckCircle,
  Users,
  Shield,
  Clock,
  AlertTriangle,
  TrendingUp,
  Calendar,
  FileText
} from 'lucide-react'

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      {/* Main Content */}
      <div className="py-8">
        {/* Main Widgets Section */}
        <section>
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-3">
                Contract Management Platform
              </h2>
              <p className="text-base text-gray-600 max-w-2xl mx-auto">
                Powerful features designed to simplify your contract management workflow
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Widget 1: Upload Contracts */}
              <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 border border-gray-100 group">
                <div className="flex flex-col items-center text-center">
                  <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-4 rounded-2xl shadow-lg mb-4 group-hover:scale-105 transition-transform duration-300">
                    <Upload className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Upload Contracts</h3>
                  
                  <p className="text-gray-600 mb-4 leading-relaxed text-sm">
                    Easily upload and digitize your contracts with intelligent document processing and automated metadata extraction.
                  </p>
                  
                  <div className="space-y-2 mb-6 w-full">
                    <div className="flex items-center justify-center">
                      <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                      <span className="text-gray-700 text-sm">Drag & drop interface</span>
                    </div>
                    <div className="flex items-center justify-center">
                      <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                      <span className="text-gray-700 text-sm">OCR text extraction</span>
                    </div>
                    <div className="flex items-center justify-center">
                      <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                      <span className="text-gray-700 text-sm">Bulk upload capabilities</span>
                    </div>
                  </div>
                  
                  <Link 
                    to="/upload"
                    className="w-full bg-blue-50 text-blue-600 py-3 px-4 rounded-xl hover:bg-blue-100 transition-colors font-semibold flex items-center justify-center group text-sm"
                  >
                    Start Uploading
                    <ChevronRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>

              {/* Widget 2: Admin and Configuration */}
              <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 border border-gray-100 group">
                <div className="flex flex-col items-center text-center">
                  <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-4 rounded-2xl shadow-lg mb-4 group-hover:scale-105 transition-transform duration-300">
                    <Settings className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Admin & Configuration</h3>
                  
                  <p className="text-gray-600 mb-4 leading-relaxed text-sm">
                    Comprehensive administrative controls with user management, security settings, and workflow automation.
                  </p>
                  
                  <div className="space-y-2 mb-6 w-full">
                    <div className="flex items-center justify-center">
                      <Users className="h-4 w-4 text-purple-500 mr-2" />
                      <span className="text-gray-700 text-sm">User role management</span>
                    </div>
                    <div className="flex items-center justify-center">
                      <Shield className="h-4 w-4 text-purple-500 mr-2" />
                      <span className="text-gray-700 text-sm">Security & compliance</span>
                    </div>
                    <div className="flex items-center justify-center">
                      <Settings className="h-4 w-4 text-purple-500 mr-2" />
                      <span className="text-gray-700 text-sm">Workflow automation</span>
                    </div>
                  </div>
                  
                  <Link 
                    to="/admin"
                    className="w-full bg-purple-50 text-purple-600 py-3 px-4 rounded-xl hover:bg-purple-100 transition-colors font-semibold flex items-center justify-center group text-sm"
                  >
                    Access Admin Panel
                    <ChevronRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>

              {/* Widget 3: Search & Insights */}
              <div className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all duration-300 border border-gray-100 group">
                <div className="flex flex-col items-center text-center">
                  <div className="bg-gradient-to-br from-green-500 to-green-600 p-4 rounded-2xl shadow-lg mb-4 group-hover:scale-105 transition-transform duration-300">
                    <Search className="h-8 w-8 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Search & Insights</h3>
                  
                  <p className="text-gray-600 mb-4 leading-relaxed text-sm">
                    Advanced search capabilities with AI-powered insights and comprehensive contract analytics.
                  </p>
                  
                  <div className="space-y-2 mb-6 w-full">
                    <div className="flex items-center justify-center">
                      <Search className="h-4 w-4 text-green-500 mr-2" />
                      <span className="text-gray-700 text-sm">Smart search filters</span>
                    </div>
                    <div className="flex items-center justify-center">
                      <BarChart3 className="h-4 w-4 text-green-500 mr-2" />
                      <span className="text-gray-700 text-sm">Analytics dashboard</span>
                    </div>
                    <div className="flex items-center justify-center">
                      <TrendingUp className="h-4 w-4 text-green-500 mr-2" />
                      <span className="text-gray-700 text-sm">Performance metrics</span>
                    </div>
                  </div>
                  
                  <Link 
                    to="/insights"
                    className="w-full bg-green-50 text-green-600 py-3 px-4 rounded-xl hover:bg-green-100 transition-colors font-semibold flex items-center justify-center group text-sm"
                  >
                    Explore Insights
                    <ChevronRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Quick Stats Section */}
            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Total Contracts</p>
                    <p className="text-2xl font-bold text-gray-900">247</p>
                  </div>
                  <div className="bg-blue-100 p-3 rounded-xl">
                    <FileText className="h-6 w-6 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Expiring Soon</p>
                    <p className="text-2xl font-bold text-orange-600">12</p>
                  </div>
                  <div className="bg-orange-100 p-3 rounded-xl">
                    <Clock className="h-6 w-6 text-orange-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Critical Issues</p>
                    <p className="text-2xl font-bold text-red-600">3</p>
                  </div>
                  <div className="bg-red-100 p-3 rounded-xl">
                    <AlertTriangle className="h-6 w-6 text-red-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">This Month</p>
                    <p className="text-2xl font-bold text-green-600">18</p>
                  </div>
                  <div className="bg-green-100 p-3 rounded-xl">
                    <Calendar className="h-6 w-6 text-green-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="mt-12">
              <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
                <div className="space-y-4">
                  <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                    <div className="bg-green-100 p-2 rounded-lg">
                      <Upload className="h-4 w-4 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">New contract uploaded</p>
                      <p className="text-xs text-gray-600">Aetna Commercial Agreement - 2 hours ago</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                    <div className="bg-orange-100 p-2 rounded-lg">
                      <Clock className="h-4 w-4 text-orange-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">Contract renewal reminder</p>
                      <p className="text-xs text-gray-600">BCBS Medicare Advantage expires in 30 days</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                    <div className="bg-blue-100 p-2 rounded-lg">
                      <Settings className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">System update completed</p>
                      <p className="text-xs text-gray-600">Version 2.1.0 deployed successfully</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
