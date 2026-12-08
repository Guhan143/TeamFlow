
from typing import Optional

from fastapi import APIRouter, Depends, Query, status

from app.core.dependencies import (
    require_admin,
    get_current_user
)

from app.schemas.user import (
    AdminUserCreate,
    UserUpdate,
    UserStatusUpdate,
    UserResponse,
    UserDetailsResponse,
    UserProfileUpdate,
    UserProfileResponse,
    ManagedUserRole
)

from app.services.user_service import (
    create_user,
    list_users,
    get_managed_user,
    update_user,
    update_user_status,
    get_current_user_profile,
    update_current_user_profile,
    list_manager_members,
    get_team_leader_member_details,
    get_manager_member_details,
)

from app.models.user import UserRole


# =========================================
# USER MANAGEMENT ROUTER
# =========================================

router = APIRouter(
    prefix="/users",
    tags=["User Management"]
)


# =========================================
# CREATE USER - ADMIN ONLY
# =========================================

@router.post(
    "",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def create_managed_user(
    user_data: AdminUserCreate,
    current_user: dict = Depends(require_admin)
):

    return create_user(
        user_data,
        current_user
    )


# =========================================
# LIST ALL USERS - ADMIN ONLY
# =========================================

@router.get("")
def get_all_users(
    role: Optional[UserRole] = Query(
        default=None
    ),
    is_active: Optional[bool] = Query(
        default=None
    ),
    search: Optional[str] = Query(
        default=None,
        max_length=100
    ),
    skip: int = Query(
        default=0,
        ge=0
    ),
    limit: int = Query(
        default=20,
        ge=1,
        le=100
    ),
    current_user: dict = Depends(require_admin)
):

    return list_users(
        role=role,
        is_active=is_active,
        search=search,
        skip=skip,
        limit=limit
    )


# =========================================
# GET USER DETAILS BY ID - ADMIN ONLY
# =========================================

@router.get(
    "/{user_id}",
    response_model=UserDetailsResponse
)
def get_user(
    user_id: str,
    current_user: dict = Depends(require_admin)
):

    return get_managed_user(user_id)


# =========================================
# UPDATE USER - ADMIN ONLY
# =========================================

@router.put(
    "/{user_id}",
    response_model=UserResponse
)
def edit_user(
    user_id: str,
    user_data: UserUpdate,
    current_user: dict = Depends(require_admin)
):

    return update_user(
        user_id,
        user_data
    )


# =========================================
# ACTIVATE / DEACTIVATE USER - ADMIN ONLY
# =========================================

@router.patch(
    "/{user_id}/status",
    response_model=UserResponse
)
def change_user_status(
    user_id: str,
    status_data: UserStatusUpdate,
    current_user: dict = Depends(require_admin)
):

    return update_user_status(
        user_id,
        status_data
    )


# =========================================
# GET CURRENT USER PROFILE - ALL ROLES
# =========================================

@router.get(
    "/me/profile",
    response_model=UserProfileResponse
)
def get_my_profile(
    current_user: dict = Depends(get_current_user)
):

    return get_current_user_profile(
        current_user
    )


# =========================================
# UPDATE CURRENT USER PROFILE - ALL ROLES
# =========================================

@router.patch(
    "/me/profile",
    response_model=UserProfileResponse
)
def update_my_profile(
    profile_data: UserProfileUpdate,
    current_user: dict = Depends(get_current_user)
):

    return update_current_user_profile(
        current_user,
        profile_data
    )


# =========================================
# MANAGER - LIST MANAGED TEAM MEMBERS
# =========================================

@router.get("/manager/members")
def get_manager_team_members(
    search: Optional[str] = Query(
        default=None,
        max_length=100,
    ),
    team_id: Optional[str] = Query(
        default=None,
    ),
    designation_id: Optional[str] = Query(
        default=None,
    ),
    is_active: Optional[bool] = Query(
        default=None,
    ),
    skip: int = Query(
        default=0,
        ge=0,
    ),
    limit: int = Query(
        default=20,
        ge=1,
        le=100,
    ),
    current_user: dict = Depends(get_current_user),
):
    return list_manager_members(
        current_user=current_user,
        search=search,
        team_id=team_id,
        designation_id=designation_id,
        is_active=is_active,
        skip=skip,
        limit=limit,
    )


# =========================================
# MANAGER - GET MEMBER DETAILS
# =========================================

@router.get("/manager/members/{user_id}")
def get_manager_team_member_details(
    user_id: str,
    current_user: dict = Depends(get_current_user),
):
    return get_manager_member_details(
        user_id=user_id,
        current_user=current_user,
    )


# =========================================
# TEAM LEADER - GET MEMBER DETAILS
# =========================================

@router.get("/team-leader/members/{user_id}")
def get_team_leader_team_member_details(
    user_id: str,
    current_user: dict = Depends(get_current_user),
):
    return get_team_leader_member_details(
        user_id=user_id,
        current_user=current_user,
    )