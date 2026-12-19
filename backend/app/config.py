"""Application settings loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]
ROOT_ENV = BASE_DIR.parent / ".env"
BACKEND_ENV = BASE_DIR / ".env"


class Settings(BaseSettings):
    """Typed application configuration using Pydantic BaseSettings."""

    app_name: str = "DejaFix"
    app_env: str = "development"
    team_name: str = "Core Infrastructure SRE"
    memory_bank_id: str = "dejafix-core-infra-sre"

    backend_host: str = "127.0.0.1"
    backend_port: int = 8000
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    database_url: str = f"sqlite:///{(BASE_DIR / 'dejafix.db').as_posix()}"

    groq_api_key: str = ""
    groq_model: str = "openai/gpt-oss-120b"
    groq_timeout_seconds: int = 30

    hindsight_api_key: str = ""
    hindsight_base_url: str = "https://api.hindsight.vectorize.io"
    hindsight_timeout_seconds: int = 20

    enable_local_memory_fallback: bool = True

    model_config = SettingsConfigDict(
        env_file=[str(ROOT_ENV), str(BACKEND_ENV)],
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        """Parse comma-separated CORS origins."""
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def has_groq_key(self) -> bool:
        """Check whether a non-placeholder Groq API key is configured."""
        val = (self.groq_api_key or "").strip()
        return bool(val) and "your_groq_api_key" not in val.lower()

    @property
    def has_hindsight_key(self) -> bool:
        """Check whether a non-placeholder Hindsight API key is configured."""
        val = (self.hindsight_api_key or "").strip()
        return bool(val) and "your_hindsight_api_key" not in val.lower()


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
