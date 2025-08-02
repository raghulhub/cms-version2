#!/bin/bash

# Azure OpenAI Cost Calculator for ₹500 INR Budget
# This script helps you understand usage limits within your budget

echo "💰 Azure OpenAI Cost Calculator - ₹500 INR Budget"
echo "================================================="

# Current pricing (approximate, as of August 2025)
EMBEDDING_COST_PER_1K=0.0001  # USD per 1K tokens
GPT35_INPUT_COST_PER_1K=0.0015  # USD per 1K input tokens
GPT35_OUTPUT_COST_PER_1K=0.002  # USD per 1K output tokens
GPT4O_INPUT_COST_PER_1K=0.005   # USD per 1K input tokens
GPT4O_OUTPUT_COST_PER_1K=0.015  # USD per 1K output tokens

# Exchange rate (approximate)
USD_TO_INR=83
BUDGET_INR=500
BUDGET_USD=$((BUDGET_INR / USD_TO_INR))

echo "💵 Budget Details:"
echo "• Total Budget: ₹$BUDGET_INR INR"
echo "• Budget in USD: ~\$${BUDGET_USD} USD"
echo "• Exchange Rate: ~₹$USD_TO_INR per USD"
echo ""

echo "💡 Cost Breakdown Options:"
echo ""

echo "📊 Option 1: Embedding-Heavy Usage (Good for your use case)"
echo "• Embeddings (80%): \$5.60 USD (₹465)"
echo "  - Can process: 56,000 tokens (~140 medium documents)"
echo "• Chat/Q&A (20%): \$1.40 USD (₹115)"
echo "  - Can process: ~700 input + 466 output tokens"
echo "  - Equivalent to: ~58 questions per month"
echo ""

echo "📊 Option 2: Balanced Usage"
echo "• Embeddings (50%): \$3.50 USD (₹290)"
echo "  - Can process: 35,000 tokens (~87 medium documents)"
echo "• Chat/Q&A (50%): \$3.50 USD (₹290)"
echo "  - Can process: ~1,750 input + 1,166 output tokens"
echo "  - Equivalent to: ~145 questions per month"
echo ""

echo "📊 Option 3: Chat-Heavy Usage"
echo "• Embeddings (30%): \$2.10 USD (₹174)"
echo "  - Can process: 21,000 tokens (~52 medium documents)"
echo "• Chat/Q&A (70%): \$4.90 USD (₹407)"
echo "  - Can process: ~2,450 input + 1,633 output tokens"
echo "  - Equivalent to: ~204 questions per month"
echo ""

echo "🎯 Recommended for Contract Management:"
echo "**Option 1: Embedding-Heavy** is recommended because:"
echo "• You'll upload contracts once (embeddings)"
echo "• You'll query them multiple times (light chat usage)"
echo "• Embeddings are much cheaper than chat"
echo "• You can process 140 contracts + ask 58 questions/month"
echo ""

echo "📈 Daily Usage Recommendations:"
echo "• Documents to upload: 4-5 contracts per day"
echo "• Questions to ask: 1-2 questions per day"
echo "• This keeps you well within ₹500/month budget"
echo ""

echo "⚠️ Usage Monitoring Tips:"
echo "• Check costs weekly (not daily) for better trend analysis"
echo "• Set alerts at ₹250 (50%) and ₹400 (80%)"
echo "• Monitor token usage in Azure Portal"
echo "• Use shorter, more focused questions to save tokens"
echo ""

echo "📊 Token Estimation Guide:"
echo "• 1 page of text ≈ 300-500 tokens"
echo "• 1 question ≈ 10-30 tokens"
echo "• 1 answer ≈ 50-200 tokens"
echo "• Contract upload ≈ 1,000-3,000 tokens (depending on size)"
echo ""

echo "🔧 Cost Optimization Tips:"
echo "• Use embedding search first, then targeted chat"
echo "• Ask specific questions rather than broad ones"
echo "• Process multiple contracts in batches"
echo "• Use shorter system prompts"
echo ""

# Create a simple usage tracker template
cat > usage_tracker.md << 'EOF'
# Azure OpenAI Usage Tracker - ₹500 INR Budget

## Monthly Budget: ₹500 INR (~$6 USD)

### Daily Usage Log
| Date | Documents Uploaded | Questions Asked | Estimated Cost (₹) | Running Total (₹) |
|------|-------------------|----------------|-------------------|------------------|
| Aug 01 | 5 contracts | 2 questions | ₹25 | ₹25 |
| Aug 02 | 3 contracts | 1 question | ₹18 | ₹43 |
| ... | ... | ... | ... | ... |

### Weekly Summary
- **Week 1**: ₹120 (24% of budget)
- **Week 2**: ₹95 (19% of budget)  
- **Week 3**: ₹110 (22% of budget)
- **Week 4**: ₹175 (35% of budget)
- **Total**: ₹500 (100% of budget)

### Alerts
- [ ] 50% budget (₹250) - Week 2
- [ ] 80% budget (₹400) - Week 3  
- [ ] 100% budget (₹500) - Month end

### Notes
- Optimize question phrasing to reduce tokens
- Batch document uploads when possible
- Monitor actual vs estimated costs weekly
EOF

echo "📝 Created usage tracker template: usage_tracker.md"
echo "Use this to manually track your usage until Azure billing updates"
echo ""

echo "🎉 Summary for ₹500 INR Budget:"
echo "• Recommended: Embedding-heavy usage pattern"
echo "• Capacity: ~140 contracts + 58 Q&A sessions per month"
echo "• Daily limit: ~5 contracts + 2 questions"
echo "• Safety margin: Set alerts at 50% and 80%"
echo ""

echo "📞 Next Steps:"
echo "1. Request 2K TPM quota for GPT-3.5-turbo via Azure Portal"
echo "2. Set up budget alerts at ₹250 and ₹400"
echo "3. Start with light usage to calibrate costs"
echo "4. Use the usage tracker to monitor spending"
echo "5. Scale up gradually as you understand actual costs"
