
from datetime import datetime
from typing import Optional, Literal

from bson import ObjectId

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator
)


# -----------------------------------------
# Allocation Status
# -----------------------------------------

AllocationStatus = Literal[
    "active",
    "released"
]


# -----------------------------------------
# Create Resource Allocation
# -----------------------------------------

class AllocationCreate(BaseModel):

    resource_request_id: str

    project_id: str

    team_id: str

    member_ids: list[str] = Field(
        min_length=1,
        max_length=50
    )

    notes: Optional[str] = Field(
        default=None,
        max_length=1000
    )

    @field_validator(
        "resource_request_id",
        "project_id",
        "team_id"
    )
    @classmethod
    def validate_ids(cls, value: str) -> str:

        value = value.strip()

        if not ObjectId.is_valid(value):
            raise ValueError("Invalid ID format")

        return value

    @field_validator("member_ids")
    @classmethod
    def validate_member_ids(
        cls,
        values: list[str]
    ) -> list[str]:

        cleaned = []

        for member_id in values:

            member_id = member_id.strip()

            if not ObjectId.is_valid(member_id):
                raise ValueError("Invalid member ID")

            if member_id in cleaned:
                raise ValueError(
                    "Duplicate member IDs are not allowed"
                )

            cleaned.append(member_id)

        return cleaned

    @field_validator("notes")
    @classmethod
    def validate_notes(
        cls,
        value: Optional[str]
    ) -> Optional[str]:

        if value is not None:

            value = value.strip()

            if not value:
                return None

        return value


# -----------------------------------------
# Update Allocation
# -----------------------------------------

class AllocationUpdate(BaseModel):

    status: Optional[AllocationStatus] = None

    notes: Optional[str] = Field(
        default=None,
        max_length=1000
    )

    @field_validator("notes")
    @classmethod
    def validate_notes(
        cls,
        value: Optional[str]
    ) -> Optional[str]:

        if value is not None:

            value = value.strip()

            if not value:
                return None

        return value


# -----------------------------------------
# Allocation Response
# -----------------------------------------

class AllocationResponse(BaseModel):

    id: str

    # Optional for legacy allocation records.
    allocation_number: Optional[str] = None

    resource_request_id: str

    project_id: str

    team_id: str

    member_ids: list[str]

    allocated_by: str

    status: AllocationStatus

    notes: Optional[str] = None

    created_at: datetime

    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )
