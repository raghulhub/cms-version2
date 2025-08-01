#!/usr/bin/env python3
"""
Test MongoDB connection with authentication
"""
import asyncio
import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database.mongodb import test_mongo_connection, close_mongo_connection

async def main():
    """Test MongoDB connection"""
    print("🔗 Testing MongoDB connection...")
    
    success = await test_mongo_connection()
    
    if success:
        print("🎉 MongoDB connection test completed successfully!")
    else:
        print("❌ MongoDB connection test failed!")
        sys.exit(1)
    
    # Clean up
    await close_mongo_connection()

if __name__ == "__main__":
    asyncio.run(main())
