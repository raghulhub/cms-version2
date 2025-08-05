#!/usr/bin/env python3
"""
Server runner script to work around uvicorn import issues
"""

import sys
import os
from pathlib import Path

# Add current directory to Python path
backend_dir = Path(__file__).parent
sys.path.insert(0, str(backend_dir))

# Set working directory
os.chdir(backend_dir)

# Import and run
import uvicorn
from main import app

if __name__ == "__main__":
    print("🚀 Starting Contract Management API server...")
    print("Warning: Using mock blob storage service. Configure Azure Storage for production.")
    
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8001,
        reload=False
    )
