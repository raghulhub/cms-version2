import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'

// Import all the pages from your original Next.js application
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import InsightsPage from './pages/InsightsPage'
import ConversationalAIPage from './pages/ConversationalAIPage'
import UploadPage from './pages/UploadPage'
import PoliciesPage from './pages/PoliciesPage'
import AdminPage from './pages/AdminPage'
import ProfilePage from './pages/ProfilePage'
import SettingsPage from './pages/SettingsPage'
import UpcomingContractsPage from './pages/UpcomingContractsPage'
import ContractsPage from './pages/ContractsPage'

function App() {
  return (
    <Router>
      <Routes>
        {/* Redirect root to login */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        
        {/* Authentication */}
        <Route path="/login" element={<LoginPage />} />
        
        {/* Main application routes */}
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/insights" element={<InsightsPage />} />
        <Route path="/conversational-ai" element={<ConversationalAIPage />} />
        <Route path="/upload" element={<UploadPage />} />
        <Route path="/policies" element={<PoliciesPage />} />
        <Route path="/contracts" element={<ContractsPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/upcoming-contracts" element={<UpcomingContractsPage />} />
        
        {/* Catch all - redirect to login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  )
}

export default App
