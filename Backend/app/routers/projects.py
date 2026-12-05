from typing import Optional

from fastapi import APIRouter, Depends, Query, status

from app.core.dependencies import (
    get_current_user,
    require_admin_or_manager
)

from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectStatusUpdate,
    ProjectProgressUpdate,
    ProjectTeamsUpdate,
    ProjectResponse
)

from app.services.project_service import (
    create_project,
    list_projects,
    get_project,
    update_project,
    update_project_status,
    update_project_progress,
    update_project_teams,
    delete_project,
    get_project_skill_matching,
    get_project_skill_gaps
)

router = APIRouter(
    prefix="/projects",
    tags=["Project Management"]
)


# --------------------------------------------------
# CREATE PROJECT
# --------------------------------------------------

@router.post(
    "/",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED
)
def create_project_route(
    project_data: ProjectCreate,
    current_user: dict = Depends(require_admin_or_manager)
):
    return create_project(
        project_data=project_data,
        current_user=current_user
    )


# --------------------------------------------------
# LIST PROJECTS
# --------------------------------------------------

@router.get("/")
def list_projects_route(
    project_status: Optional[str] = Query(default=None, alias="status"),
    priority: Optional[str] = Query(default=None),
    team_id: Optional[str] = Query(default=None),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
    current_user: dict = Depends(get_current_user)
):
    return list_projects(
        current_user=current_user,
        project_status=project_status,
        priority=priority,
        team_id=team_id,
        skip=skip,
        limit=limit
    )


# --------------------------------------------------
# GET SINGLE PROJECT
# --------------------------------------------------

@router.get(
    "/{project_id}",
    response_model=ProjectResponse
)
def get_project_route(
    project_id: str,
    current_user: dict = Depends(get_current_user)
):
    return get_project(
        project_id=project_id,
        current_user=current_user
    )


# --------------------------------------------------
# PROJECT SKILL MATCHING & ANALYSIS
# --------------------------------------------------

@router.get(
    "/{project_id}/skill-matching",
    summary="Analyze Project Skill Matching"
)
def get_project_skill_matching_route(
    project_id: str,
    current_user: dict = Depends(get_current_user)
):
    return get_project_skill_matching(
        project_id=project_id,
        current_user=current_user
    )


# --------------------------------------------------
# UPDATE PROJECT DETAILS
# --------------------------------------------------

@router.put(
    "/{project_id}",
    response_model=ProjectResponse
)
def update_project_route(
    project_id: str,
    project_data: ProjectUpdate,
    current_user: dict = Depends(require_admin_or_manager)
):
    return update_project(
        project_id=project_id,
        project_data=project_data,
        current_user=current_user
    )


# --------------------------------------------------
# UPDATE PROJECT STATUS
# --------------------------------------------------

@router.patch(
    "/{project_id}/status",
    response_model=ProjectResponse
)
def update_project_status_route(
    project_id: str,
    status_data: ProjectStatusUpdate,
    current_user: dict = Depends(require_admin_or_manager)
):
    return update_project_status(
        project_id=project_id,
        status_data=status_data,
        current_user=current_user
    )


# --------------------------------------------------
# UPDATE PROJECT PROGRESS
# --------------------------------------------------

@router.patch(
    "/{project_id}/progress",
    response_model=ProjectResponse
)
def update_project_progress_route(
    project_id: str,
    progress_data: ProjectProgressUpdate,
    current_user: dict = Depends(require_admin_or_manager)
):
    return update_project_progress(
        project_id=project_id,
        progress_data=progress_data,
        current_user=current_user
    )


# --------------------------------------------------
# UPDATE PROJECT TEAMS
# --------------------------------------------------

@router.put(
    "/{project_id}/teams",
    response_model=ProjectResponse
)
def update_project_teams_route(
    project_id: str,
    teams_data: ProjectTeamsUpdate,
    current_user: dict = Depends(require_admin_or_manager)
):
    return update_project_teams(
        project_id=project_id,
        teams_data=teams_data,
        current_user=current_user
    )


# --------------------------------------------------
# DELETE PROJECT
# --------------------------------------------------

@router.delete(
    "/{project_id}"
)
def delete_project_route(
    project_id: str,
    current_user: dict = Depends(require_admin_or_manager)
):
    return delete_project(
        project_id=project_id,
        current_user=current_user
    )

    # --------------------------------------------------
# PROJECT SKILL GAP ANALYSIS
# --------------------------------------------------


@router.get(
    "/{project_id}/skill-gaps",
    summary="Analyze Project Skill Gaps"
)
def get_project_skill_gaps_route(
    project_id: str,
    current_user: dict = Depends(get_current_user)
):
    return get_project_skill_gaps(
        project_id=project_id,
        current_user=current_user
    )
