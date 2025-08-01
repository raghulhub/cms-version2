import os
import logging
import aiohttp
import json
from typing import Optional, Dict, Any, List

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class GeminiAIService:
    def __init__(self):
        self.api_key = os.getenv("GEMINI_API_KEY")
        self.base_url = "https://generativelanguage.googleapis.com/v1beta"
        self.model = "gemini-1.5-flash"  # Free tier model
        self.session = None
        
    async def initialize(self):
        """Initialize the Gemini AI service."""
        if not self.api_key:
            logger.warning("GEMINI_API_KEY not found in environment variables")
            return False
            
        try:
            self.session = aiohttp.ClientSession()
            # Test the connection
            await self.health_check()
            logger.info("Gemini AI service initialized successfully")
            return True
        except Exception as e:
            logger.error(f"Failed to initialize Gemini AI service: {e}")
            if self.session:
                await self.session.close()
                self.session = None
            return False
    
    async def health_check(self) -> bool:
        """Check if Gemini service is available."""
        if not self.api_key or not self.session:
            return False
            
        try:
            url = f"{self.base_url}/models"
            headers = {"x-goog-api-key": self.api_key}
            
            async with self.session.get(url, headers=headers) as response:
                if response.status == 200:
                    return True
                else:
                    logger.error(f"Gemini health check failed with status: {response.status}")
                    return False
        except Exception as e:
            logger.error(f"Gemini health check error: {e}")
            return False
    
    async def list_models(self) -> List[str]:
        """List available Gemini models."""
        if not self.api_key or not self.session:
            return []
            
        try:
            url = f"{self.base_url}/models"
            headers = {"x-goog-api-key": self.api_key}
            
            async with self.session.get(url, headers=headers) as response:
                if response.status == 200:
                    data = await response.json()
                    models = [model.get("name", "").split("/")[-1] for model in data.get("models", [])]
                    return models
                else:
                    logger.error(f"Failed to list Gemini models: {response.status}")
                    return []
        except Exception as e:
            logger.error(f"Error listing Gemini models: {e}")
            return []
    
    async def analyze_contract(self, contract_text: str, analysis_type: str = "general") -> Optional[str]:
        """
        Analyze a healthcare contract using Gemini AI.
        
        Args:
            contract_text: The contract text to analyze
            analysis_type: Type of analysis to perform
            
        Returns:
            Analysis result or None if failed
        """
        if not self.api_key or not self.session:
            logger.error("Gemini service not properly initialized")
            return None
            
        try:
            # Create the prompt based on analysis type
            if analysis_type == "compliance":
                prompt = f"""
                Analyze this healthcare contract for regulatory compliance issues:
                
                {contract_text}
                
                Please identify:
                1. HIPAA compliance concerns
                2. Medicare/Medicaid requirements
                3. State regulatory issues
                4. Risk factors
                5. Recommendations for improvement
                """
            elif analysis_type == "financial":
                prompt = f"""
                Analyze this healthcare contract for financial terms and risks:
                
                {contract_text}
                
                Please identify:
                1. Payment terms and schedules
                2. Financial penalties or incentives
                3. Cost allocation responsibilities
                4. Revenue opportunities
                5. Financial risk factors
                """
            else:
                prompt = f"""
                Provide a comprehensive analysis of this healthcare contract:
                
                {contract_text}
                
                Please analyze:
                1. Key terms and conditions
                2. Compliance requirements
                3. Financial implications
                4. Risk factors
                5. Opportunities for optimization
                """
            
            url = f"{self.base_url}/models/{self.model}:generateContent"
            headers = {
                "x-goog-api-key": self.api_key,
                "Content-Type": "application/json"
            }
            
            payload = {
                "contents": [
                    {
                        "parts": [
                            {
                                "text": prompt
                            }
                        ]
                    }
                ],
                "generationConfig": {
                    "temperature": 0.7,
                    "topK": 40,
                    "topP": 0.95,
                    "maxOutputTokens": 2048
                }
            }
            
            async with self.session.post(url, headers=headers, json=payload) as response:
                if response.status == 200:
                    data = await response.json()
                    
                    # Extract the generated text from Gemini response
                    candidates = data.get("candidates", [])
                    if candidates:
                        content = candidates[0].get("content", {})
                        parts = content.get("parts", [])
                        if parts:
                            return parts[0].get("text", "No analysis generated")
                    
                    return "No analysis generated"
                else:
                    error_text = await response.text()
                    logger.error(f"Gemini API error {response.status}: {error_text}")
                    return f"Analysis failed: API error {response.status}"
                    
        except Exception as e:
            logger.error(f"Error analyzing contract with Gemini: {e}")
            return f"Analysis failed: {str(e)}"
    
    async def chat(self, message: str, context: Optional[str] = None) -> Optional[str]:
        """
        Have a conversation with Gemini AI.
        
        Args:
            message: User message
            context: Optional context for the conversation
            
        Returns:
            AI response or None if failed
        """
        if not self.api_key or not self.session:
            logger.error("Gemini service not properly initialized")
            return None
            
        try:
            # Prepare the prompt with context if provided
            if context:
                prompt = f"Context: {context}\n\nUser: {message}\n\nAssistant:"
            else:
                prompt = message
            
            url = f"{self.base_url}/models/{self.model}:generateContent"
            headers = {
                "x-goog-api-key": self.api_key,
                "Content-Type": "application/json"
            }
            
            payload = {
                "contents": [
                    {
                        "parts": [
                            {
                                "text": prompt
                            }
                        ]
                    }
                ],
                "generationConfig": {
                    "temperature": 0.8,
                    "topK": 40,
                    "topP": 0.95,
                    "maxOutputTokens": 1024
                }
            }
            
            async with self.session.post(url, headers=headers, json=payload) as response:
                if response.status == 200:
                    data = await response.json()
                    
                    # Extract the generated text from Gemini response
                    candidates = data.get("candidates", [])
                    if candidates:
                        content = candidates[0].get("content", {})
                        parts = content.get("parts", [])
                        if parts:
                            return parts[0].get("text", "No response generated")
                    
                    return "No response generated"
                else:
                    error_text = await response.text()
                    logger.error(f"Gemini chat API error {response.status}: {error_text}")
                    return f"Chat failed: API error {response.status}"
                    
        except Exception as e:
            logger.error(f"Error in Gemini chat: {e}")
            return f"Chat failed: {str(e)}"
    
    async def close(self):
        """Close the Gemini AI service and cleanup resources."""
        if self.session:
            await self.session.close()
            self.session = None
        logger.info("Gemini AI service closed")

# Global instance
_gemini_service: Optional[GeminiAIService] = None

async def initialize_gemini() -> bool:
    """Initialize the global Gemini service instance."""
    global _gemini_service
    _gemini_service = GeminiAIService()
    return await _gemini_service.initialize()

def get_gemini_service() -> Optional[GeminiAIService]:
    """Get the global Gemini service instance."""
    return _gemini_service

async def cleanup_gemini():
    """Cleanup the global Gemini service instance."""
    global _gemini_service
    if _gemini_service:
        await _gemini_service.close()
        _gemini_service = None
