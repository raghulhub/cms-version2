#!/bin/bash

# Azure OpenAI Cost Management and Quota Setup
# Target Budget: ₹500 INR (approximately $6-7 USD)

echo "💰 Azure OpenAI Cost Management Setup"
echo "======================================"
echo "Target Budget: ₹500 INR (~$6-7 USD/month)"
echo ""

# Current exchange rate approximation: 1 USD ≈ ₹83
BUDGET_USD=7
BUDGET_INR=500

echo "📊 Cost Analysis for ₹500 INR budget:"
echo "• Budget in USD: ~$${BUDGET_USD}"
echo "• Azure OpenAI Pricing (approximate):"
echo "  - GPT-3.5-turbo: $0.0015/1K input tokens, $0.002/1K output tokens"
echo "  - GPT-4o: $0.005/1K input tokens, $0.015/1K output tokens" 
echo "  - text-embedding-ada-002: $0.0001/1K tokens"
echo ""

# Calculate recommended usage
echo "💡 Recommended usage for ₹500 INR budget:"
echo "• Embeddings (text-embedding-ada-002): ~70,000 tokens/month (₹58)"
echo "• GPT-3.5-turbo: ~3,500 tokens/month (₹442)"
echo "• Total estimated: ₹500/month"
echo ""

echo "🎯 Recommended Quota Settings:"
echo "• GPT-3.5-turbo: 1-2 TPM (Tokens Per Minute)"
echo "• text-embedding-ada-002: 1 TPM (already deployed)"
echo ""

# Check current Azure OpenAI resource
echo "🔍 Current Azure OpenAI Resource Status:"
RESOURCE_NAME="ciq"
RESOURCE_GROUP="ciq"

# Get current deployments
echo "Current deployments:"
az cognitiveservices account deployment list \
  --name "$RESOURCE_NAME" \
  --resource-group "$RESOURCE_GROUP" \
  --output table

echo ""
echo "📝 Steps to Request Quota for ₹500 INR budget:"
echo ""
echo "1. Go to Azure Portal: https://portal.azure.com"
echo "2. Navigate to your OpenAI resource: $RESOURCE_NAME"
echo "3. Go to 'Quotas' section"
echo "4. Request quota for:"
echo "   • Model: gpt-35-turbo"
echo "   • TPM (Tokens Per Minute): 2"
echo "   • Justification: Development/testing with ₹500 monthly budget"
echo ""

echo "💳 Setting up Cost Alerts:"
echo ""
echo "Method 1: Azure Portal (Recommended)"
echo "1. Go to Cost Management + Billing"
echo "2. Select your subscription"
echo "3. Go to 'Budgets'"
echo "4. Create new budget:"
echo "   • Name: OpenAI-Budget-500INR"
echo "   • Amount: $7 USD"
echo "   • Period: Monthly"
echo "   • Scope: Resource Group 'ciq'"
echo "   • Alerts: 80% and 100%"
echo ""

echo "Method 2: Azure CLI (Alternative)"
echo "Unfortunately, the budget creation via CLI has some limitations."
echo "We recommend using the Azure Portal for budget setup."
echo ""

echo "🔒 Cost Control Recommendations:"
echo "• Set up budget alerts at 50%, 80%, and 100%"
echo "• Monitor usage daily for the first week"
echo "• Start with minimal quota (1-2 TPM)"
echo "• Scale up gradually based on actual usage"
echo ""

echo "💰 Expected Monthly Costs with ₹500 budget:"
echo "• Light usage (100 requests/day): ₹150-200"
echo "• Medium usage (500 requests/day): ₹400-500"
echo "• Heavy usage (1000+ requests/day): ₹500+"
echo ""

echo "📞 Support Options:"
echo "• Azure Support: Create support ticket for quota increase"
echo "• Documentation: https://docs.microsoft.com/azure/cognitive-services/openai/quotas-limits"
echo ""

echo "✅ Next Steps:"
echo "1. Request quota via Azure Portal (steps above)"
echo "2. Set up budget alerts via Azure Portal"
echo "3. Start testing with embedding model (already working)"
echo "4. Deploy chat model once quota is approved"
echo "5. Monitor costs daily"

# Create a cost monitoring script
cat > monitor_costs.sh << 'EOF'
#!/bin/bash
# Quick cost monitoring script

echo "💰 Azure OpenAI Cost Monitoring"
echo "==============================="

# Get current month's costs (requires billing API)
echo "To check current costs:"
echo "1. Go to: https://portal.azure.com"
echo "2. Navigate to: Cost Management + Billing"
echo "3. Select: Cost Analysis"
echo "4. Filter by: Resource Group 'ciq'"
echo ""

# Check quota usage
echo "📊 Current Quota Usage:"
az cognitiveservices usage list --location "eastus" --output table | head -10

echo ""
echo "🎯 Quick Actions:"
echo "• Check Azure Portal for detailed cost breakdown"
echo "• Monitor daily usage to stay within ₹500 budget"
echo "• Adjust quota if approaching budget limit"
EOF

chmod +x monitor_costs.sh

echo ""
echo "📊 Created cost monitoring script: monitor_costs.sh"
echo "Run './monitor_costs.sh' to check usage anytime"
echo ""

echo "🎉 Setup Summary:"
echo "• Budget Target: ₹500 INR (~$7 USD/month)"
echo "• Embedding Model: ✅ Ready (text-embedding-ada-002)"
echo "• Chat Model: ⏳ Pending quota request"
echo "• Cost Monitoring: 📝 Manual setup required"
echo ""
echo "Ready to proceed with quota request via Azure Portal!"
