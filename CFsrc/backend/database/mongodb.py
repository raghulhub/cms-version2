from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import MongoClient
import os
import logging
from dotenv import load_dotenv

load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

DATABASE_URL = os.getenv("DATABASE_URL", "mongodb://localhost:27017")
DATABASE_NAME = os.getenv("DATABASE_NAME", "contractflow")

class MongoDB:
    client: AsyncIOMotorClient = None
    database = None

mongodb = MongoDB()

async def connect_to_mongo():
    """Create database connection"""
    try:
        mongodb.client = AsyncIOMotorClient(DATABASE_URL)
        mongodb.database = mongodb.client[DATABASE_NAME]
        
        # Test the connection
        await mongodb.client.admin.command('ping')
        logger.info(f"✅ Successfully connected to MongoDB at {DATABASE_URL}")
        logger.info(f"📊 Using database: {DATABASE_NAME}")
        return True
    except Exception as e:
        logger.error(f"❌ Failed to connect to MongoDB: {str(e)}")
        return False

async def close_mongo_connection():
    """Close database connection"""
    if mongodb.client:
        mongodb.client.close()
        logger.info("✅ Disconnected from MongoDB")

def get_database():
    """Get database instance"""
    return mongodb.database

async def test_mongo_connection():
    """Test MongoDB connection and operations"""
    try:
        if await connect_to_mongo():
            # Test database operations
            db = get_database()
            
            # Test insert
            test_collection = db.test_connection
            test_doc = {"test": "connection", "status": "working"}
            result = await test_collection.insert_one(test_doc)
            logger.info(f"✅ Test document inserted with ID: {result.inserted_id}")
            
            # Test query
            found_doc = await test_collection.find_one({"_id": result.inserted_id})
            if found_doc:
                logger.info(f"✅ Test document retrieved: {found_doc}")
            
            # Clean up test document
            await test_collection.delete_one({"_id": result.inserted_id})
            logger.info("✅ Test document cleaned up")
            
            return True
        return False
    except Exception as e:
        logger.error(f"❌ MongoDB connection test failed: {str(e)}")
        return False
