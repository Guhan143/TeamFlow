
from typing import Optional

from fastapi import APIRouter, Depends, Query, status

from app.core.dependencies import require_admin

from app.schemas.department import (
    DepartmentCreate,
    DepartmentUpdate,
    DepartmentStatusUpdate,
    DepartmentResponse,
    DepartmentDetailsResponse,
    DepartmentListResponse,
)

from app.services.department_service import (
    create_department,
    list_departments,
    get_department,
    update_department,
    update_department_status,
)


# =========================================
# DEPARTMENT MANAGEMENT ROUTER
# =========================================

router = APIRouter(
    prefix="/departments",
    tags=["Department Management"],
)


# =========================================
# CREATE DEPARTMENT - ADMIN ONLY
# =========================================

@router.post(
    "",
    response_model=DepartmentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_department_endpoint(
    department_data: DepartmentCreate,
    current_user: dict = Depends(require_admin),
):

    return create_department(
        department_data,
        current_user,
    )


# =========================================
# LIST DEPARTMENTS - ADMIN ONLY
# =========================================

@router.get(
    "",
    response_model=DepartmentListResponse,
)
def get_departments_endpoint(
    is_active: Optional[bool] = Query(
        default=None,
    ),
    search: Optional[str] = Query(
        default=None,
        max_length=100,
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
    current_user: dict = Depends(require_admin),
):

    return list_departments(
        is_active=is_active,
        search=search,
        skip=skip,
        limit=limit,
    )


# =========================================
# GET DEPARTMENT DETAILS - ADMIN ONLY
# =========================================

@router.get(
    "/{department_id}",
    response_model=DepartmentDetailsResponse,
)
def get_department_endpoint(
    department_id: str,
    current_user: dict = Depends(require_admin),
):

    return get_department(
        department_id,
    )


# =========================================
# UPDATE DEPARTMENT - ADMIN ONLY
# =========================================

@router.put(
    "/{department_id}",
    response_model=DepartmentResponse,
)
def update_department_endpoint(
    department_id: str,
    department_data: DepartmentUpdate,
    current_user: dict = Depends(require_admin),
):

    return update_department(
        department_id,
        department_data,
        current_user,
    )


# =========================================
# ACTIVATE / DEACTIVATE DEPARTMENT
# ADMIN ONLY
# =========================================

@router.patch(
    "/{department_id}/status",
    response_model=DepartmentResponse,
)
def change_department_status(
    department_id: str,
    status_data: DepartmentStatusUpdate,
    current_user: dict = Depends(require_admin),
):

    return update_department_status(
        department_id,
        status_data,
        current_user,
    )
