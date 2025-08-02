import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Header from '../components/Header'
import {
  FileText,
  MessageSquare,
  Send,
  User,
  Bot,
  ArrowLeft,
  Building2,
  Calendar,
  Loader2
} from 'lucide-react'

interface Contract {
  _id: string
  document_id: string
  original_filename: string
  payor: string
  upload_date: string
  file_size: number
}

interface ChatMessage {
  id: string
  type: 'question' | 'answer'
  content: string
  timestamp: Date
  provider?: string
}

interface AIProvider {
  available: boolean
  name: string
  description: string
  cost: string
  setup: string
  models?: string[]
  features?: string[]
  primary?: boolean
}

export default function ConversationalAIPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [selectedContracts, setSelectedContracts] = useState<Contract[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [currentQuestion, setCurrentQuestion] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [selectedProvider, setSelectedProvider] = useState('azure_openai')
  const [availableProviders, setAvailableProviders] = useState<Record<string, AIProvider>>({})
  const [showProviderInfo, setShowProviderInfo] = useState(false)
  const [customSearchQuery, setCustomSearchQuery] = useState('')
  const [customSearchResults, setCustomSearchResults] = useState<any>(null)
  const [isCustomSearching, setIsCustomSearching] = useState(false)
  
  const suggestedQuestions = [
    "What are the payment terms across these contracts?",
    "Compare the coverage differences between these payors",
    "What are the key exclusions mentioned in these contracts?",
    "Summarize the renewal terms and conditions",
    "What value-based care provisions are included?",
    "Identify any risk-sharing arrangements"
  ]

  // Fetch available AI providers
  const fetchProviders = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/ai/providers')
      if (response.ok) {
        const data = await response.json()
        setAvailableProviders(data.providers || {})
      }
    } catch (error) {
      console.error('Error fetching AI providers:', error)
    }
  }

  useEffect(() => {
    // Get selected contracts from navigation state
    const contracts = location.state?.selectedContracts || []
    setSelectedContracts(contracts)

    // Fetch available AI providers
    fetchProviders()

    // Add welcome message
    if (contracts.length > 0) {
      setMessages([{
        id: '1',
        type: 'answer',
        content: `Hello! I'm ready to help you analyze ${contracts.length} selected contract${contracts.length > 1 ? 's' : ''} using Azure OpenAI technology. 

**Available Features:**
🤖 **Conversational AI**: Ask detailed questions about your contracts
🔍 **Custom Search**: Search across all contracts using natural language (when Azure OpenAI is selected)
📊 **Contract Analysis**: Compare terms, identify risks, and extract key insights

You can ask me questions about contract terms, payment models, coverage details, or any other aspects of these documents. If Azure OpenAI is configured, you'll also have access to advanced semantic search capabilities.`,
        timestamp: new Date(),
        provider: 'system'
      }])
    }
  }, [location.state])

  const handleCustomSearch = async () => {
    if (!customSearchQuery.trim() || isCustomSearching) return

    setIsCustomSearching(true)
    try {
      const formData = new FormData()
      formData.append('query', customSearchQuery)
      formData.append('provider', selectedProvider)
      formData.append('limit', '10')
      formData.append('threshold', '0.7')

      const response = await fetch('http://localhost:8000/api/ai/custom-search', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      setCustomSearchResults(data)
      
      // Add search results as a message
      const searchMessage: ChatMessage = {
        id: Date.now().toString(),
        type: 'answer',
        content: `🔍 **Custom Search Results for "${customSearchQuery}"**\n\n${data.ai_summary}\n\n**Found ${data.results_count} relevant contracts:**\n${data.contracts.map((c: any) => `• ${c.contract_filename} (${c.payor}) - ${(c.similarity * 100).toFixed(1)}% match`).join('\n')}`,
        timestamp: new Date(),
        provider: data.model_used
      }
      setMessages(prev => [...prev, searchMessage])
      setCustomSearchQuery('')
      
    } catch (error) {
      console.error('Custom search failed:', error)
      const errorMessage: ChatMessage = {
        id: Date.now().toString(),
        type: 'answer',
        content: `❌ **Custom Search Failed**\n\nSorry, I couldn't perform the custom search for "${customSearchQuery}". Please try again or contact support if the issue persists.`,
        timestamp: new Date(),
        provider: 'error'
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsCustomSearching(false)
    }
  }

  const handleSendQuestion = async () => {
    if (!currentQuestion.trim() || isLoading) return

    const questionMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'question',
      content: currentQuestion,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, questionMessage])
    const question = currentQuestion
    setCurrentQuestion('')
    setIsLoading(true)

    try {
      // Enhanced AI chat API call with comprehensive context
      const formData = new FormData()
      formData.append('question', question)
      formData.append('provider', selectedProvider)
      
      // Add contract IDs for context
      selectedContracts.forEach(contract => {
        formData.append('contract_ids', contract.document_id)
      })

      const response = await fetch('http://localhost:8000/api/ai/chat', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      
      const answerMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'answer',
        content: data.response,
        timestamp: new Date(),
        provider: data.provider
      }
      setMessages(prev => [...prev, answerMessage])
      
      // Log successful AI interaction
      console.log('✅ AI Response received:', {
        provider: data.provider,
        contracts_analyzed: data.contracts_analyzed,
        context_provided: data.context_provided
      })
      
    } catch (error) {
      console.error('Error getting AI response:', error)
      
      // Enhanced fallback response with actual contract information
      const contractNames = selectedContracts.map(c => c.original_filename).join(', ')
      const payors = [...new Set(selectedContracts.map(c => c.payor))].join(', ')
      
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'answer',
        content: `I apologize, but I'm having trouble connecting to the AI service right now. 

**Your question was:** "${question}"

**Contracts in context:** ${contractNames}
**Payors:** ${payors}

**Here's what I would typically analyze for you:**

🔍 **Contract Analysis Capabilities:**
- Payment terms and reimbursement structures
- Coverage policies and exclusions
- Contract renewal and termination clauses  
- Value-based care arrangements
- Risk-sharing provisions
- Compliance and regulatory requirements

💡 **For questions like yours, I would:**
- Extract relevant contract sections
- Compare terms across different payors
- Identify potential risks or opportunities
- Suggest optimization strategies
- Highlight compliance considerations

**To enable full AI analysis:** Please ensure the Azure OpenAI service is properly configured with valid API credentials.

Please try again in a moment, or rephrase your question for better results.`,
        timestamp: new Date(),
        provider: 'enhanced_fallback'
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendQuestion()
    }
  }

  if (selectedContracts.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="text-center">
            <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">No Contracts Selected</h1>
            <p className="text-gray-600 mb-6">Please go back to the insights page and select contracts to analyze.</p>
            <button
              onClick={() => navigate('/insights')}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Insights
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />
      
      {/* Selected Contracts Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <button
                onClick={() => navigate('/insights')}
                className="inline-flex items-center text-gray-600 hover:text-gray-900 mr-4"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back
              </button>
              <h1 className="text-2xl font-bold text-gray-900">Contract Analysis - Conversational AI</h1>
            </div>
            <div className="text-sm text-gray-600">
              {selectedContracts.length} contract{selectedContracts.length > 1 ? 's' : ''} selected
            </div>
          </div>
          
          {/* Selected Contracts List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {selectedContracts.map((contract) => (
              <div key={contract._id} className="bg-gray-50 rounded-lg p-4 border">
                <div className="flex items-start space-x-3">
                  <div className="bg-blue-100 p-2 rounded-lg flex-shrink-0">
                    <FileText className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-medium text-gray-900 truncate">
                      {contract.original_filename}
                    </h3>
                    <div className="mt-1 flex items-center space-x-2 text-xs text-gray-500">
                      <span className="flex items-center">
                        <Building2 className="h-3 w-3 mr-1" />
                        {contract.payor}
                      </span>
                      <span className="flex items-center">
                        <Calendar className="h-3 w-3 mr-1" />
                        {new Date(contract.upload_date).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-gray-500">
                      {(contract.file_size / (1024 * 1024)).toFixed(2)} MB
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Chat Interface */}
      <div className="flex-1 max-w-6xl mx-auto w-full px-4 py-6 flex flex-col">
        {/* Messages Area */}
        <div className="flex-1 bg-white rounded-2xl shadow-lg mb-6 flex flex-col">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <MessageSquare className="h-5 w-5 mr-2 text-blue-600" />
              Questions & Answers
            </h2>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.type === 'question' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-3xl ${
                    message.type === 'question'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-900'
                  } rounded-2xl px-6 py-4`}
                >
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      {message.type === 'question' ? (
                        <User className="h-5 w-5" />
                      ) : (
                        <Bot className="h-5 w-5" />
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm opacity-75 mb-1 flex items-center space-x-2">
                        <span>{message.type === 'question' ? 'You' : 'AI Assistant'}</span>
                        {message.type === 'answer' && message.provider && (
                          <span className="text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded">
                            via {message.provider}
                          </span>
                        )}
                      </div>
                      <div className="whitespace-pre-wrap">{message.content}</div>
                      <div className="text-xs opacity-60 mt-2">
                        {message.timestamp.toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 text-gray-900 rounded-2xl px-6 py-4 max-w-3xl">
                  <div className="flex items-center space-x-3">
                    <Bot className="h-5 w-5 flex-shrink-0" />
                    <div>
                      <div className="text-sm opacity-75 mb-1">AI Assistant</div>
                      <div className="flex items-center space-x-2">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Analyzing contracts...</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Question Input */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          {/* AI Provider Selector */}
          <div className="mb-4 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-700">AI Provider:</h3>
              <button
                onClick={() => setShowProviderInfo(!showProviderInfo)}
                className="text-xs text-blue-600 hover:text-blue-800"
              >
                {showProviderInfo ? 'Hide' : 'Show'} Details
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <button
                onClick={() => setSelectedProvider('auto')}
                className={`p-2 rounded-lg text-sm transition-colors ${
                  selectedProvider === 'auto'
                    ? 'bg-blue-100 text-blue-800 border-blue-300'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                } border`}
              >
                🤖 Auto (Best Available)
              </button>
              
              {Object.entries(availableProviders).map(([key, provider]) => (
                <button
                  key={key}
                  onClick={() => setSelectedProvider(key)}
                  disabled={!provider.available}
                  className={`p-2 rounded-lg text-sm transition-colors ${
                    selectedProvider === key
                      ? 'bg-blue-100 text-blue-800 border-blue-300'
                      : provider.available
                      ? 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                      : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                  } border`}
                >
                  {key === 'azure_openai' && '�'}
                  {key === 'enhanced_mock' && '🧪'}
                  {' '}
                  {provider.name}
                  {!provider.available && ' (unavailable)'}
                  {provider.primary && provider.available && ' ⭐'}
                </button>
              ))}
            </div>
            
            {showProviderInfo && (
              <div className="mt-3 space-y-2">
                {Object.entries(availableProviders).map(([key, provider]) => (
                  <div key={key} className="text-xs bg-white p-3 rounded border">
                    <div className="font-medium text-gray-900">{provider.name}</div>
                    <div className="text-gray-600 mt-1">{provider.description}</div>
                    <div className="text-gray-500 mt-1">
                      <span className="font-medium">Cost:</span> {provider.cost}
                    </div>
                    {!provider.available && (
                      <div className="text-orange-600 mt-1">
                        <span className="font-medium">Setup:</span> {provider.setup}
                      </div>
                    )}
                    {provider.models && provider.models.length > 0 && (
                      <div className="text-green-600 mt-1">
                        <span className="font-medium">Models:</span> {provider.models.join(', ')}
                      </div>
                    )}
                    {provider.features && provider.features.length > 0 && (
                      <div className="text-blue-600 mt-1">
                        <span className="font-medium">Features:</span> {provider.features.join(', ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Custom Search Section - Azure OpenAI Powered */}
          {selectedProvider === 'azure_openai' && availableProviders.azure_openai?.available && (
            <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h3 className="text-sm font-medium text-blue-900 mb-3 flex items-center">
                🔍 Custom Search with Azure OpenAI
                <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Premium Feature</span>
              </h3>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={customSearchQuery}
                  onChange={(e) => setCustomSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleCustomSearch()}
                  placeholder="Search across all contracts using natural language..."
                  className="flex-1 px-3 py-2 border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  disabled={isCustomSearching}
                />
                <button
                  onClick={handleCustomSearch}
                  disabled={!customSearchQuery.trim() || isCustomSearching}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2 text-sm"
                >
                  {isCustomSearching ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MessageSquare className="h-4 w-4" />
                  )}
                  <span>{isCustomSearching ? 'Searching...' : 'Search'}</span>
                </button>
              </div>
              <div className="mt-2 text-xs text-blue-700">
                Semantic search across all uploaded contracts using Azure OpenAI embeddings and intelligent analysis
              </div>
            </div>
          )}
          
          {/* Suggested Questions */}
          {messages.length <= 1 && (
            <div className="mb-4">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Suggested Questions:</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {suggestedQuestions.map((question, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentQuestion(question)}
                    className="text-left text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 p-2 rounded-lg transition-colors border border-blue-200 hover:border-blue-300"
                  >
                    {question}
                  </button>
                ))}
              </div>
              <hr className="my-4" />
            </div>
          )}
          
          <div className="flex space-x-4">
            <div className="flex-1">
              <textarea
                value={currentQuestion}
                onChange={(e) => setCurrentQuestion(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask me anything about your selected contracts... (e.g., 'What are the payment terms in these contracts?' or 'Compare the coverage between these payors')"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                rows={3}
                disabled={isLoading}
              />
            </div>
            <button
              onClick={handleSendQuestion}
              disabled={!currentQuestion.trim() || isLoading}
              className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>Send</span>
            </button>
          </div>
          
          <div className="mt-3 text-xs text-gray-500">
            Press Enter to send, Shift+Enter for new line
          </div>
        </div>
      </div>
    </div>
  )
}
