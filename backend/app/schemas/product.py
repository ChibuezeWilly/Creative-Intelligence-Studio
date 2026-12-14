import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ProductCreate(BaseModel):
    workspace_id: uuid.UUID
    name: str = Field(..., min_length=1, max_length=200)
    category: str | None = Field(default=None, max_length=120)
    description: str = Field(..., min_length=1)
    product_url: str | None = Field(default=None, max_length=500)
    ingredients: list[str] = Field(default_factory=list)
    approved_claims: list[str] = Field(default_factory=list)
    prohibited_claims: list[str] = Field(default_factory=list)
    target_audience: str | None = None
    brand_voice: str | None = None
    positioning: str | None = None


class ProductUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    category: str | None = Field(default=None, max_length=120)
    description: str | None = None
    product_url: str | None = Field(default=None, max_length=500)
    ingredients: list[str] | None = None
    approved_claims: list[str] | None = None
    prohibited_claims: list[str] | None = None
    target_audience: str | None = None
    brand_voice: str | None = None
    positioning: str | None = None


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    name: str
    category: str | None
    description: str
    product_url: str | None
    ingredients: list[str]
    approved_claims: list[str]
    prohibited_claims: list[str]
    target_audience: str | None
    brand_voice: str | None
    positioning: str | None
    is_demo: bool
    created_at: datetime
    updated_at: datetime
