import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class CreativeBriefCreate(BaseModel):
    workspace_id: uuid.UUID
    product_id: uuid.UUID
    opportunity_id: uuid.UUID | None = None
    title: str = Field(..., min_length=1, max_length=300)
    creative_format: str = Field(..., min_length=1, max_length=80)
    target_platform: str = Field(default="meta_video", max_length=64)
    hooks: list[str] = Field(default_factory=list)
    script: str = Field(..., min_length=1)
    storyboard: list[dict] = Field(default_factory=list)
    voiceover: str | None = None
    on_screen_text: list[str] = Field(default_factory=list)
    visual_direction: str | None = None
    cta: str | None = Field(default=None, max_length=300)


class CreativeBriefUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=300)
    hooks: list[str] | None = None
    script: str | None = None
    storyboard: list[dict] | None = None
    voiceover: str | None = None
    on_screen_text: list[str] | None = None
    visual_direction: str | None = None
    cta: str | None = Field(default=None, max_length=300)
    status: str | None = Field(default=None, max_length=40)


class CreativeBriefOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    product_id: uuid.UUID
    opportunity_id: uuid.UUID | None
    title: str
    creative_format: str
    target_platform: str
    hooks: list[str]
    script: str
    storyboard: list[dict]
    voiceover: str | None
    on_screen_text: list[str]
    visual_direction: str | None
    cta: str | None
    compliance_flags: list[str]
    status: str
    created_at: datetime
    updated_at: datetime


class CreativeVariationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    brief_id: uuid.UUID
    label: str
    hook: str
    script: str
    on_screen_text: list[str]
    cta: str | None
    status: str
    created_at: datetime
    updated_at: datetime


class CreativeReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    brief_id: uuid.UUID
    reviewer_name: str
    decision: str
    notes: str | None
    compliance_checked: bool
    created_at: datetime
    updated_at: datetime


class CreativePerformanceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    workspace_id: uuid.UUID
    brief_id: uuid.UUID
    channel: str
    spend: float
    impressions: int
    clicks: int
    conversions: int
    roas: float | None
    hook_rate: float | None
    hold_rate: float | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class CreativeBriefGenerateRequest(BaseModel):
    workspace_id: uuid.UUID
    product_id: uuid.UUID
    opportunity_id: uuid.UUID | None = None
    creative_format: str = Field(default="problem_solution", max_length=80)
    target_platform: str = Field(default="meta_video", max_length=64)
    notes: str | None = None


class CreativeBriefRegenerateRequest(BaseModel):
    notes: str | None = None


class CreativeBriefApproveRequest(BaseModel):
    reviewer_name: str = Field(default="Creative Lead", max_length=160)
    notes: str | None = None


class CreativeVariationUpdate(BaseModel):
    label: str | None = Field(default=None, max_length=120)
    hook: str | None = None
    script: str | None = None
    on_screen_text: list[str] | None = None
    cta: str | None = Field(default=None, max_length=300)
    status: str | None = Field(default=None, max_length=40)


class CreativePerformanceCreate(BaseModel):
    workspace_id: uuid.UUID
    brief_id: uuid.UUID
    channel: str = Field(default="meta_ads", max_length=64)
    spend: float = Field(default=0.0, ge=0)
    impressions: int = Field(default=0, ge=0)
    clicks: int = Field(default=0, ge=0)
    conversions: int = Field(default=0, ge=0)
    roas: float | None = Field(default=None, ge=0)
    hook_rate: float | None = Field(default=None, ge=0, le=100)
    hold_rate: float | None = Field(default=None, ge=0, le=100)
    notes: str | None = None


class CreativePerformanceCsvImport(BaseModel):
    workspace_id: uuid.UUID
    csv_text: str = Field(..., min_length=1)


class CreativeFormatComparison(BaseModel):
    creative_format: str
    records: int
    total_spend: float
    total_impressions: int
    total_clicks: int
    total_conversions: int
    ctr: float
    avg_roas: float | None
    avg_hook_rate: float | None
    avg_hold_rate: float | None


class CreativePerformanceSummaryOut(BaseModel):
    total_spend: float
    total_conversions: int
    overall_roas: float | None
    by_format: list[CreativeFormatComparison]
    top_format: str | None
    learnings: list[str]
