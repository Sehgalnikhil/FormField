import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from database import get_connection, get_db_mode, init_db
from routers import automations, contacts, forms, pages, public, workspace
from routers.forms import get_workspace_analytics  # noqa: F401
from storage import get_storage_mode


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="FormField API",
    description="Modular FastAPI backend for forms, builder persistence, public responses, and analytics.",
    version="1.1.0",
    lifespan=lifespan,
)

app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
    response.headers["X-Process-Time-Ms"] = str(elapsed_ms)
    return response


@app.get("/", tags=["health"])
def root_health():
    return {"status": "ok", "service": "formfield-api"}


@app.get("/api/health", tags=["health"])
def health_check():
    conn = get_connection()
    try:
        conn.execute("SELECT 1").fetchone()
    finally:
        conn.close()
    return {
        "status": "ok",
        "database": get_db_mode(),
        "storage": get_storage_mode(),
    }


app.include_router(forms.router)
app.include_router(public.router)
app.include_router(contacts.router)
app.include_router(automations.router)
app.include_router(pages.router)
app.include_router(workspace.router)
