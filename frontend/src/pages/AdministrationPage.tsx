import React, { useState } from 'react'
import Header from '../components/Header'
import { 
  Building2, 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  MapPin,
  Save,
  X,
  AlertCircle,
  CheckCircle,
  CreditCard
} from 'lucide-react'
import useHospitals from '../hooks/useHospitals'
import useFinancialClasses from '../hooks/useFinancialClasses'
import { Hospital, HospitalAddress, FinancialClass, FinancialClassCategory } from '../types/healthcare-contract'

interface HospitalFormData {
  name: string
  system_name: string
  npi: string
  tax_id: string
  address: HospitalAddress
  status: 'active' | 'inactive'
}

interface FinancialClassFormData {
  code: string
  name: string
  description: string
  category: FinancialClassCategory
  priority: number
  status: 'active' | 'inactive'
}

const emptyHospitalFormData: HospitalFormData = {
  name: '',
  system_name: '',
  npi: '',
  tax_id: '',
  address: {
    street: '',
    city: '',
    state: '',
    zip_code: '',
    country: 'USA'
  },
  status: 'active'
}

const emptyFinancialClassFormData: FinancialClassFormData = {
  code: '',
  name: '',
  description: '',
  category: FinancialClassCategory.COMMERCIAL,
  priority: 1,
  status: 'active'
}

export default function AdministrationPage() {
  const { hospitals, loading, error, createHospital, updateHospital, deleteHospital } = useHospitals()
  const { 
    financialClasses, 
    loading: fcLoading, 
    error: fcError, 
    createFinancialClass, 
    updateFinancialClass, 
    deleteFinancialClass 
  } = useFinancialClasses()
  
  // Tab state
  const [activeTab, setActiveTab] = useState<'hospitals' | 'financial-classes'>('hospitals')
  
  // Hospital management state
  const [searchTerm, setSearchTerm] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingHospital, setEditingHospital] = useState<Hospital | null>(null)
  const [formData, setFormData] = useState<HospitalFormData>(emptyHospitalFormData)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  // Financial class management state
  const [fcSearchTerm, setFcSearchTerm] = useState('')
  const [showFcForm, setShowFcForm] = useState(false)
  const [editingFinancialClass, setEditingFinancialClass] = useState<FinancialClass | null>(null)
  const [fcFormData, setFcFormData] = useState<FinancialClassFormData>(emptyFinancialClassFormData)
  const [fcFormError, setFcFormError] = useState<string | null>(null)
  const [fcSaving, setFcSaving] = useState(false)
  const [fcSuccessMessage, setFcSuccessMessage] = useState<string | null>(null)

  // Filter hospitals based on search term
  const filteredHospitals = hospitals.filter(hospital =>
    hospital.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    hospital.system_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    hospital.address.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
    hospital.address.state.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate form
    if (!formData.name.trim()) {
      setFormError('Hospital name is required')
      return
    }
    if (!formData.npi.trim()) {
      setFormError('NPI is required')
      return
    }
    if (!/^\d{10}$/.test(formData.npi)) {
      setFormError('NPI must be 10 digits')
      return
    }
    if (!formData.address.street.trim() || !formData.address.city.trim() || !formData.address.state.trim()) {
      setFormError('Complete address is required')
      return
    }
    
    setFormError(null)
    setSaving(true)
    
    try {
      if (editingHospital) {
        await updateHospital(editingHospital.id, formData)
        setSuccessMessage('Hospital updated successfully')
      } else {
        await createHospital(formData)
        setSuccessMessage('Hospital created successfully')
      }
      
      // Reset form
      setFormData(emptyHospitalFormData)
      setShowForm(false)
      setEditingHospital(null)
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save hospital')
    } finally {
      setSaving(false)
    }
  }

  // Handle edit
  const handleEdit = (hospital: Hospital) => {
    setEditingHospital(hospital)
    setFormData({
      name: hospital.name,
      system_name: hospital.system_name || '',
      npi: hospital.npi || '',
      tax_id: hospital.tax_id || '',
      address: hospital.address,
      status: hospital.status
    })
    setShowForm(true)
    setFormError(null)
  }

  // Handle delete
  const handleDelete = async (hospital: Hospital) => {
    if (!window.confirm(`Are you sure you want to delete ${hospital.name}?`)) {
      return
    }
    
    try {
      await deleteHospital(hospital.id)
      setSuccessMessage('Hospital deleted successfully')
      setTimeout(() => setSuccessMessage(null), 3000)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to delete hospital')
    }
  }

  // Handle form close
  const handleFormClose = () => {
    setShowForm(false)
    setEditingHospital(null)
    setFormData(emptyHospitalFormData)
    setFormError(null)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Administration</h1>
              <p className="text-gray-600">Manage Providence Health System data and configurations</p>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="mb-8">
          <nav className="flex space-x-8" aria-label="Tabs">
            <button
              onClick={() => setActiveTab('hospitals')}
              className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'hospitals'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Hospitals & Facilities
              </div>
            </button>
            <button
              onClick={() => setActiveTab('financial-classes')}
              className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'financial-classes'
                  ? 'border-green-500 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Financial Classes
              </div>
            </button>
          </nav>
        </div>

        {/* Hospitals Tab */}
        {activeTab === 'hospitals' && (
          <div>
            {/* Header Actions */}
            <div className="mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Hospital Administration</h2>
                  <p className="text-gray-600">Manage Providence Health System facilities, clinics, and hospitals</p>
                </div>
                <button
                  onClick={() => setShowForm(true)}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-semibold flex items-center gap-2"
                >
                  <Plus className="h-5 w-5" />
                  Add Hospital
                </button>
              </div>
            </div>

        {/* Success Message */}
        {successMessage && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <p className="text-green-700 font-medium">{successMessage}</p>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <p className="text-red-700 font-medium">Error: {error}</p>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="mb-6 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              placeholder="Search hospitals by name, system, or location..."
            />
          </div>
        </div>

        {/* Hospital List */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-gray-600 mt-2">Loading hospitals...</p>
            </div>
          ) : filteredHospitals.length === 0 ? (
            <div className="p-8 text-center">
              <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No hospitals found</h3>
              <p className="text-gray-600">
                {searchTerm ? 'No hospitals match your search criteria.' : 'No hospitals have been added yet.'}
              </p>
            </div>
          ) : (
            <div className="overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-4 px-6 font-semibold text-gray-900">Hospital</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-900">System</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-900">Location</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-900">NPI</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-900">Status</th>
                    <th className="text-left py-4 px-6 font-semibold text-gray-900">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredHospitals.map((hospital) => (
                    <tr key={hospital.id} className="hover:bg-gray-50">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="bg-blue-100 p-2 rounded-lg">
                            <Building2 className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">{hospital.name}</p>
                            {hospital.tax_id && (
                              <p className="text-sm text-gray-600">Tax ID: {hospital.tax_id}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <p className="text-gray-900">{hospital.system_name || '-'}</p>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-start gap-2">
                          <MapPin className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-gray-900">{hospital.address.street}</p>
                            <p className="text-sm text-gray-600">
                              {hospital.address.city}, {hospital.address.state} {hospital.address.zip_code}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <p className="text-gray-900 font-mono">{hospital.npi || '-'}</p>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                          hospital.status === 'active'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {hospital.status}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEdit(hospital)}
                            className="p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(hospital)}
                            className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-gray-900">
                    {editingHospital ? 'Edit Hospital' : 'Add New Hospital'}
                  </h2>
                  <button
                    onClick={handleFormClose}
                    className="p-2 text-gray-400 hover:text-gray-600 rounded-lg transition-colors"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Basic Information</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Hospital Name *
                      </label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Health System
                      </label>
                      <input
                        type="text"
                        value={formData.system_name}
                        onChange={(e) => setFormData(prev => ({ ...prev, system_name: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                        placeholder="e.g., Providence Health System"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        NPI *
                      </label>
                      <input
                        type="text"
                        value={formData.npi}
                        onChange={(e) => setFormData(prev => ({ ...prev, npi: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                        pattern="[0-9]{10}"
                        placeholder="10-digit NPI number"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Tax ID
                      </label>
                      <input
                        type="text"
                        value={formData.tax_id}
                        onChange={(e) => setFormData(prev => ({ ...prev, tax_id: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                        placeholder="XX-XXXXXXX"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status
                    </label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as 'active' | 'inactive' }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                {/* Address Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900">Address Information</h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Street Address *
                    </label>
                    <input
                      type="text"
                      value={formData.address.street}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        address: { ...prev.address, street: e.target.value }
                      }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        City *
                      </label>
                      <input
                        type="text"
                        value={formData.address.city}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          address: { ...prev.address, city: e.target.value }
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        State *
                      </label>
                      <input
                        type="text"
                        value={formData.address.state}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          address: { ...prev.address, state: e.target.value }
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                        maxLength={2}
                        placeholder="CA"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        ZIP Code
                      </label>
                      <input
                        type="text"
                        value={formData.address.zip_code}
                        onChange={(e) => setFormData(prev => ({ 
                          ...prev, 
                          address: { ...prev.address, zip_code: e.target.value }
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                        placeholder="12345"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Country
                    </label>
                    <input
                      type="text"
                      value={formData.address.country}
                      onChange={(e) => setFormData(prev => ({ 
                        ...prev, 
                        address: { ...prev.address, country: e.target.value }
                      }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Form Error */}
                {formError && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-5 w-5 text-red-500" />
                      <p className="text-red-700 font-medium">{formError}</p>
                    </div>
                  </div>
                )}

                {/* Form Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={handleFormClose}
                    className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2 bg-blue-600 text-white hover:bg-blue-700 disabled:bg-blue-400 rounded-lg transition-colors flex items-center gap-2"
                  >
                    {saving ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        {editingHospital ? 'Update Hospital' : 'Create Hospital'}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
          </div>
        )}

        {/* Financial Classes Tab */}
        {activeTab === 'financial-classes' && (
          <div>
            <div className="mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">Financial Classes Administration</h2>
                  <p className="text-gray-600">Manage healthcare financial classification categories and codes</p>
                </div>
                <button
                  onClick={() => setShowFcForm(true)}
                  className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors font-semibold flex items-center gap-2"
                >
                  <Plus className="h-5 w-5" />
                  Add Financial Class
                </button>
              </div>
            </div>

            {/* Success Message */}
            {fcSuccessMessage && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <p className="text-green-700 font-medium">{fcSuccessMessage}</p>
                </div>
              </div>
            )}

            {/* Error Message */}
            {fcError && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-500" />
                  <p className="text-red-700 font-medium">Error: {fcError}</p>
                </div>
              </div>
            )}

            {/* Search and Filter */}
            <div className="mb-6 bg-white p-4 rounded-lg shadow">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search financial classes by name, code, or category..."
                  value={fcSearchTerm}
                  onChange={(e) => setFcSearchTerm(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-green-500 focus:border-green-500"
                />
              </div>
            </div>

            {/* Financial Classes List */}
            <div className="bg-white shadow rounded-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-medium text-gray-900">Financial Classes ({fcLoading ? '...' : financialClasses.filter(fc => 
                  fc.name.toLowerCase().includes(fcSearchTerm.toLowerCase()) ||
                  fc.code.toLowerCase().includes(fcSearchTerm.toLowerCase()) ||
                  fc.category.toLowerCase().includes(fcSearchTerm.toLowerCase())
                ).length})</h3>
              </div>
              
              {fcLoading ? (
                <div className="p-8 text-center">
                  <div className="inline-flex items-center gap-2">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-500"></div>
                    <span className="text-gray-600">Loading financial classes...</span>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-gray-200">
                  {financialClasses
                    .filter(fc => 
                      fc.name.toLowerCase().includes(fcSearchTerm.toLowerCase()) ||
                      fc.code.toLowerCase().includes(fcSearchTerm.toLowerCase()) ||
                      fc.category.toLowerCase().includes(fcSearchTerm.toLowerCase())
                    )
                    .map((financialClass) => (
                      <div key={financialClass.id} className="p-6 hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3">
                              <CreditCard className="h-6 w-6 text-green-500" />
                              <div>
                                <h4 className="text-lg font-semibold text-gray-900">{financialClass.name}</h4>
                                <div className="flex items-center gap-4 mt-1">
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                    {financialClass.code}
                                  </span>
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                    {financialClass.category}
                                  </span>
                                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    financialClass.status === 'active' 
                                      ? 'bg-green-100 text-green-800' 
                                      : 'bg-gray-100 text-gray-800'
                                  }`}>
                                    {financialClass.status}
                                  </span>
                                  {financialClass.priority && (
                                    <span className="text-xs text-gray-500">
                                      Priority: {financialClass.priority}
                                    </span>
                                  )}
                                </div>
                                {financialClass.description && (
                                  <p className="text-sm text-gray-600 mt-2">{financialClass.description}</p>
                                )}
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                setEditingFinancialClass(financialClass)
                                setFcFormData({
                                  code: financialClass.code,
                                  name: financialClass.name,
                                  description: financialClass.description || '',
                                  category: financialClass.category,
                                  priority: financialClass.priority || 1,
                                  status: financialClass.status
                                })
                                setShowFcForm(true)
                                setFcFormError(null)
                              }}
                              className="text-blue-600 hover:text-blue-700 p-2 rounded-lg hover:bg-blue-50"
                              title="Edit financial class"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm('Are you sure you want to delete this financial class?')) {
                                  deleteFinancialClass(financialClass.id)
                                    .then(() => {
                                      setFcSuccessMessage('Financial class deleted successfully')
                                      setTimeout(() => setFcSuccessMessage(null), 3000)
                                    })
                                    .catch(() => {
                                      // Error is handled by the hook
                                    })
                                }
                              }}
                              className="text-red-600 hover:text-red-700 p-2 rounded-lg hover:bg-red-50"
                              title="Delete financial class"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  
                  {financialClasses.filter(fc => 
                    fc.name.toLowerCase().includes(fcSearchTerm.toLowerCase()) ||
                    fc.code.toLowerCase().includes(fcSearchTerm.toLowerCase()) ||
                    fc.category.toLowerCase().includes(fcSearchTerm.toLowerCase())
                  ).length === 0 && (
                    <div className="p-8 text-center text-gray-500">
                      <CreditCard className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p className="text-lg mb-2">No financial classes found</p>
                      <p className="text-sm">
                        {fcSearchTerm ? 'Try adjusting your search terms' : 'Get started by adding your first financial class'}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Financial Class Form Modal */}
            {showFcForm && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
                <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {editingFinancialClass ? 'Edit Financial Class' : 'Add New Financial Class'}
                      </h3>
                      <button
                        onClick={() => {
                          setShowFcForm(false)
                          setEditingFinancialClass(null)
                          setFcFormData(emptyFinancialClassFormData)
                          setFcFormError(null)
                        }}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X className="h-6 w-6" />
                      </button>
                    </div>

                    {fcFormError && (
                      <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-center gap-2">
                          <AlertCircle className="h-4 w-4 text-red-500" />
                          <p className="text-red-700 text-sm font-medium">{fcFormError}</p>
                        </div>
                      </div>
                    )}

                    <form onSubmit={async (e) => {
                      e.preventDefault()
                      
                      // Validate form
                      if (!fcFormData.code.trim()) {
                        setFcFormError('Financial class code is required')
                        return
                      }
                      if (!fcFormData.name.trim()) {
                        setFcFormError('Financial class name is required')
                        return
                      }
                      
                      setFcFormError(null)
                      setFcSaving(true)
                      
                      try {
                        if (editingFinancialClass) {
                          await updateFinancialClass({
                            id: editingFinancialClass.id,
                            ...fcFormData
                          })
                          setFcSuccessMessage('Financial class updated successfully')
                        } else {
                          await createFinancialClass(fcFormData)
                          setFcSuccessMessage('Financial class created successfully')
                        }
                        
                        // Reset form
                        setFcFormData(emptyFinancialClassFormData)
                        setShowFcForm(false)
                        setEditingFinancialClass(null)
                        
                        // Clear success message after 3 seconds
                        setTimeout(() => setFcSuccessMessage(null), 3000)
                      } catch (error) {
                        setFcFormError(error instanceof Error ? error.message : 'Failed to save financial class')
                      } finally {
                        setFcSaving(false)
                      }
                    }}>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Code *
                          </label>
                          <input
                            type="text"
                            value={fcFormData.code}
                            onChange={(e) => setFcFormData(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
                            placeholder="e.g., COMM, MCARE"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Name *
                          </label>
                          <input
                            type="text"
                            value={fcFormData.name}
                            onChange={(e) => setFcFormData(prev => ({ ...prev, name: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
                            placeholder="e.g., Commercial Insurance"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Category
                          </label>
                          <select
                            value={fcFormData.category}
                            onChange={(e) => setFcFormData(prev => ({ ...prev, category: e.target.value as FinancialClassCategory }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
                          >
                            {Object.values(FinancialClassCategory).map(category => (
                              <option key={category} value={category}>
                                {category.replace(/_/g, ' ')}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Priority
                          </label>
                          <input
                            type="number"
                            value={fcFormData.priority}
                            onChange={(e) => setFcFormData(prev => ({ ...prev, priority: parseInt(e.target.value) || 1 }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
                            min="1"
                            max="100"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Description
                          </label>
                          <textarea
                            value={fcFormData.description}
                            onChange={(e) => setFcFormData(prev => ({ ...prev, description: e.target.value }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
                            rows={3}
                            placeholder="Brief description of this financial class"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Status
                          </label>
                          <select
                            value={fcFormData.status}
                            onChange={(e) => setFcFormData(prev => ({ ...prev, status: e.target.value as 'active' | 'inactive' }))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-green-500 focus:border-green-500"
                          >
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex justify-end gap-3 mt-6">
                        <button
                          type="button"
                          onClick={() => {
                            setShowFcForm(false)
                            setEditingFinancialClass(null)
                            setFcFormData(emptyFinancialClassFormData)
                            setFcFormError(null)
                          }}
                          className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={fcSaving}
                          className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-semibold flex items-center gap-2"
                        >
                          {fcSaving ? (
                            <>
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save className="h-4 w-4" />
                              {editingFinancialClass ? 'Update Financial Class' : 'Create Financial Class'}
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
