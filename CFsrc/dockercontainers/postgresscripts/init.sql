-- Initialize PostgreSQL database with pgvector extension
-- This script runs automatically when the container starts for the first time

-- Create the vector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create a schema for vector embeddings
CREATE SCHEMA IF NOT EXISTS embeddings;

-- Create a table for document embeddings
CREATE TABLE IF NOT EXISTS embeddings.document_embeddings (
    id SERIAL PRIMARY KEY,
    document_id VARCHAR(255) NOT NULL,
    content_hash VARCHAR(64) NOT NULL,
    embedding vector(2000), -- AzureOpenAI embeddings dimension (3072) as it has limit for ivfflat with 2000 only. For OpenAI, embeddings are 1536 dimensions
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for vector similarity search
CREATE INDEX IF NOT EXISTS document_embeddings_vector_idx 
ON embeddings.document_embeddings 
USING ivfflat (embedding vector_cosine_ops);

-- Create index for document_id lookups
CREATE INDEX IF NOT EXISTS document_embeddings_doc_id_idx 
ON embeddings.document_embeddings (document_id);

-- Create index for content_hash lookups
CREATE INDEX IF NOT EXISTS document_embeddings_hash_idx 
ON embeddings.document_embeddings (content_hash);

-- Grant permissions
GRANT ALL ON SCHEMA embeddings TO postgres;
GRANT ALL ON ALL TABLES IN SCHEMA embeddings TO postgres;
GRANT ALL ON ALL SEQUENCES IN SCHEMA embeddings TO postgres;

-- Display confirmation message
DO $$
BEGIN
    RAISE NOTICE 'PostgreSQL with pgvector extension initialized successfully!';
    RAISE NOTICE 'Created schema: embeddings';
    RAISE NOTICE 'Created table: embeddings.document_embeddings';
    RAISE NOTICE 'Vector dimension: 2000 (OpenAI compatible)';
END $$;
