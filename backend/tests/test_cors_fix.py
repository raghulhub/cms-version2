#!/usr/bin/env python3
"""
Quick test to verify the upload endpoint works from frontend perspective
"""

import requests
import json

def test_cors_and_upload():
    """Test CORS headers and basic API connectivity"""
    print("🧪 Testing Frontend-Backend Connectivity...")
    
    # Test 1: Check if API is accessible from frontend port perspective
    try:
        response = requests.get('http://localhost:8000/health', timeout=5)
        if response.status_code == 200:
            print("✅ Backend API is accessible")
            print(f"   Status: {response.status_code}")
            # Check CORS headers
            cors_headers = {
                'Access-Control-Allow-Origin': response.headers.get('Access-Control-Allow-Origin'),
                'Access-Control-Allow-Methods': response.headers.get('Access-Control-Allow-Methods'),
                'Access-Control-Allow-Headers': response.headers.get('Access-Control-Allow-Headers')
            }
            print(f"   CORS Headers: {cors_headers}")
        else:
            print(f"❌ Backend API returned: {response.status_code}")
    except requests.exceptions.RequestException as e:
        print(f"❌ Failed to connect to backend: {e}")
        return False
    
    # Test 2: Test CORS preflight for upload endpoint
    try:
        # This simulates what the browser does before a file upload
        preflight_response = requests.options(
            'http://localhost:8000/api/files/upload',
            headers={
                'Origin': 'http://localhost:3001',
                'Access-Control-Request-Method': 'POST',
                'Access-Control-Request-Headers': 'Content-Type'
            },
            timeout=5
        )
        print(f"🔍 CORS Preflight Test:")
        print(f"   Status: {preflight_response.status_code}")
        print(f"   Allowed Origin: {preflight_response.headers.get('Access-Control-Allow-Origin')}")
        print(f"   Allowed Methods: {preflight_response.headers.get('Access-Control-Allow-Methods')}")
        
        if preflight_response.status_code in [200, 204]:
            print("✅ CORS preflight successful - Frontend should be able to upload!")
        else:
            print("❌ CORS preflight failed - This might cause 'Failed to fetch' errors")
            
    except requests.exceptions.RequestException as e:
        print(f"❌ CORS preflight test failed: {e}")
    
    # Test 3: Simple endpoint test that mimics frontend upload
    print(f"\n📁 Testing upload endpoint accessibility...")
    try:
        # Test with simple form data
        test_data = {
            'payor': 'Test Company'
        }
        
        # Create a simple text file to simulate PDF
        files = {
            'file': ('test.txt', 'test content', 'text/plain')
        }
        
        response = requests.post(
            'http://localhost:8000/api/files/upload',
            data=test_data,
            files=files,
            headers={'Origin': 'http://localhost:3001'},
            timeout=10
        )
        
        print(f"   Upload Test Status: {response.status_code}")
        if response.status_code == 422:
            print("   ✅ Endpoint accessible (422 = validation error, expected for non-PDF)")
        elif response.status_code == 400:
            print("   ✅ Endpoint accessible (400 = file type error, expected for non-PDF)")
        elif response.status_code == 200:
            print("   ✅ Upload successful!")
        else:
            print(f"   Response: {response.text[:200]}")
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Upload endpoint test failed: {e}")

if __name__ == "__main__":
    test_cors_and_upload()
    print("\n🎯 Summary:")
    print("   If you see ✅ for CORS preflight, your frontend upload should work!")
    print("   If you see ❌, there may still be CORS issues.")
    print("   Try uploading a PDF from the frontend now: http://localhost:3001/upload")
