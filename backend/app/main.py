"""FastAPI application entrypoint for DejaFix."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import router
from app.config import get_settings
from app.database.connection import SessionLocal, init_db
from app.models.incident import Incident
from seed.seed_incidents import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite schema and ensure synthetic seed data is present on first boot."""
    init_db()
    with SessionLocal() as db:
        if db.query(Incident).count() == 0:
            seed_database(db)
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="DejaFix API",
        description="The incident response agent that never repeats a failed fix.",
        version="1.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )

    app.include_router(router)
    return app


app = create_app()
