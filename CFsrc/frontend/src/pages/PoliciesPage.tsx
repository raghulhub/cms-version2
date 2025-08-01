import Header from '../components/Header'
import { FileText, Shield, Users, Settings, Database, Activity } from 'lucide-react'

export default function PoliciesPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Payor Policies</h1>
          <p className="text-gray-600">Manage and analyze payor policies and compliance requirements</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center mb-4">
              <FileText className="h-8 w-8 text-blue-600" />
              <h3 className="text-lg font-semibold text-gray-900 ml-3">Policy Documents</h3>
            </div>
            <p className="text-gray-600 mb-4">Centralized repository of all payor policy documents</p>
            <div className="text-2xl font-bold text-blue-600">156</div>
            <p className="text-sm text-gray-500">Active policies</p>
          </div>

          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center mb-4">
              <Shield className="h-8 w-8 text-green-600" />
              <h3 className="text-lg font-semibold text-gray-900 ml-3">Compliance</h3>
            </div>
            <p className="text-gray-600 mb-4">Track compliance status and requirements</p>
            <div className="text-2xl font-bold text-green-600">98.5%</div>
            <p className="text-sm text-gray-500">Compliance rate</p>
          </div>

          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
            <div className="flex items-center mb-4">
              <Activity className="h-8 w-8 text-purple-600" />
              <h3 className="text-lg font-semibold text-gray-900 ml-3">Updates</h3>
            </div>
            <p className="text-gray-600 mb-4">Recent policy updates and changes</p>
            <div className="text-2xl font-bold text-purple-600">23</div>
            <p className="text-sm text-gray-500">This month</p>
          </div>
        </div>

        <div className="mt-8 bg-white rounded-xl shadow-lg border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Recent Policy Updates</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <h4 className="font-medium text-gray-900">Aetna Prior Authorization Update</h4>
                <p className="text-sm text-gray-600">New requirements for cardiology procedures</p>
              </div>
              <span className="text-sm text-gray-500">2 days ago</span>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <h4 className="font-medium text-gray-900">BCBS Coverage Policy Revision</h4>
                <p className="text-sm text-gray-600">Updated coverage for telehealth services</p>
              </div>
              <span className="text-sm text-gray-500">1 week ago</span>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <h4 className="font-medium text-gray-900">Medicare Advantage Guidelines</h4>
                <p className="text-sm text-gray-600">Annual policy review and updates</p>
              </div>
              <span className="text-sm text-gray-500">2 weeks ago</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
