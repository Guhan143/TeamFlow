
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


# Backend/.env
BASE_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = BASE_DIR / ".env"


class Settings(BaseSettings):

    # Application
    PROJECT_NAME: str = "TeamFlow"
    APP_ENV: str = "development"
    DEBUG: bool = True

    # API
    API_VERSION: str = "v1"

    # MongoDB
    MONGODB_URL: str = "mongodb://127.0.0.1:27017"
    DATABASE_NAME: str = "teamFlow_db"
    TEST_DATABASE_NAME: str = "teamFlow_test_db"

    # JWT Authentication
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # Frontend
    FRONTEND_URL: str = "http://localhost:5173"

    # Settings Configuration
    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=True
    )


settings = Settings()
