from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict

_WEAK_SECRETS = {
    "",
    "civicverify-dev-secret-change-in-production",
    "change-me-to-a-long-random-secret-in-production",
    "secret",
}
_WEAK_PASSWORDS = {"", "admin123", "admin", "password", "changeme"}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    ENVIRONMENT: str = "development"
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
    LOGIN_MAX_ATTEMPTS: int = 5
    LOGIN_WINDOW_SECONDS: int = 300
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.strip().lower() == "production"

    @property
    def effective_database_url(self) -> str:
        url = (self.DATABASE_URL or "").strip()
        if not url:
            return "sqlite:///./civicverify.db"
        if url.startswith("postgres://"):
            return "postgresql+psycopg2://" + url[len("postgres://") :]
        if url.startswith("postgresql://"):
            return "postgresql+psycopg2://" + url[len("postgresql://") :]
        return url

    @property
    def is_sqlite(self) -> bool:
        return self.effective_database_url.startswith("sqlite")

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def gemini_configured(self) -> bool:
        return bool((self.GEMINI_API_KEY or "").strip())

    def validate_production_security(self) -> None:
        if not self.is_production:
            return
        if self.JWT_SECRET.strip() in _WEAK_SECRETS or len(self.JWT_SECRET.strip()) < 32:
            raise RuntimeError(
                "Production mode requires a strong JWT_SECRET (at least 32 characters)."
            )
        if self.ADMIN_PASSWORD.strip() in _WEAK_PASSWORDS or len(self.ADMIN_PASSWORD.strip()) < 10:
            raise RuntimeError(
                "Production mode requires a strong ADMIN_PASSWORD (at least 10 characters)."
            )


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
