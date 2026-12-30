import json
import logging
import re
from typing import Any

from app.config import settings

logger = logging.getLogger(__name__)

_CACHE_TTL_SECONDS = 60 * 60 * 24  # 24 hours


class QueryCache:
    """Optional Redis cache with graceful in-memory fallback and corpus versioning."""

    def __init__(self) -> None:
        self._redis: Any = None
        self._redis_available: bool = False
        self._memory: dict[str, dict[str, Any]] = {}

    @staticmethod
    def normalize_key(lang: str, query: str, corpus_version: str = "0") -> str:
        norm_lang = (lang or "EN").strip().upper()
        norm_query = re.sub(r"\s+", " ", (query or "").strip().lower())
        return f"cv:query:v{corpus_version}:{norm_lang}:{norm_query}"

    async def connect(self) -> None:
        redis_url = (settings.REDIS_URL or "").strip()
        if not redis_url:
            self._redis = None
            self._redis_available = False
            return

        try:
            import redis.asyncio as aioredis

            client = aioredis.from_url(
                redis_url,
                encoding="utf-8",
                decode_responses=True,
                socket_connect_timeout=2,
                socket_timeout=2,
            )
            await client.ping()
            self._redis = client
            self._redis_available = True
            logger.info("Connected to Redis cache.")
        except Exception as exc:
            logger.warning("Redis unavailable, using in-memory cache fallback: %s", exc)
            self._redis = None
            self._redis_available = False

    async def close(self) -> None:
        if self._redis is not None:
            try:
                await self._redis.aclose()
            except Exception:
                pass
            self._redis = None
            self._redis_available = False

    async def health_status(self) -> str:
        redis_url = (settings.REDIS_URL or "").strip()
        if not redis_url:
            return "memory_fallback"
        if self._redis is not None:
            try:
                await self._redis.ping()
                self._redis_available = True
                return "ok"
            except Exception:
                self._redis_available = False
                return "unavailable_using_memory_fallback"
        return "unavailable_using_memory_fallback"

    async def get(self, lang: str, query: str, corpus_version: str = "0") -> dict[str, Any] | None:
        key = self.normalize_key(lang, query, corpus_version)
        if self._redis is not None and self._redis_available:
            try:
                raw = await self._redis.get(key)
                if raw:
                    return json.loads(raw)
            except Exception as exc:
                logger.warning("Redis get failed, falling back to memory: %s", exc)
                self._redis_available = False

        item = self._memory.get(key)
        return dict(item) if item is not None else None

    async def set(
        self,
        lang: str,
        query: str,
        payload: dict[str, Any],
        corpus_version: str = "0",
    ) -> None:
        key = self.normalize_key(lang, query, corpus_version)
        self._memory[key] = dict(payload)

        if self._redis is not None and self._redis_available:
            try:
                await self._redis.set(key, json.dumps(payload), ex=_CACHE_TTL_SECONDS)
            except Exception as exc:
                logger.warning("Redis set failed, stored in memory only: %s", exc)
                self._redis_available = False

    def clear_memory(self) -> None:
        self._memory.clear()

    async def clear_all(self) -> None:
        self._memory.clear()
        if self._redis is not None and self._redis_available:
            try:
                keys = await self._redis.keys("cv:query:*")
                if keys:
                    await self._redis.delete(*keys)
            except Exception as exc:
                logger.warning("Redis cache invalidation failed: %s", exc)


query_cache = QueryCache()
