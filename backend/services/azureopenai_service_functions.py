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
