from fastapi import APIRouter, status
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.core.database import check_database_health
from app.schemas.common import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check():
    settings = get_settings()
    db_ok, db_error = check_database_health()
    payload = HealthResponse(
        status="ok" if db_ok else "degraded",
        app_name=settings.app_name,
        environment=settings.app_env,
        database="connected" if db_ok else "error",
        database_error=db_error,
        pgvector_enabled=settings.pgvector_enabled,
        redis_configured=bool(settings.redis_url),
        langfuse_enabled=settings.langfuse_enabled,
    )
    if not db_ok:
        return JSONResponse(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, content=payload.model_dump())
    return payload
