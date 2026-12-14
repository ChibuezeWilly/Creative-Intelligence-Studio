from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    app_name: str
    environment: str
    database: str
    database_error: str | None = None
    pgvector_enabled: bool
    redis_configured: bool
    langfuse_enabled: bool
