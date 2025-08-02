"""
Contract Upload Form Models
Pydantic models for multipart form contract upload with file handling
"""

from typing import List, Optional, Dict, Any, Union
from datetime import date
from pydantic import BaseModel, Field, field_validator, model_validator
from fastapi import Form, UploadFile
from models.healthcare_contract import PyObjectId, ContractStatus, FileType, TaxonomyPair
import json


class ContractUploadFile(BaseModel):
    """Model for contract file upload with type information"""
    file: UploadFile
    type: FileType
    
    class Config:
        arbitrary_types_allowed = True


class ContractFormData(BaseModel):
    """Model for contract multipart form data validation"""
    name: str = Field(..., min_length=1, max_length=200, description="Contract name or identifier")
    description: Optional[str] = Field(None, max_length=1000, description="Contract description")
    payor_organization_id: str = Field(..., description="Payor organization ObjectId as string")
    hospitals: List[str] = Field(..., min_items=1, description="Array of hospital ObjectIds as strings")
    financial_classes: List[str] = Field(..., min_items=1, description="Array of financial class ObjectIds as strings")
    start_date: date = Field(..., description="Contract start date (YYYY-MM-DD)")
    end_date: Optional[date] = Field(None, description="Contract end date (YYYY-MM-DD, required if not evergreen)")
    is_evergreen: bool = Field(default=False, description="True when contract has no end date")
    taxonomies: Optional[List[Dict[str, str]]] = Field(default=None, description="Healthcare taxonomies as JSON")
    tags: Optional[List[str]] = Field(default=None, description="Searchable tags for organization")
    status: ContractStatus = Field(default=ContractStatus.DRAFT, description="Contract status")
    contract_number: Optional[str] = Field(None, description="Official contract number from payor")
    renewal_terms: Optional[str] = Field(None, description="Contract renewal terms and conditions")
    termination_notice_days: Optional[int] = Field(None, ge=0, description="Required notice days for termination")
    auto_renewal: bool = Field(default=False, description="Whether contract auto-renews")

    @field_validator('payor_organization_id')
    @classmethod
    def validate_payor_id(cls, v):
        """Validate payor organization ID is a valid ObjectId"""
        try:
            PyObjectId.validate(v)
            return v
        except ValueError:
            raise ValueError("Invalid payor_organization_id: must be a valid ObjectId")

    @field_validator('hospitals')
    @classmethod
    def validate_hospital_ids(cls, v):
        """Validate all hospital IDs are valid ObjectIds"""
        if not v:
            raise ValueError("At least one hospital is required")
        
        for hospital_id in v:
            try:
                PyObjectId.validate(hospital_id)
            except ValueError:
                raise ValueError(f"Invalid hospital ID '{hospital_id}': must be a valid ObjectId")
        return v

    @field_validator('financial_classes')
    @classmethod
    def validate_financial_class_ids(cls, v):
        """Validate all financial class IDs are valid ObjectIds"""
        if not v:
            raise ValueError("At least one financial class is required")
        
        for fc_id in v:
            try:
                PyObjectId.validate(fc_id)
            except ValueError:
                raise ValueError(f"Invalid financial class ID '{fc_id}': must be a valid ObjectId")
        return v

    @field_validator('taxonomies', mode='before')
    @classmethod
    def parse_taxonomies(cls, v):
        """Parse taxonomies from JSON string if needed"""
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                if not isinstance(parsed, list):
                    raise ValueError("Taxonomies must be a list")
                return parsed
            except json.JSONDecodeError:
                raise ValueError("Invalid JSON format for taxonomies")
        return v

    @field_validator('tags', mode='before')
    @classmethod
    def parse_tags(cls, v):
        """Parse tags from JSON string or comma-separated string if needed"""
        if isinstance(v, str):
            # Try JSON first
            try:
                parsed = json.loads(v)
                if isinstance(parsed, list):
                    return parsed
            except json.JSONDecodeError:
                pass
            
            # Fall back to comma-separated
            return [tag.strip() for tag in v.split(',') if tag.strip()]
        return v

    @model_validator(mode='after')
    def validate_evergreen_logic(self):
        """Validate evergreen contract logic"""
        if self.is_evergreen and self.end_date is not None:
            raise ValueError('Evergreen contracts cannot have an end_date')
        
        if not self.is_evergreen and self.end_date is None:
            raise ValueError('Non-evergreen contracts must have an end_date')
        
        if self.end_date and self.start_date and self.end_date <= self.start_date:
            raise ValueError('end_date must be after start_date')
        
        return self

    def to_contract_create_data(self) -> Dict[str, Any]:
        """Convert form data to contract creation data"""
        data = {
            'name': self.name,
            'description': self.description,
            'payor_organization_id': PyObjectId(self.payor_organization_id),
            'hospitals': [PyObjectId(h) for h in self.hospitals],
            'financial_classes': [PyObjectId(fc) for fc in self.financial_classes],
            'start_date': self.start_date,
            'end_date': self.end_date,
            'is_evergreen': self.is_evergreen,
            'taxonomies': [],
            'tags': self.tags or [],
            'status': self.status,
            'contract_number': self.contract_number,
            'renewal_terms': self.renewal_terms,
            'termination_notice_days': self.termination_notice_days,
            'auto_renewal': self.auto_renewal
        }
        
        # Convert taxonomies to TaxonomyPair objects
        if self.taxonomies:
            data['taxonomies'] = [
                TaxonomyPair(
                    key=tax.get('key', ''),
                    value=tax.get('value', ''),
                    description=tax.get('description')
                )
                for tax in self.taxonomies
                if tax.get('key') and tax.get('value')
            ]
        
        return data


def parse_contract_form_data(
    name: str = Form(..., description="Contract name or identifier"),
    description: Optional[str] = Form(None, description="Contract description"),
    payor_organization_id: str = Form(..., description="Payor organization ObjectId"),
    hospitals: str = Form(..., description="JSON array of hospital ObjectIds"),
    financial_classes: str = Form(..., description="JSON array of financial class ObjectIds"),
    start_date: str = Form(..., description="Contract start date (YYYY-MM-DD)"),
    end_date: Optional[str] = Form(None, description="Contract end date (YYYY-MM-DD)"),
    is_evergreen: bool = Form(False, description="True when contract has no end date"),
    taxonomies: Optional[str] = Form(None, description="JSON array of taxonomy objects"),
    tags: Optional[str] = Form(None, description="JSON array of tags or comma-separated string"),
    status: ContractStatus = Form(ContractStatus.DRAFT, description="Contract status"),
    contract_number: Optional[str] = Form(None, description="Official contract number"),
    renewal_terms: Optional[str] = Form(None, description="Contract renewal terms"),
    termination_notice_days: Optional[int] = Form(None, description="Required termination notice days"),
    auto_renewal: bool = Form(False, description="Whether contract auto-renews")
) -> ContractFormData:
    """
    Parse and validate multipart form data for contract creation
    
    This function handles the multipart form parsing and converts string inputs
    to appropriate types, including JSON parsing for arrays.
    """
    
    # Parse JSON strings
    try:
        hospitals_list = json.loads(hospitals) if isinstance(hospitals, str) else hospitals
    except json.JSONDecodeError:
        raise ValueError("Invalid JSON format for hospitals")
    
    try:
        financial_classes_list = json.loads(financial_classes) if isinstance(financial_classes, str) else financial_classes
    except json.JSONDecodeError:
        raise ValueError("Invalid JSON format for financial_classes")
    
    # Parse dates
    try:
        start_date_parsed = date.fromisoformat(start_date)
    except ValueError:
        raise ValueError("Invalid start_date format. Use YYYY-MM-DD")
    
    end_date_parsed = None
    if end_date:
        try:
            end_date_parsed = date.fromisoformat(end_date)
        except ValueError:
            raise ValueError("Invalid end_date format. Use YYYY-MM-DD")
    
    return ContractFormData(
        name=name,
        description=description,
        payor_organization_id=payor_organization_id,
        hospitals=hospitals_list,
        financial_classes=financial_classes_list,
        start_date=start_date_parsed,
        end_date=end_date_parsed,
        is_evergreen=is_evergreen,
        taxonomies=taxonomies,
        tags=tags,
        status=status,
        contract_number=contract_number,
        renewal_terms=renewal_terms,
        termination_notice_days=termination_notice_days,
        auto_renewal=auto_renewal
    )
