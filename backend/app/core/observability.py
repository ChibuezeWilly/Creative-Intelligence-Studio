import logging
from contextlib import contextmanager
from typing import Any, Iterator

from app.core.config import get_settings

logger = logging.getLogger("creative_intelligence_studio.observability")


class LangfuseTracer:
    """Langfuse-ready observability wrapper that degrades gracefully when disabled."""

    def __init__(self) -> None:
        settings = get_settings()
        self.enabled = bool(
            settings.langfuse_enabled and settings.langfuse_public_key and settings.langfuse_secret_key
        )
        self._client: Any = None
        if self.enabled:
            try:
                from langfuse import Langfuse

                self._client = Langfuse(
                    public_key=settings.langfuse_public_key,
                    secret_key=settings.langfuse_secret_key,
                    host=settings.langfuse_host,
                )
            except Exception as exc:  # pragma: no cover
                logger.warning("Langfuse initialization skipped: %s", exc)
                self.enabled = False

    @contextmanager
    def trace(self, name: str, metadata: dict[str, Any] | None = None) -> Iterator[dict[str, Any]]:
        payload = {"name": name, "metadata": metadata or {}, "langfuse_active": self.enabled}
        if self._client is not None:
            try:
                trace = self._client.trace(name=name, metadata=metadata or {})
                payload["trace_id"] = getattr(trace, "id", None)
            except Exception as exc:  # pragma: no cover
                logger.warning("Langfuse trace failed: %s", exc)
        yield payload


tracer = LangfuseTracer()
