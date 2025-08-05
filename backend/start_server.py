#!/usr/bin/env python3
"""
Simple server startup script
"""
import os
import sys
from pathlib import Path

# Get the directory where this script is located
script_dir = Path(__file__).parent.absolute()

# Add the backend directory to Python path
sys.path.insert(0, str(script_dir))

# Change to the backend directory
os.chdir(script_dir)

# Import and start the server
if __name__ == "__main__":
    try:
        print(f"Starting server from: {script_dir}")
        print("Loading FastAPI application...")
        
        # Import main module
        import main
        print("✅ Main module imported successfully")
        
        # Import uvicorn
        import uvicorn
        print("✅ Uvicorn imported successfully")
        
        # Start the server
        print("🚀 Starting FastAPI server on http://0.0.0.0:8000")
        uvicorn.run(
            main.app,
            host="0.0.0.0",
            port=8000,
            reload=False  # Disable reload to avoid path issues
        )
        
    except Exception as e:
        print(f"❌ Error starting server: {e}")
        import traceback
        traceback.print_exc()
