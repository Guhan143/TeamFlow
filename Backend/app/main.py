
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings

from app.database.connection import (
    database,
    connect_to_mongodb,
    close_mongodb_connection,
)

# -----------------------------------------
# Router Imports
# -----------------------------------------

from app.routers.auth import router as auth_router
from app.routers.permission_test import router as permission_test_router
from app.routers.users import router as users_router
from app.routers.teams import router as teams_router
from app.routers.projects import router as projects_router
from app.routers.designation import router as designation_router
from app.routers.skills import router as skills_router
from app.routers.resource_requests import router as resource_requests_router

from app.routers import allocations
from app.routers import task

from app.routers.comment import router as comment_router
from app.routers.activity import router as activity_router
from app.routers.notification import router as notification_router

from app.routers import dashboard
from app.routers import analytics

from app.routers.report import router as report_router


# -----------------------------------------
# Application Startup and Shutdown
# -----------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):

    print("Starting TeamFlow backend...")

    try:
        connect_to_mongodb()
        print("MongoDB connection initialized.")

    except Exception as error:
        print(f"MongoDB startup error: {error}")
        raise

    yield

    close_mongodb_connection()

    print("TeamFlow backend stopped.")


# -----------------------------------------
# Create FastAPI Application
# -----------------------------------------

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="TeamFlow Project Management REST API",
    version="1.0.0",
    lifespan=lifespan,
)


# -----------------------------------------
# Configure CORS
# -----------------------------------------

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",

    # Production frontend
    "https://teamflow-sable.vercel.app",
]

# Add configured frontend URL from environment variables.
configured_frontend_url = getattr(
    settings,
    "FRONTEND_URL",
    None,
)

if configured_frontend_url:

    configured_frontend_url = configured_frontend_url.strip().rstrip("/")

    if configured_frontend_url not in ALLOWED_ORIGINS:
        ALLOWED_ORIGINS.append(configured_frontend_url)


app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# -----------------------------------------
# Register API Routers
# -----------------------------------------

API_PREFIX = "/api/v1"

app.include_router(auth_router, prefix=API_PREFIX)
app.include_router(permission_test_router, prefix=API_PREFIX)
app.include_router(users_router, prefix=API_PREFIX)
app.include_router(teams_router, prefix=API_PREFIX)
app.include_router(projects_router, prefix=API_PREFIX)
app.include_router(designation_router, prefix=API_PREFIX)
app.include_router(skills_router, prefix=API_PREFIX)
app.include_router(resource_requests_router, prefix=API_PREFIX)

app.include_router(allocations.router, prefix=API_PREFIX)
app.include_router(task.router, prefix=API_PREFIX)

app.include_router(comment_router, prefix=API_PREFIX)
app.include_router(activity_router, prefix=API_PREFIX)
app.include_router(notification_router, prefix=API_PREFIX)

app.include_router(dashboard.router, prefix=API_PREFIX)
app.include_router(analytics.router, prefix=API_PREFIX)

app.include_router(report_router, prefix=API_PREFIX)


# -----------------------------------------
# Root API
# -----------------------------------------

@app.get("/", tags=["Default"])
def home():

    return {
        "message": "Welcome to TeamFlow API",
        "status": "Running",
        "version": "1.0.0",
    }


# -----------------------------------------
# Backend Health Check
# -----------------------------------------

@app.get("/api/health", tags=["Health"])
def health_check():

    return {
        "success": True,
        "message": "TeamFlow backend is running",
    }


# -----------------------------------------
# MongoDB Health Check
# -----------------------------------------

@app.get("/api/health/db", tags=["Health"])
def database_health_check():

    try:

        if database.client is None or database.db is None:

            return {
                "success": False,
                "message": "Database not connected",
            }

        database.client.admin.command("ping")

        return {
            "success": True,
            "message": "MongoDB connected successfully",
            "database": settings.DATABASE_NAME,
        }

    except Exception as error:

        print(f"Database health check failed: {error}")

        return {
            "success": False,
            "message": "MongoDB connection failed",
        }
