import re
import uuid

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import Workspace
from app.schemas.workspace import WorkspaceCreate, WorkspaceUpdate


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or f"workspace-{uuid.uuid4().hex[:8]}"


def list_workspaces(db: Session) -> list[Workspace]:
    return db.query(Workspace).order_by(Workspace.is_demo.desc(), Workspace.created_at.desc()).all()


def get_workspace(db: Session, workspace_id: uuid.UUID) -> Workspace:
    workspace = db.query(Workspace).filter(Workspace.id == workspace_id).one_or_none()
    if workspace is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found.")
    return workspace


def create_workspace(db: Session, payload: WorkspaceCreate) -> Workspace:
    base_slug = _slugify(payload.slug or payload.name)
    slug = base_slug
    counter = 1
    while db.query(Workspace).filter(Workspace.slug == slug).first() is not None:
        counter += 1
        slug = f"{base_slug}-{counter}"

    workspace = Workspace(
        name=payload.name.strip(),
        slug=slug,
        industry=payload.industry,
        description=payload.description,
        is_demo=False,
    )
    db.add(workspace)
    db.commit()
    db.refresh(workspace)
    return workspace


def update_workspace(db: Session, workspace_id: uuid.UUID, payload: WorkspaceUpdate) -> Workspace:
    workspace = get_workspace(db, workspace_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(workspace, field, value)
    db.commit()
    db.refresh(workspace)
    return workspace
