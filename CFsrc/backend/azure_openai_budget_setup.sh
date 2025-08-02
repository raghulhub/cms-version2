#!/bin/bash

# Azure OpenAI Budget Setup - $100 Total
# 75% ($75) for Document Context Search (GPT models)
# 25% ($25) for Embedding Generation

SUBSCRIPTION_ID="8b94ca88-c8ab-4bc8-82dd-7a8620dea3ee"
RESOURCE_GROUP="ciq"
TOTAL_BUDGET=100
EMBEDDING_BUDGET=25
SEARCH_BUDGET=75

echo "=== Azure OpenAI Budget Configuration ==="
echo "Total Budget: $${TOTAL_BUDGET}"
echo "Embedding Budget (25%): $${EMBEDDING_BUDGET}"
echo "Search Budget (75%): $${SEARCH_BUDGET}"
echo ""

# Create main budget for Azure OpenAI
echo "Creating Azure OpenAI budget..."
az rest --method PUT \
  --url "https://management.azure.com/subscriptions/${SUBSCRIPTION_ID}/providers/Microsoft.Consumption/budgets/AzureOpenAI-Budget?api-version=2021-10-01" \
  --body '{
    "properties": {
      "category": "Cost",
      "amount": '${TOTAL_BUDGET}',
      "timeGrain": "Monthly",
      "timePeriod": {
        "startDate": "'$(date +%Y-%m-01)'",
        "endDate": "2025-12-31"
      },
      "filter": {
        "dimensions": {
          "name": "ResourceGroupName",
          "operator": "In",
          "values": ["'${RESOURCE_GROUP}'"]
        }
      },
      "notifications": {
        "warning_75": {
          "enabled": true,
          "operator": "GreaterThan",
          "threshold": 75,
          "contactEmails": ["raghavendhar.g@gmail.com"],
          "contactRoles": ["Owner"]
        },
        "warning_90": {
          "enabled": true,
          "operator": "GreaterThan",
          "threshold": 90,
          "contactEmails": ["raghavendhar.g@gmail.com"],
          "contactRoles": ["Owner"]
        },
        "critical_100": {
          "enabled": true,
          "operator": "GreaterThan",
          "threshold": 100,
          "contactEmails": ["raghavendhar.g@gmail.com"],
          "contactRoles": ["Owner"]
        }
      }
    }
  }'

echo ""
echo "✅ Budget created with alerts at 75%, 90%, and 100%"
echo ""

# Create cost tracking for embeddings
echo "Setting up embedding cost tracking..."
cat > embedding_cost_tracker.json << 'EMBED_EOF'
{
  "service": "embedding",
  "model": "text-embedding-ada-002",
  "budget_allocation": 25,
  "cost_per_1k_tokens": 0.0001,
  "monthly_limit_tokens": 250000000,
  "daily_limit_tokens": 8333333,
  "alerts": {
    "50_percent": 12.5,
    "75_percent": 18.75,
    "90_percent": 22.5
  }
}
EMBED_EOF

# Create cost tracking for search/chat
echo "Setting up search cost tracking..."
cat > search_cost_tracker.json << 'SEARCH_EOF'
{
  "service": "search",
  "model": "gpt-35-turbo",
  "budget_allocation": 75,
  "cost_per_1k_input_tokens": 0.0005,
  "cost_per_1k_output_tokens": 0.0015,
  "monthly_limit_input_tokens": 75000000,
  "monthly_limit_output_tokens": 25000000,
  "daily_limit_input_tokens": 2500000,
  "daily_limit_output_tokens": 833333,
  "alerts": {
    "50_percent": 37.5,
    "75_percent": 56.25,
    "90_percent": 67.5
  }
}
SEARCH_EOF

echo "✅ Cost tracking configurations created"
echo ""

# Create monitoring script
cat > monitor_openai_costs.sh << 'MONITOR_EOF'
#!/bin/bash

echo "=== Azure OpenAI Cost Monitor ==="
echo "Date: $(date)"
echo ""

# Get current costs
CURRENT_COSTS=$(az rest --method POST \
  --url "https://management.azure.com/subscriptions/'${SUBSCRIPTION_ID}'/providers/Microsoft.CostManagement/query?api-version=2021-10-01" \
  --body '{
    "type": "Usage",
    "timeframe": "MonthToDate",
    "dataset": {
      "granularity": "Daily",
      "aggregation": {
        "totalCost": {
          "name": "PreTaxCost",
          "function": "Sum"
        }
      },
      "filter": {
        "dimensions": {
          "name": "ResourceGroupName",
          "operator": "In",
          "values": ["'${RESOURCE_GROUP}'"]
        }
      }
    }
  }' --query 'properties.rows[-1][0]' -o tsv 2>/dev/null || echo "0")

echo "Current Month Spend: \$${CURRENT_COSTS:-0}"
echo "Budget Remaining: \$$(echo "100 - ${CURRENT_COSTS:-0}" | bc)"
echo ""

# Load tracking configs
if [ -f "embedding_cost_tracker.json" ]; then
  EMBED_BUDGET=$(jq -r '.budget_allocation' embedding_cost_tracker.json)
  echo "Embedding Budget: \$${EMBED_BUDGET} (25%)"
fi

if [ -f "search_cost_tracker.json" ]; then
  SEARCH_BUDGET=$(jq -r '.budget_allocation' search_cost_tracker.json)
  echo "Search Budget: \$${SEARCH_BUDGET} (75%)"
fi

echo ""
echo "Budget Status:"
PERCENT_USED=$(echo "scale=1; ${CURRENT_COSTS:-0} * 100 / 100" | bc)
echo "Used: ${PERCENT_USED}% of total budget"

if (( $(echo "${CURRENT_COSTS:-0} > 75" | bc -l) )); then
  echo "⚠️  WARNING: Over 75% of budget used!"
elif (( $(echo "${CURRENT_COSTS:-0} > 50" | bc -l) )); then
  echo "⚠️  CAUTION: Over 50% of budget used"
else
  echo "✅ Budget usage is healthy"
fi
MONITOR_EOF

chmod +x monitor_openai_costs.sh

echo "✅ Monitoring script created"
echo ""
echo "=== Next Steps ==="
echo "1. Run: ./monitor_openai_costs.sh to check current usage"
echo "2. Budget alerts will be sent to: raghavendhar.g@gmail.com"
echo "3. Use cost_calculator.sh for cost estimation"
echo ""
