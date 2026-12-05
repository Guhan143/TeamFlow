
from fastapi import (
    APIRouter,
    Depends,
    Query,
    status
)

from app.core.dependencies import get_current_user

from app.schemas.allocation import (
    AllocationCreate,
    AllocationUpdate,
    AllocationResponse
)

from app.services.allocation_service import (
    create_allocation,
    list_allocations,
    get_allocation_by_id,
    update_allocation
)


# -----------------------------------------
# Router Configuration
# -----------------------------------------

router = APIRouter(
    prefix="/allocations",
    tags=["Resource Allocations"]
)


# -----------------------------------------
# Create Resource Allocation
# -----------------------------------------

@router.post(
    "",
    response_model=AllocationResponse,
    status_code=status.HTTP_201_CREATED
)
def create_resource_allocation(
    allocation_data: AllocationCreate,
    current_user: dict = Depends(get_current_user)
):

    return create_allocation(
        allocation_data,
        current_user
    )


# -----------------------------------------
# List Resource Allocations
# -----------------------------------------

@router.get("")
def get_resource_allocations(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: dict = Depends(get_current_user)
):

    return list_allocations(
        current_user=current_user,
        skip=skip,
        limit=limit
    )


# -----------------------------------------
# Get Resource Allocation by ID
# -----------------------------------------

@router.get(
    "/{allocation_id}",
    response_model=AllocationResponse
)
def get_resource_allocation(
    allocation_id: str,
    current_user: dict = Depends(get_current_user)
):

    return get_allocation_by_id(
        allocation_id,
        current_user
    )




@router.patch(
    "/{allocation_id}",
    response_model=AllocationResponse
)
def update_resource_allocation(
    allocation_id: str,
    payload: AllocationUpdate,
    current_user: dict = Depends(get_current_user)
):
    return update_allocation(
        allocation_id,
        payload,
        current_user
    )
