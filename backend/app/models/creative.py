import uuid

from sqlalchemy import JSON, Float, ForeignKey, Index, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDMixin


class CreativeBrief(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "creative_briefs"
    __table_args__ = (
        Index("ix_creative_briefs_workspace_id", "workspace_id"),
        Index("ix_creative_briefs_product_id", "product_id"),
        Index("ix_creative_briefs_opportunity_id", "opportunity_id"),
    )

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False
    )
    product_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False
    )
    opportunity_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("creative_opportunities.id", ondelete="SET NULL"), nullable=True
    )
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    creative_format: Mapped[str] = mapped_column(String(80), nullable=False)
    target_platform: Mapped[str] = mapped_column(String(64), default="meta_video", nullable=False)
    hooks: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    script: Mapped[str] = mapped_column(Text, nullable=False)
    storyboard: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    voiceover: Mapped[str | None] = mapped_column(Text, nullable=True)
    on_screen_text: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    visual_direction: Mapped[str | None] = mapped_column(Text, nullable=True)
    cta: Mapped[str | None] = mapped_column(String(300), nullable=True)
    compliance_flags: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    status: Mapped[str] = mapped_column(String(40), default="draft", nullable=False)


class CreativeVariation(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "creative_variations"
    __table_args__ = (
        Index("ix_creative_variations_workspace_id", "workspace_id"),
        Index("ix_creative_variations_brief_id", "brief_id"),
    )

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False
    )
    brief_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("creative_briefs.id", ondelete="CASCADE"), nullable=False
    )
    label: Mapped[str] = mapped_column(String(120), nullable=False)
    hook: Mapped[str] = mapped_column(Text, nullable=False)
    script: Mapped[str] = mapped_column(Text, nullable=False)
    on_screen_text: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    cta: Mapped[str | None] = mapped_column(String(300), nullable=True)
    status: Mapped[str] = mapped_column(String(40), default="draft", nullable=False)


class CreativeReview(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "creative_reviews"
    __table_args__ = (
        Index("ix_creative_reviews_workspace_id", "workspace_id"),
        Index("ix_creative_reviews_brief_id", "brief_id"),
    )

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False
    )
    brief_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("creative_briefs.id", ondelete="CASCADE"), nullable=False
    )
    reviewer_name: Mapped[str] = mapped_column(String(160), nullable=False)
    decision: Mapped[str] = mapped_column(String(40), nullable=False)  # approved, revise, rejected
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    compliance_checked: Mapped[bool] = mapped_column(default=False, nullable=False)


class CreativePerformance(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "creative_performance"
    __table_args__ = (
        Index("ix_creative_performance_workspace_id", "workspace_id"),
        Index("ix_creative_performance_brief_id", "brief_id"),
    )

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False
    )
    brief_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("creative_briefs.id", ondelete="CASCADE"), nullable=False
    )
    channel: Mapped[str] = mapped_column(String(64), default="meta_ads", nullable=False)
    spend: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    impressions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    clicks: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    conversions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    roas: Mapped[float | None] = mapped_column(Float, nullable=True)
    hook_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    hold_rate: Mapped[float | None] = mapped_column(Float, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
