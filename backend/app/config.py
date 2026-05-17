from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "DAMS - Healthcare Appointment Management"
    API_V1_PREFIX: str = "/api/v1"
    DEBUG: bool = True
    DEMO_LOGIN: bool = True

    DATABASE_URL: str = "sqlite+aiosqlite:///./dams.db"
    DATABASE_URL_SYNC: str = "sqlite:///./dams.db"

    SECRET_KEY: str = "change-me-in-production-use-openssl-rand-hex-32"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    REDIS_URL: str = "redis://localhost:6379/0"
    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/1"
    CELERY_ENABLED: bool = False

    AWS_ACCESS_KEY_ID: str = "minioadmin"
    AWS_SECRET_ACCESS_KEY: str = "minioadmin"
    AWS_REGION: str = "us-east-1"
    S3_BUCKET: str = "dams-claims"
    S3_ENDPOINT_URL: str | None = None
    USE_LOCAL_FILE_STORAGE: bool = True
    LOCAL_UPLOAD_DIR: str = "./uploads"

    IRDAI_API_BASE: str = "https://api.irdai.gov.in"
    OECD_HEALTH_BASE: str = "https://stats.oecd.org/SDMX-JSON/data"
    NAIC_API_BASE: str = "https://content.naic.org"

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def is_sqlite(self) -> bool:
        return self.DATABASE_URL.startswith("sqlite")


settings = Settings()
