import Header from '../components/Header'
import { Settings, Bell, Shield, Globe } from 'lucide-react'

export default function SettingsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Account Settings</h1>
          <p className="text-gray-600">Customize your account preferences and settings</p>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center mb-4">
              <Bell className="h-5 w-5 text-blue-600 mr-2" />
              <h2 className="text-lg font-semibold text-gray-900">Notifications</h2>
            </div>
            <div className="space-y-3">
              <label className="flex items-center">
                <input type="checkbox" className="rounded text-blue-600 mr-3" defaultChecked />
                <span className="text-gray-700">Email notifications for contract renewals</span>
              </label>
              <label className="flex items-center">
                <input type="checkbox" className="rounded text-blue-600 mr-3" defaultChecked />
                <span className="text-gray-700">System maintenance alerts</span>
              </label>
              <label className="flex items-center">
                <input type="checkbox" className="rounded text-blue-600 mr-3" />
                <span className="text-gray-700">Weekly summary reports</span>
              </label>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center mb-4">
              <Shield className="h-5 w-5 text-green-600 mr-2" />
              <h2 className="text-lg font-semibold text-gray-900">Security</h2>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-700">Two-factor authentication</span>
                <button className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">Enabled</button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-700">Login alerts</span>
                <button className="bg-gray-100 text-gray-600 px-3 py-1 rounded-full text-sm">Disabled</button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center mb-4">
              <Globe className="h-5 w-5 text-purple-600 mr-2" />
              <h2 className="text-lg font-semibold text-gray-900">Preferences</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Time Zone</label>
                <select className="w-full p-2 border border-gray-300 rounded-lg">
                  <option>Eastern Time (UTC-5)</option>
                  <option>Central Time (UTC-6)</option>
                  <option>Mountain Time (UTC-7)</option>
                  <option>Pacific Time (UTC-8)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date Format</label>
                <select className="w-full p-2 border border-gray-300 rounded-lg">
                  <option>MM/DD/YYYY</option>
                  <option>DD/MM/YYYY</option>
                  <option>YYYY-MM-DD</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 text-center">
          <button className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition-colors">
            Save Changes
          </button>
        </div>
      </div>
    </div>
  )
}
