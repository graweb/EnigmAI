from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.redis import close_redis, connect_redis
from app.db.database import check_database, close_database
from app.routers import health, rooms


@asynccontextmanager
async def lifespan(_: FastAPI):
    await connect_redis()
    await check_database()
    yield
    await close_database()
    await close_redis()


settings = get_settings()

app = FastAPI(title=settings.app_name, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(rooms.router)


@app.get("/")
async def root() -> dict[str, str]:
    return {"message": "EnigmAI Escape Room API"}
