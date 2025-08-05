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
