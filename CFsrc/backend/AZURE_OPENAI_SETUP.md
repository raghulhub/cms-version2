# Azure OpenAI Integration Guide

This guide explains how to set up Azure OpenAI for embeddings and retrieval in your contract management system.

## Prerequisites

1. **Azure Subscription**: You need an active Azure subscription
2. **Azure CLI**: Install Azure CLI for easy credential management
3. **Azure OpenAI Resource**: Create an Azure OpenAI resource (can be done via CLI or portal)
4. **Model Deployments**: Deploy the required models

## Quick Start with Azure CLI

### Step 1: Install and Setup Azure CLI

```bash
# Install Azure CLI (macOS)
brew install azure-cli

# Login to your Azure account
az login

# Set your subscription (if you have multiple)
az account set --subscription "your-subscription-id"
```

### Step 2: Create Azure OpenAI Resource (if needed)

```bash
# Create a resource group (if you don't have one)
az group create --name "rg-openai-demo" --location "eastus"

# Create Azure OpenAI resource
az cognitiveservices account create \
  --name "openai-contract-demo" \
  --resource-group "rg-openai-demo" \
  --location "eastus" \
  --kind "OpenAI" \
  --sku "S0"
```

### Step 3: Deploy Required Models

```bash
# Deploy embedding model
az cognitiveservices account deployment create \
  --name "openai-contract-demo" \
  --resource-group "rg-openai-demo" \
  --deployment-name "text-embedding-ada-002" \
  --model-name "text-embedding-ada-002" \
  --model-version "2" \
  --model-format "OpenAI" \
  --sku-capacity 1 \
  --sku-name "Standard"

# Deploy chat model (GPT-4o)
az cognitiveservices account deployment create \
  --name "openai-contract-demo" \
  --resource-group "rg-openai-demo" \
  --deployment-name "gpt-4o" \
  --model-name "gpt-4o" \
  --model-version "2024-05-13" \
  --model-format "OpenAI" \
  --sku-capacity 1 \
  --sku-name "Standard"
```

## Configuration Steps

### Option 1: Automated Setup (Recommended)

I've created an automated setup script that handles everything for you:

```bash
cd /path/to/your/backend
./setup_azure_openai.sh
```

This script will:
- ✅ Check if Azure CLI is installed and you're logged in
- ✅ List existing Azure OpenAI resources or help create new ones
- ✅ Deploy required models (text-embedding-ada-002 and gpt-4o/gpt-35-turbo)
- ✅ Get API keys and endpoints automatically
- ✅ Update your .env file with the correct values
- ✅ Test the configuration

### Option 2: Manual Setup

If you prefer to set up manually, follow these steps:

### 1. Get Azure OpenAI Credentials

You can get your credentials in two ways:

#### Option A: Using Azure CLI (Recommended)

1. **Install Azure CLI** (if not already installed):
   ```bash
   # macOS
   brew install azure-cli
   
   # Or download from: https://docs.microsoft.com/en-us/cli/azure/install-azure-cli
   ```

2. **Login to Azure**:
   ```bash
   az login
   ```
   This will open your browser to authenticate with your Azure account.

3. **List your Azure OpenAI resources**:
   ```bash
   # List all cognitive services (includes Azure OpenAI)
   az cognitiveservices account list --query "[?kind=='OpenAI']" --output table
   ```

4. **Get your API keys**:
   ```bash
   # Replace 'your-resource-name' and 'your-resource-group' with actual values
   az cognitiveservices account keys list \
     --name "your-resource-name" \
     --resource-group "your-resource-group"
   ```

5. **Get your endpoint**:
   ```bash
   az cognitiveservices account show \
     --name "your-resource-name" \
     --resource-group "your-resource-group" \
     --query "properties.endpoint" --output tsv
   ```

6. **List your model deployments**:
   ```bash
   az cognitiveservices account deployment list \
     --name "your-resource-name" \
     --resource-group "your-resource-group" \
     --output table
   ```

#### Option B: Using Azure Portal (Manual)

1. **API Key**: Go to "Keys and Endpoint" → Copy one of the keys
2. **Endpoint**: Copy the endpoint URL (e.g., `https://your-resource.openai.azure.com/`)
3. **Deployment Names**: Note the deployment names for your models

### 2. Update Environment Variables

#### Option A: Automatic Configuration with Azure CLI

Use this script to automatically populate your `.env` file:

```bash
# Set your Azure OpenAI resource details
RESOURCE_NAME="your-resource-name"
RESOURCE_GROUP="your-resource-group"

# Get endpoint
ENDPOINT=$(az cognitiveservices account show \
  --name "$RESOURCE_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --query "properties.endpoint" --output tsv)

# Get API key
API_KEY=$(az cognitiveservices account keys list \
  --name "$RESOURCE_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --query "key1" --output tsv)

# Update .env file
cat >> .env << EOF

# Azure OpenAI Configuration (Auto-generated)
AZURE_OPENAI_API_KEY=$API_KEY
AZURE_OPENAI_ENDPOINT=$ENDPOINT
EMBEDDING_MODEL=text-embedding-ada-002
AZURE_OPENAI_MODEL=gpt-4o
API_VERSION=2024-02-01
EMBD_DIM=1536
EOF

echo "✅ Environment variables updated in .env file"
```

#### Option B: Manual Configuration

Edit the `.env` file in the backend directory and update these values:

```bash
# Azure OpenAI Configuration
AZURE_OPENAI_API_KEY=your_actual_api_key_here
AZURE_OPENAI_ENDPOINT=https://your-resource-name.openai.azure.com/
EMBEDDING_MODEL=text-embedding-ada-002
AZURE_OPENAI_MODEL=gpt-4o
API_VERSION=2024-02-01
EMBD_DIM=1536
```

**Important Notes:**
- Replace `your_actual_api_key_here` with your actual Azure OpenAI API key
- Replace `your-resource-name` with your actual Azure OpenAI resource name
- Make sure the deployment names match exactly what you created in Azure
- `EMBD_DIM=1536` is correct for `text-embedding-ada-002`

### 3. Test the Configuration

Run the test script to verify your setup:

```bash
cd /path/to/backend
source .venv/bin/activate
python test_azure_openai.py
```

This will test:
- ✅ Environment variables configuration
- ✅ Azure OpenAI embedding service
- ✅ Azure OpenAI chat service

## Features Enabled

Once Azure OpenAI is configured, the following features will be available:

### 1. **Smart Document Embeddings**
- Automatic embedding generation when uploading contracts
- High-quality vector representations using Azure OpenAI's `text-embedding-ada-002`
- Storage in PostgreSQL with pgvector for fast similarity search

### 2. **Semantic Search**
- Natural language search across contracts
- Find similar contract clauses and terms
- Contextual understanding of legal documents

### 3. **AI-Powered Contract Analysis**
- Contract summarization
- Key clause extraction
- Risk assessment
- Contract comparison

### 4. **Intelligent Q&A**
- Ask questions about contracts in natural language
- Get AI-powered responses based on your contract database
- Retrieval-Augmented Generation (RAG) for accurate answers

## API Endpoints

The following API endpoints will use Azure OpenAI:

- `POST /api/files/upload` - Generates embeddings for uploaded contracts
- `POST /api/contracts/search/semantic` - Semantic search using embeddings
- `POST /api/ai/question` - AI-powered Q&A with retrieval
- `POST /api/contracts/analyze` - Contract analysis features

## Troubleshooting

### Common Issues

1. **"Authentication failed"**
   - Check your API key is correct
   - Verify the endpoint URL is correct
   - Ensure your Azure OpenAI resource is active

2. **"Model not found"**
   - Verify deployment names match exactly
   - Check that models are successfully deployed in Azure
   - Wait for deployment to complete if recently created

3. **"Quota exceeded"**
   - Check your Azure OpenAI quota limits
   - Consider upgrading your pricing tier
   - Monitor usage in Azure portal

4. **"Embedding dimensions mismatch"**
   - Ensure `EMBD_DIM=1536` for `text-embedding-ada-002`
   - If using a different embedding model, update the dimension accordingly

### Test Commands

```bash
# Test just the environment variables
python -c "from test_azure_openai import test_environment_variables; test_environment_variables()"

# Test just the embedding service
python -c "import asyncio; from test_azure_openai import test_embedding_service; asyncio.run(test_embedding_service())"

# Full integration test
python test_azure_openai.py
```

### Useful Azure CLI Commands

```bash
# Login to Azure
az login

# List all subscriptions
az account list --output table

# Set active subscription
az account set --subscription "your-subscription-id"

# List all Azure OpenAI resources
az cognitiveservices account list --query "[?kind=='OpenAI']" --output table

# Get resource details
az cognitiveservices account show \
  --name "your-resource-name" \
  --resource-group "your-resource-group"

# List model deployments
az cognitiveservices account deployment list \
  --name "your-resource-name" \
  --resource-group "your-resource-group" \
  --output table

# Get API keys
az cognitiveservices account keys list \
  --name "your-resource-name" \
  --resource-group "your-resource-group"

# Check quota and usage
az cognitiveservices usage list \
  --location "eastus" \
  --output table
```

## Cost Considerations

- **Embeddings**: ~$0.0001 per 1K tokens
- **Chat Completions**: Varies by model (GPT-4o is more expensive than GPT-3.5-turbo)
- **Storage**: PostgreSQL storage for vectors (minimal cost)

Monitor your usage in the Azure portal to track costs.

## Security Best Practices

1. **Never commit API keys to version control**
2. **Use environment variables for all credentials**
3. **Rotate API keys regularly**
4. **Monitor API usage for unusual activity**
5. **Use network security groups to restrict access**

## Next Steps

After successful setup:

1. Upload some sample contracts to test embedding generation
2. Try semantic search to find similar contract clauses
3. Use the AI Q&A feature to ask questions about your contracts
4. Explore contract analysis features for automated insights

For support, check the Azure OpenAI documentation or contact your Azure support team.
