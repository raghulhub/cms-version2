import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'

// Import all the pages from your original Next.js application
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import InsightsPage from './pages/InsightsPage'
import AnalyticsPage from './pages/AnalyticsPage'
import ConversationalAIPage from './pages/ConversationalAIPage'
import UploadPage from './pages/UploadPage'
import PoliciesPage from './pages/PoliciesPage'
import PolicyComparisonPage from './pages/PolicyComparisonPage'
import AdminPage from './pages/AdminPage'
import AdministrationPage from './pages/AdministrationPage'
import UserManagementPage from './pages/admin/UserManagementPage'
import RolesManagementPage from './pages/admin/RolesManagementPage'
import SystemSettingsPage from './pages/admin/SystemSettingsPage'
import FinancialClassesPage from './pages/FinancialClassesPage'
import ProfilePage from './pages/ProfilePage'
import SettingsPage from './pages/SettingsPage'
import UpcomingContractsPage from './pages/UpcomingContractsPage'
import ContractsPage from './pages/ContractsPage'
import ContractSearchPage from './pages/ContractSearchPage'
import EnhancedContractSearchPage from './pages/EnhancedContractSearchPage'
import ContractDetailsPage from './pages/ContractDetailsPage'
import ContractDocumentUpload from './pages/ContractDocumentUpload'
import EnhancedUploadPage from './pages/EnhancedUploadPage'
import MultiStepContractUpload from './pages/MultiStepContractUpload'
import ContractViewPage from './pages/ContractViewPage'
import { ContractSearchDemo } from './pages/ContractSearchDemo'
import TestContractsPage from './pages/TestContractsPage'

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
        <Route path="/analytics" element={<AnalyticsPage />} />
        
        {/* Additional application routes */}
        <Route path="/conversational-ai" element={<ConversationalAIPage />} />
        <Route path="/contract-upload" element={<UploadPage />} />
        <Route path="/policies" element={<PoliciesPage />} />
        <Route path="/policy-comparison" element={<PolicyComparisonPage />} />
        <Route path="/contracts" element={<EnhancedContractSearchPage />} />
        <Route path="/contracts/:contractId" element={<ContractDetailsPage />} />
        <Route path="/contract-view" element={<ContractViewPage />} />
        <Route path="/contracts/:contractId/upload" element={<ContractDocumentUpload />} />
        <Route path="/contracts/legacy" element={<ContractsPage />} />
        <Route path="/contracts/basic" element={<ContractSearchPage />} />
        <Route path="/contracts/upload" element={<MultiStepContractUpload />} />
        <Route path="/contracts/upload-enhanced" element={<EnhancedUploadPage />} />
        <Route path="/contracts/upload-legacy" element={<ContractDocumentUpload />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/admin/users" element={<UserManagementPage />} />
        <Route path="/admin/roles" element={<RolesManagementPage />} />
        <Route path="/admin/settings" element={<SystemSettingsPage />} />
        <Route path="/admin/financial-classes" element={<FinancialClassesPage />} />
        <Route path="/administration" element={<AdministrationPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/upcoming-contracts" element={<UpcomingContractsPage />} />
        
        {/* Legacy route for direct contract search access */}
        <Route path="/contract-search" element={<ContractSearchDemo />} />
        
        {/* Test route for debugging contract functionality */}
        <Route path="/test-contracts" element={<TestContractsPage />} />
        
        {/* Catch all - redirect to dashboard */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  )
}

export default App
