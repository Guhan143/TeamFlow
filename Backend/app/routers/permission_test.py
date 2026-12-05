
from fastapi import APIRouter, Depends

from app.core.dependencies import (
    get_current_user,
    require_admin,
    require_team_manager,
    require_team_leader,
    require_member,
    require_admin_or_manager
)


router = APIRouter(
    prefix="/permissions",
    tags=["Role-Based Access Control"]
)


# -----------------------------------------
# Any Authenticated User
# -----------------------------------------

@router.get("/me")
def get_my_profile(
    current_user: dict = Depends(get_current_user)
):
    return {
        "success": True,
        "message": "Authenticated successfully",
        "user": {
            "id": str(current_user["_id"]),
            "name": current_user["name"],
            "email": current_user["email"],
            "role": current_user["role"],
            "is_active": current_user["is_active"]
        }
    }


# -----------------------------------------
# Admin Only
# -----------------------------------------

@router.get("/admin")
def admin_access(
    current_user: dict = Depends(require_admin)
):
    return {
        "success": True,
        "message": "Welcome Admin!",
        "role": current_user["role"]
    }


# -----------------------------------------
# Team Manager Only
# -----------------------------------------

@router.get("/manager")
def manager_access(
    current_user: dict = Depends(require_team_manager)
):
    return {
        "success": True,
        "message": "Welcome Team Manager!",
        "role": current_user["role"]
    }


# -----------------------------------------
# Team Leader Only
# -----------------------------------------

@router.get("/team-leader")
def team_leader_access(
    current_user: dict = Depends(require_team_leader)
):
    return {
        "success": True,
        "message": "Welcome Team Leader!",
        "role": current_user["role"]
    }


# -----------------------------------------
# Member Only
# -----------------------------------------

@router.get("/member")
def member_access(
    current_user: dict = Depends(require_member)
):
    return {
        "success": True,
        "message": "Welcome Member!",
        "role": current_user["role"]
    }


# -----------------------------------------
# Admin OR Team Manager
# -----------------------------------------

@router.get("/management")
def management_access(
    current_user: dict = Depends(require_admin_or_manager)
):
    return {
        "success": True,
        "message": "Management access granted",
        "role": current_user["role"]
    }
