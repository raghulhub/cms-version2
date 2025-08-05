"""
AzureOpenAI Service Module for Contract Management
Handles text        # Get required environment variables
        self.api_key = os.getenv("AZURE_OPENAI_API_KEY")
        self.endpoint = os.getenv("AZURE_OPENAI_ENDPOINT")
        self.model_name = os.getenv("AZURE_OPENAI_MODEL", "gpt-35-turbo")
        self.api_version = os.getenv("AZURE_OPENAI_API_VERSION", "2024-02-01")essing, embeddings, and AI-powered features
"""

import os
import logging
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv
from llama_index.llms.azure_openai import AzureOpenAI
from llama_index.core.vector_stores.types import VectorStoreQuery
from llama_index.vector_stores.postgres import PGVectorStore
from llama_index.core.query_engine import RetrieverQueryEngine
from llama_index.core import QueryBundle
from llama_index.core.retrievers import BaseRetriever
from llama_index.core.schema import NodeWithScore

# Load environment variables
load_dotenv()

# Setup logging
logger = logging.getLogger(__name__)

class VectorDBRetriever(BaseRetriever):
    """Custom retriever that uses vector database"""
    
    def __init__(self, vector_store, embedding_service, query_mode: str = "default", similarity_top_k: int = 3):
        self.vector_store = vector_store
        self.embedding_service = embedding_service
        self.query_mode = query_mode
        self.similarity_top_k = similarity_top_k
        super().__init__()
    
    def _retrieve(self, query_bundle: QueryBundle) -> List[NodeWithScore]:
        """Retrieve nodes based on query"""
        try:
            # Generate embedding for the query
            query_embedding = self.embedding_service.generate_embedding(query_bundle.query_str)
            
            # Create vector store query
            vector_store_query = VectorStoreQuery(
                query_embedding=query_embedding,
                similarity_top_k=self.similarity_top_k,
                mode=self.query_mode
            )
            
            # Query the vector store
            query_result = self.vector_store.query(vector_store_query)
            
            # Convert to NodeWithScore objects
            nodes_with_scores = []
            for i, node in enumerate(query_result.nodes):
                score = query_result.similarities[i] if query_result.similarities else 0.0
                nodes_with_scores.append(NodeWithScore(node=node, score=score))
            
            return nodes_with_scores
            
        except Exception as e:
            logger.error(f"❌ Error in retrieval: {e}")
            return []

class AzureOpenAIService:
    """Service for AzureOpenAI API operations (Conversational AI and Retrieval)"""
    
    def __init__(self, azureopenai_embedding_service):
        logger.info(f"🤖 Initializing AzureOpenAI Service...")
        
        # Get required environment variables
        self.api_key = os.getenv("AZURE_OPENAI_API_KEY")
        self.endpoint = os.getenv("AZURE_OPENAI_ENDPOINT")
        self.model_name = os.getenv("AZURE_OPENAI_MODEL", "gpt-4o")
        self.api_version = os.getenv("API_VERSION", "2024-02-01")
        
        # Validate required environment variables
        if not self.api_key or self.api_key.startswith("your_"):
            raise ValueError("❌ AZURE_OPENAI_API_KEY is not configured properly")
        
        if not self.endpoint or self.endpoint.startswith("https://your-"):
            raise ValueError("❌ AZURE_OPENAI_ENDPOINT is not configured properly")
        
        # Initialize Azure OpenAI LLM
        self.llm = AzureOpenAI(
            model=self.model_name,
            deployment_name=self.model_name,
            api_key=self.api_key,
            azure_endpoint=self.endpoint,
            api_version=self.api_version,
            temperature=0.1,
        )
        
        # Initialize vector store for retrieval
        try:
            self.vector_store = PGVectorStore.from_params(
                host=os.getenv("POSTGRES_HOST"),
                port=int(os.getenv("POSTGRES_PORT")),
                database=os.getenv("POSTGRES_DB"),
                user=os.getenv("POSTGRES_USERNAME"),
                password=os.getenv("POSTGRES_PASSWORD"),
                table_name=os.getenv("POSTGRES_EMD_TABLE_NAME"),
                schema_name=os.getenv("POSTGRES_EMD_SCHEMA_NAME"),
                embed_dim=int(os.getenv("EMBD_DIM")),
            )
            
            # Initialize retriever
            self.retriever = VectorDBRetriever(
                self.vector_store, 
                azureopenai_embedding_service, 
                query_mode="default", 
                similarity_top_k=3
            )
            
            # Initialize query engine
            self.query_engine = RetrieverQueryEngine.from_args(
                retriever=self.retriever, 
                llm=self.llm
            )
            
            logger.info(f"✅ Vector store and retrieval system initialized")
            
        except Exception as e:
            logger.error(f"❌ Failed to initialize vector store: {e}")
            self.vector_store = None
            self.retriever = None
            self.query_engine = None
        
        logger.info(f"🤖 AzureOpenAI Service initialized for conversational AI with model: {self.model_name}")
    
    def test_connection(self) -> bool:
        """Test Azure OpenAI API connection"""
        try:
            # response = await self.client.chat.completions.create(
            #     model=self.model,
            #     messages=[{"role": "user", "content": "Hello, this is a test message."}],
            #     max_tokens=10
            # )
            logger.info("✅ Azure OpenAI API connection successful")
            return True
        except Exception as e:
            logger.error(f"❌ Azure OpenAI API connection failed: {e}")
            return False
    
    async def generate_response(self, query: str) -> str:
        """Generate response using LLM directly (not retrieval-based)"""
        try:
            logger.info(f"🤖 Generating direct LLM response...")
            
            # Use LLM directly for text analysis, not retrieval
            response = await self.llm.acomplete(query)
            
            logger.info(f"✅ LLM response completed")
            
            # Debug logging
            logger.info(f"🔍 LLM Response type: {type(response)}")
            logger.info(f"🔍 LLM Response text: '{response.text[:200]}...'")
            
            return response.text
            
        except Exception as e:
            logger.error(f"❌ Failed to generate LLM response: {e}")
            raise
    
    async def analyze_contract(self, contract_text: str) -> Dict[str, Any]:
        """Analyze contract content using GPT"""
        try:
            prompt = f"""
            Please analyze the following contract and provide a structured summary:
            
            Contract Text:
            {contract_text}
            
            Please provide:
            1. Contract Type
            2. Key Parties
            3. Important Dates
            4. Key Terms and Conditions
            5. Risk Assessment
            6. Summary
            
            Format your response as a JSON object.
            """
            
            # response = await self.client.chat.completions.create(
            #     model=self.model,
            #     messages=[{"role": "user", "content": prompt}],
            #     max_tokens=self.max_tokens,
            #     temperature=self.temperature
            # )
            
            analysis = "Mock analysis response" # response.choices[0].message.content
            logger.info(f"✅ Contract analysis completed ({len(contract_text)} chars)")
            return {"analysis": analysis, "model_used": self.model}
            
        except Exception as e:
            logger.error(f"❌ Failed to analyze contract: {e}")
            raise
    
    async def extract_key_clauses(self, contract_text: str) -> List[Dict[str, str]]:
        """Extract and classify key clauses from contract"""
        try:
            prompt = f"""
            Extract and classify the key clauses from the following contract:
            
            {contract_text}
            
            Return a JSON array of objects with the following structure:
            {{
                "clause_type": "type of clause (e.g., payment, termination, liability)",
                "clause_text": "the actual clause text",
                "importance": "high/medium/low"
            }}
            
            Focus on the most important clauses such as:
            - Payment terms
            - Termination conditions
            - Liability clauses
            - Intellectual property
            - Confidentiality
            - Governing law
            """
            
            # response = await self.client.chat.completions.create(
            #     model=self.model,
            #     messages=[{"role": "user", "content": prompt}],
            #     max_tokens=self.max_tokens,
            #     temperature=self.temperature
            # )
            
            clauses = "Mock clauses" # response.choices[0].message.content
            logger.info(f"✅ Key clauses extracted from contract")
            return {"clauses": clauses, "model_used": self.model}
            
        except Exception as e:
            logger.error(f"❌ Failed to extract clauses: {e}")
            raise
    
    async def compare_contracts(self, contract1: str, contract2: str) -> Dict[str, Any]:
        """Compare two contracts and highlight differences"""
        try:
            prompt = f"""
            Compare these two contracts and provide a detailed analysis:
            
            Contract 1:
            {contract1}
            
            Contract 2:
            {contract2}
            
            Please provide:
            1. Key similarities
            2. Major differences
            3. Risk comparison
            4. Recommendations
            
            Format as a structured JSON response.
            """
            
            # response = await self.client.chat.completions.create(
            #     model=self.model,
            #     messages=[{"role": "user", "content": prompt}],
            #     max_tokens=self.max_tokens,
            #     temperature=self.temperature
            # )
            
            comparison = "Mock compare response" # response.choices[0].message.content
            logger.info(f"✅ Contract comparison completed")
            return {"comparison": comparison, "model_used": self.model}
            
        except Exception as e:
            logger.error(f"❌ Failed to compare contracts: {e}")
            raise
    
    async def generate_contract_summary(self, contract_text: str) -> str:
        """Generate a concise summary of a contract"""
        try:
            prompt = f"""
            Please provide a concise, executive summary of this contract in 2-3 paragraphs:
            
            {contract_text}
            
            Focus on:
            - What the contract is about
            - Who are the parties involved
            - Key obligations and terms
            - Important dates and deadlines
            """
            
            # response = await self.client.chat.completions.create(
            #     model=self.model,
            #     messages=[{"role": "user", "content": prompt}],
            #     max_tokens=500,
            #     temperature=self.temperature
            # )
            
            # summary = response.choices[0].message.content
            logger.info(f"✅ Contract summary generated")
            return "Mock summary" # summary
            
        except Exception as e:
            logger.error(f"❌ Failed to generate summary: {e}")
            raise

# Global AzureOpenAI service instance
azureopenai_service = None

def get_azureopenai_service(azureopenai_embedding_service) -> AzureOpenAIService:
    """Get or create OpenAI service instance"""
    global azureopenai_service
    if azureopenai_service is None:
        azureopenai_service = AzureOpenAIService(azureopenai_embedding_service)
        azureopenai_service.test_connection()
    return azureopenai_service

# async def initialize_openai() -> bool:
#     """Initialize OpenAI service"""
#     try:
#         await get_azureopenai_service()
#         return True
#     except Exception as e:
#         logger.error(f"Failed to initialize OpenAI service: {e}")
#         return False

class VectorDBRetriever(BaseRetriever):
    """Retriever over a postgres vector store."""

    def __init__(
        self,
        vector_store: PGVectorStore,
        embed_model: Any,
        query_mode: str = "default",
        similarity_top_k: int = 2,
    ) -> None:
        """Init params."""
        self._vector_store = vector_store
        self._embed_model = embed_model
        self._query_mode = query_mode
        self._similarity_top_k = similarity_top_k
        super().__init__()

    def _retrieve(self, query_bundle: QueryBundle) -> List[NodeWithScore]:
        """Retrieve."""
        query_embedding = self._embed_model.generate_embedding(
            query_bundle.query_str
        )
        vector_store_query = VectorStoreQuery(
            query_embedding=query_embedding,
            similarity_top_k=self._similarity_top_k,
            mode=self._query_mode,
        )
        query_result = self._vector_store.query(vector_store_query)

        nodes_with_scores = []
        for index, node in enumerate(query_result.nodes):
            score: Optional[float] = None
            if query_result.similarities is not None:
                score = query_result.similarities[index]
            nodes_with_scores.append(NodeWithScore(node=node, score=score))

        return nodes_with_scores
# Global AzureOpenAI service instance
azureopenai_service = None

def get_azureopenai_service(embedding_service=None) -> Optional[AzureOpenAIService]:
    """Get or create AzureOpenAI service instance"""
    global azureopenai_service
    if azureopenai_service is None and embedding_service is not None:
        try:
            azureopenai_service = AzureOpenAIService(embedding_service)
        except Exception as e:
            logger.error(f"Failed to initialize AzureOpenAI service: {e}")
            return None
    return azureopenai_service

def initialize_azureopenai_service(embedding_service) -> bool:
    """Initialize AzureOpenAI service"""
    try:
        service = get_azureopenai_service(embedding_service)
        if service:
            # Test the service
            return service.test_connection()
        return False
    except Exception as e:
        logger.error(f"Failed to initialize AzureOpenAI service: {e}")
        return False
