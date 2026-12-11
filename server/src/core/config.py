"""
Centralized application configuration.
All values are read from environment variables (.env in development).
Never hard-code secrets here.
"""

from functools import lru_cache
from typing import List, Literal, cast
from urllib.parse import urlsplit, urlunsplit

from pydantic_settings import BaseSettings, SettingsConfigDict

CookieSameSite = Literal["lax", "strict", "none"]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # App
    APP_ENV: str = "development"
    APP_NAME: str = "CampusCircle"
    APP_VERSION: str = "1.0.0"

    # API
    API_HOST: str = "127.0.0.1"
    API_PORT: int = 8000
    API_V1_PREFIX: str = "/api/v1"

    # Database
    DATABASE_URL: str = (
        "postgresql+psycopg2://campus_circle:campus_circle@localhost:5432/campus_circle"
    )

    # Frontend
    FRONTEND_URL: str = "http://localhost:5173"
    CORS_ORIGINS: str = "http://localhost:5173"

    # Security
    SECRET_KEY: str = "CHANGE_ME"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 720
    JWT_ALGORITHM: str = "HS256"
    AUTH_COOKIE_NAME: str = "cc_access_token"
    AUTH_COOKIE_SAMESITE: str = "lax"
    # Short-lived, purpose-limited tokens (never accepted by protected APIs).
    REGISTRATION_TOKEN_EXPIRE_MINUTES: int = 30
    PASSWORD_RESET_TOKEN_EXPIRE_MINUTES: int = 10

    # Throttling. Login failures are tracked in PostgreSQL (login_attempts);
    # the per-IP request limiter is in-process (see core/rate_limit.py).
    RATE_LIMIT_ENABLED: bool = True
    TRUST_PROXY_HEADERS: bool = False  # honour X-Forwarded-For (single trusted proxy)
    LOGIN_MAX_FAILED_ATTEMPTS: int = 5
    LOGIN_LOCKOUT_MINUTES: int = 15

    # Storage
    STORAGE_BACKEND: str = "local"  # "local" | "s3"
    LOCAL_STORAGE_PATH: str = "./storage"

    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_REGION: str = ""
    AWS_S3_BUCKET: str = ""
    AWS_S3_PREFIX: str = "campus-circle/"

    # Uploads
    MAX_IMAGE_SIZE_MB: int = 10
    ALLOWED_IMAGE_TYPES: str = "image/jpeg,image/png,image/webp"
    ID_CARD_MAX_SIZE_MB: int = 5  # college ID verification evidence (PNG/JPG/JPEG only)
    PROFILE_IMAGE_MAX_SIZE_MB: int = 5  # profile photo (JPEG / PNG / WebP)

    # OTP
    OTP_PROVIDER: str = "development"  # "development" | "twilio"
    OTP_EXPIRY_SECONDS: int = 300
    OTP_MAX_ATTEMPTS: int = 5
    OTP_RESEND_COOLDOWN_SECONDS: int = 30
    OTP_MAX_SENDS_PER_HOUR: int = 5

    # SMS provider credentials (only read when OTP_PROVIDER="twilio")
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_FROM_NUMBER: str = ""
    TWILIO_MESSAGING_SERVICE_SID: str = ""

    # College-email verification delivery (SMTP). When unset, local development
    # logs a code to the API console; production refuses to create a fake send.
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = ""
    SMTP_USE_TLS: bool = True
    SMTP_USE_SSL: bool = False

    # Logging
    LOG_LEVEL: str = "INFO"

    @property
    def is_production(self) -> bool:
        return self.APP_ENV.lower() == "production"

    @property
    def auth_cookie_samesite(self) -> CookieSameSite:
        return cast(CookieSameSite, self.AUTH_COOKIE_SAMESITE.lower())

    def validate_runtime(self) -> None:
        """Fail fast on configuration that would make tokens forgeable."""
        if self.is_production and (self.SECRET_KEY == "CHANGE_ME" or len(self.SECRET_KEY) < 32):
            raise RuntimeError(
                "SECRET_KEY must be set to a random value of at least 32 characters "
                "when APP_ENV=production."
            )
        if self.AUTH_COOKIE_SAMESITE.lower() not in {"lax", "strict", "none"}:
            raise RuntimeError("AUTH_COOKIE_SAMESITE must be lax, strict, or none.")
        if self.AUTH_COOKIE_SAMESITE.lower() == "none" and not self.is_production:
            raise RuntimeError("SameSite=None authentication cookies require production HTTPS.")
        provider = self.OTP_PROVIDER.lower()
        if provider not in {"development", "twilio"}:
            raise RuntimeError(f"Unsupported OTP_PROVIDER '{self.OTP_PROVIDER}'.")
        if self.is_production and provider == "development":
            raise RuntimeError("OTP_PROVIDER=development is forbidden when APP_ENV=production.")
        if self.is_production and provider == "twilio":
            missing = [
                key
                for key, value in (
                    ("TWILIO_ACCOUNT_SID", self.TWILIO_ACCOUNT_SID),
                    ("TWILIO_AUTH_TOKEN", self.TWILIO_AUTH_TOKEN),
                )
                if not value
            ]
            if not (self.TWILIO_FROM_NUMBER or self.TWILIO_MESSAGING_SERVICE_SID):
                missing.append("TWILIO_FROM_NUMBER or TWILIO_MESSAGING_SERVICE_SID")
            if missing:
                raise RuntimeError("Twilio OTP configuration is incomplete: " + ", ".join(missing))
        if self.is_production:
            if not self.SMTP_HOST or not self.SMTP_FROM_EMAIL:
                raise RuntimeError(
                    "SMTP_HOST and SMTP_FROM_EMAIL are required in production for email OTP."
                )
            if bool(self.SMTP_USERNAME) != bool(self.SMTP_PASSWORD):
                raise RuntimeError("SMTP_USERNAME and SMTP_PASSWORD must be configured together.")
            if self.SMTP_USE_SSL and self.SMTP_USE_TLS:
                raise RuntimeError("Configure either SMTP_USE_SSL or SMTP_USE_TLS, not both.")

    @property
    def cors_origins_list(self) -> List[str]:
        origins = [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]
        if self.is_production:
            return origins

        aliases = []
        for origin in origins:
            parsed = urlsplit(origin)
            if parsed.hostname == "localhost":
                host = "127.0.0.1"
            elif parsed.hostname == "127.0.0.1":
                host = "localhost"
            else:
                continue
            netloc = f"{host}:{parsed.port}" if parsed.port else host
            aliases.append(
                urlunsplit((parsed.scheme, netloc, parsed.path, parsed.query, parsed.fragment))
            )

        return list(dict.fromkeys([*origins, *aliases]))

    @property
    def allowed_image_types_list(self) -> List[str]:
        return [t.strip() for t in self.ALLOWED_IMAGE_TYPES.split(",") if t.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
