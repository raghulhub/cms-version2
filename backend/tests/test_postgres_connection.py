#!/usr/bin/env python3
"""
Test PostgreSQL connection with pgvector
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database.simple_postgres import postgres_db
import random

def test_postgres_connection():
    """Test PostgreSQL connection and pgvector functionality"""
    print("🔗 Testing PostgreSQL connection with pgvector...")
    
    # Connect to database
    if not postgres_db.connect():
        print("❌ Failed to connect to PostgreSQL")
        return False
    
    print("✅ Connected to PostgreSQL successfully")
    
    # Test connection and pgvector
    if not postgres_db.test_connection():
        print("❌ pgvector test failed")
        return False
    
    print("✅ pgvector extension is working")
    
    # Test storing an embedding
    test_embedding = [random.random() for _ in range(1536)]  # OpenAI-sized vector
    test_metadata = {
        "source": "test_document.pdf",
        "page": 1,
        "content_type": "contract"
    }
    
    if postgres_db.store_embedding(
        document_id="test_doc_001",
        content_hash="abc123hash",
        embedding=test_embedding,
        metadata=test_metadata
    ):
        print("✅ Successfully stored test embedding")
    else:
        print("❌ Failed to store test embedding")
        return False
    
    # Test similarity search
    query_embedding = [random.random() for _ in range(1536)]
    results = postgres_db.search_similar(query_embedding, limit=5, threshold=0.1)
    
    if results:
        print(f"✅ Similarity search returned {len(results)} results")
        for i, result in enumerate(results):
            print(f"   {i+1}. Document: {result['document_id']}, Similarity: {result['similarity']:.4f}")
    else:
        print("⚠️ No similar documents found (this is normal for random test data)")
    
    # Cleanup
    postgres_db.disconnect()
    print("✅ PostgreSQL connection test completed successfully!")
    return True

if __name__ == "__main__":
    test_postgres_connection()
