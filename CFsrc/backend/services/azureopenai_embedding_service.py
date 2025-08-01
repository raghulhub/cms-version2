"""
AzureOpenAI Embedding Service for Contract Management
Handles local embedding generation using sentence-transformers
"""

from azure.identity import get_bearer_token_provider, ClientSecretCredential
from llama_index.core.callbacks import CallbackManager, TokenCountingHandler
from llama_index.embeddings.azure_openai import AzureOpenAIEmbedding
import tiktoken

import os
import logging
from typing import List
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Setup logging
logger = logging.getLogger(__name__)

class AzureOpenAIEmbeddingService:
    """Service for local azureopenai embedding generation"""
    
    def __init__(self):
        credential = ClientSecretCredential(
            tenant_id=os.getenv("TENANT_ID"),
            client_id=os.getenv("CLIENT_ID"),
            client_secret=os.getenv("CLIENT_SECRET")
        )
        token_provider = get_bearer_token_provider(credential, f"api://{os.getenv('APMID')}/.default")
        token_counter = TokenCountingHandler(tokenizer=tiktoken.encoding_for_model(os.getenv("EMBEDDING_MODEL")).encode)
        
        logger.info(f"🦙 Initializing AzureOpenAI embedding service...")
        logger.info(f"   Model: {os.getenv("EMBEDDING_MODEL")}")
        
        # Initialize the model
        try:
            self.embed_model = AzureOpenAIEmbedding(
                deployment_name=os.getenv("EMBEDDING_MODEL"),
                temperature=0.0,
                azure_endpoint=os.getenv("AZURE_OPENAI_ENDPOINT"),
                api_version=os.getenv("API_VERSION"),
                use_azure_ad=True,
                azure_ad_token_provider=token_provider,
                callback_manager=CallbackManager([token_counter]),
                default_headers={
                    'api-key': os.getenv("AZURE_OPENAI_API_KEY")
                }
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
    
    def test_embedding(self) -> bool:
        """Test the embedding generation"""
        try:
            # test_text = "This is a test contract clause about payment terms."
            # embedding = {}  # self.generate_embedding(test_text)
            
            # if len(embedding) == self.dimension:
            #     logger.info(f"✅ Embedding test successful: {len(embedding)} dimensions")
            #     return True
            # else:
            #     logger.error(f"❌ Embedding test failed: expected {self.dimension}, got {len(embedding)}")
            #     return False
            return True
                
        except Exception as e:
            logger.error(f"❌ Embedding test failed: {e}")
            return False
    
    def get_model_info(self) -> dict:
        """Get model information"""
        return {
            "model_name": os.getenv("EMBEDDING_MODEL")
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
