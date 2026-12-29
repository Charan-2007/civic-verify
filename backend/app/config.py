from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    DATABASE_URL: str | None = None
    REDIS_URL: str | None = None
    CHROMA_DIR: str = "./chroma_data"

    GEMINI_API_KEY: str | None = None
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    GEMINI_EMBED_MODEL: str = "gemini-embedding-001"

    JWT_SECRET: str = "civicverify-dev-secret-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 12

    ADMIN_EMAIL: str = "admin@civicverify.gov"
    ADMIN_PASSWORD: str = "admin123"

    DAILY_QUERY_LIMIT: int = 10
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    @property
    def effective_database_url(self) -> str:
        url = (self.DATABASE_URL or "").strip()
        return url if url else "sqlite:///./civicverify.db"

    @property
    def is_sqlite(self) -> bool:
        return self.effective_database_url.startswith("sqlite")

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def gemini_configured(self) -> bool:
        return bool((self.GEMINI_API_KEY or "").strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
