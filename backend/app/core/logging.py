import logging
import sys


def configure_logging(level: str = "INFO") -> logging.Logger:
    """Configure structured console logging for the backend service."""
    numeric_level = getattr(logging, level.upper(), logging.INFO)
    logging.basicConfig(
        level=numeric_level,
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
        handlers=[logging.StreamHandler(sys.stdout)],
        force=True,
    )
    return logging.getLogger("creative_intelligence_studio")
