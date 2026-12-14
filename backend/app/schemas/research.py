import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ResearchSourceCreate(BaseModel):
    workspace_id: uuid.UUID
    product_id: uuid.UUID | None = None
    source_type: str = Field(..., min_length=1, max_length=64)
    title: str = Field(..., min_length=1, max_length=300)
    source_url: str | None = Field(default=None, max_length=1000)
    raw_content: str | None = None
    metadata_json: dict = Field(default_factory=dict)


class ResearchSourceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    product_id: uuid.UUID | None
    source_type: str
    title: str
    source_url: str | None
    raw_content: str | None
    status: str
    metadata_json: dict
    created_at: datetime
    updated_at: datetime


class ResearchDocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    source_id: uuid.UUID
    normalized_text: str
    summary: str | None
    chunk_index: int
    metadata_json: dict
    created_at: datetime
    updated_at: datetime


class ResearchInsightOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    product_id: uuid.UUID | None
    source_id: uuid.UUID | None
    insight_type: str
    title: str
    description: str
    evidence_excerpt: str | None
    confidence: float | None
    tags: list[str]
    created_at: datetime
    updated_at: datetime


class ResearchRunRequest(BaseModel):
    workspace_id: uuid.UUID
    product_id: uuid.UUID
    query: str | None = Field(default=None, max_length=400)
    providers: list[str] = Field(default_factory=lambda: ["exa", "tavily", "google"])
    max_results_per_provider: int = Field(default=3, ge=1, le=10)


class ResearchRunResponse(BaseModel):
    query: str
    sources_created: int
    insights_created: int
    provider_status: dict[str, str]
    sources: list[ResearchSourceOut]
    insights: list[ResearchInsightOut]
