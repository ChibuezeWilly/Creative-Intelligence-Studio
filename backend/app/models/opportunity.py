import uuid

from sqlalchemy import JSON, ForeignKey, Index, Integer, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDMixin


class CreativeOpportunity(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "creative_opportunities"
    __table_args__ = (
        Index("ix_creative_opportunities_workspace_id", "workspace_id"),
        Index("ix_creative_opportunities_product_id", "product_id"),
    )

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False
    )
    product_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True), ForeignKey("products.id", ondelete="CASCADE"), nullable=False
    )
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    creative_format: Mapped[str] = mapped_column(String(80), nullable=False)  # ugc_testimonial, problem_solution, myth_busting, etc.
    target_audience: Mapped[str] = mapped_column(String(300), nullable=False)
    angle: Mapped[str] = mapped_column(Text, nullable=False)
    rationale: Mapped[str] = mapped_column(Text, nullable=False)
    opening_hook: Mapped[str] = mapped_column(Text, nullable=False)
    testing_hypothesis: Mapped[str] = mapped_column(Text, nullable=False)
    supporting_evidence: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)
    priority_rank: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    status: Mapped[str] = mapped_column(String(40), default="discovered", nullable=False)
