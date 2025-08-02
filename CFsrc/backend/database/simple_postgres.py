"""
Simple PostgreSQL connection test for vector embeddings
"""
import os
import psycopg2
import json
from typing import List, Dict, Any, Optional
import logging
from dotenv import load_dotenv

load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class SimplePostgresVectorDB:
    """Simple PostgreSQL database manager for vector embeddings"""
    
    def __init__(self):
        self.database_url = os.getenv('POSTGRES_URL', 'postgresql://admin:999999@localhost:5432/contractflow')
        self.connection = None
        
    def connect(self):
        """Initialize database connection"""
        try:
            self.connection = psycopg2.connect(self.database_url)
            logger.info("Successfully connected to PostgreSQL with pgvector")
            return True
        except Exception as e:
            logger.error(f"Failed to connect to PostgreSQL: {str(e)}")
            return False
    
    def disconnect(self):
        """Close database connection"""
        try:
            if self.connection:
                self.connection.close()
            logger.info("Disconnected from PostgreSQL")
        except Exception as e:
            logger.error(f"Error disconnecting from PostgreSQL: {str(e)}")
    
    def test_connection(self) -> bool:
        """Test database connection and pgvector extension"""
        try:
            with self.connection.cursor() as cursor:
                # Test basic connection
                cursor.execute('SELECT version()')
                result = cursor.fetchone()[0]
                logger.info(f"PostgreSQL version: {result}")
                
                # Test pgvector extension
                cursor.execute("SELECT extversion FROM pg_extension WHERE extname = 'vector'")
                vector_version = cursor.fetchone()
                if vector_version:
                    logger.info(f"pgvector extension version: {vector_version[0]}")
                else:
                    logger.warning("pgvector extension not found")
                    return False
                
                # Test vector operations
                cursor.execute("SELECT '[1,2,3]'::vector")
                test_vector = cursor.fetchone()[0]
                logger.info(f"Vector test successful: {test_vector}")
                
                return True
                
        except Exception as e:
            logger.error(f"Connection test failed: {str(e)}")
            return False
    
    def store_embedding(
        self, 
        document_id: str, 
        content_hash: str, 
        embedding: List[float], 
        metadata: Optional[Dict[str, Any]] = None
    ) -> bool:
        """Store document embedding in PostgreSQL"""
        try:
            # Support both Azure OpenAI (1536) and Llama (384) dimensions
            supported_dimensions = [384, 1536]  # Llama, Azure OpenAI
            logger.info(f"DEBUG: About to validate embedding dimensions: {len(embedding)}")
            logger.info(f"DEBUG: Supported dimensions: {supported_dimensions}")
            if len(embedding) not in supported_dimensions:
                logger.error(f"UNIQUE_ERROR_MESSAGE: Failed to store embedding: unsupported dimensions {len(embedding)}, expected one of {supported_dimensions}")
                return False
            
            logger.info(f"DEBUG: Dimension validation passed, proceeding to store")
            with self.connection.cursor() as cursor:
                cursor.execute("""
                    INSERT INTO embeddings.document_embeddings 
                    (document_id, content_hash, embedding, metadata)
                    VALUES (%s, %s, %s, %s)
                    ON CONFLICT (content_hash) 
                    DO UPDATE SET 
                        embedding = EXCLUDED.embedding,
                        metadata = EXCLUDED.metadata,
                        updated_at = NOW()
                """, (document_id, content_hash, embedding, json.dumps(metadata or {})))
                
                self.connection.commit()
                logger.info(f"Stored embedding for document: {document_id} (dimensions: {len(embedding)})")
                return True
                
        except Exception as e:
            logger.error(f"Failed to store embedding: {str(e)}")
            import traceback
            logger.error(f"Traceback: {traceback.format_exc()}")
            self.connection.rollback()
            return False
    
    def search_similar(
        self, 
        query_embedding: List[float], 
        limit: int = 10,
        threshold: float = 0.7
    ) -> List[Dict[str, Any]]:
        """Search for similar documents using vector similarity"""
        try:
            # Support both Azure OpenAI (1536) and Llama (384) dimensions
            supported_dimensions = [384, 1536]  # Llama, Azure OpenAI
            if len(query_embedding) not in supported_dimensions:
                logger.error(f"Failed to search similar documents: unsupported dimensions {len(query_embedding)}, expected one of {supported_dimensions}")
                return []
            
            with self.connection.cursor() as cursor:
                cursor.execute("""
                    SELECT 
                        document_id,
                        content_hash,
                        metadata,
                        1 - (embedding <=> %s::vector) as similarity
                    FROM embeddings.document_embeddings
                    WHERE 1 - (embedding <=> %s::vector) > %s
                    ORDER BY embedding <=> %s::vector
                    LIMIT %s
                """, (query_embedding, query_embedding, threshold, query_embedding, limit))
                
                results = []
                for row in cursor.fetchall():
                    results.append({
                        'document_id': row[0],
                        'content_hash': row[1],
                        'metadata': row[2],
                        'similarity': float(row[3])
                    })
                
                logger.info(f"Found {len(results)} similar documents for query (dimensions: {len(query_embedding)})")
                return results
                
        except Exception as e:
            logger.error(f"Failed to search similar documents: {str(e)}")
            return []

# Global instance
postgres_db = SimplePostgresVectorDB()

def get_postgres_db():
    """Get PostgreSQL connection"""
    if not postgres_db.connection:
        postgres_db.connect()
    return postgres_db
