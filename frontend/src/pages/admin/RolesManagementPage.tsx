import Header from '../../components/Header'
import { Link } from 'react-router-dom'
import { ArrowLeft, UserCheck, Plus, Shield, Eye, Edit3, Trash2 } from 'lucide-react'

export default function RolesManagementPage() {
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
            <h1 className="text-3xl font-bold text-gray-900">Roles & Permissions</h1>
            <p className="text-gray-600">Configure user roles and access controls</p>
          </div>
        </div>

        {/* Action Bar */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">User Roles</h2>
              <p className="text-sm text-gray-600">Manage roles and their permissions</p>
            </div>
            <button className="flex items-center px-4 py-2 bg-purple-600 text-white hover:bg-purple-700 rounded-lg transition-colors">
              <Plus className="h-4 w-4 mr-2" />
              Create New Role
            </button>
          </div>
        </div>

        {/* Roles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              name: 'Super Admin',
              description: 'Full system access and control',
              users: 2,
              permissions: ['All Permissions'],
              color: 'from-red-500 to-red-600',
              bgColor: 'bg-red-50',
              icon: Shield
            },
            {
              name: 'Contract Manager',
              description: 'Can create, edit, and manage contracts',
              users: 15,
              permissions: ['Create Contracts', 'Edit Contracts', 'View Analytics', 'Manage Financial Classes'],
              color: 'from-blue-500 to-blue-600',
              bgColor: 'bg-blue-50',
              icon: UserCheck
            },
            {
              name: 'Reviewer',
              description: 'Can review and approve contracts',
              users: 8,
              permissions: ['Review Contracts', 'Approve Contracts', 'View Reports'],
              color: 'from-green-500 to-green-600',
              bgColor: 'bg-green-50',
              icon: Eye
            },
            {
              name: 'Viewer',
              description: 'Read-only access to contracts and reports',
              users: 45,
              permissions: ['View Contracts', 'View Reports', 'Search Documents'],
              color: 'from-gray-500 to-gray-600',
              bgColor: 'bg-gray-50',
              icon: Eye
            },
            {
              name: 'Hospital Admin',
              description: 'Manage hospital-specific data and users',
              users: 12,
              permissions: ['Manage Hospital Data', 'Manage Users', 'View Hospital Reports'],
              color: 'from-orange-500 to-orange-600',
              bgColor: 'bg-orange-50',
              icon: UserCheck
            },
            {
              name: 'Financial Analyst',
              description: 'Access to financial data and analytics',
              users: 6,
              permissions: ['View Financial Data', 'Generate Reports', 'Analyze Trends'],
              color: 'from-emerald-500 to-emerald-600',
              bgColor: 'bg-emerald-50',
              icon: UserCheck
            }
          ].map((role, index) => {
            const IconComponent = role.icon
            
            return (
              <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <div className={`w-12 h-12 bg-gradient-to-br ${role.color} rounded-xl flex items-center justify-center mr-4`}>
                      <IconComponent className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{role.name}</h3>
                      <p className="text-sm text-gray-600">{role.users} users</p>
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <button className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                
                <p className="text-sm text-gray-600 mb-4">{role.description}</p>
                
                <div>
                  <h4 className="text-sm font-medium text-gray-900 mb-2">Permissions:</h4>
                  <div className="space-y-1">
                    {role.permissions.map((permission, permIndex) => (
                      <span
                        key={permIndex}
                        className="inline-block px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full mr-1 mb-1"
                      >
                        {permission}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Permission Categories */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Permission Categories</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { category: 'Contract Management', permissions: 12, color: 'blue' },
              { category: 'User Administration', permissions: 8, color: 'purple' },
              { category: 'Financial Data', permissions: 6, color: 'green' },
              { category: 'System Settings', permissions: 10, color: 'orange' }
            ].map((category, index) => (
              <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center">
                <h3 className={`text-lg font-semibold text-${category.color}-600 mb-2`}>{category.category}</h3>
                <p className="text-2xl font-bold text-gray-900">{category.permissions}</p>
                <p className="text-sm text-gray-600">permissions</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
