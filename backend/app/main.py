from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from app.api import briefs, health, opportunities, products, research, workspaces
from app.core.config import get_settings
from app.core.database import SessionLocal, engine
from app.core.logging import configure_logging
from app.services.seed_service import seed_demo_workspace

settings = get_settings()
logger = configure_logging(settings.log_level)


def _ensure_product_columns() -> None:
    """Safely add newly introduced Product columns on existing SQLite/Postgres tables."""
    inspector = inspect(engine)
    if not inspector.has_table("products"):
        return
    existing = {col["name"] for col in inspector.get_columns("products")}
    is_pg = settings.is_postgres
    json_type = "JSONB" if is_pg else "JSON"
    additions = {
        "price": "DOUBLE PRECISION" if is_pg else "FLOAT",
        "currency": "VARCHAR(10) NOT NULL DEFAULT 'USD'",
        "short_description": "VARCHAR(400)",
        "image_url": "VARCHAR(1000)",
        "images": f"{json_type} NOT NULL DEFAULT '[]'",
        "verified_info": "TEXT",
    }
    with engine.begin() as conn:
        for col, col_type in additions.items():
            if col not in existing:
                conn.execute(text(f"ALTER TABLE products ADD COLUMN {col} {col_type}"))


@asynccontextmanager
async def lifespan(_app: FastAPI):
    logger.info("Starting %s (%s)", settings.app_name, settings.app_env)
    try:
        _ensure_product_columns()
    except Exception as exc:  # pragma: no cover
        logger.warning("Skipping schema column check: %s", exc)
    if settings.seed_demo_data:
        try:
            if inspect(engine).has_table("workspaces"):
                with SessionLocal() as db:
                    seed_demo_workspace(db)
                    logger.info("Demo workspace verified")
        except Exception as exc:  # pragma: no cover - startup resilience before migrations
            logger.warning("Skipping demo seed on startup: %s", exc)
    yield
    logger.info("Shutting down %s", settings.app_name)


app = FastAPI(
    title=settings.app_name,
    version="0.1.0",
    description="Standalone Creative Intelligence Studio API (nuvid.ai)",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(health.router, prefix=settings.api_v1_prefix)
app.include_router(workspaces.router, prefix=settings.api_v1_prefix)
app.include_router(products.router, prefix=settings.api_v1_prefix)
app.include_router(research.router, prefix=settings.api_v1_prefix)
app.include_router(opportunities.router, prefix=settings.api_v1_prefix)
app.include_router(briefs.router, prefix=settings.api_v1_prefix)
