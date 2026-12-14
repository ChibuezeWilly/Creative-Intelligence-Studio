import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class CreativeOpportunityCreate(BaseModel):
    workspace_id: uuid.UUID
    product_id: uuid.UUID
    title: str = Field(..., min_length=1, max_length=300)
    creative_format: str = Field(..., min_length=1, max_length=80)
    target_audience: str = Field(..., min_length=1, max_length=300)
    angle: str = Field(..., min_length=1)
    rationale: str = Field(..., min_length=1)
    opening_hook: str = Field(..., min_length=1)
    testing_hypothesis: str = Field(..., min_length=1)
    supporting_evidence: list[dict] = Field(default_factory=list)
    priority_rank: int = Field(default=1, ge=1)


class CreativeOpportunityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    product_id: uuid.UUID
    title: str
    creative_format: str
    target_audience: str
    angle: str
    rationale: str
    opening_hook: str
    testing_hypothesis: str
    supporting_evidence: list[dict]
    priority_rank: int
    status: str
    created_at: datetime
    updated_at: datetime


class CreativeOpportunityGenerateRequest(BaseModel):
    workspace_id: uuid.UUID
    product_id: uuid.UUID
    count: int = Field(default=5, ge=1, le=10)
    formats: list[str] = Field(default_factory=list)
    feedback_notes: str | None = None
