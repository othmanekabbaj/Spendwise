from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import time
import logging

from app.core.config import settings
from app.api.v1.router import router as v1_router

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("api")

app = FastAPI(
    title="SpendWise API",
    version="1.0.0",
    description="AI-native personal finance backend",
    docs_url="/docs" if settings.APP_ENV == "development" else None,
    redoc_url="/redoc" if settings.APP_ENV == "development" else None,
)

# ── Logging Middleware ────────────────────────────────────────────────────
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    duration = (time.time() - start_time) * 1000
    logger.info(f"{request.method} {request.url.path} - HTTP {response.status_code} ({duration:.2f}ms)")
    return response

# ── Validation Error Handler ──────────────────────────────────────────────
@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Log the exact validation errors when a request fails to match the schema."""
    errors = exc.errors()
    logger.error(f"Validation Error: {errors}")
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": errors, "message": "Validation error"},
    )

@app.get("/api/v1")
async def api_v1_root():
    return {"message": "SpendWise API v1 is active"}

# ── CORS ──────────────────────────────────────────────────────────────────
# In development: allow all origins (Expo Go uses random ports)
origins = (
    ["*"]
    if settings.APP_ENV == "development"
    else [settings.FRONTEND_URL]
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────
app.include_router(v1_router)

# ── Health check ──────────────────────────────────────────────────────────
@app.get("/health", tags=["health"])
async def health():
    return {"status": "ok", "env": settings.APP_ENV}