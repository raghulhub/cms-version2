"""
Ollama AI Service for local LLM conversations
Ollama is a free, local LLM runner that supports models like Llama 2, Code Llama, etc.
"""
import aiohttp
import json
import logging
from typing import Optional, Dict, List

logger = logging.getLogger(__name__)

class OllamaAIService:
    """Service for interacting with Ollama local LLM"""
    
    def __init__(self, base_url: str = "http://localhost:11434"):
        self.base_url = base_url
        self.model = "llama3.2:1b"  # Fast, lightweight model
        
    async def is_available(self) -> bool:
        """Check if Ollama service is running"""
        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(f"{self.base_url}/api/version") as response:
                    return response.status == 200
        except Exception as e:
            logger.warning(f"Ollama service not available: {e}")
            return False
    
    async def list_models(self) -> List[str]:
        """Get list of available models"""
        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(f"{self.base_url}/api/tags") as response:
                    if response.status == 200:
                        data = await response.json()
                        return [model["name"] for model in data.get("models", [])]
                    return []
        except Exception as e:
            logger.error(f"Error listing Ollama models: {e}")
            return []
    
    async def generate_response(
        self, 
        question: str, 
        contracts_context: List[Dict],
        model: Optional[str] = None
    ) -> str:
        """Generate AI response using Ollama"""
        try:
            # Use specified model or default
            model_to_use = model or self.model
            
            # Build context from contracts
            contracts_info = []
            for contract in contracts_context:
                info = f"- {contract.get('original_filename', 'Unknown')} (Payor: {contract.get('payor', 'Unknown')})"
                if contract.get('financial_classes'):
                    info += f" - Financial Classes: {', '.join(contract['financial_classes'])}"
                contracts_info.append(info)
            
            context = f"""You are a healthcare contract analysis AI assistant. You have access to the following contracts:

{chr(10).join(contracts_info)}

Please analyze these contracts and answer the user's question: {question}

Provide a detailed, helpful response based on typical healthcare contract structures and terms. Focus on:
- Payment terms and reimbursement models
- Coverage policies and exclusions  
- Contract renewal and termination clauses
- Risk-sharing arrangements
- Compliance requirements
- Value-based care provisions

If you cannot find specific information, provide general guidance about what to look for in healthcare contracts."""

            payload = {
                "model": model_to_use,
                "prompt": context,
                "stream": False,
                "options": {
                    "temperature": 0.7,
                    "top_p": 0.9,
                    "max_tokens": 1000
                }
            }
            
            async with aiohttp.ClientSession() as session:
                async with session.post(
                    f"{self.base_url}/api/generate",
                    json=payload,
                    timeout=aiohttp.ClientTimeout(total=60)
                ) as response:
                    if response.status == 200:
                        data = await response.json()
                        return data.get("response", "No response generated")
                    else:
                        error_text = await response.text()
                        logger.error(f"Ollama API error {response.status}: {error_text}")
                        return f"Error: Ollama API returned status {response.status}"
                        
        except aiohttp.ClientTimeout:
            logger.error("Ollama request timed out")
            return "Error: The AI request timed out. Please try a shorter question or check if the model is running."
        except Exception as e:
            logger.error(f"Error generating Ollama response: {e}")
            return f"Error: Failed to generate response - {str(e)}"

# Global instance
_ollama_service = None

def get_ollama_service() -> OllamaAIService:
    """Get global Ollama service instance"""
    global _ollama_service
    if _ollama_service is None:
        _ollama_service = OllamaAIService()
    return _ollama_service

def initialize_ollama() -> bool:
    """Initialize Ollama service"""
    try:
        global _ollama_service
        _ollama_service = OllamaAIService()
        logger.info("✅ Ollama AI service initialized")
        return True
    except Exception as e:
        logger.error(f"❌ Failed to initialize Ollama service: {e}")
        return False
