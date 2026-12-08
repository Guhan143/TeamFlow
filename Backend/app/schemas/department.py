
from datetime import datetime
from typing import Optional

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)


# =========================================
# COMMON VALIDATORS
# =========================================

def normalize_description(
    value: Optional[str],
) -> Optional[str]:

    if value is None:
        return None

    value = value.strip()

    return value or None


def normalize_assignment_id(
    value: Optional[str],
) -> Optional[str]:

    if value is None:
        return None

    value = value.strip()

    if not value:
        raise ValueError("Assigned user ID cannot be empty")

    return value


# =========================================
# DEPARTMENT CREATE
# =========================================

class DepartmentCreate(BaseModel):

    name: str = Field(
        min_length=2,
        max_length=100,
        strip_whitespace=True,
    )

    description: Optional[str] = Field(
        default=None,
        max_length=500,
    )

    manager_id: Optional[str] = None

    team_leader_id: Optional[str] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:

        if len(value) < 2:
            raise ValueError(
                "Department name must contain at least 2 characters"
            )

        return value

    @field_validator("description")
    @classmethod
    def validate_description(
        cls,
        value: Optional[str],
    ) -> Optional[str]:

        return normalize_description(value)

    @field_validator("manager_id", "team_leader_id")
    @classmethod
    def validate_assignment_id(
        cls,
        value: Optional[str],
    ) -> Optional[str]:

        return normalize_assignment_id(value)

    model_config = ConfigDict(
        extra="forbid",
    )


# =========================================
# DEPARTMENT UPDATE
# =========================================

class DepartmentUpdate(BaseModel):

    name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100,
        strip_whitespace=True,
    )

    description: Optional[str] = Field(
        default=None,
        max_length=500,
    )

    manager_id: Optional[str] = None

    team_leader_id: Optional[str] = None

    @field_validator("name")
    @classmethod
    def validate_name(
        cls,
        value: Optional[str],
    ) -> Optional[str]:

        if value is None:
            raise ValueError("Department name cannot be null")

        if len(value) < 2:
            raise ValueError(
                "Department name must contain at least 2 characters"
            )

        return value

    @field_validator("description")
    @classmethod
    def validate_description(
        cls,
        value: Optional[str],
    ) -> Optional[str]:

        return normalize_description(value)

    @field_validator("manager_id", "team_leader_id")
    @classmethod
    def validate_assignment_id(
        cls,
        value: Optional[str],
    ) -> Optional[str]:

        return normalize_assignment_id(value)

    model_config = ConfigDict(
        extra="forbid",
    )


# =========================================
# DEPARTMENT STATUS UPDATE
# =========================================

class DepartmentStatusUpdate(BaseModel):

    is_active: bool

    model_config = ConfigDict(
        extra="forbid",
    )


# =========================================
# DEPARTMENT RESPONSE
# =========================================

class DepartmentResponse(BaseModel):

    id: str

    name: str

    description: Optional[str] = None

    manager_id: Optional[str] = None

    team_leader_id: Optional[str] = None

    is_active: bool

    created_by: Optional[str] = None

    updated_by: Optional[str] = None

    created_at: datetime

    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True,
        populate_by_name=True,
    )


# =========================================
# DEPARTMENT DETAILS RESPONSE
# =========================================

class DepartmentDetailsResponse(DepartmentResponse):

    total_teams: int = 0

    active_teams: int = 0

    total_members: int = 0

    active_members: int = 0


# =========================================
# DEPARTMENT LIST RESPONSE
# =========================================

class DepartmentListResponse(BaseModel):

    items: list[DepartmentResponse]

    total: int

    skip: int

    limit: int

    model_config = ConfigDict(
        from_attributes=True,
    )
