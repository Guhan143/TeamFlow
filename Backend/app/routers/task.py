
from fastapi import APIRouter, Depends, Query, status

from app.core.dependencies import get_current_user

from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskAssignmentUpdate,
    TaskProgressUpdate,
    TaskSubmission,
    TaskReview,
    TaskAdminReview,
    TaskResponse,
    TaskCommentCreate,
    TaskCommentResponse,
)

from app.services.task_service import (
    create_task,
    list_tasks,
    get_task_by_id,
    update_task,
    assign_task_members,
    update_task_progress,
    submit_task,
    review_task,
    admin_review_task,
    delete_task,
    create_task_comment,
    list_task_comments,
)


router = APIRouter(
    prefix="/tasks",
    tags=["Task Management"],
)


# =========================================
# CREATE TASK
# Admin, Team Manager, Team Leader
# =========================================

@router.post(
    "",
    response_model=TaskResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_new_task(
    payload: TaskCreate,
    current_user: dict = Depends(get_current_user),
):
    return create_task(
        payload,
        current_user,
    )


# =========================================
# LIST TASKS
# =========================================

@router.get("")
def get_tasks(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    project_id: str | None = None,
    team_id: str | None = None,
    task_status: str | None = Query(
        default=None,
        alias="status",
    ),
    current_user: dict = Depends(get_current_user),
):
    return list_tasks(
        current_user=current_user,
        skip=skip,
        limit=limit,
        project_id=project_id,
        team_id=team_id,
        task_status=task_status,
    )


# =========================================
# GET TASK BY ID
# =========================================

@router.get(
    "/{task_id}",
    response_model=TaskResponse,
)
def get_task(
    task_id: str,
    current_user: dict = Depends(get_current_user),
):
    return get_task_by_id(
        task_id,
        current_user,
    )


# =========================================
# UPDATE TASK DETAILS
# =========================================

@router.put(
    "/{task_id}",
    response_model=TaskResponse,
)
def update_task_details(
    task_id: str,
    payload: TaskUpdate,
    current_user: dict = Depends(get_current_user),
):
    return update_task(
        task_id,
        payload,
        current_user,
    )


# =========================================
# ASSIGN MEMBERS
# =========================================

@router.patch(
    "/{task_id}/assign",
    response_model=TaskResponse,
)
def assign_members_to_task(
    task_id: str,
    payload: TaskAssignmentUpdate,
    current_user: dict = Depends(get_current_user),
):
    return assign_task_members(
        task_id,
        payload,
        current_user,
    )


# =========================================
# UPDATE TASK PROGRESS
# =========================================

@router.patch(
    "/{task_id}/progress",
    response_model=TaskResponse,
)
def update_progress(
    task_id: str,
    payload: TaskProgressUpdate,
    current_user: dict = Depends(get_current_user),
):
    return update_task_progress(
        task_id,
        payload,
        current_user,
    )


# =========================================
# SUBMIT TASK
# Member / Team Leader
# =========================================

@router.post(
    "/{task_id}/submit",
    response_model=TaskResponse,
)
def submit_task_for_review(
    task_id: str,
    payload: TaskSubmission,
    current_user: dict = Depends(get_current_user),
):
    return submit_task(
        task_id,
        payload,
        current_user,
    )


# =========================================
# REVIEW TASK
# Assigned Team Leader / Team Manager
# =========================================

@router.patch(
    "/{task_id}/review",
    response_model=TaskResponse,
)
def review_task_submission(
    task_id: str,
    payload: TaskReview,
    current_user: dict = Depends(get_current_user),
):
    return review_task(
        task_id,
        payload,
        current_user,
    )


# =========================================
# ADMIN REVIEW OVERRIDE
# Admin only
# =========================================

@router.patch(
    "/{task_id}/admin-review",
    response_model=TaskResponse,
)
def admin_override_task_review(
    task_id: str,
    payload: TaskAdminReview,
    current_user: dict = Depends(get_current_user),
):
    return admin_review_task(
        task_id=task_id,
        payload=payload,
        current_user=current_user,
    )


# =========================================
# ADD TASK COMMENT
# =========================================

@router.post(
    "/{task_id}/comments",
    response_model=TaskCommentResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_task_comment(
    task_id: str,
    payload: TaskCommentCreate,
    current_user: dict = Depends(get_current_user),
):
    return create_task_comment(
        task_id,
        payload,
        current_user,
    )


# =========================================
# LIST TASK COMMENTS
# =========================================

@router.get(
    "/{task_id}/comments",
    response_model=list[TaskCommentResponse],
)
def get_task_comments(
    task_id: str,
    current_user: dict = Depends(get_current_user),
):
    return list_task_comments(
        task_id,
        current_user,
    )


# =========================================
# DELETE TASK
# =========================================

@router.delete("/{task_id}")
def remove_task(
    task_id: str,
    current_user: dict = Depends(get_current_user),
):
    return delete_task(
        task_id,
        current_user,
    )
