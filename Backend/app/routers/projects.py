
from typing import Optional

from fastapi import APIRouter, Depends, Query, status

from app.core.dependencies import (
    get_current_user,
    require_admin,
    require_admin_or_manager,
)

from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectStatusUpdate,
    ProjectProgressUpdate,
    ProjectTeamsUpdate,
    ProjectWorkUpdate,
    ProjectCompletionSubmit,
    ProjectReviewDecision,
    ProjectResponse,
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
    get_project_skill_gaps,
    update_project_work,
    submit_project_completion,
    review_project_completion_by_team_leader,
    review_project_completion_by_manager,
)


router = APIRouter(
    prefix="/projects",
    tags=["Project Management"],
)


# ==================================================
# CREATE PROJECT - ADMIN ONLY
# ==================================================

@router.post(
    "/",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_project_route(
    project_data: ProjectCreate,
    current_user: dict = Depends(require_admin),
):
    return create_project(
        project_data=project_data,
        current_user=current_user,
    )


# ==================================================
# LIST PROJECTS
# Admin: All projects
# Manager: Assigned projects
# Team Leader / Member: Team-based projects
# ==================================================

@router.get("/")
def list_projects_route(
    project_status: Optional[str] = Query(
        default=None,
        alias="status",
    ),
    priority: Optional[str] = Query(default=None),
    team_id: Optional[str] = Query(default=None),
    assignment_status: Optional[str] = Query(
        default=None,
        pattern="^(pending|assigned)$",
        description="Filter projects by team assignment status",
    ),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
):
    return list_projects(
        current_user=current_user,
        project_status=project_status,
        priority=priority,
        team_id=team_id,
        assignment_status=assignment_status,
        skip=skip,
        limit=limit,
    )


# ==================================================
# GET SINGLE PROJECT
# ==================================================

@router.get(
    "/{project_id}",
    response_model=ProjectResponse,
)
def get_project_route(
    project_id: str,
    current_user: dict = Depends(get_current_user),
):
    return get_project(
        project_id=project_id,
        current_user=current_user,
    )


# ==================================================
# PROJECT SKILL MATCHING
# ==================================================

@router.get(
    "/{project_id}/skill-matching",
    summary="Analyze Project Skill Matching",
)
def get_project_skill_matching_route(
    project_id: str,
    current_user: dict = Depends(get_current_user),
):
    return get_project_skill_matching(
        project_id=project_id,
        current_user=current_user,
    )


# ==================================================
# PROJECT SKILL GAP ANALYSIS
# ==================================================

@router.get(
    "/{project_id}/skill-gaps",
    summary="Analyze Project Skill Gaps",
)
def get_project_skill_gaps_route(
    project_id: str,
    current_user: dict = Depends(get_current_user),
):
    return get_project_skill_gaps(
        project_id=project_id,
        current_user=current_user,
    )


# ==================================================
# UPDATE PROJECT DETAILS - ADMIN ONLY
# ==================================================

@router.put(
    "/{project_id}",
    response_model=ProjectResponse,
)
def update_project_route(
    project_id: str,
    project_data: ProjectUpdate,
    current_user: dict = Depends(require_admin),
):
    return update_project(
        project_id=project_id,
        project_data=project_data,
        current_user=current_user,
    )


# ==================================================
# UPDATE PROJECT STATUS
# ADMIN + ASSIGNED TEAM MANAGER
# ==================================================

@router.patch(
    "/{project_id}/status",
    response_model=ProjectResponse,
)
def update_project_status_route(
    project_id: str,
    status_data: ProjectStatusUpdate,
    current_user: dict = Depends(require_admin_or_manager),
):
    return update_project_status(
        project_id=project_id,
        status_data=status_data,
        current_user=current_user,
    )


# ==================================================
# UPDATE PROJECT PROGRESS
# ADMIN + ASSIGNED TEAM MANAGER
# ==================================================

@router.patch(
    "/{project_id}/progress",
    response_model=ProjectResponse,
)
def update_project_progress_route(
    project_id: str,
    progress_data: ProjectProgressUpdate,
    current_user: dict = Depends(require_admin_or_manager),
):
    return update_project_progress(
        project_id=project_id,
        progress_data=progress_data,
        current_user=current_user,
    )


# ==================================================
# UPDATE PROJECT TEAMS
# ADMIN + ASSIGNED TEAM MANAGER
# ==================================================

@router.put(
    "/{project_id}/teams",
    response_model=ProjectResponse,
    summary="Assign Teams to Project",
)
def update_project_teams_route(
    project_id: str,
    teams_data: ProjectTeamsUpdate,
    current_user: dict = Depends(require_admin_or_manager),
):
    return update_project_teams(
        project_id=project_id,
        teams_data=teams_data,
        current_user=current_user,
    )


# ==================================================
# MEMBER WORK UPDATE
# Member updates progress and work description
# ==================================================

@router.patch(
    "/{project_id}/work",
)
def update_project_work_route(
    project_id: str,
    work_data: ProjectWorkUpdate,
    current_user: dict = Depends(get_current_user),
):
    return update_project_work(
        project_id=project_id,
        work_data=work_data,
        current_user=current_user,
    )


# ==================================================
# MEMBER COMPLETION SUBMISSION
# Member submits completed work for review
# ==================================================

@router.post(
    "/{project_id}/completion/submit",
    response_model=ProjectResponse,
    summary="Submit Project Completion",
)
def submit_project_completion_route(
    project_id: str,
    completion_data: ProjectCompletionSubmit,
    current_user: dict = Depends(get_current_user),
):
    return submit_project_completion(
        project_id=project_id,
        submission_data=completion_data,
        current_user=current_user,
    )


# ==================================================
# TEAM LEADER COMPLETION REVIEW
# Every assigned Team Leader must approve
# ==================================================

@router.post(
    "/{project_id}/completion/team-leader-review",
    response_model=ProjectResponse,
    summary="Team Leader Completion Review",
)
def review_project_as_team_leader_route(
    project_id: str,
    decision_data: ProjectReviewDecision,
    current_user: dict = Depends(get_current_user),
):
    return review_project_completion_by_team_leader(
        project_id=project_id,
        review_data=decision_data,
        current_user=current_user,
    )


# ==================================================
# TEAM MANAGER FINAL COMPLETION REVIEW
# Available after all Team Leaders approve
# ==================================================

@router.post(
    "/{project_id}/completion/manager-review",
    response_model=ProjectResponse,
    summary="Team Manager Final Completion Review",
)
def review_project_as_manager_route(
    project_id: str,
    decision_data: ProjectReviewDecision,
    current_user: dict = Depends(get_current_user),
):
    return review_project_completion_by_manager(
        project_id=project_id,
        review_data=decision_data,
        current_user=current_user,
    )


# ==================================================
# DELETE PROJECT - ADMIN ONLY
# ==================================================

@router.delete("/{project_id}")
def delete_project_route(
    project_id: str,
    current_user: dict = Depends(require_admin),
):
    return delete_project(
        project_id=project_id,
        current_user=current_user,
    )
