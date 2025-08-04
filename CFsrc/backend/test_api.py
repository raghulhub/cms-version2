#!/usr/bin/env python3
"""Test the contract API endpoint directly"""

import sys
import os
import json
from pathlib import Path

# Add current directory to Python path
current_dir = Path(__file__).parent
sys.path.insert(0, str(current_dir))

# Set working directory
os.chdir(current_dir)

try:
    print("Testing FastAPI app import...")
    from main import app
    print("✅ FastAPI app imported successfully")
    
    # Test using FastAPI test client
    from fastapi.testclient import TestClient
    
    client = TestClient(app)
    
    print("\nTesting contract creation without value field...")
    contract_data = {
        "contractId": "TEST-API-001",
        "payor": "Test Insurance Co",
        "hospitalsInScope": ["Test Hospital"],
        "contractBeganDate": "2024-01-01T00:00:00Z",
        "lastRenewalDate": "2024-01-01T00:00:00Z",
        "renewalDueDate": "2025-01-01T00:00:00Z",
        "daysToExpiry": 365,
        "status": "active",
        "type": "Professional"
        # Note: no value field - this should work now
    }
    
    response = client.post("/api/contracts/", json=contract_data)
    
    if response.status_code == 200:
        result = response.json()
        print("✅ Contract creation API works without value field")
        print(f"Created contract: {result.get('contractId', 'N/A')}")
        print(f"Response: {json.dumps(result, indent=2)}")
    else:
        print(f"❌ API call failed with status {response.status_code}")
        print(f"Error: {response.text}")
    
    print("\n🎉 API test completed!")
    print("The /contracts/upload endpoint should now work without the value field.")
    
except Exception as e:
    print(f"❌ Error: {e}")
    import traceback
    traceback.print_exc()
