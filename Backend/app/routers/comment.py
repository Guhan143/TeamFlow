
from fastapi import APIRouter, Depends, status

from app.core.dependencies import get_current_user

from app.schemas.comment import (
    CommentCreate,
    CommentUpdate
)

from app.services.comment_service import (
    create_comment,
    get_project_comments,
    update_comment,
    delete_comment
)


router = APIRouter(
    prefix="/comments",
    tags=["Comments"]
)


# -----------------------------------------
# Create Comment
# -----------------------------------------

@router.post(
    "/",
    status_code=status.HTTP_201_CREATED
)
def add_comment(
    data: CommentCreate,
    current_user: dict = Depends(get_current_user)
):
    return create_comment(data, current_user)


# -----------------------------------------
# Get Project Comments
# -----------------------------------------

@router.get("/project/{project_id}")
def list_comments(
    project_id: str,
    current_user: dict = Depends(get_current_user)
):
    return get_project_comments(
        project_id,
        current_user
    )


# -----------------------------------------
# Update Comment
# -----------------------------------------

@router.put("/{comment_id}")
def edit_comment(
    comment_id: str,
    data: CommentUpdate,
    current_user: dict = Depends(get_current_user)
):
    return update_comment(
        comment_id,
        data.content,
        current_user
    )


# -----------------------------------------
# Delete Comment
# -----------------------------------------

@router.delete("/{comment_id}")
def remove_comment(
    comment_id: str,
    current_user: dict = Depends(get_current_user)
):
    return delete_comment(
        comment_id,
        current_user
    )
