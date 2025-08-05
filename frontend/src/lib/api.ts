// API Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001'

export const API_ENDPOINTS = {
  // File operations
  UPLOAD_FILE: `${API_BASE_URL}/api/files/upload`,
  LIST_FILES: `${API_BASE_URL}/api/files/`,
  GET_FILE: (fileId: string) => `${API_BASE_URL}/api/files/${fileId}`,
  DELETE_FILE: (fileId: string) => `${API_BASE_URL}/api/files/${fileId}`,
  
  // Contract operations
  CONTRACTS: `${API_BASE_URL}/api/contracts/`,
  GET_CONTRACT: (contractId: string) => `${API_BASE_URL}/api/contracts/${contractId}`,
  UPDATE_CONTRACT: (contractId: string) => `${API_BASE_URL}/api/contracts/${contractId}`,
  DELETE_CONTRACT: (contractId: string) => `${API_BASE_URL}/api/contracts/${contractId}`,
  UPCOMING_RENEWALS: `${API_BASE_URL}/api/contracts/upcoming/renewals`,
  SEED_CONTRACTS: `${API_BASE_URL}/api/contracts/seed`,
  
  // Health check
  HEALTH: `${API_BASE_URL}/health`,
}

export default API_BASE_URL
