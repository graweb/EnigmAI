from fastapi import APIRouter

from app.core.redis import get_redis
from app.db.database import check_database

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check() -> dict[str, str]:
    redis = get_redis()
    await redis.ping()
    await check_database()

    return {"status": "ok", "redis": "connected", "database": "connected"}
