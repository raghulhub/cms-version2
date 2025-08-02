#!/usr/bin/env python3
"""
Test script for Azure OpenAI integration
Run this to verify your Azure OpenAI configuration
"""

import asyncio
import os
import sys
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Add current directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

def test_environment_variables():
    """Test if all required environment variables are set"""
    print("🔍 Checking environment variables...")
    
    required_vars = [
        "AZURE_OPENAI_API_KEY",
        "AZURE_OPENAI_ENDPOINT", 
        "EMBEDDING_MODEL",
        "AZURE_OPENAI_MODEL",
        "AZURE_OPENAI_API_VERSION",
        "EMBD_DIM"
    ]
    
    missing_vars = []
    for var in required_vars:
        value = os.getenv(var)
        if not value or value.startswith("your_"):
            missing_vars.append(var)
            print(f"  ❌ {var}: Not configured")
        else:
            print(f"  ✅ {var}: Configured")
    
    if missing_vars:
        print(f"\n❌ Missing configuration for: {', '.join(missing_vars)}")
        print("\nPlease update your .env file with proper Azure OpenAI credentials:")
        print("1. AZURE_OPENAI_API_KEY - Your Azure OpenAI API key")
        print("2. AZURE_OPENAI_ENDPOINT - Your Azure OpenAI endpoint URL")
        print("3. EMBEDDING_MODEL - Your embedding model deployment name")
        print("4. AZURE_OPENAI_MODEL - Your chat model deployment name")
        return False
    
    print("✅ All environment variables are configured!")
    return True

async def test_embedding_service():
    """Test the Azure OpenAI embedding service"""
    print("\n🦙 Testing Azure OpenAI Embedding Service...")
    
    try:
        from services.azureopenai_embedding_service import AzureOpenAIEmbeddingService
        
        # Initialize service
        service = AzureOpenAIEmbeddingService()
        
        # Test embedding generation
        test_text = "This is a test contract clause about payment terms and conditions."
        print(f"  Testing with text: '{test_text[:50]}...'")
        
        embedding = service.generate_embedding(test_text)
        print(f"  ✅ Generated embedding with {len(embedding)} dimensions")
        
        # Test embedding test method
        if service.test_embedding():
            print("  ✅ Embedding service test passed")
            return True
        else:
            print("  ❌ Embedding service test failed")
            return False
            
    except Exception as e:
        print(f"  ❌ Embedding service failed: {e}")
        return False

async def test_azure_openai_service():
    """Test the Azure OpenAI chat service"""
    print("\n🤖 Testing Azure OpenAI Chat Service...")
    
    try:
        from services.azureopenai_embedding_service import get_azureopenai_embedding_service
        from services.azureopenai_service import AzureOpenAIService
        
        # Get embedding service first
        embedding_service = get_azureopenai_embedding_service()
        
        # Initialize chat service
        chat_service = AzureOpenAIService(embedding_service)
        
        # Test connection
        if chat_service.test_connection():
            print("  ✅ Azure OpenAI chat service test passed")
            return True
        else:
            print("  ❌ Azure OpenAI chat service test failed")
            return False
            
    except Exception as e:
        print(f"  ❌ Azure OpenAI chat service failed: {e}")
        return False

async def main():
    """Main test function"""
    print("🚀 Azure OpenAI Integration Test")
    print("=" * 50)
    
    # Test environment variables
    if not test_environment_variables():
        print("\n❌ Environment test failed. Please configure your .env file first.")
        return False
    
    # Test embedding service
    embedding_success = await test_embedding_service()
    
    # Test chat service (only if embedding works)
    chat_success = False
    if embedding_success:
        chat_success = await test_azure_openai_service()
    
    # Summary
    print("\n" + "=" * 50)
    print("📊 Test Summary:")
    print(f"  Environment Variables: {'✅ Pass' if test_environment_variables() else '❌ Fail'}")
    print(f"  Embedding Service: {'✅ Pass' if embedding_success else '❌ Fail'}")
    print(f"  Chat Service: {'✅ Pass' if chat_success else '❌ Fail'}")
    
    if embedding_success and chat_success:
        print("\n🎉 All tests passed! Azure OpenAI integration is ready.")
        return True
    else:
        print("\n❌ Some tests failed. Please check your configuration.")
        return False

if __name__ == "__main__":
    success = asyncio.run(main())
    sys.exit(0 if success else 1)
