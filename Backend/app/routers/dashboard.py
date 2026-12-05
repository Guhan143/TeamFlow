
from fastapi import APIRouter, Depends

from app.core.dependencies import get_current_user
from app.services.dashboard_service import get_dashboard_overview


router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


# -----------------------------------------
# Dashboard Overview
# -----------------------------------------

@router.get("/overview")
def dashboard_overview(
    current_user: dict = Depends(get_current_user)
):
    """
    Get dashboard overview based on the authenticated user's role.

    Roles:
    - admin
    - team_manager
    - team_leader
    - member
    """

    return get_dashboard_overview(current_user)
