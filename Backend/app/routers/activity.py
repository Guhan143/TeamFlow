
from fastapi import APIRouter, Depends, Query

from app.core.dependencies import get_current_user
from app.services.activity_service import (
    get_project_activities,
    get_task_activities
)

router = APIRouter(
    prefix="/activities",
    tags=["Activities"]
)


@router.get("/project/{project_id}")
def list_project_activities(
    project_id: str,
    limit: int = Query(default=50, ge=1, le=100),
    current_user=Depends(get_current_user)
):
    return get_project_activities(
        project_id,
        current_user,
        limit
    )


@router.get("/task/{task_id}")
def list_task_activities(
    task_id: str,
    current_user=Depends(get_current_user)
):
    return get_task_activities(
        task_id,
        current_user
    )
