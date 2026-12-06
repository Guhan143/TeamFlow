
from datetime import datetime
from typing import Optional

from bson import ObjectId
from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)


# =====================================================
# COMMON VALIDATORS
# =====================================================

def validate_object_id(value: str) -> str:
    if not isinstance(value, str):
        raise ValueError("ID must be a string")

    value = value.strip()

    if not value:
        raise ValueError("ID cannot be empty")

    if not ObjectId.is_valid(value):
        raise ValueError("Invalid Object ID")

    return value


def normalize_description(
    value: Optional[str],
) -> Optional[str]:

    if value is None:
        return None

    value = value.strip()

    return value or None


# =====================================================
# CREATE TEAM
# =====================================================

class TeamCreate(BaseModel):

    name: str = Field(
        ...,
        min_length=2,
        max_length=100,
    )

    description: Optional[str] = Field(
        default=None,
        max_length=500,
    )

    manager_id: str

    team_leader_id: str

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:

        value = value.strip()

        if len(value) < 2:
            raise ValueError(
                "Team name must contain at least 2 characters"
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
    def validate_ids(cls, value: str) -> str:

        return validate_object_id(value)

    model_config = ConfigDict(
        extra="forbid",
    )


# =====================================================
# UPDATE TEAM DETAILS
# =====================================================

class TeamUpdate(BaseModel):

    name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100,
    )

    description: Optional[str] = Field(
        default=None,
        max_length=500,
    )

    @field_validator("name")
    @classmethod
    def validate_name(
        cls,
        value: Optional[str],
    ) -> Optional[str]:

        if value is None:
            raise ValueError(
                "Team name cannot be null"
            )

        value = value.strip()

        if len(value) < 2:
            raise ValueError(
                "Team name must contain at least 2 characters"
            )

        return value

    @field_validator("description")
    @classmethod
    def validate_description(
        cls,
        value: Optional[str],
    ) -> Optional[str]:

        return normalize_description(value)

    model_config = ConfigDict(
        extra="forbid",
    )


# =====================================================
# UPDATE TEAM LEADER
# =====================================================

class TeamLeaderUpdate(BaseModel):

    team_leader_id: str

    @field_validator("team_leader_id")
    @classmethod
    def validate_team_leader_id(
        cls,
        value: str,
    ) -> str:

        return validate_object_id(value)

    model_config = ConfigDict(
        extra="forbid",
    )


# =====================================================
# UPDATE TEAM MEMBERS
# =====================================================

class TeamMembersUpdate(BaseModel):

    # Empty list is allowed to remove all members.
    member_ids: list[str] = Field(
        default_factory=list,
    )

    @field_validator("member_ids")
    @classmethod
    def validate_member_ids(
        cls,
        values: list[str],
    ) -> list[str]:

        normalized_ids = [
            validate_object_id(member_id)
            for member_id in values
        ]

        if len(normalized_ids) != len(set(normalized_ids)):
            raise ValueError(
                "Duplicate member IDs are not allowed"
            )

        return normalized_ids

    model_config = ConfigDict(
        extra="forbid",
    )


# =====================================================
# UPDATE TEAM STATUS
# =====================================================

class TeamStatusUpdate(BaseModel):

    is_active: bool

    model_config = ConfigDict(
        extra="forbid",
    )


# =====================================================
# TEAM RESPONSE
# =====================================================

class TeamResponse(BaseModel):

    id: str

    name: str

    description: Optional[str] = None

    department_id: Optional[str] = None

    department_name: Optional[str] = None

    manager_id: str

    team_leader_id: Optional[str] = None

    member_ids: list[str] = Field(
        default_factory=list,
    )

    is_active: bool

    created_at: datetime

    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True,
    )
