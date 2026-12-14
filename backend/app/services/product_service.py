import uuid

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models import Product
from app.schemas.product import ProductCreate, ProductUpdate
from app.services.workspace_service import get_workspace


def list_products(db: Session, workspace_id: uuid.UUID | None = None) -> list[Product]:
    query = db.query(Product)
    if workspace_id is not None:
        query = query.filter(Product.workspace_id == workspace_id)
    return query.order_by(Product.created_at.desc()).all()


def get_product(db: Session, product_id: uuid.UUID) -> Product:
    product = db.query(Product).filter(Product.id == product_id).one_or_none()
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    return product


def create_product(db: Session, payload: ProductCreate) -> Product:
    get_workspace(db, payload.workspace_id)
    product = Product(**payload.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


def update_product(db: Session, product_id: uuid.UUID, payload: ProductUpdate) -> Product:
    product = get_product(db, product_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(product, field, value)
    db.commit()
    db.refresh(product)
    return product
