"""FastAPI application entry point for BlockQuote backend."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.routes.personas import router as persona_router
from .api.routes.sessions import router as sessions_router
from .db.base import Base
from .db.session import engine


def create_app() -> FastAPI:
    app = FastAPI(
        title="BlockQuote API",
        version="0.1.0",
        description="Backend services for BlockQuote persona simulations.",
    )

    Base.metadata.create_all(bind=engine)

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(persona_router, prefix="/api/personas", tags=["personas"])
    app.include_router(sessions_router, prefix="/api/sessions", tags=["sessions"])
    return app


app = create_app()
