"""
PostgreSQL database connection for vector embeddings with pgvector support
"""
import os
import asyncio
from typing import Optional, List, Dict, Any
import asyncpg
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.ext.asyncio import async_sessionmaker
from sqlalchemy.orm import declarative_base
from sqlalchemy import Column, Integer, String, DateTime, Text
from sqlalchemy.dialects.postgresql import JSONB
from datetime import datetime
import logging
from dotenv import load_dotenv

load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

Base = declarative_base()

class DocumentEmbedding(Base):
    """SQLAlchemy model for document embeddings"""
    __tablename__ = 'document_embeddings'
    __table_args__ = {'schema': 'embeddings'}
    
    id = Column(Integer, primary_key=True)
    document_id = Column(String(255), nullable=False, index=True)
    content_hash = Column(String(64), nullable=False, index=True)
    metadata = Column(JSONB)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class PostgresVectorDB:
    """PostgreSQL database manager for vector embeddings"""
    
    def __init__(self):
        self.database_url = os.getenv('POSTGRES_URL', 'postgresql://admin:999999@localhost:5432/contractflow')
        self.engine = None
        self.session_factory = None
        self._pool = None
        
    async def connect(self):
        """Initialize database connection"""
        try:
            # Create SQLAlchemy async engine
            self.engine = create_async_engine(
                self.database_url.replace('postgresql://', 'postgresql+asyncpg://'),
                echo=False,  # Set to True for SQL query logging
                pool_size=10,
                max_overflow=20
            )
            
            # Create session factory
            self.session_factory = async_sessionmaker(
                self.engine,
                class_=AsyncSession,
                expire_on_commit=False
            )
            
            # Create asyncpg connection pool for vector operations
            self._pool = await asyncpg.create_pool(
                self.database_url,
                min_size=1,
                max_size=10
            )
            
            logger.info("Successfully connected to PostgreSQL with pgvector")
            return True
            
        except Exception as e:
            logger.error(f"Failed to connect to PostgreSQL: {str(e)}")
            return False
    
    async def disconnect(self):
        """Close database connections"""
        try:
            if self._pool:
                await self._pool.close()
            if self.engine:
                await self.engine.dispose()
            logger.info("Disconnected from PostgreSQL")
        except Exception as e:
            logger.error(f"Error disconnecting from PostgreSQL: {str(e)}")
    
    async def test_connection(self) -> bool:
        """Test database connection and pgvector extension"""
        try:
            async with self._pool.acquire() as conn:
                # Test basic connection
                result = await conn.fetchval('SELECT version()')
                logger.info(f"PostgreSQL version: {result}")
                
                # Test pgvector extension
                vector_version = await conn.fetchval(
                    "SELECT extversion FROM pg_extension WHERE extname = 'vector'"
                )
                if vector_version:
                    logger.info(f"pgvector extension version: {vector_version}")
                else:
                    logger.warning("pgvector extension not found")
                    return False
                
                # Test vector operations
                test_vector = await conn.fetchval(
                    "SELECT '[1,2,3]'::vector"
                )
                logger.info(f"Vector test successful: {test_vector}")
                
                return True
                
        except Exception as e:
            logger.error(f"Connection test failed: {str(e)}")
            return False
    
    async def store_embedding(
        self, 
        document_id: str, 
        content_hash: str, 
        embedding: List[float], 
        metadata: Optional[Dict[str, Any]] = None
    ) -> bool:
        """Store document embedding in PostgreSQL"""
        try:
            async with self._pool.acquire() as conn:
                await conn.execute("""
                    INSERT INTO embeddings.document_embeddings 
                    (document_id, content_hash, embedding, metadata)
                    VALUES ($1, $2, $3, $4)
                    ON CONFLICT (content_hash) 
                    DO UPDATE SET 
                        embedding = EXCLUDED.embedding,
                        metadata = EXCLUDED.metadata,
                        updated_at = NOW()
                """, document_id, content_hash, embedding, metadata or {})
                
                logger.info(f"Stored embedding for document: {document_id}")
                return True
                
        except Exception as e:
            logger.error(f"Failed to store embedding: {str(e)}")
            return False
    
    async def search_similar(
        self, 
        query_embedding: List[float], 
        limit: int = 10,
        threshold: float = 0.7
    ) -> List[Dict[str, Any]]:
        """Search for similar documents using vector similarity"""
        try:
            async with self._pool.acquire() as conn:
                results = await conn.fetch("""
                    SELECT 
                        document_id,
                        content_hash,
                        metadata,
                        1 - (embedding <=> $1) as similarity
                    FROM embeddings.document_embeddings
                    WHERE 1 - (embedding <=> $1) > $2
                    ORDER BY embedding <=> $1
                    LIMIT $3
                """, query_embedding, threshold, limit)
                
                return [dict(row) for row in results]
                
        except Exception as e:
            logger.error(f"Failed to search similar documents: {str(e)}")
            return []
    
    async def get_embedding(self, document_id: str) -> Optional[List[float]]:
        """Get embedding for a specific document"""
        try:
            async with self._pool.acquire() as conn:
                result = await conn.fetchval("""
                    SELECT embedding FROM embeddings.document_embeddings
                    WHERE document_id = $1
                    ORDER BY created_at DESC
                    LIMIT 1
                """, document_id)
                
                return list(result) if result else None
                
        except Exception as e:
            logger.error(f"Failed to get embedding: {str(e)}")
            return None
    
    async def delete_embedding(self, document_id: str) -> bool:
        """Delete embedding for a document"""
        try:
            async with self._pool.acquire() as conn:
                result = await conn.execute("""
                    DELETE FROM embeddings.document_embeddings
                    WHERE document_id = $1
                """, document_id)
                
                logger.info(f"Deleted embedding for document: {document_id}")
                return True
                
        except Exception as e:
            logger.error(f"Failed to delete embedding: {str(e)}")
            return False

# Global instance
postgres_db = PostgresVectorDB()

async def get_postgres_db():
    """Dependency for FastAPI to get PostgreSQL connection"""
    if not postgres_db._pool:
        await postgres_db.connect()
    return postgres_db

# Legacy compatibility - keeping old functions for existing code
POSTGRES_URL = os.getenv("POSTGRES_URL", "postgresql://postgres:password@localhost:5432/vector_db")

def get_db():
    """Legacy function for backward compatibility"""
    # This will be replaced with async version
    pass
