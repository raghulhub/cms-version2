"""
Test script to verify upload and search integration
"""
import requests
import json
from pathlib import Path

def test_upload_and_search():
    """Test uploading a contract and then searching for it"""
    
    # Create a small test PDF content (this would normally be a real PDF)
    test_content = b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]>>endobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n178\n%%EOF"
    
    print("🧪 Testing upload and search integration...")
    
    # Test 1: Upload a contract
    print("\n1. Testing contract upload...")
    upload_url = "http://localhost:8000/api/files/upload"
    
    files = {
        'file': ('test_contract.pdf', test_content, 'application/pdf')
    }
    
    data = {
        'payor': 'Aetna',
        'financialClasses': '["Commercial"]',
        'taxonomies': '["Primary Care"]'
    }
    
    try:
        upload_response = requests.post(upload_url, files=files, data=data)
        print(f"Upload status: {upload_response.status_code}")
        
        if upload_response.status_code == 200:
            upload_data = upload_response.json()
            print(f"✅ Upload successful: {upload_data.get('fileName', 'N/A')}")
            document_id = upload_data.get('processing', {}).get('documentId')
            print(f"Document ID: {document_id}")
        else:
            print(f"❌ Upload failed: {upload_response.text}")
            return
            
    except Exception as e:
        print(f"❌ Upload error: {e}")
        return
    
    # Test 2: Search for the uploaded contract
    print("\n2. Testing contract search...")
    search_url = "http://localhost:8000/api/contracts/search"
    
    search_data = {
        'payors': ['Aetna']
    }
    
    try:
        search_response = requests.post(search_url, data=search_data)
        print(f"Search status: {search_response.status_code}")
        
        if search_response.status_code == 200:
            search_data = search_response.json()
            print(f"✅ Search successful: Found {search_data.get('count', 0)} contracts")
            
            # Look for our uploaded contract
            contracts = search_data.get('contracts', [])
            test_contract_found = False
            
            for contract in contracts:
                if 'test_contract.pdf' in contract.get('original_filename', ''):
                    test_contract_found = True
                    print(f"✅ Found our test contract: {contract['original_filename']}")
                    print(f"   Payor: {contract['payor']}")
                    print(f"   Upload Date: {contract['upload_date']}")
                    break
            
            if not test_contract_found:
                print("⚠️ Test contract not found in search results")
                print("Available contracts:")
                for contract in contracts:
                    print(f"   - {contract.get('original_filename', 'N/A')} (Payor: {contract.get('payor', 'N/A')})")
        else:
            print(f"❌ Search failed: {search_response.text}")
            
    except Exception as e:
        print(f"❌ Search error: {e}")
    
    print("\n🎯 Test completed!")

if __name__ == "__main__":
    test_upload_and_search()
