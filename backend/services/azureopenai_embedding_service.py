"""
AzureOpenAI Embedding Service for Contract Management
Handles embedding generation using Azure OpenAI API
"""

from llama_index.embeddings.azure_openai import AzureOpenAIEmbedding
import os
import logging
from typing import List
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Setup logging
logger = logging.getLogger(__name__)

class AzureOpenAIEmbeddingService:
    """Service for Azure OpenAI embedding generation"""
    
    def __init__(self):
        logger.info(f"🦙 Initializing AzureOpenAI embedding service...")
        logger.info(f"   Model: {os.getenv('EMBEDDING_MODEL')}")
        logger.info(f"   Endpoint: {os.getenv('AZURE_OPENAI_ENDPOINT')}")
        
        # Get required environment variables
        self.api_key = os.getenv("AZURE_OPENAI_API_KEY")
        self.endpoint = os.getenv("AZURE_OPENAI_ENDPOINT")
        self.embedding_model = os.getenv("EMBEDDING_MODEL", "text-embedding-ada-002")
        self.api_version = os.getenv("AZURE_OPENAI_API_VERSION", "2024-02-01")
        
        # Validate required environment variables
        if not self.api_key or self.api_key.startswith("your_"):
            raise ValueError("❌ AZURE_OPENAI_API_KEY is not configured properly")
        
        if not self.endpoint or self.endpoint.startswith("https://your-"):
            raise ValueError("❌ AZURE_OPENAI_ENDPOINT is not configured properly")
        
        # Initialize the embedding model
        try:
            self.embed_model = AzureOpenAIEmbedding(
                model=self.embedding_model,
                deployment_name=self.embedding_model,
                api_key=self.api_key,
                azure_endpoint=self.endpoint,
                api_version=self.api_version,
            )
            
            logger.info(f"✅ AzureOpenAI embedding service initialized successfully")
            
        except Exception as e:
            logger.error(f"❌ Failed to initialize AzureOpenAI embedding service: {e}")
            raise
    
    def generate_embedding(self, text: str) -> List[float]:
        """Generate embedding for a single text"""
        try:
            # Generate embedding
            embedding = self.embed_model.get_text_embedding(text)
            
            logger.debug(f"Generated embedding for text ({len(text)} chars) -> {len(embedding)} dimensions")
            return embedding
            
        except Exception as e:
            logger.error(f"❌ Failed to generate embedding: {e}")
            raise
    
    async def generate_embeddings_batch(self, texts: List[str]) -> List[List[float]]:
        """Generate embeddings for multiple texts"""
        try:
            embeddings = []
            for text in texts:
                embedding = self.generate_embedding(text)
                embeddings.append(embedding)
            
            logger.info(f"✅ Generated {len(embeddings)} embeddings")
            return embeddings
            
        except Exception as e:
            logger.error(f"❌ Failed to generate batch embeddings: {e}")
            raise
    
    def test_embedding(self) -> bool:
        """Test the embedding generation"""
        try:
            test_text = "This is a test contract clause about payment terms."
            embedding = self.generate_embedding(test_text)
            
            expected_dim = int(os.getenv("EMBD_DIM", "1536"))
            if len(embedding) == expected_dim:
                logger.info(f"✅ Embedding test successful: {len(embedding)} dimensions")
                return True
            else:
                logger.error(f"❌ Embedding test failed: expected {expected_dim}, got {len(embedding)}")
                return False
                
        except Exception as e:
            logger.error(f"❌ Embedding test failed: {e}")
            return False
    
    def get_model_info(self) -> dict:
        """Get model information"""
        return {
            "model_name": self.embedding_model,
            "endpoint": self.endpoint,
            "api_version": self.api_version,
            "embedding_dimension": int(os.getenv("EMBD_DIM", "1536"))
        }
        

# Global AzureOpenAI embedding service instance
azureopenai_embedding_service = None

def get_azureopenai_embedding_service() -> AzureOpenAIEmbeddingService:
    """Get or create Azure Open AI embedding service instance"""
    global azureopenai_embedding_service
    if azureopenai_embedding_service is None:
        azureopenai_embedding_service = AzureOpenAIEmbeddingService()
    return azureopenai_embedding_service

def initialize_azureopenai_embeddings() -> bool:
    """Initialize Llama embedding service"""
    try:
        service = get_azureopenai_embedding_service()
        return service.test_embedding()
    except Exception as e:
        logger.error(f"Failed to initialize Llama embedding service: {e}")
        return False
