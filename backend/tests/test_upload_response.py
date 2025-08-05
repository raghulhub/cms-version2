#!/usr/bin/env python3
"""
Test script to verify upload API response structure
"""

import requests
import json
from pathlib import Path

def test_upload_response():
    """Test the upload API to see the exact response structure"""
    
    # Create a simple test PDF content
    test_pdf_content = b'%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n/Contents 4 0 R\n>>\nendobj\n4 0 obj\n<<\n/Length 44\n>>\nstream\nBT\n/F1 12 Tf\n72 720 Td\n(Hello World) Tj\nET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000206 00000 n \ntrailer\n<<\n/Size 5\n/Root 1 0 R\n>>\nstartxref\n296\n%%EOF'
    
    # Prepare the request
    url = "http://localhost:8000/api/files/upload"
    
    files = {
        'file': ('test_contract.pdf', test_pdf_content, 'application/pdf')
    }
    
    data = {
        'payor': 'Test Payor',
        'financialClasses': '["Class A", "Class B"]',
        'taxonomies': '["Tax 1", "Tax 2"]'
    }
    
    try:
        print("🔄 Testing upload API response structure...")
        response = requests.post(url, files=files, data=data)
        
        print(f"Status Code: {response.status_code}")
        print(f"Response Headers: {dict(response.headers)}")
        
        if response.status_code == 200:
            result = response.json()
            print("✅ Upload successful!")
            print("📋 Response structure:")
            print(json.dumps(result, indent=2))
            
            # Check expected fields
            print("\n🔍 Field Analysis:")
            print(f"- metadata exists: {'metadata' in result}")
            print(f"- processing exists: {'processing' in result}")
            
            if 'metadata' in result:
                metadata = result['metadata']
                print(f"- metadata.textExtraction exists: {'textExtraction' in metadata}")
                print(f"- metadata.embeddings exists: {'embeddings' in metadata}")
                
                if 'textExtraction' in metadata:
                    te = metadata['textExtraction']
                    print(f"- textExtraction.success: {te.get('success')}")
                    print(f"- textExtraction.wordCount: {te.get('wordCount')}")
                    print(f"- textExtraction.characterCount: {te.get('characterCount')}")
                
                if 'embeddings' in metadata:
                    emb = metadata['embeddings']
                    print(f"- embeddings.generated: {emb.get('generated')}")
            
            if 'processing' in result:
                processing = result['processing']
                print(f"- processing.textExtracted: {processing.get('textExtracted')}")
                print(f"- processing.embeddingsGenerated: {processing.get('embeddingsGenerated')}")
                print(f"- processing.searchable: {processing.get('searchable')}")
        else:
            print(f"❌ Upload failed: {response.status_code}")
            print(f"Response: {response.text}")
            
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    test_upload_response()
