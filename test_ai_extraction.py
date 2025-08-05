import asyncio
import aiohttp
import json
from pathlib import Path

async def test_ai_extraction():
    """Test the AI extraction endpoint with a simple text file"""
    
    # Create a test PDF-like content
    test_content = """
    HEALTHCARE PROVIDER AGREEMENT
    
    This agreement is between Providence Health System and Humana Inc.
    
    Signatory Information:
    Signed by: Dr. Sarah Johnson
    Title: Chief Medical Officer
    
    Tax Information:
    Federal Tax ID: 12-3456789
    EIN: 12-3456789
    
    Contract effective from January 1, 2025 to December 31, 2025.
    """
    
    # Save as a test file
    test_file = Path("/tmp/test_contract.txt")
    test_file.write_text(test_content)
    
    # Test the endpoint
    url = "http://localhost:8000/api/enhanced/upload-with-ai"
    
    async with aiohttp.ClientSession() as session:
        with aiohttp.FormData() as form:
            form.add_field('files', 
                          open(test_file, 'rb'), 
                          filename='test_contract.pdf',
                          content_type='application/pdf')
            
            try:
                async with session.post(url, data=form) as response:
                    if response.status == 200:
                        result = await response.json()
                        print("✅ Upload successful!")
                        print(json.dumps(result, indent=2))
                    else:
                        print(f"❌ Upload failed: {response.status}")
                        text = await response.text()
                        print(text)
            except Exception as e:
                print(f"❌ Request failed: {e}")

if __name__ == "__main__":
    asyncio.run(test_ai_extraction())
