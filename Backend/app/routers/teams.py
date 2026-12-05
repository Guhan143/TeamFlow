from typing import Optional

from fastapi import APIRouter, Depends, Query, status

from app.core.dependencies import (
    get_current_user,
    require_admin_or_manager
)

from app.schemas.team import (
    TeamCreate,
    TeamUpdate,
    TeamLeaderUpdate,
    TeamMembersUpdate,
    TeamStatusUpdate,
    TeamResponse
)

from app.services.team_service import (
    create_team,
    list_teams,
    get_team,
    update_team,
    update_team_leader,
    update_team_members,
    update_team_status,
    add_team_member,
    remove_team_member
)


router = APIRouter(
    prefix="/teams",
    tags=["Team Management"]
)


# -----------------------------------------
# Create Team
# Admin and Team Manager
# -----------------------------------------

@router.post(
    "",
    response_model=TeamResponse,
    status_code=status.HTTP_201_CREATED
)
def create_new_team(
    team_data: TeamCreate,
    current_user: dict = Depends(require_admin_or_manager)
):
    return create_team(
        team_data,
        current_user
    )


# -----------------------------------------
# List Teams
# All authenticated roles
# -----------------------------------------

@router.get("")
def get_all_teams(
    is_active: Optional[bool] = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: dict = Depends(get_current_user)
):
    return list_teams(
        current_user=current_user,
        is_active=is_active,
        skip=skip,
        limit=limit
    )


# -----------------------------------------
# Get Team Details
# All authenticated roles
# -----------------------------------------

@router.get(
    "/{team_id}",
    response_model=TeamResponse
)
def get_team_details(
    team_id: str,
    current_user: dict = Depends(get_current_user)
):
    return get_team(
        team_id,
        current_user
    )


# -----------------------------------------
# Update Team
# Admin and Team Manager
# -----------------------------------------

@router.put(
    "/{team_id}",
    response_model=TeamResponse
)
def edit_team(
    team_id: str,
    team_data: TeamUpdate,
    current_user: dict = Depends(require_admin_or_manager)
):
    return update_team(
        team_id,
        team_data,
        current_user
    )


# -----------------------------------------
# Assign / Replace / Remove Team Leader
# Admin and Team Manager
# -----------------------------------------

@router.patch(
    "/{team_id}/leader",
    response_model=TeamResponse
)
def assign_team_leader(
    team_id: str,
    leader_data: TeamLeaderUpdate,
    current_user: dict = Depends(require_admin_or_manager)
):
    return update_team_leader(
        team_id,
        leader_data,
        current_user
    )


# -----------------------------------------
# Update Team Members
# Admin and Team Manager
# -----------------------------------------

@router.put(
    "/{team_id}/members",
    response_model=TeamResponse
)
def manage_team_members(
    team_id: str,
    members_data: TeamMembersUpdate,
    current_user: dict = Depends(require_admin_or_manager)
):
    return update_team_members(
        team_id,
        members_data,
        current_user
    )


# -----------------------------------------
# Activate / Deactivate Team
# Admin and Team Manager
# -----------------------------------------

@router.patch(
    "/{team_id}/status",
    response_model=TeamResponse
)
def change_team_status(
    team_id: str,
    status_data: TeamStatusUpdate,
    current_user: dict = Depends(require_admin_or_manager)
):
    return update_team_status(
        team_id,
        status_data,
        current_user
    )


# -----------------------------------------
# Add Member to Team
# Admin and Team Manager
# -----------------------------------------

@router.post(
    "/{team_id}/members/{member_id}",
    response_model=TeamResponse
)
def add_member_to_team(
    team_id: str,
    member_id: str,
    current_user: dict = Depends(require_admin_or_manager)
):
    return add_team_member(team_id, member_id, current_user)


# -----------------------------------------
# Remove Member from Team
# Admin and Team Manager
# -----------------------------------------

@router.delete(
    "/{team_id}/members/{member_id}",
    response_model=TeamResponse
)
def remove_member_from_team(
    team_id: str,
    member_id: str,
    current_user: dict = Depends(require_admin_or_manager)
):
    return remove_team_member(team_id, member_id, current_user)