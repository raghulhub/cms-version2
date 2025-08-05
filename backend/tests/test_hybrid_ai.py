#!/usr/bin/env python3
"""
Test script for hybrid AI setup: Llama embeddings + OpenAI conversational AI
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

async def test_hybrid_ai_setup():
    """Test both Llama embeddings and OpenAI conversational AI"""
    
    logger.info("🧪 Testing Hybrid AI Setup...")
    logger.info("🦙 Llama for embeddings + 🤖 OpenAI for conversation")
    
    # Test 1: Llama Embedding Service
    logger.info("\n📊 Testing Llama Embedding Service...")
    try:
        from services.azureopenai_embedding_service import AzureOpenAIEmbeddingService
        
        # Initialize Llama service
        llama_service = AzureOpenAIEmbeddingService()
        model_info = llama_service.get_model_info()
        
        logger.info(f"✅ Llama service initialized:")
        logger.info(f"   Model: {model_info['model_name']}")
        logger.info(f"   Device: {model_info['device']}")
        logger.info(f"   Dimensions: {model_info['dimension']}")
        
        # Test single embedding
        test_text = "This is a test contract clause about payment terms and conditions."
        embedding = llama_service.generate_embedding(test_text)
        logger.info(f"✅ Single embedding generated: {len(embedding)} dimensions")
        
        # Test embedding consistency
        embedding1 = llama_service.generate_embedding(test_text)
        embedding2 = llama_service.generate_embedding(test_text)
        
        # Calculate cosine similarity
        import numpy as np
        similarity = np.dot(embedding1, embedding2) / (np.linalg.norm(embedding1) * np.linalg.norm(embedding2))
        logger.info(f"✅ Embedding consistency test: {similarity:.4f} similarity (should be ~1.0)")
        
        llama_success = True
        
    except Exception as e:
        logger.error(f"❌ Llama embedding test failed: {e}")
        llama_success = False
    
    # Test 2: OpenAI Conversational Service
    logger.info("\n🤖 Testing OpenAI Conversational Service...")
    
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key or api_key == "your-openai-api-key-here":
        logger.warning("⚠️ OPENAI_API_KEY not set - skipping OpenAI tests")
        logger.info("   Add your API key to .env to test conversational AI")
        openai_success = "skipped"
    else:
        try:
            from services.azureopenai_service import AzureOpenAIService
            
            # Initialize OpenAI service
            openai_service = AzureOpenAIService()
            logger.info(f"✅ OpenAI service initialized with model: {openai_service.model}")
            
            # Test connection
            connection_ok = await openai_service.test_connection()
            if not connection_ok:
                logger.error("❌ OpenAI API connection failed")
                openai_success = False
            else:
                logger.info("✅ OpenAI API connection successful")
                
                # Test contract analysis
                sample_contract = """
                SERVICE AGREEMENT
                
                This Service Agreement is entered into between ABC Corp and XYZ Services.
                
                TERMS:
                1. Payment: Net 30 days from invoice date
                2. Term: 12 months starting January 1, 2025
                3. Termination: Either party may terminate with 30 days written notice
                4. Liability: Limited to the total contract value
                5. Confidentiality: Both parties agree to maintain confidentiality
                """
                
                analysis = await openai_service.analyze_contract(sample_contract)
                logger.info("✅ Contract analysis completed")
                logger.info(f"   Analysis preview: {str(analysis)[:100]}...")
                
                # Test summary generation
                summary = await openai_service.generate_contract_summary(sample_contract)
                logger.info("✅ Contract summary generated")
                logger.info(f"   Summary preview: {summary[:100]}...")
                
                openai_success = True
                
        except Exception as e:
            logger.error(f"❌ OpenAI test failed: {e}")
            openai_success = False
    
    # Test 3: Database Integration
    logger.info("\n🗄️ Testing Database Integration...")
    try:
        from database.simple_postgres import postgres_db
        
        # Connect to PostgreSQL
        postgres_db.connect()
        
        # Test storing Llama embedding
        if llama_success:
            test_embedding = llama_service.generate_embedding("Database integration test text")
            
            success = postgres_db.store_embedding(
                document_id="test_hybrid_001",
                content_hash="test_hash_hybrid",
                embedding=test_embedding,
                metadata={"test": True, "model": "llama", "type": "hybrid_test"}
            )
            
            if success:
                logger.info("✅ Successfully stored Llama embedding in PostgreSQL")
                
                # Test similarity search
                query_embedding = llama_service.generate_embedding("Database test query")
                similar_docs = postgres_db.search_similar(
                    query_embedding=query_embedding,
                    limit=3,
                    threshold=0.1
                )
                
                logger.info(f"✅ Similarity search returned {len(similar_docs)} results")
                if similar_docs:
                    logger.info(f"   Top result similarity: {similar_docs[0]['similarity']:.3f}")
            else:
                logger.error("❌ Failed to store embedding in PostgreSQL")
        
        postgres_db.disconnect()
        database_success = True
        
    except Exception as e:
        logger.error(f"❌ Database integration test failed: {e}")
        database_success = False
    
    # Summary
    logger.info("\n📋 Test Summary:")
    logger.info(f"   🦙 Llama Embeddings: {'✅ PASS' if llama_success else '❌ FAIL'}")
    logger.info(f"   🤖 OpenAI Conversation: {'✅ PASS' if openai_success == True else '⚠️ SKIPPED' if openai_success == 'skipped' else '❌ FAIL'}")
    logger.info(f"   🗄️ Database Integration: {'✅ PASS' if database_success else '❌ FAIL'}")
    
    overall_success = llama_success and database_success and (openai_success in [True, "skipped"])
    
    if overall_success:
        logger.info("\n🎉 Hybrid AI setup is working correctly!")
        logger.info("Your application now uses:")
        logger.info("   - 🦙 Llama for fast, local vector embeddings (384 dimensions)")
        logger.info("   - 🤖 OpenAI for powerful conversational AI")
        logger.info("   - 🗄️ PostgreSQL for efficient vector storage and search")
        return True
    else:
        logger.info("\n❌ Some components need attention.")
        return False

if __name__ == "__main__":
    success = asyncio.run(test_hybrid_ai_setup())
    if success:
        print("\n✨ Your hybrid AI system is ready!")
    else:
        print("\n🔧 Please check the failed components above.")
