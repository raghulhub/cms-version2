from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from bson import ObjectId

class PyObjectId(ObjectId):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid objectid")
        return ObjectId(v)

    @classmethod
    def __modify_schema__(cls, field_schema):
        field_schema.update(type="string")

class Contract(BaseModel):
    id: Optional[PyObjectId] = Field(default_factory=PyObjectId, alias="_id")
    contractId: str
    payor: str
    hospitalsInScope: List[str]
    contractBeganDate: str
    lastRenewalDate: str
    renewalDueDate: str
    daysToExpiry: int
    status: str  # 'critical', 'warning', 'upcoming'
    value: str
    type: str
    created_at: Optional[datetime] = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = Field(default_factory=datetime.utcnow)

    class Config:
        allow_population_by_field_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}

class ContractCreate(BaseModel):
    contractId: str
    payor: str
    hospitalsInScope: List[str]
    contractBeganDate: str
    lastRenewalDate: str
    renewalDueDate: str
    daysToExpiry: int
    status: str
    value: str
    type: str

class ContractUpdate(BaseModel):
    contractId: Optional[str] = None
    payor: Optional[str] = None
    hospitalsInScope: Optional[List[str]] = None
    contractBeganDate: Optional[str] = None
    lastRenewalDate: Optional[str] = None
    renewalDueDate: Optional[str] = None
    daysToExpiry: Optional[int] = None
    status: Optional[str] = None
    value: Optional[str] = None
    type: Optional[str] = None

class FileMetadata(BaseModel):
    id: Optional[PyObjectId] = Field(default_factory=PyObjectId, alias="_id")
    originalName: str
    fileName: str
    payor: str
    financialClasses: List[str]
    taxonomies: List[str]
    uploadDate: datetime
    fileSize: int
    filePath: str
    contract_id: Optional[str] = None

    class Config:
        allow_population_by_field_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}
