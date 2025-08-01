import React, { useState, useRef } from 'react'
import Header from '../components/Header'
import { Upload, FileText, CheckCircle, AlertCircle, X, Loader2, ChevronDown } from 'lucide-react'
import usePayors from '../hooks/usePayors'

interface UploadResult {
  success: boolean
  filename: string
  textExtracted: boolean
  embeddingsGenerated: boolean
  searchable: boolean
  wordCount: number
  characterCount: number
  error?: string
}

interface UploadState {
  file: File | null
  uploading: boolean
  result: UploadResult | null
  error: string | null
}

export default function UploadPage() {
  const { payors, loading: payorsLoading, error: payorsError } = usePayors()
  
  const [uploadState, setUploadState] = useState<UploadState>({
    file: null,
    uploading: false,
    result: null,
    error: null
  })
  
  const [formData, setFormData] = useState({
    payorId: '',
    financialClasses: [''],
    taxonomies: ['']
  })
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setUploadState(prev => ({ ...prev, file, error: null, result: null }))
    }
  }

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const file = event.dataTransfer.files?.[0]
    if (file && file.type === 'application/pdf') {
      setUploadState(prev => ({ ...prev, file, error: null, result: null }))
    } else {
      setUploadState(prev => ({ ...prev, error: 'Please select a PDF file' }))
    }
  }

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
  }

  const addFinancialClass = () => {
    setFormData(prev => ({
      ...prev,
      financialClasses: [...prev.financialClasses, '']
    }))
  }

  const removeFinancialClass = (index: number) => {
    setFormData(prev => ({
      ...prev,
      financialClasses: prev.financialClasses.filter((_, i) => i !== index)
    }))
  }

  const updateFinancialClass = (index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      financialClasses: prev.financialClasses.map((item, i) => i === index ? value : item)
    }))
  }

  const addTaxonomy = () => {
    setFormData(prev => ({
      ...prev,
      taxonomies: [...prev.taxonomies, '']
    }))
  }

  const removeTaxonomy = (index: number) => {
    setFormData(prev => ({
      ...prev,
      taxonomies: prev.taxonomies.filter((_, i) => i !== index)
    }))
  }

  const updateTaxonomy = (index: number, value: string) => {
    setFormData(prev => ({
      ...prev,
      taxonomies: prev.taxonomies.map((item, i) => i === index ? value : item)
    }))
  }

  const handleUpload = async () => {
    if (!uploadState.file || !formData.payorId.trim()) {
      setUploadState(prev => ({ ...prev, error: 'Please select a file and choose a payor' }))
      return
    }

    setUploadState(prev => ({ ...prev, uploading: true, error: null }))

    try {
      const formDataToSend = new FormData()
      formDataToSend.append('file', uploadState.file)
      
      // Find the selected payor name from the payors list
      const selectedPayor = payors.find(p => p._id === formData.payorId)
      const payorName = selectedPayor ? selectedPayor.name : formData.payorId
      
      formDataToSend.append('payor', payorName)
      formDataToSend.append('financialClasses', JSON.stringify(formData.financialClasses.filter(fc => fc.trim())))
      formDataToSend.append('taxonomies', JSON.stringify(formData.taxonomies.filter(t => t.trim())))

      const response = await fetch('http://localhost:8001/api/files/upload', {
        method: 'POST',
        body: formDataToSend
      })

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`)
      }

      const result = await response.json()
      
      setUploadState(prev => ({
        ...prev,
        uploading: false,
        result: {
          success: true,
          filename: result.fileName,
          textExtracted: result.metadata?.textExtraction?.success || false,
          embeddingsGenerated: result.metadata?.embeddings?.generated || false,
          searchable: result.metadata?.embeddings?.generated || false,
          wordCount: result.metadata?.textExtraction?.wordCount || 0,
          characterCount: result.metadata?.textExtraction?.characterCount || 0
        }
      }))
      
      // Reset form
      setFormData({ payorId: '', financialClasses: [''], taxonomies: [''] })
      setUploadState(prev => ({ ...prev, file: null }))
      
    } catch (error) {
      setUploadState(prev => ({
        ...prev,
        uploading: false,
        error: error instanceof Error ? error.message : 'Upload failed'
      }))
    }
  }

  const resetUpload = () => {
    setUploadState({ file: null, uploading: false, result: null, error: null })
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Upload Contracts</h1>
          <p className="text-gray-600">Upload PDF contracts for automatic text extraction and AI-powered vector embedding generation</p>
        </div>

        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-8">
          {/* File Upload Area */}
          <div 
            className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
              uploadState.file ? 'border-green-400 bg-green-50' : 'border-gray-300 hover:border-blue-400'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
          >
            {uploadState.file ? (
              <div>
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">File Selected</h3>
                <p className="text-gray-600 mb-4">{uploadState.file.name}</p>
                <button 
                  onClick={resetUpload}
                  className="text-blue-600 hover:text-blue-700 underline"
                >
                  Choose Different File
                </button>
              </div>
            ) : (
              <div>
                <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Drop PDF here or click to upload</h3>
                <p className="text-gray-600 mb-4">Support for PDF files up to 5MB</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Choose PDF File
                </button>
              </div>
            )}
          </div>

          {/* Form Fields */}
          {uploadState.file && (
            <div className="mt-8 space-y-6">
              <div>
                <label htmlFor="payor" className="block text-sm font-medium text-gray-700 mb-2">
                  Payor Name *
                </label>
                {payorsError && (
                  <div className="mb-2 p-2 bg-red-50 border border-red-200 rounded text-red-600 text-sm">
                    Failed to load payors: {payorsError}
                  </div>
                )}
                <div className="relative">
                  <select
                    id="payor"
                    value={formData.payorId}
                    onChange={(e) => setFormData(prev => ({ ...prev, payorId: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
                    required
                    disabled={payorsLoading}
                  >
                    <option value="">
                      {payorsLoading ? "Loading payors..." : "Select a payor"}
                    </option>
                    {payors.map((payor) => (
                      <option key={payor._id} value={payor._id}>
                        {payor.name} ({payor.code})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Financial Classes
                </label>
                {formData.financialClasses.map((fc, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={fc}
                      onChange={(e) => updateFinancialClass(index, e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter financial class (e.g., Software, License)"
                    />
                    {formData.financialClasses.length > 1 && (
                      <button
                        onClick={() => removeFinancialClass(index)}
                        className="px-3 py-2 text-red-600 hover:text-red-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  onClick={addFinancialClass}
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                >
                  + Add Financial Class
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Taxonomies
                </label>
                {formData.taxonomies.map((taxonomy, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={taxonomy}
                      onChange={(e) => updateTaxonomy(index, e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter taxonomy (e.g., Technology, B2B)"
                    />
                    {formData.taxonomies.length > 1 && (
                      <button
                        onClick={() => removeTaxonomy(index)}
                        className="px-3 py-2 text-red-600 hover:text-red-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  onClick={addTaxonomy}
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                >
                  + Add Taxonomy
                </button>
              </div>

              <button
                onClick={handleUpload}
                disabled={uploadState.uploading || !formData.payorId.trim()}
                className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                {uploadState.uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing Contract...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    Upload & Process Contract
                  </>
                )}
              </button>
            </div>
          )}

          {/* Error Display */}
          {uploadState.error && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-500" />
                <p className="text-red-700 font-medium">Upload Error</p>
              </div>
              <p className="text-red-600 mt-1">{uploadState.error}</p>
            </div>
          )}

          {/* Success Display */}
          {uploadState.result && (
            <div className="mt-6 p-6 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle className="h-6 w-6 text-green-500" />
                <h3 className="text-lg font-semibold text-green-800">Contract Uploaded Successfully!</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-medium text-gray-700">File:</p>
                  <p className="text-gray-600">{uploadState.result.filename}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">Text Extracted:</p>
                  <p className={uploadState.result.textExtracted ? 'text-green-600' : 'text-red-600'}>
                    {uploadState.result.textExtracted ? '✓ Success' : '✗ Failed'}
                  </p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">Vector Embeddings:</p>
                  <p className={uploadState.result.embeddingsGenerated ? 'text-green-600' : 'text-red-600'}>
                    {uploadState.result.embeddingsGenerated ? '✓ Generated' : '✗ Failed'}
                  </p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">Searchable:</p>
                  <p className={uploadState.result.searchable ? 'text-green-600' : 'text-red-600'}>
                    {uploadState.result.searchable ? '✓ Ready for Search' : '✗ Not Searchable'}
                  </p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">Word Count:</p>
                  <p className="text-gray-600">{uploadState.result.wordCount.toLocaleString()}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">Character Count:</p>
                  <p className="text-gray-600">{uploadState.result.characterCount.toLocaleString()}</p>
                </div>
              </div>
              
              <div className="mt-4 pt-4 border-t border-green-200">
                <p className="text-green-700 text-sm">
                  <strong>✓ Contract stored in application folder</strong><br />
                  <strong>✓ Vector embeddings generated with Llama AI</strong><br />
                  <strong>✓ Embeddings stored in PostgreSQL database</strong><br />
                  <strong>✓ Contract is now searchable via semantic search</strong>
                </p>
              </div>
            </div>
          )}

          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="bg-blue-100 p-3 rounded-lg w-fit mx-auto mb-3">
                <FileText className="h-6 w-6 text-blue-600" />
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Smart Processing</h4>
              <p className="text-sm text-gray-600">AI extracts text and generates vector embeddings automatically</p>
            </div>
            
            <div className="text-center">
              <div className="bg-green-100 p-3 rounded-lg w-fit mx-auto mb-3">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Local Storage</h4>
              <p className="text-sm text-gray-600">Files stored in application folder with PostgreSQL embeddings</p>
            </div>
            
            <div className="text-center">
              <div className="bg-purple-100 p-3 rounded-lg w-fit mx-auto mb-3">
                <Upload className="h-6 w-6 text-purple-600" />
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Instant Search</h4>
              <p className="text-sm text-gray-600">Contracts become searchable immediately after upload</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
