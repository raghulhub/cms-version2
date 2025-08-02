import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'

// Import all the pages from your original Next.js application
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import InsightsPage from './pages/InsightsPage'
import ConversationalAIPage from './pages/ConversationalAIPage'
import UploadPage from './pages/UploadPage'
import PoliciesPage from './pages/PoliciesPage'
import PolicyComparisonPage from './pages/PolicyComparisonPage'
import AdminPage from './pages/AdminPage'
import AdministrationPage from './pages/AdministrationPage'
import UserManagementPage from './pages/admin/UserManagementPage'
import RolesManagementPage from './pages/admin/RolesManagementPage'
import SystemSettingsPage from './pages/admin/SystemSettingsPage'
import ProfilePage from './pages/ProfilePage'
import SettingsPage from './pages/SettingsPage'
import UpcomingContractsPage from './pages/UpcomingContractsPage'
import ContractsPage from './pages/ContractsPage'
import { ContractSearchDemo } from './pages/ContractSearchDemo'

function App() {
  return (
    <Router>
      <Routes>
        {/* Home page redirects to dashboard for direct access */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        
        {/* Contract Workflow: Login → Dashboard → Insights */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/insights" element={<InsightsPage />} />
        
        {/* Additional application routes */}
        <Route path="/conversational-ai" element={<ConversationalAIPage />} />
        <Route path="/contract-upload" element={<UploadPage />} />
        <Route path="/policies" element={<PoliciesPage />} />
        <Route path="/policy-comparison" element={<PolicyComparisonPage />} />
        <Route path="/contracts" element={<ContractsPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/admin/users" element={<UserManagementPage />} />
        <Route path="/admin/roles" element={<RolesManagementPage />} />
        <Route path="/admin/settings" element={<SystemSettingsPage />} />
        <Route path="/administration" element={<AdministrationPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/upcoming-contracts" element={<UpcomingContractsPage />} />
        
        {/* Legacy route for direct contract search access */}
        <Route path="/contract-search" element={<ContractSearchDemo />} />
        
        {/* Catch all - redirect to dashboard */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  )
}

export default App
