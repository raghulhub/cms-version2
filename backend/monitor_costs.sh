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
