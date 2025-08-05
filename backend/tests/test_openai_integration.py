#!/usr/bin/env python3
"""
Test script for OpenAI integration
"""

import asyncio
import logging
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def test_openai_integration():
    """Test OpenAI service integration"""
    
    logger.info("🧪 Testing OpenAI Integration...")
    
    # Check if API key is set
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key or api_key == "your-openai-api-key-here":
        logger.error("❌ OPENAI_API_KEY is not set in .env file")
        logger.info("📝 Please:")
        logger.info("   1. Get your API key from https://platform.openai.com/api-keys")
        logger.info("   2. Replace 'your-openai-api-key-here' in .env with your actual API key")
        return False
    
    try:
        from services.azureopenai_service import AzureOpenAIService
        
        # Initialize service
        openai_service = AzureOpenAIService()
        logger.info(f"✅ OpenAI service initialized with model: {openai_service.model}")
        
        # Test connection
        connection_ok = await openai_service.test_connection()
        if not connection_ok:
            logger.error("❌ OpenAI API connection failed")
            return False
        
        # Test embedding generation
        logger.info("\n🔤 Testing embedding generation...")
        test_text = "This is a test contract clause about payment terms and conditions."
        embedding = await openai_service.generate_embedding(test_text)
        logger.info(f"✅ Generated embedding with {len(embedding)} dimensions")
        
        # Test contract analysis
        logger.info("\n📋 Testing contract analysis...")
        sample_contract = """
        SERVICE AGREEMENT
        
        This Service Agreement is entered into between ABC Corp and XYZ Services.
        
        TERMS:
        1. Payment: Net 30 days
        2. Term: 12 months
        3. Termination: 30 days notice required
        4. Liability: Limited to contract value
        """
        
        analysis = await openai_service.analyze_contract(sample_contract)
        logger.info("✅ Contract analysis completed")
        logger.info(f"   Analysis preview: {str(analysis)[:100]}...")
        
        # Test summary generation
        logger.info("\n📝 Testing summary generation...")
        summary = await openai_service.generate_contract_summary(sample_contract)
        logger.info("✅ Contract summary generated")
        logger.info(f"   Summary preview: {summary[:100]}...")
        
        logger.info("\n🎉 All OpenAI tests passed successfully!")
        return True
        
    except Exception as e:
        logger.error(f"❌ OpenAI test failed: {e}")
        return False

if __name__ == "__main__":
    success = asyncio.run(test_openai_integration())
    if success:
        print("\n✨ OpenAI integration is ready!")
    else:
        print("\n❌ OpenAI integration needs attention.")
