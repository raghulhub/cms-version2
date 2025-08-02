import Header from '../../components/Header'
import { Link } from 'react-router-dom'
import { ArrowLeft, UserPlus, Search, Filter, MoreHorizontal } from 'lucide-react'

export default function UserManagementPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header with Back Button */}
        <div className="flex items-center mb-8">
          <Link 
            to="/admin"
            className="flex items-center text-gray-600 hover:text-gray-900 mr-4"
          >
            <ArrowLeft className="h-5 w-5 mr-2" />
            Back to Admin
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
            <p className="text-gray-600">Manage user accounts, roles, and permissions</p>
          </div>
        </div>

        {/* Action Bar */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Search users..."
                  className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <button className="flex items-center px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </button>
            </div>
            <button className="flex items-center px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors">
              <UserPlus className="h-4 w-4 mr-2" />
              Add New User
            </button>
          </div>
        </div>

        {/* Users List */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Active Users (247)</h2>
          </div>
          
          <div className="divide-y divide-gray-200">
            {[
              { name: 'Dr. Sarah Johnson', email: 'sarah.johnson@hospital.com', role: 'Contract Manager', status: 'Active', lastLogin: '2 hours ago' },
              { name: 'Mike Chen', email: 'mike.chen@hospital.com', role: 'Admin', status: 'Active', lastLogin: '1 day ago' },
              { name: 'Dr. Emily Rodriguez', email: 'emily.rodriguez@hospital.com', role: 'Reviewer', status: 'Active', lastLogin: '3 hours ago' },
              { name: 'James Wilson', email: 'james.wilson@hospital.com', role: 'Viewer', status: 'Inactive', lastLogin: '1 week ago' },
              { name: 'Dr. Lisa Park', email: 'lisa.park@hospital.com', role: 'Contract Manager', status: 'Active', lastLogin: '5 minutes ago' }
            ].map((user, index) => (
              <div key={index} className="px-6 py-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                      <span className="text-white font-semibold text-sm">
                        {user.name.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{user.name}</p>
                      <p className="text-sm text-gray-500">{user.email}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-6">
                    <div className="text-center">
                      <p className="text-sm font-medium text-gray-900">{user.role}</p>
                      <p className="text-xs text-gray-500">Role</p>
                    </div>
                    
                    <div className="text-center">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        user.status === 'Active' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {user.status}
                      </span>
                    </div>
                    
                    <div className="text-center">
                      <p className="text-sm text-gray-900">{user.lastLogin}</p>
                      <p className="text-xs text-gray-500">Last login</p>
                    </div>
                    
                    <button className="text-gray-400 hover:text-gray-600">
                      <MoreHorizontal className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
