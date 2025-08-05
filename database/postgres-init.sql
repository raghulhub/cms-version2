-- PostgreSQL initialization script for Healthcare Contract Management System
-- This script sets up the vector embeddings schema and required extensions

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create embeddings schema
CREATE SCHEMA IF NOT EXISTS embeddings;

-- Create table for document embeddings
CREATE TABLE IF NOT EXISTS embeddings.document_embeddings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id VARCHAR(255) NOT NULL,
    document_type VARCHAR(100) NOT NULL,
    embedding_vector vector(1536), -- OpenAI text-embedding-ada-002 dimensions
    content_hash VARCHAR(64) NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for optimal search performance
CREATE INDEX IF NOT EXISTS idx_document_embeddings_document_id 
    ON embeddings.document_embeddings(document_id);

CREATE INDEX IF NOT EXISTS idx_document_embeddings_type 
    ON embeddings.document_embeddings(document_type);

CREATE INDEX IF NOT EXISTS idx_document_embeddings_hash 
    ON embeddings.document_embeddings(content_hash);

-- Vector similarity search index (using HNSW for fast approximate search)
CREATE INDEX IF NOT EXISTS idx_document_embeddings_vector 
    ON embeddings.document_embeddings 
    USING hnsw (embedding_vector vector_cosine_ops);

-- Create table for search analytics
CREATE TABLE IF NOT EXISTS embeddings.search_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    search_query TEXT NOT NULL,
    search_type VARCHAR(50) NOT NULL, -- 'semantic', 'text', 'hybrid'
    user_id VARCHAR(255),
    results_count INTEGER,
    execution_time_ms INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for search analytics
CREATE INDEX IF NOT EXISTS idx_search_logs_created_at 
    ON embeddings.search_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_search_logs_user_id 
    ON embeddings.search_logs(user_id);

CREATE INDEX IF NOT EXISTS idx_search_logs_search_type 
    ON embeddings.search_logs(search_type);

-- Create table for contract metadata cache
CREATE TABLE IF NOT EXISTS embeddings.contract_metadata (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    contract_id VARCHAR(255) NOT NULL UNIQUE,
    title TEXT,
    payor VARCHAR(255),
    provider VARCHAR(255),
    contract_type VARCHAR(100),
    effective_date DATE,
    expiration_date DATE,
    contract_value DECIMAL(15,2),
    status VARCHAR(50),
    tags TEXT[],
    full_text_content TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for contract metadata
CREATE INDEX IF NOT EXISTS idx_contract_metadata_contract_id 
    ON embeddings.contract_metadata(contract_id);

CREATE INDEX IF NOT EXISTS idx_contract_metadata_payor 
    ON embeddings.contract_metadata(payor);

CREATE INDEX IF NOT EXISTS idx_contract_metadata_provider 
    ON embeddings.contract_metadata(provider);

CREATE INDEX IF NOT EXISTS idx_contract_metadata_type 
    ON embeddings.contract_metadata(contract_type);

CREATE INDEX IF NOT EXISTS idx_contract_metadata_status 
    ON embeddings.contract_metadata(status);

CREATE INDEX IF NOT EXISTS idx_contract_metadata_effective_date 
    ON embeddings.contract_metadata(effective_date);

-- Full-text search index for contract content
CREATE INDEX IF NOT EXISTS idx_contract_metadata_content_search 
    ON embeddings.contract_metadata 
    USING gin(to_tsvector('english', full_text_content));

-- Create function for similarity search
CREATE OR REPLACE FUNCTION embeddings.search_similar_documents(
    query_embedding vector(1536),
    similarity_threshold float DEFAULT 0.7,
    max_results int DEFAULT 10
)
RETURNS TABLE (
    document_id VARCHAR(255),
    document_type VARCHAR(100),
    similarity_score float,
    metadata JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        de.document_id,
        de.document_type,
        1 - (de.embedding_vector <=> query_embedding) as similarity_score,
        de.metadata
    FROM embeddings.document_embeddings de
    WHERE 1 - (de.embedding_vector <=> query_embedding) > similarity_threshold
    ORDER BY de.embedding_vector <=> query_embedding
    LIMIT max_results;
END;
$$ LANGUAGE plpgsql;

-- Create function for hybrid search (combining semantic and text search)
CREATE OR REPLACE FUNCTION embeddings.hybrid_search(
    query_text TEXT,
    query_embedding vector(1536),
    similarity_threshold float DEFAULT 0.6,
    text_weight float DEFAULT 0.3,
    semantic_weight float DEFAULT 0.7,
    max_results int DEFAULT 10
)
RETURNS TABLE (
    contract_id VARCHAR(255),
    title TEXT,
    payor VARCHAR(255),
    provider VARCHAR(255),
    combined_score float,
    text_rank float,
    semantic_score float
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        cm.contract_id,
        cm.title,
        cm.payor,
        cm.provider,
        (text_weight * ts_rank(to_tsvector('english', cm.full_text_content), plainto_tsquery('english', query_text)) +
         semantic_weight * (1 - (de.embedding_vector <=> query_embedding))) as combined_score,
        ts_rank(to_tsvector('english', cm.full_text_content), plainto_tsquery('english', query_text)) as text_rank,
        1 - (de.embedding_vector <=> query_embedding) as semantic_score
    FROM embeddings.contract_metadata cm
    JOIN embeddings.document_embeddings de ON cm.contract_id = de.document_id
    WHERE 
        (to_tsvector('english', cm.full_text_content) @@ plainto_tsquery('english', query_text)
         OR 1 - (de.embedding_vector <=> query_embedding) > similarity_threshold)
    ORDER BY combined_score DESC
    LIMIT max_results;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_document_embeddings_updated_at 
    BEFORE UPDATE ON embeddings.document_embeddings 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contract_metadata_updated_at 
    BEFORE UPDATE ON embeddings.contract_metadata 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions
GRANT USAGE ON SCHEMA embeddings TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA embeddings TO postgres;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA embeddings TO postgres;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA embeddings TO postgres;

-- Insert sample data for testing
INSERT INTO embeddings.contract_metadata (
    contract_id, title, payor, provider, contract_type, 
    effective_date, expiration_date, contract_value, status, 
    tags, full_text_content
) VALUES (
    'sample_001',
    'Primary Care Services Agreement - Metro Health',
    'Metro Health Insurance',
    'Downtown Medical Group',
    'Primary Care',
    '2024-01-01',
    '2026-12-31',
    2500000.00,
    'Active',
    ARRAY['primary care', 'metro health', 'preventive care'],
    'This comprehensive primary care services agreement between Metro Health Insurance and Downtown Medical Group covers preventive care, routine check-ups, and basic medical treatments for Metro Health members. The agreement includes quality metrics requiring patient satisfaction above 90% and preventive care completion above 85%.'
) ON CONFLICT (contract_id) DO NOTHING;

-- Log successful initialization
DO $$
BEGIN
    RAISE NOTICE '✅ PostgreSQL initialization completed';
    RAISE NOTICE '✅ Vector extension enabled for embeddings';
    RAISE NOTICE '✅ Embeddings schema created with optimized indexes';
    RAISE NOTICE '✅ Search functions created for semantic and hybrid search';
    RAISE NOTICE '✅ Sample data inserted for testing';
    RAISE NOTICE '🎉 PostgreSQL setup complete - Healthcare Contract Management System ready!';
END $$;
