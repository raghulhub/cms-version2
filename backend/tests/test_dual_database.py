#!/usr/bin/env python3
"""
Test script to verify both MongoDB and PostgreSQL databases are working correctly
"""

import asyncio
import logging
from database.mongodb import connect_to_mongo, get_database
from database.simple_postgres import SimplePostgresVectorDB

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def test_databases():
    """Test both MongoDB and PostgreSQL connections and basic operations"""
    
    logger.info("🔄 Testing dual database setup...")
    
    # Test MongoDB
    logger.info("\n📊 Testing MongoDB...")
    try:
        await connect_to_mongo()
        db = get_database()
        
        # Test MongoDB collection operations
        test_collection = db.test_contracts
        
        # Insert a test document
        test_doc = {
            "contract_id": "test_001",
            "title": "Test Contract",
            "status": "draft",
            "created_at": "2024-01-10"
        }
        
        result = await test_collection.insert_one(test_doc)
        logger.info(f"✅ MongoDB: Inserted document with ID: {result.inserted_id}")
        
        # Read the document back
        found_doc = await test_collection.find_one({"contract_id": "test_001"})
        logger.info(f"✅ MongoDB: Retrieved document: {found_doc['title']}")
        
        # Count documents
        count = await test_collection.count_documents({})
        logger.info(f"✅ MongoDB: Total documents in test collection: {count}")
        
        # Clean up test data
        await test_collection.delete_one({"contract_id": "test_001"})
        logger.info("✅ MongoDB: Cleaned up test data")
        
    except Exception as e:
        logger.error(f"❌ MongoDB test failed: {e}")
    
    # Test PostgreSQL with pgvector
    logger.info("\n🔍 Testing PostgreSQL with pgvector...")
    try:
        postgres_db = SimplePostgresVectorDB()
        postgres_db.connect()
        
        # Test vector operations (using 1536 dimensions for OpenAI compatibility)
        test_embedding = [0.1] * 1536  # Create a 1536-dimensional vector
        test_embedding[0] = 0.2  # Make it slightly different for similarity testing
        
        # Store a test embedding
        test_success = postgres_db.store_embedding(
            document_id="test_contract_001",
            content_hash="test_clause_hash_001",
            embedding=test_embedding,
            metadata={"contract_id": "test_001", "clause_type": "payment"}
        )
        logger.info(f"✅ PostgreSQL: Stored embedding successfully: {test_success}")
        
        # Search for similar embeddings
        search_embedding = [0.1] * 1536  # Similar vector
        search_embedding[0] = 0.15  # Slightly different
        similar_docs = postgres_db.search_similar(search_embedding, limit=5, threshold=0.1)
        logger.info(f"✅ PostgreSQL: Found {len(similar_docs)} similar embeddings")
        
        if similar_docs:
            doc = similar_docs[0]
            logger.info(f"   - Most similar: Document ID '{doc['document_id']}' (similarity: {doc['similarity']:.3f})")
        
        postgres_db.disconnect()
        logger.info("✅ PostgreSQL: Disconnected successfully")
        
    except Exception as e:
        logger.error(f"❌ PostgreSQL test failed: {e}")
    
    logger.info("\n🎉 Database testing complete!")

if __name__ == "__main__":
    asyncio.run(test_databases())
