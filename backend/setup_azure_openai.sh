#!/bin/bash

# Azure OpenAI Setup Script
# This script helps you configure Azure OpenAI for your contract management project

set -e

echo "🚀 Azure OpenAI Setup for Contract Management"
echo "============================================="

# Check if Azure CLI is installed
if ! command -v az &> /dev/null; then
    echo "❌ Azure CLI is not installed."
    echo "Please install it first:"
    echo "  macOS: brew install azure-cli"
    echo "  Other: https://docs.microsoft.com/en-us/cli/azure/install-azure-cli"
    exit 1
fi

# Check if user is logged in
if ! az account show &> /dev/null; then
    echo "🔐 Please login to Azure first:"
    az login
fi

echo ""
echo "📋 Current Azure subscription:"
az account show --query "{Name:name, ID:id}" --output table

echo ""
read -p "Do you want to continue with this subscription? (y/n): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Please set the correct subscription:"
    echo "  az account set --subscription 'your-subscription-id'"
    exit 1
fi

# List existing Azure OpenAI resources
echo ""
echo "🔍 Looking for existing Azure OpenAI resources..."
EXISTING_RESOURCES=$(az cognitiveservices account list --query "[?kind=='OpenAI'].[name,resourceGroup,location]" --output table)

if [ -z "$EXISTING_RESOURCES" ] || [ "$EXISTING_RESOURCES" = "[]" ]; then
    echo "❌ No Azure OpenAI resources found."
    echo ""
    read -p "Do you want to create a new Azure OpenAI resource? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        # Create new resource
        echo ""
        read -p "Enter resource group name (or press Enter for 'rg-openai-contract'): " RESOURCE_GROUP
        RESOURCE_GROUP=${RESOURCE_GROUP:-rg-openai-contract}
        
        read -p "Enter resource name (or press Enter for 'openai-contract-demo'): " RESOURCE_NAME
        RESOURCE_NAME=${RESOURCE_NAME:-openai-contract-demo}
        
        read -p "Enter location (or press Enter for 'eastus'): " LOCATION
        LOCATION=${LOCATION:-eastus}
        
        echo ""
        echo "🏗️ Creating resource group: $RESOURCE_GROUP"
        az group create --name "$RESOURCE_GROUP" --location "$LOCATION" || true
        
        echo "🏗️ Creating Azure OpenAI resource: $RESOURCE_NAME"
        az cognitiveservices account create \
          --name "$RESOURCE_NAME" \
          --resource-group "$RESOURCE_GROUP" \
          --location "$LOCATION" \
          --kind "OpenAI" \
          --sku "S0"
        
        echo "⏳ Waiting for resource to be ready..."
        sleep 30
        
        echo "🤖 Deploying text-embedding-ada-002 model..."
        az cognitiveservices account deployment create \
          --name "$RESOURCE_NAME" \
          --resource-group "$RESOURCE_GROUP" \
          --deployment-name "text-embedding-ada-002" \
          --model-name "text-embedding-ada-002" \
          --model-version "2" \
          --model-format "OpenAI" \
          --sku-capacity 1 \
          --sku-name "Standard"
        
        echo "🤖 Deploying gpt-4o model..."
        az cognitiveservices account deployment create \
          --name "$RESOURCE_NAME" \
          --resource-group "$RESOURCE_GROUP" \
          --deployment-name "gpt-4o" \
          --model-name "gpt-4o" \
          --model-version "2024-05-13" \
          --model-format "OpenAI" \
          --sku-capacity 1 \
          --sku-name "Standard" || {
            echo "⚠️ GPT-4o deployment failed, trying GPT-3.5-turbo instead..."
            az cognitiveservices account deployment create \
              --name "$RESOURCE_NAME" \
              --resource-group "$RESOURCE_GROUP" \
              --deployment-name "gpt-35-turbo" \
              --model-name "gpt-35-turbo" \
              --model-version "0613" \
              --model-format "OpenAI" \
              --sku-capacity 1 \
              --sku-name "Standard"
        }
    else
        echo "Please create an Azure OpenAI resource first and run this script again."
        exit 1
    fi
else
    echo "✅ Found existing Azure OpenAI resources:"
    echo "$EXISTING_RESOURCES"
    echo ""
    
    # Let user select a resource
    RESOURCES=($(az cognitiveservices account list --query "[?kind=='OpenAI'].name" --output tsv))
    RESOURCE_GROUPS=($(az cognitiveservices account list --query "[?kind=='OpenAI'].resourceGroup" --output tsv))
    
    if [ ${#RESOURCES[@]} -eq 1 ]; then
        RESOURCE_NAME=${RESOURCES[0]}
        RESOURCE_GROUP=${RESOURCE_GROUPS[0]}
        echo "Using resource: $RESOURCE_NAME in resource group: $RESOURCE_GROUP"
    else
        echo "Multiple resources found. Please select one:"
        for i in "${!RESOURCES[@]}"; do
            echo "  $((i+1)). ${RESOURCES[i]} (${RESOURCE_GROUPS[i]})"
        done
        
        read -p "Enter selection (1-${#RESOURCES[@]}): " SELECTION
        RESOURCE_NAME=${RESOURCES[$((SELECTION-1))]}
        RESOURCE_GROUP=${RESOURCE_GROUPS[$((SELECTION-1))]}
    fi
fi

echo ""
echo "🔑 Getting credentials for: $RESOURCE_NAME"

# Get endpoint and API key
ENDPOINT=$(az cognitiveservices account show \
  --name "$RESOURCE_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --query "properties.endpoint" --output tsv)

API_KEY=$(az cognitiveservices account keys list \
  --name "$RESOURCE_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --query "key1" --output tsv)

echo "✅ Endpoint: $ENDPOINT"
echo "✅ API Key: ${API_KEY:0:8}..."

# Check deployments
echo ""
echo "🤖 Checking model deployments..."
DEPLOYMENTS=$(az cognitiveservices account deployment list \
  --name "$RESOURCE_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --query "[].{Name:name, Model:properties.model.name, Status:provisioningState}" \
  --output table)

echo "$DEPLOYMENTS"

# Determine chat model
if echo "$DEPLOYMENTS" | grep -q "gpt-4o"; then
    CHAT_MODEL="gpt-4o"
elif echo "$DEPLOYMENTS" | grep -q "gpt-35-turbo"; then
    CHAT_MODEL="gpt-35-turbo"
else
    echo "⚠️ No chat model found. Please deploy gpt-4o or gpt-35-turbo manually."
    CHAT_MODEL="gpt-4o"
fi

# Update .env file
echo ""
echo "📝 Updating .env file..."

# Backup existing .env if it exists
if [ -f .env ]; then
    cp .env .env.backup.$(date +%Y%m%d_%H%M%S)
    echo "✅ Backup created: .env.backup.$(date +%Y%m%d_%H%M%S)"
fi

# Remove existing Azure OpenAI configuration
if [ -f .env ]; then
    grep -v "AZURE_OPENAI\|EMBEDDING_MODEL\|API_VERSION\|EMBD_DIM" .env > .env.tmp || true
    mv .env.tmp .env
fi

# Add new configuration
cat >> .env << EOF

# Azure OpenAI Configuration (Generated on $(date))
AZURE_OPENAI_API_KEY=$API_KEY
AZURE_OPENAI_ENDPOINT=$ENDPOINT
EMBEDDING_MODEL=text-embedding-ada-002
AZURE_OPENAI_MODEL=$CHAT_MODEL
API_VERSION=2024-02-01
EMBD_DIM=1536
EOF

echo "✅ Environment variables updated in .env file"

# Test the configuration
echo ""
echo "🧪 Testing configuration..."
if command -v python &> /dev/null; then
    python test_azure_openai.py
else
    echo "⚠️ Python not found. Please run 'python test_azure_openai.py' manually to test."
fi

echo ""
echo "🎉 Setup complete!"
echo ""
echo "Next steps:"
echo "1. Restart your backend server to pick up new environment variables"
echo "2. Upload a contract to test embedding generation"
echo "3. Try asking questions about your contracts"
echo ""
echo "API Endpoints available:"
echo "- POST /api/files/upload (with embeddings)"
echo "- POST /api/ai/question (AI Q&A)"
echo ""
