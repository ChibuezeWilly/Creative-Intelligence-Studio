import logging
from typing import Any

from arq.connections import RedisSettings

from app.core.config import get_settings

logger = logging.getLogger("creative_intelligence_studio.worker")
settings = get_settings()


async def process_research_source(ctx: dict[str, Any], source_id: str) -> dict[str, str]:
    """ARQ background task stub for Phase 2+ async source extraction and indexing."""
    logger.info("ARQ worker queued source processing for source_id=%s", source_id)
    return {"source_id": source_id, "status": "queued"}


class WorkerSettings:
    functions = [process_research_source]
    redis_settings = RedisSettings.from_dsn(settings.redis_url)
