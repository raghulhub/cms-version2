#!/bin/bash

echo "=== Contract Upload Endpoint Test ==="
echo "Testing multipart form contract upload with file attachments"
echo

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test server URL
BASE_URL="http://localhost:8001/api/v1/healthcare-contracts"

# Test authentication token (using mock token from auth service)
AUTH_TOKEN="test-user-token"

echo -e "${BLUE}🔍 Test 1: Health Check${NC}"
curl -s "$BASE_URL/health" | jq
echo
echo

echo -e "${BLUE}🔍 Test 2: Simple JSON Contract Creation (Backward Compatibility)${NC}"
SIMPLE_CONTRACT=$(cat << 'EOF'
{
    "name": "Test Contract - JSON Only",
    "description": "Simple JSON contract creation test",
    "payor_organization_id": "64a7b1c3e4d5f6789a0b1c2d",
    "hospitals": ["64a7b1c3e4d5f6789a0b1c2e"],
    "financial_classes": ["64a7b1c3e4d5f6789a0b1c30"],
    "start_date": "2024-01-01",
    "end_date": "2024-12-31",
    "is_evergreen": false,
    "tags": ["test", "json", "simple"],
    "contract_number": "TEST-JSON-001"
}
EOF
)

echo "Creating simple contract..."
SIMPLE_RESPONSE=$(curl -s -X POST "$BASE_URL/simple" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $AUTH_TOKEN" \
    -d "$SIMPLE_CONTRACT")

echo "Simple Contract Response:"
echo "$SIMPLE_RESPONSE" | jq
SIMPLE_CONTRACT_ID=$(echo "$SIMPLE_RESPONSE" | jq -r '.id // empty')
echo
echo

# Create test files
echo -e "${BLUE}🔍 Test 3: Creating Test Files${NC}"
echo "Creating temporary test files..."

# Create a dummy PDF file
cat > test_contract.pdf << 'EOF'
%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>
endobj
4 0 obj
<< /Length 44 >>
stream
BT
/F1 12 Tf
100 700 Td
(Test Contract Document) Tj
ET
endstream
endobj
xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000215 00000 n 
trailer
<< /Size 5 /Root 1 0 R >>
startxref
309
%%EOF
EOF

# Create a dummy DOCX file (simple text file with .docx extension for testing)
echo "This is a test contract amendment document" > test_amendment.docx

# Create support document
echo "This is a supporting document for the contract" > test_support.pdf

echo -e "${GREEN}✅ Test files created:${NC}"
echo "  - test_contract.pdf (base agreement)"
echo "  - test_amendment.docx (amendment)"
echo "  - test_support.pdf (support document)"
echo

echo -e "${BLUE}🔍 Test 4: Contract Upload with Files (Full Multipart Form)${NC}"
echo "Uploading contract with multiple files..."

# Prepare form data
HOSPITALS_JSON='["64a7b1c3e4d5f6789a0b1c2e", "64a7b1c3e4d5f6789a0b1c2f"]'
FINANCIAL_CLASSES_JSON='["64a7b1c3e4d5f6789a0b1c30"]'
TAXONOMIES_JSON='[{"key":"CPT","value":"99201-99215","description":"Office visits"},{"key":"DRG","value":"100-200","description":"Selected DRGs"}]'
TAGS_JSON='["bcbs", "commercial", "multipart", "test"]'
FILE_TYPES_JSON='["base", "amendment", "support"]'

# Execute multipart form upload
UPLOAD_RESPONSE=$(curl -s -X POST "$BASE_URL/" \
    -H "Authorization: Bearer $AUTH_TOKEN" \
    -F "name=Blue Cross Commercial Contract - Multipart Upload Test" \
    -F "description=Comprehensive contract with file attachments uploaded via multipart form" \
    -F "payor_organization_id=64a7b1c3e4d5f6789a0b1c2d" \
    -F "hospitals=$HOSPITALS_JSON" \
    -F "financial_classes=$FINANCIAL_CLASSES_JSON" \
    -F "start_date=2024-01-01" \
    -F "end_date=2024-12-31" \
    -F "is_evergreen=false" \
    -F "taxonomies=$TAXONOMIES_JSON" \
    -F "tags=$TAGS_JSON" \
    -F "status=Draft" \
    -F "contract_number=BCBS-MULTI-2024-001" \
    -F "renewal_terms=Annual renewal with 90-day notice" \
    -F "termination_notice_days=90" \
    -F "auto_renewal=true" \
    -F "file_types=$FILE_TYPES_JSON" \
    -F "files=@test_contract.pdf" \
    -F "files=@test_amendment.docx" \
    -F "files=@test_support.pdf")

echo "Upload Response:"
echo "$UPLOAD_RESPONSE" | jq
UPLOAD_CONTRACT_ID=$(echo "$UPLOAD_RESPONSE" | jq -r '.id // empty')

if [ -n "$UPLOAD_CONTRACT_ID" ] && [ "$UPLOAD_CONTRACT_ID" != "null" ]; then
    echo -e "${GREEN}✅ Contract uploaded successfully!${NC}"
    echo "Contract ID: $UPLOAD_CONTRACT_ID"
else
    echo -e "${RED}❌ Contract upload failed${NC}"
fi
echo
echo

echo -e "${BLUE}🔍 Test 5: Validation Tests${NC}"

echo -e "${YELLOW}Test 5a: Missing Required Files${NC}"
NO_FILES_RESPONSE=$(curl -s -X POST "$BASE_URL/" \
    -H "Authorization: Bearer $AUTH_TOKEN" \
    -F "name=Invalid Contract - No Files" \
    -F "payor_organization_id=64a7b1c3e4d5f6789a0b1c2d" \
    -F "hospitals=$HOSPITALS_JSON" \
    -F "financial_classes=$FINANCIAL_CLASSES_JSON" \
    -F "start_date=2024-01-01" \
    -F "end_date=2024-12-31" \
    -F "is_evergreen=false" \
    -F "file_types=[]")

echo "No Files Response (should show error):"
echo "$NO_FILES_RESPONSE" | jq
echo

echo -e "${YELLOW}Test 5b: Evergreen Contract with End Date (Invalid)${NC}"
EVERGREEN_ERROR_RESPONSE=$(curl -s -X POST "$BASE_URL/" \
    -H "Authorization: Bearer $AUTH_TOKEN" \
    -F "name=Invalid Evergreen Contract" \
    -F "payor_organization_id=64a7b1c3e4d5f6789a0b1c2d" \
    -F "hospitals=$HOSPITALS_JSON" \
    -F "financial_classes=$FINANCIAL_CLASSES_JSON" \
    -F "start_date=2024-01-01" \
    -F "end_date=2024-12-31" \
    -F "is_evergreen=true" \
    -F "file_types=[\"base\"]" \
    -F "files=@test_contract.pdf")

echo "Evergreen Error Response (should show validation error):"
echo "$EVERGREEN_ERROR_RESPONSE" | jq
echo

echo -e "${YELLOW}Test 5c: File Type Mismatch${NC}"
MISMATCH_RESPONSE=$(curl -s -X POST "$BASE_URL/" \
    -H "Authorization: Bearer $AUTH_TOKEN" \
    -F "name=File Type Mismatch Test" \
    -F "payor_organization_id=64a7b1c3e4d5f6789a0b1c2d" \
    -F "hospitals=$HOSPITALS_JSON" \
    -F "financial_classes=$FINANCIAL_CLASSES_JSON" \
    -F "start_date=2024-01-01" \
    -F "end_date=2024-12-31" \
    -F "is_evergreen=false" \
    -F "file_types=[\"base\", \"amendment\"]" \
    -F "files=@test_contract.pdf")

echo "File Type Mismatch Response (should show error about count mismatch):"
echo "$MISMATCH_RESPONSE" | jq
echo

echo -e "${BLUE}🔍 Test 6: Valid Evergreen Contract${NC}"
EVERGREEN_RESPONSE=$(curl -s -X POST "$BASE_URL/" \
    -H "Authorization: Bearer $AUTH_TOKEN" \
    -F "name=Medicare Advantage - Evergreen Contract" \
    -F "description=Evergreen contract with no expiration date" \
    -F "payor_organization_id=64a7b1c3e4d5f6789a0b1c2d" \
    -F "hospitals=$HOSPITALS_JSON" \
    -F "financial_classes=$FINANCIAL_CLASSES_JSON" \
    -F "start_date=2024-01-01" \
    -F "is_evergreen=true" \
    -F "tags=[\"medicare\", \"evergreen\", \"permanent\"]" \
    -F "contract_number=MA-EVERGREEN-2024" \
    -F "file_types=[\"base\"]" \
    -F "files=@test_contract.pdf")

echo "Evergreen Contract Response:"
echo "$EVERGREEN_RESPONSE" | jq
EVERGREEN_CONTRACT_ID=$(echo "$EVERGREEN_RESPONSE" | jq -r '.id // empty')

if [ -n "$EVERGREEN_CONTRACT_ID" ] && [ "$EVERGREEN_CONTRACT_ID" != "null" ]; then
    echo -e "${GREEN}✅ Evergreen contract created successfully!${NC}"
else
    echo -e "${RED}❌ Evergreen contract creation failed${NC}"
fi
echo

echo -e "${BLUE}🔍 Test 7: Authentication Tests${NC}"

echo -e "${YELLOW}Test 7a: No Authentication${NC}"
NO_AUTH_RESPONSE=$(curl -s -X POST "$BASE_URL/" \
    -F "name=No Auth Test" \
    -F "payor_organization_id=64a7b1c3e4d5f6789a0b1c2d" \
    -F "hospitals=$HOSPITALS_JSON" \
    -F "financial_classes=$FINANCIAL_CLASSES_JSON" \
    -F "start_date=2024-01-01" \
    -F "end_date=2024-12-31" \
    -F "is_evergreen=false" \
    -F "file_types=[\"base\"]" \
    -F "files=@test_contract.pdf")

echo "No Auth Response:"
echo "$NO_AUTH_RESPONSE" | jq
echo

echo -e "${YELLOW}Test 7b: Invalid Token${NC}"
INVALID_TOKEN_RESPONSE=$(curl -s -X POST "$BASE_URL/" \
    -H "Authorization: Bearer invalid-token" \
    -F "name=Invalid Token Test" \
    -F "payor_organization_id=64a7b1c3e4d5f6789a0b1c2d" \
    -F "hospitals=$HOSPITALS_JSON" \
    -F "financial_classes=$FINANCIAL_CLASSES_JSON" \
    -F "start_date=2024-01-01" \
    -F "end_date=2024-12-31" \
    -F "is_evergreen=false" \
    -F "file_types=[\"base\"]" \
    -F "files=@test_contract.pdf")

echo "Invalid Token Response:"
echo "$INVALID_TOKEN_RESPONSE" | jq
echo

echo -e "${BLUE}🔍 Test 8: Get Created Contracts${NC}"
if [ -n "$UPLOAD_CONTRACT_ID" ] && [ "$UPLOAD_CONTRACT_ID" != "null" ]; then
    echo "Retrieving uploaded contract with ID: $UPLOAD_CONTRACT_ID"
    curl -s "$BASE_URL/$UPLOAD_CONTRACT_ID" | jq
    echo
fi

echo -e "${BLUE}🔍 Test 9: Search Contracts by Tag${NC}"
echo "Searching for contracts with 'multipart' tag..."
curl -s "$BASE_URL/?tags=multipart" | jq
echo

echo -e "${BLUE}🔍 Test 10: Contract Statistics${NC}"
curl -s "$BASE_URL/statistics" | jq
echo

# Cleanup
echo -e "${BLUE}🧹 Cleanup${NC}"
echo "Removing temporary test files..."
rm -f test_contract.pdf test_amendment.docx test_support.pdf

echo
echo -e "${GREEN}=== Contract Upload Test Completed ===${NC}"
echo "✅ Multipart form upload endpoint tested"
echo "✅ File validation tested"
echo "✅ Authentication tested"
echo "✅ Evergreen contract logic tested"
echo "✅ Error handling tested"
