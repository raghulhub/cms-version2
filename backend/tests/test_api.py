#!/usr/bin/env python3
"""
Simple test script to verify the FastAPI backend is working correctly.
Run this after starting the backend server.
"""

import requests
import json
import sys
from pathlib import Path

BASE_URL = "http://localhost:8000"

def test_health():
    """Test the health endpoint"""
    print("Testing health endpoint...")
    try:
        response = requests.get(f"{BASE_URL}/health")
        if response.status_code == 200:
            print("✅ Health check passed")
            return True
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
    except requests.ConnectionError:
        print("❌ Cannot connect to backend. Is it running on port 8000?")
        return False

def test_seed_contracts():
    """Test seeding contracts"""
    print("Testing contract seeding...")
    try:
        response = requests.post(f"{BASE_URL}/api/contracts/seed")
        if response.status_code == 200:
            print("✅ Contract seeding successful")
            return True
        else:
            print(f"❌ Contract seeding failed: {response.status_code}")
            print(response.text)
            return False
    except Exception as e:
        print(f"❌ Contract seeding error: {e}")
        return False

def test_get_contracts():
    """Test getting contracts"""
    print("Testing get contracts...")
    try:
        response = requests.get(f"{BASE_URL}/api/contracts/")
        if response.status_code == 200:
            contracts = response.json()
            print(f"✅ Got {len(contracts)} contracts")
            return True
        else:
            print(f"❌ Get contracts failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Get contracts error: {e}")
        return False

def test_file_list():
    """Test file listing"""
    print("Testing file listing...")
    try:
        response = requests.get(f"{BASE_URL}/api/files/")
        if response.status_code == 200:
            files = response.json()
            print(f"✅ File listing successful. Found {len(files.get('files', []))} files")
            return True
        else:
            print(f"❌ File listing failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ File listing error: {e}")
        return False

def test_docs():
    """Test API documentation endpoint"""
    print("Testing API documentation...")
    try:
        response = requests.get(f"{BASE_URL}/docs")
        if response.status_code == 200:
            print("✅ API documentation accessible at http://localhost:8000/docs")
            return True
        else:
            print(f"❌ API documentation failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ API documentation error: {e}")
        return False

def main():
    """Run all tests"""
    print("🚀 Testing FastAPI Backend")
    print("=" * 40)
    
    tests = [
        test_health,
        test_docs,
        test_seed_contracts,
        test_get_contracts,
        test_file_list
    ]
    
    passed = 0
    total = len(tests)
    
    for test in tests:
        if test():
            passed += 1
        print()
    
    print("=" * 40)
    print(f"Results: {passed}/{total} tests passed")
    
    if passed == total:
        print("🎉 All tests passed! Backend is working correctly.")
        print(f"📖 API Documentation: {BASE_URL}/docs")
        print(f"🔍 API Explorer: {BASE_URL}/redoc")
    else:
        print(f"❌ {total - passed} tests failed. Check the backend setup.")
        sys.exit(1)

if __name__ == "__main__":
    main()
