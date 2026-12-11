"""
CampusCircle FastAPI application entrypoint.
Authentication is implemented end-to-end: registration (mobile + OTP + student
details + private college-ID upload + password), login/logout with revocable
sessions, and OTP-based password reset. Marketplace listings, favorites, buyer/seller chat, notifications and reports
are implemented; offers and blocks follow the same pattern.
"""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response

from src.core.config import settings
from src.core.logging import configure_logging, get_logger
from src.middleware.csrf import CSRFSecurityMiddleware
from src.middleware.logging import LoggingMiddleware
from src.middleware.request_id import RequestIDMiddleware
from src.middleware.security import SecurityHeadersMiddleware
from src.routes import (
    admin_verification,
    auth,
    categories,
    colleges,
    conversations,
    dashboard,
    favorites,
    health,
    listings,
    notifications,
    reports,
    users,
)

configure_logging()
settings.validate_runtime()
logger = get_logger("startup")

if settings.is_production and settings.OTP_PROVIDER.lower() == "development":
    logger.error(
        "OTP_PROVIDER=development in production: OTP sending is disabled until a real "
        "SMS provider (e.g. OTP_PROVIDER=twilio) is configured."
    )

app = FastAPI(title=settings.APP_NAME, version=settings.APP_VERSION)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(CSRFSecurityMiddleware)
app.add_middleware(LoggingMiddleware)
app.add_middleware(RequestIDMiddleware)


@app.get("/", tags=["root"])
def root():
    """Root endpoint welcoming visitors and providing API navigation."""
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "online",
        "documentation": "/docs",
        "health": f"{settings.API_V1_PREFIX}/health",
        "api_v1": settings.API_V1_PREFIX,
    }


@app.get("/favicon.ico", include_in_schema=False)
def favicon():
    """Quietly handle browser favicon requests with 204 No Content."""
    return Response(status_code=204)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request, exc: RequestValidationError
) -> JSONResponse:
    """Compact 422 body. The default handler echoes each rejected `input` back,
    which would return submitted passwords/OTPs in the response — so it is dropped."""
    errors = []
    for error in exc.errors():
        location = [
            str(part)
            for part in error.get("loc", ())
            if part not in ("body", "query", "path", "form")
        ]
        message = str(error.get("msg", "Invalid value")).removeprefix("Value error, ")
        errors.append({"field": ".".join(location) or None, "message": message})
    return JSONResponse(status_code=422, content={"detail": errors})


# Include health check at both root (/health) and versioned prefix (/api/v1/health)
app.include_router(health.router)
app.include_router(health.router, prefix=settings.API_V1_PREFIX)
app.include_router(auth.router, prefix=settings.API_V1_PREFIX)
app.include_router(users.router, prefix=settings.API_V1_PREFIX)
app.include_router(admin_verification.router, prefix=settings.API_V1_PREFIX)
app.include_router(colleges.router, prefix=settings.API_V1_PREFIX)
app.include_router(categories.router, prefix=settings.API_V1_PREFIX)
app.include_router(dashboard.router, prefix=settings.API_V1_PREFIX)
app.include_router(favorites.router, prefix=settings.API_V1_PREFIX)
app.include_router(listings.router, prefix=settings.API_V1_PREFIX)
app.include_router(conversations.router, prefix=settings.API_V1_PREFIX)
app.include_router(notifications.router, prefix=settings.API_V1_PREFIX)
app.include_router(reports.router, prefix=settings.API_V1_PREFIX)
