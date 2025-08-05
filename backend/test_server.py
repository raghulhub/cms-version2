#!/usr/bin/env python3
"""Simple test server to verify our contract model changes"""

import sys
import os
from pathlib import Path

# Add current directory to Python path
current_dir = Path(__file__).parent
sys.path.insert(0, str(current_dir))

# Set working directory
os.chdir(current_dir)

try:
    print("Testing contract model import...")
    from models.contract import ContractCreate, Contract
    print("✅ Contract models imported successfully")
    
    # Test the new optional value field
    print("\nTesting ContractCreate without value field...")
    test_contract = ContractCreate(
        contractId="TEST-001",
        payor="Test Insurance",
        hospitalsInScope=["Test Hospital"],
        contractBeganDate="2024-01-01T00:00:00Z",
        lastRenewalDate="2024-01-01T00:00:00Z",
        renewalDueDate="2025-01-01T00:00:00Z",
        daysToExpiry=365,
        status="active",
        type="Professional"
        # Note: no value field
    )
    print("✅ ContractCreate works without value field")
    print(f"Contract data: {test_contract}")
    
    print("\nTesting ContractCreate with value field...")
    test_contract_with_value = ContractCreate(
        contractId="TEST-002",
        payor="Test Insurance",
        hospitalsInScope=["Test Hospital"],
        contractBeganDate="2024-01-01T00:00:00Z",
        lastRenewalDate="2024-01-01T00:00:00Z",
        renewalDueDate="2025-01-01T00:00:00Z",
        daysToExpiry=365,
        status="active",
        type="Professional",
        value="$50,000"
    )
    print("✅ ContractCreate works with value field")
    print(f"Contract data: {test_contract_with_value}")
    
    print("\n🎉 All contract model tests passed!")
    print("The value field is now optional as required.")
    
except Exception as e:
    print(f"❌ Error: {e}")
    import traceback
    traceback.print_exc()
