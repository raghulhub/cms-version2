#!/usr/bin/env python3
"""
Migration script to update PostgreSQL database for Llama embeddings (384 dimensions)
"""

import psycopg
import os
import logging
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def migrate_database():
    """Migrate database to support Llama embeddings"""
    
    logger.info("🔄 Starting database migration for Llama embeddings...")
    
    try:
        # Connect to PostgreSQL
        database_url = os.getenv("POSTGRES_URL")
        conn = psycopg.connect(database_url)
        
        with conn.cursor() as cursor:
            # Check current table structure
            cursor.execute("""
                SELECT 
                    pg_catalog.format_type(atttypid, atttypmod) as full_type
                FROM pg_attribute 
                WHERE attrelid = 'embeddings.document_embeddings'::regclass 
                AND attname = 'embedding'
            """)
            current_type = cursor.fetchone()
            
            if current_type:
                logger.info(f"Current embedding column type: {current_type[0]}")
                
                # Check if we need to migrate
                if "vector(1536)" in current_type[0]:
                    logger.info("📦 Backing up existing data...")
                    
                    # Create backup table
                    cursor.execute("""
                        DROP TABLE IF EXISTS embeddings.document_embeddings_backup_1536;
                        CREATE TABLE embeddings.document_embeddings_backup_1536 AS 
                        SELECT * FROM embeddings.document_embeddings;
                    """)
                    
                    # Count backed up rows
                    cursor.execute("SELECT COUNT(*) FROM embeddings.document_embeddings_backup_1536")
                    backup_count = cursor.fetchone()[0]
                    logger.info(f"✅ Backed up {backup_count} rows to document_embeddings_backup_1536")
                    
                    # Drop the existing table
                    cursor.execute("DROP TABLE embeddings.document_embeddings;")
                    logger.info("🗑️ Dropped old table")
                    
                elif "vector(384)" in current_type[0]:
                    logger.info("✅ Database already configured for 384-dimensional vectors")
                    conn.close()
                    return True
            
            # Create new table with 384 dimensions
            logger.info("🔨 Creating new table for 384-dimensional embeddings...")
            cursor.execute("""
                CREATE TABLE embeddings.document_embeddings (
                    id SERIAL PRIMARY KEY,
                    document_id VARCHAR(255) NOT NULL,
                    content_hash VARCHAR(64) NOT NULL UNIQUE,
                    embedding vector(384) NOT NULL,
                    metadata JSONB,
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
                );
            """)
            
            # Create indexes for performance
            logger.info("📊 Creating indexes...")
            cursor.execute("""
                CREATE INDEX IF NOT EXISTS idx_document_embeddings_document_id 
                ON embeddings.document_embeddings(document_id);
            """)
            
            cursor.execute("""
                CREATE INDEX IF NOT EXISTS idx_document_embeddings_content_hash 
                ON embeddings.document_embeddings(content_hash);
            """)
            
            # Create vector similarity index (HNSW for fast similarity search)
            cursor.execute("""
                CREATE INDEX IF NOT EXISTS idx_document_embeddings_vector_cosine 
                ON embeddings.document_embeddings 
                USING hnsw (embedding vector_cosine_ops);
            """)
            
            # Commit changes
            conn.commit()
            logger.info("✅ Database migration completed successfully!")
            logger.info("🆕 New table supports 384-dimensional Llama embeddings")
            logger.info("📈 Added optimized indexes for vector similarity search")
            
        conn.close()
        return True
        
    except Exception as e:
        logger.error(f"❌ Migration failed: {e}")
        return False

if __name__ == "__main__":
    success = migrate_database()
    if success:
        print("\n🎉 Database migration completed successfully!")
        print("Your PostgreSQL database is now ready for Llama embeddings (384 dimensions)")
    else:
        print("\n❌ Migration failed. Please check the logs.")
