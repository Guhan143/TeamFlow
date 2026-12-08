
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
# Resource Request Status
# -----------------------------------------

ResourceRequestStatus = Literal[
    "pending",
    "approved",
    "rejected"
]


# -----------------------------------------
# Create Resource Request
# -----------------------------------------

class ResourceRequestCreate(BaseModel):

    project_id: str

    skill_ids: list[str] = Field(
        min_length=1,
        max_length=30
    )

    requested_members: int = Field(
        ge=1,
        le=50
    )

    reason: str = Field(
        min_length=10,
        max_length=1000
    )

    @field_validator("project_id")
    @classmethod
    def validate_project_id(cls, value: str) -> str:

        value = value.strip()

        if not ObjectId.is_valid(value):
            raise ValueError("Invalid project ID")

        return value

    @field_validator("skill_ids")
    @classmethod
    def validate_skill_ids(
        cls,
        values: list[str]
    ) -> list[str]:

        cleaned = []

        for skill_id in values:

            skill_id = skill_id.strip()

            if not ObjectId.is_valid(skill_id):
                raise ValueError("Invalid skill ID")

            if skill_id in cleaned:
                raise ValueError("Duplicate skill IDs are not allowed")

            cleaned.append(skill_id)

        return cleaned

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, value: str) -> str:

        value = value.strip()

        if len(value) < 10:
            raise ValueError(
                "Reason must contain at least 10 characters"
            )

        return value


# -----------------------------------------
# Manager Review
# -----------------------------------------

class ResourceRequestReview(BaseModel):

    status: Literal[
        "approved",
        "rejected"
    ]

    review_note: Optional[str] = Field(
        default=None,
        max_length=1000
    )

    @field_validator("review_note")
    @classmethod
    def validate_review_note(
        cls,
        value: Optional[str]
    ) -> Optional[str]:

        if value is not None:

            value = value.strip()

            if not value:
                return None

        return value


# -----------------------------------------
# Resource Request Response
# -----------------------------------------

class ResourceRequestResponse(BaseModel):

    id: str

    project_id: str

    requested_by: str

    manager_id: str

    skill_ids: list[str]

    requested_members: int

    reason: str

    status: ResourceRequestStatus

    reviewed_by: Optional[str] = None

    review_note: Optional[str] = None

    reviewed_at: Optional[datetime] = None

    created_at: datetime

    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )
