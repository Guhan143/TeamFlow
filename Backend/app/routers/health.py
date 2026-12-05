from fastapi import APIRouter

from app.database.connection import get_database


router = APIRouter(
    prefix="/health",
    tags=["Health"]
)


@router.get("/")
def health_check():

    try:

        db = get_database()

        # Check MongoDB connection
        db.command("ping")

        return {
            "success": True,
            "message": "TeamFlow API is working",
            "database": "Connected",
            "project": "TeamFlow"
        }

    except Exception:

        return {
            "success": False,
            "message": "Database connection failed",
            "database": "Disconnected"
        }