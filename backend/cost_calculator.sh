#!/bin/bash

# Azure OpenAI Cost Calculator - Updated for $100 Budget
# 75% ($75) for Document Search | 25% ($25) for Embeddings

echo "=== Azure OpenAI Cost Calculator - $100 Budget ==="
echo ""

# Pricing (as of 2024)
EMBEDDING_COST_PER_1K=0.0001    # $0.0001 per 1K tokens
GPT_INPUT_COST_PER_1K=0.0005    # $0.0005 per 1K input tokens
GPT_OUTPUT_COST_PER_1K=0.0015   # $0.0015 per 1K output tokens

# Budget Allocation
TOTAL_BUDGET=100
EMBEDDING_BUDGET=25  # 25%
SEARCH_BUDGET=75     # 75%

echo "💰 Budget Allocation:"
echo "   Total Budget: \$${TOTAL_BUDGET}"
echo "   Embedding Budget (25%): \$${EMBEDDING_BUDGET}"
echo "   Search Budget (75%): \$${SEARCH_BUDGET}"
echo ""

# Calculate limits based on budget
echo "📊 What your budget can handle:"
echo ""

# Embedding calculations
EMBEDDING_TOKENS=$(echo "scale=0; ${EMBEDDING_BUDGET} / ${EMBEDDING_COST_PER_1K} * 1000" | bc)
EMBEDDING_PAGES=$(echo "scale=0; ${EMBEDDING_TOKENS} / 2000" | bc)  # ~2000 tokens per page

echo "🔍 EMBEDDING GENERATION (\$${EMBEDDING_BUDGET}):"
echo "   • ${EMBEDDING_TOKENS} tokens"
echo "   • ~${EMBEDDING_PAGES} document pages"
echo "   • ~$(echo "scale=0; ${EMBEDDING_PAGES} / 10" | bc) contracts (10 pages each)"
echo ""

# Search calculations (assuming 50/50 input/output split for conservative estimate)
SEARCH_HALF_BUDGET=$(echo "scale=2; ${SEARCH_BUDGET} / 2" | bc)
INPUT_TOKENS=$(echo "scale=0; ${SEARCH_HALF_BUDGET} / ${GPT_INPUT_COST_PER_1K} * 1000" | bc)
OUTPUT_TOKENS=$(echo "scale=0; ${SEARCH_HALF_BUDGET} / ${GPT_OUTPUT_COST_PER_1K} * 1000" | bc)

echo "💬 DOCUMENT SEARCH (\$${SEARCH_BUDGET}):"
echo "   • ${INPUT_TOKENS} input tokens (questions + context)"
echo "   • ${OUTPUT_TOKENS} output tokens (AI responses)"
echo "   • ~$(echo "scale=0; ${INPUT_TOKENS} / 3000" | bc) search queries (3K tokens each)"
echo "   • ~$(echo "scale=0; ${OUTPUT_TOKENS} / 500" | bc) detailed responses (500 tokens each)"
echo ""

# Daily usage estimates
DAYS_IN_MONTH=30
DAILY_EMBEDDING_BUDGET=$(echo "scale=2; ${EMBEDDING_BUDGET} / ${DAYS_IN_MONTH}" | bc)
DAILY_SEARCH_BUDGET=$(echo "scale=2; ${SEARCH_BUDGET} / ${DAYS_IN_MONTH}" | bc)

echo "📅 DAILY USAGE LIMITS:"
echo "   • Embedding: \$${DAILY_EMBEDDING_BUDGET}/day"
echo "   • Search: \$${DAILY_SEARCH_BUDGET}/day"
echo ""

# Contract processing estimates
echo "📋 PRACTICAL USAGE EXAMPLES:"
echo ""
echo "Contract Processing Capacity:"
echo "   • Upload & embed: ~${EMBEDDING_PAGES} pages/month"
echo "   • Search queries: ~$(echo "scale=0; ${INPUT_TOKENS} / 3000" | bc) detailed searches/month"
echo "   • Can handle: ~$(echo "scale=0; ${EMBEDDING_PAGES} / 10" | bc) contracts + $(echo "scale=0; ${INPUT_TOKENS} / 3000 / 30" | bc) searches/day"
echo ""

# Usage recommendations
echo "💡 USAGE RECOMMENDATIONS:"
echo "   ✅ Upload contracts during off-peak hours"
echo "   ✅ Batch embed multiple documents together"
echo "   ✅ Use concise search queries"
echo "   ✅ Monitor daily spend with ./monitor_openai_costs.sh"
echo ""

# Warning thresholds
EMBED_WARNING_50=$(echo "scale=2; ${EMBEDDING_BUDGET} * 0.5" | bc)
EMBED_WARNING_75=$(echo "scale=2; ${EMBEDDING_BUDGET} * 0.75" | bc)
SEARCH_WARNING_50=$(echo "scale=2; ${SEARCH_BUDGET} * 0.5" | bc)
SEARCH_WARNING_75=$(echo "scale=2; ${SEARCH_BUDGET} * 0.75" | bc)

echo "⚠️  BUDGET ALERTS:"
echo "   Embedding warnings: \$${EMBED_WARNING_50} (50%) | \$${EMBED_WARNING_75} (75%)"
echo "   Search warnings: \$${SEARCH_WARNING_50} (50%) | \$${SEARCH_WARNING_75} (75%)"
echo "   Critical alert: \$${TOTAL_BUDGET} (100%)"
echo ""

echo "🎯 OPTIMIZATION TIPS:"
echo "   • Pre-process documents to remove unnecessary text"
echo "   • Use shorter context windows when possible"
echo "   • Implement caching for repeated queries"
echo "   • Consider using cheaper models for simpler tasks"
echo ""
