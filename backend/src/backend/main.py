from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from backend.api.auth import router as auth_router
from backend.api.briefs import router as briefs_router
from backend.api.chat import router as chat_router
from backend.config import settings

app = FastAPI()

app.include_router(chat_router)
app.include_router(briefs_router)
app.include_router(auth_router)


@app.get("/health")
def get_server_health():
    return {"status": "ok", "engine": settings.agent_engine}


if settings.static_dir and Path(settings.static_dir).is_dir():
    app.mount("/", StaticFiles(directory=settings.static_dir, html=True), name="front")
