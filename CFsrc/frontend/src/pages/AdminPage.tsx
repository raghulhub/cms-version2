import Header from '../components/Header'
import { Settings, Users, Shield, Database } from 'lucide-react'

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Admin Panel</h1>
          <p className="text-gray-600">System administration and configuration</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center mb-4">
              <Users className="h-8 w-8 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-900 ml-3">User Management</h3>
            </div>
            <p className="text-gray-600">Manage users, roles, and permissions</p>
          </div>

          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center mb-4">
              <Settings className="h-8 w-8 text-green-600" />
              <h3 className="text-lg font-semibold text-gray-900 ml-3">System Settings</h3>
            </div>
            <p className="text-gray-600">Configure system preferences and settings</p>
          </div>

          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center mb-4">
              <Shield className="h-8 w-8 text-purple-600" />
              <h3 className="text-lg font-semibold text-gray-900 ml-3">Security</h3>
            </div>
            <p className="text-gray-600">Security settings and audit logs</p>
          </div>

          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center mb-4">
              <Database className="h-8 w-8 text-orange-600" />
              <h3 className="text-lg font-semibold text-gray-900 ml-3">Data Management</h3>
            </div>
            <p className="text-gray-600">Backup, restore, and data maintenance</p>
          </div>
        </div>
      </div>
    </div>
  )
}
