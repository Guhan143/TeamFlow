
from typing import Optional

from fastapi import (
    APIRouter,
    Depends,
    Query,
    status
)

from app.core.dependencies import (
    get_current_user,
    require_admin
)

from app.schemas.designation import (
    DesignationCreate,
    DesignationUpdate,
    DesignationResponse,
    DesignationListResponse
)

from app.services.designation_service import (
    create_designation,
    list_designations,
    get_designation,
    update_designation
)


router = APIRouter(
    prefix="/designations",
    tags=["Designation Management"]
)


# --------------------------------------------------
# CREATE DESIGNATION - ADMIN ONLY
# --------------------------------------------------

@router.post(
    "/",
    response_model=DesignationResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)]
)
def create_designation_route(
    designation_data: DesignationCreate
):
    return create_designation(designation_data)


# --------------------------------------------------
# LIST DESIGNATIONS
# --------------------------------------------------

@router.get(
    "/",
    response_model=DesignationListResponse
)
def list_designations_route(
    department_id: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    search: Optional[str] = Query(default=None, min_length=1),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: dict = Depends(get_current_user)
):

    # Non-admin users can only view active designations.
    if current_user.get("role") != "admin":
        is_active = True

    return list_designations(
        department_id=department_id,
        is_active=is_active,
        search=search,
        skip=skip,
        limit=limit
    )


# --------------------------------------------------
# GET DESIGNATION DETAILS
# --------------------------------------------------

@router.get(
    "/{designation_id}",
    response_model=DesignationResponse
)
def get_designation_route(
    designation_id: str,
    current_user: dict = Depends(get_current_user)
):

    designation = get_designation(designation_id)

    # Non-admin users cannot view inactive designations.
    if (
        current_user.get("role") != "admin"
        and not designation.get("is_active", False)
    ):
        from fastapi import HTTPException

        raise HTTPException(
            status_code=404,
            detail="Designation not found"
        )

    return designation


# --------------------------------------------------
# UPDATE DESIGNATION - ADMIN ONLY
# --------------------------------------------------

@router.put(
    "/{designation_id}",
    response_model=DesignationResponse,
    dependencies=[Depends(require_admin)]
)
def update_designation_route(
    designation_id: str,
    designation_data: DesignationUpdate
):
    return update_designation(
        designation_id,
        designation_data
    )
