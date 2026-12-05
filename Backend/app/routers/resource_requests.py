
from fastapi import APIRouter, Depends, Query, status

from app.core.dependencies import get_current_user

from app.schemas.resource_request import (
    ResourceRequestCreate,
    ResourceRequestReview,
    ResourceRequestResponse
)

from app.services.resource_request_service import (
    create_resource_request,
    list_resource_requests,
    review_resource_request
)


router = APIRouter(
    prefix="/resource-requests",
    tags=["Resource Request Management"]
)


# -----------------------------------------
# Create Resource Request
# Team Leader Only
# -----------------------------------------

@router.post(
    "",
    response_model=ResourceRequestResponse,
    status_code=status.HTTP_201_CREATED
)
def create_new_resource_request(
    request_data: ResourceRequestCreate,
    current_user: dict = Depends(get_current_user)
):
    return create_resource_request(
        request_data,
        current_user
    )


# -----------------------------------------
# List Resource Requests
# Admin, Team Manager, Team Leader
# -----------------------------------------

@router.get("")
def get_all_resource_requests(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: dict = Depends(get_current_user)
):
    return list_resource_requests(
        current_user=current_user,
        skip=skip,
        limit=limit
    )


# -----------------------------------------
# Review Resource Request
# Admin and Assigned Team Manager
# -----------------------------------------

@router.patch(
    "/{request_id}/review",
    response_model=ResourceRequestResponse
)
def review_request(
    request_id: str,
    review_data: ResourceRequestReview,
    current_user: dict = Depends(get_current_user)
):
    return review_resource_request(
        request_id,
        review_data,
        current_user
    )
