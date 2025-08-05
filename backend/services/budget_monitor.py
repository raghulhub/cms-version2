"""
Azure OpenAI Budget Monitoring Service
Tracks usage against $100 budget allocation (75% search, 25% embeddings)
"""

import os
import json
import logging
from datetime import datetime, timedelta
from typing import Dict, Optional, Tuple
import asyncio

logger = logging.getLogger(__name__)

class AzureOpenAIBudgetMonitor:
    def __init__(self):
        # Budget configuration from environment
        self.total_budget = float(os.getenv('AZURE_OPENAI_TOTAL_BUDGET', 100))
        self.search_budget = float(os.getenv('AZURE_OPENAI_SEARCH_BUDGET', 75))
        self.embedding_budget = float(os.getenv('AZURE_OPENAI_EMBEDDING_BUDGET', 25))
        self.daily_limit = float(os.getenv('AZURE_OPENAI_DAILY_LIMIT', 3.33))
        
        # Pricing (per 1K tokens)
        self.embedding_cost_per_1k = 0.0001  # $0.0001
        self.gpt_input_cost_per_1k = 0.0005  # $0.0005
        self.gpt_output_cost_per_1k = 0.0015 # $0.0015
        
        # Usage tracking file
        self.usage_file = "azure_openai_usage.json"
        self.load_usage_data()
        
        logger.info(f"💰 Budget Monitor initialized: ${self.total_budget} total")
        logger.info(f"   Search Budget: ${self.search_budget} (75%)")
        logger.info(f"   Embedding Budget: ${self.embedding_budget} (25%)")
    
    def load_usage_data(self) -> None:
        """Load usage data from file or initialize new tracking"""
        try:
            if os.path.exists(self.usage_file):
                with open(self.usage_file, 'r') as f:
                    self.usage_data = json.load(f)
            else:
                self.reset_monthly_usage()
        except Exception as e:
            logger.warning(f"Failed to load usage data: {e}")
            self.reset_monthly_usage()
    
    def save_usage_data(self) -> None:
        """Save usage data to file"""
        try:
            with open(self.usage_file, 'w') as f:
                json.dump(self.usage_data, f, indent=2)
        except Exception as e:
            logger.error(f"Failed to save usage data: {e}")
    
    def reset_monthly_usage(self) -> None:
        """Reset usage tracking for new month"""
        current_month = datetime.now().strftime("%Y-%m")
        self.usage_data = {
            "month": current_month,
            "embedding_cost": 0.0,
            "search_cost": 0.0,
            "total_cost": 0.0,
            "embedding_tokens": 0,
            "search_input_tokens": 0,
            "search_output_tokens": 0,
            "daily_usage": {},
            "alerts_sent": []
        }
        self.save_usage_data()
    
    def check_monthly_reset(self) -> None:
        """Check if we need to reset for new month"""
        current_month = datetime.now().strftime("%Y-%m")
        if self.usage_data.get("month") != current_month:
            logger.info(f"🔄 Resetting usage tracking for {current_month}")
            self.reset_monthly_usage()
    
    def calculate_embedding_cost(self, token_count: int) -> float:
        """Calculate cost for embedding tokens"""
        return (token_count / 1000) * self.embedding_cost_per_1k
    
    def calculate_search_cost(self, input_tokens: int, output_tokens: int) -> float:
        """Calculate cost for search (GPT) tokens"""
        input_cost = (input_tokens / 1000) * self.gpt_input_cost_per_1k
        output_cost = (output_tokens / 1000) * self.gpt_output_cost_per_1k
        return input_cost + output_cost
    
    def track_embedding_usage(self, token_count: int) -> Tuple[bool, str]:
        """
        Track embedding usage and check budget
        Returns: (is_within_budget, message)
        """
        self.check_monthly_reset()
        
        cost = self.calculate_embedding_cost(token_count)
        new_embedding_cost = self.usage_data["embedding_cost"] + cost
        new_total_cost = self.usage_data["total_cost"] + cost
        
        # Check if within budget
        if new_embedding_cost > self.embedding_budget:
            return False, f"❌ Embedding budget exceeded: ${new_embedding_cost:.4f} > ${self.embedding_budget}"
        
        if new_total_cost > self.total_budget:
            return False, f"❌ Total budget exceeded: ${new_total_cost:.4f} > ${self.total_budget}"
        
        # Update usage
        self.usage_data["embedding_cost"] = new_embedding_cost
        self.usage_data["total_cost"] = new_total_cost
        self.usage_data["embedding_tokens"] += token_count
        
        # Track daily usage
        today = datetime.now().strftime("%Y-%m-%d")
        if today not in self.usage_data["daily_usage"]:
            self.usage_data["daily_usage"][today] = {"embedding_cost": 0, "search_cost": 0}
        self.usage_data["daily_usage"][today]["embedding_cost"] += cost
        
        self.save_usage_data()
        
        # Check for warnings
        self.check_budget_warnings()
        
        return True, f"✅ Embedding cost: ${cost:.4f} | Total: ${new_total_cost:.4f}/${self.total_budget}"
    
    def track_search_usage(self, input_tokens: int, output_tokens: int) -> Tuple[bool, str]:
        """
        Track search usage and check budget
        Returns: (is_within_budget, message)
        """
        self.check_monthly_reset()
        
        cost = self.calculate_search_cost(input_tokens, output_tokens)
        new_search_cost = self.usage_data["search_cost"] + cost
        new_total_cost = self.usage_data["total_cost"] + cost
        
        # Check if within budget
        if new_search_cost > self.search_budget:
            return False, f"❌ Search budget exceeded: ${new_search_cost:.4f} > ${self.search_budget}"
        
        if new_total_cost > self.total_budget:
            return False, f"❌ Total budget exceeded: ${new_total_cost:.4f} > ${self.total_budget}"
        
        # Update usage
        self.usage_data["search_cost"] = new_search_cost
        self.usage_data["total_cost"] = new_total_cost
        self.usage_data["search_input_tokens"] += input_tokens
        self.usage_data["search_output_tokens"] += output_tokens
        
        # Track daily usage
        today = datetime.now().strftime("%Y-%m-%d")
        if today not in self.usage_data["daily_usage"]:
            self.usage_data["daily_usage"][today] = {"embedding_cost": 0, "search_cost": 0}
        self.usage_data["daily_usage"][today]["search_cost"] += cost
        
        self.save_usage_data()
        
        # Check for warnings
        self.check_budget_warnings()
        
        return True, f"✅ Search cost: ${cost:.4f} | Total: ${new_total_cost:.4f}/${self.total_budget}"
    
    def check_budget_warnings(self) -> None:
        """Check and log budget warnings"""
        total_percent = (self.usage_data["total_cost"] / self.total_budget) * 100
        embedding_percent = (self.usage_data["embedding_cost"] / self.embedding_budget) * 100
        search_percent = (self.usage_data["search_cost"] / self.search_budget) * 100
        
        # Total budget warnings
        if total_percent >= 90 and "total_90" not in self.usage_data["alerts_sent"]:
            logger.warning(f"⚠️ 90% of total budget used: ${self.usage_data['total_cost']:.2f}/${self.total_budget}")
            self.usage_data["alerts_sent"].append("total_90")
        elif total_percent >= 75 and "total_75" not in self.usage_data["alerts_sent"]:
            logger.warning(f"⚠️ 75% of total budget used: ${self.usage_data['total_cost']:.2f}/${self.total_budget}")
            self.usage_data["alerts_sent"].append("total_75")
        elif total_percent >= 50 and "total_50" not in self.usage_data["alerts_sent"]:
            logger.info(f"💡 50% of total budget used: ${self.usage_data['total_cost']:.2f}/${self.total_budget}")
            self.usage_data["alerts_sent"].append("total_50")
        
        # Embedding budget warnings
        if embedding_percent >= 75 and "embedding_75" not in self.usage_data["alerts_sent"]:
            logger.warning(f"⚠️ 75% of embedding budget used: ${self.usage_data['embedding_cost']:.2f}/${self.embedding_budget}")
            self.usage_data["alerts_sent"].append("embedding_75")
        
        # Search budget warnings
        if search_percent >= 75 and "search_75" not in self.usage_data["alerts_sent"]:
            logger.warning(f"⚠️ 75% of search budget used: ${self.usage_data['search_cost']:.2f}/${self.search_budget}")
            self.usage_data["alerts_sent"].append("search_75")
    
    def get_budget_status(self) -> Dict:
        """Get current budget status"""
        self.check_monthly_reset()
        
        return {
            "total_budget": self.total_budget,
            "embedding_budget": self.embedding_budget,
            "search_budget": self.search_budget,
            "current_costs": {
                "total": self.usage_data["total_cost"],
                "embedding": self.usage_data["embedding_cost"],
                "search": self.usage_data["search_cost"]
            },
            "remaining_budget": {
                "total": self.total_budget - self.usage_data["total_cost"],
                "embedding": self.embedding_budget - self.usage_data["embedding_cost"],
                "search": self.search_budget - self.usage_data["search_cost"]
            },
            "usage_percentages": {
                "total": (self.usage_data["total_cost"] / self.total_budget) * 100,
                "embedding": (self.usage_data["embedding_cost"] / self.embedding_budget) * 100,
                "search": (self.usage_data["search_cost"] / self.search_budget) * 100
            },
            "token_usage": {
                "embedding_tokens": self.usage_data["embedding_tokens"],
                "search_input_tokens": self.usage_data["search_input_tokens"],
                "search_output_tokens": self.usage_data["search_output_tokens"]
            },
            "month": self.usage_data["month"]
        }
    
    def can_afford_embedding(self, token_count: int) -> bool:
        """Check if embedding operation is within budget"""
        cost = self.calculate_embedding_cost(token_count)
        return (self.usage_data["embedding_cost"] + cost <= self.embedding_budget and
                self.usage_data["total_cost"] + cost <= self.total_budget)
    
    def can_afford_search(self, input_tokens: int, output_tokens: int) -> bool:
        """Check if search operation is within budget"""
        cost = self.calculate_search_cost(input_tokens, output_tokens)
        return (self.usage_data["search_cost"] + cost <= self.search_budget and
                self.usage_data["total_cost"] + cost <= self.total_budget)

# Global budget monitor instance
budget_monitor = None

def get_budget_monitor() -> AzureOpenAIBudgetMonitor:
    """Get or create budget monitor instance"""
    global budget_monitor
    if budget_monitor is None:
        budget_monitor = AzureOpenAIBudgetMonitor()
    return budget_monitor

def initialize_budget_monitor() -> bool:
    """Initialize budget monitor"""
    try:
        global budget_monitor
        budget_monitor = AzureOpenAIBudgetMonitor()
        logger.info("✅ Budget monitor initialized successfully")
        return True
    except Exception as e:
        logger.error(f"❌ Failed to initialize budget monitor: {e}")
        return False
