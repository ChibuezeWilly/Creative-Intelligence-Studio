from functools import lru_cache
from typing import List

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url


class Settings(BaseSettings):
    """Environment-driven application configuration."""

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Creative Intelligence Studio"
    app_env: str = "development"
    api_v1_prefix: str = "/api/v1"
    log_level: str = "INFO"

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/creative_intelligence_studio"
    database_url_password: str = ""
    pgvector_enabled: bool = True
    redis_url: str = "redis://localhost:6379/0"

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    seed_demo_data: bool = True

    groq_api_key: str = ""
    default_llm_provider: str = "groq"
    default_llm_model: str = "openai/gpt-oss-120b"

    # Web Research Providers
    exa_api_key: str = ""
    tavily_api_key: str = ""
    google_api_key: str = ""
    google_cse_id: str = ""

    langfuse_enabled: bool = False
    langfuse_public_key: str = ""
    langfuse_secret_key: str = ""
    langfuse_host: str = "https://cloud.langfuse.com"

    @model_validator(mode="after")
    def apply_database_password(self) -> "Settings":
        """Apply a separately supplied DB password to DATABASE_URL when configured."""
        if self.database_url_password:
            url = make_url(self.database_url).set(password=self.database_url_password)
            self.database_url = url.render_as_string(hide_password=False)
        return self

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_postgres(self) -> bool:
        return self.database_url.startswith("postgresql")


@lru_cache
def get_settings() -> Settings:
    return Settings()
