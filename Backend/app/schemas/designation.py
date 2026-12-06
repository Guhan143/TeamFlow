
from datetime import datetime
from typing import Optional

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)


class DesignationSkillResponse(BaseModel):
    id: str
    name: str
    category: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class DesignationCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    department_id: str = Field(..., min_length=1)

    description: Optional[str] = Field(
        default=None,
        max_length=500,
    )

    skill_ids: list[str] = Field(
        default_factory=list,
        max_length=50,
    )

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()

        if len(value) < 2:
            raise ValueError(
                "Designation name must contain at least 2 characters"
            )

        return value

    @field_validator("department_id")
    @classmethod
    def validate_department_id(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Department is required")

        return value

    @field_validator("skill_ids")
    @classmethod
    def validate_skill_ids(cls, value: list[str]) -> list[str]:
        cleaned = [item.strip() for item in value]

        if any(not item for item in cleaned):
            raise ValueError("Skill IDs cannot be blank")

        if len(cleaned) != len(set(cleaned)):
            raise ValueError("Duplicate skills are not allowed")

        return cleaned

    @field_validator("description")
    @classmethod
    def clean_description(cls, value):
        return value.strip() or None if value is not None else None

    model_config = ConfigDict(extra="forbid")


class DesignationUpdate(BaseModel):
    name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100,
    )

    department_id: Optional[str] = None

    description: Optional[str] = Field(
        default=None,
        max_length=500,
    )

    skill_ids: Optional[list[str]] = Field(
        default=None,
        max_length=50,
    )

    is_active: Optional[bool] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):
        if value is not None:
            value = value.strip()

            if len(value) < 2:
                raise ValueError(
                    "Designation name must contain at least 2 characters"
                )

        return value

    @field_validator("department_id")
    @classmethod
    def validate_department_id(cls, value):
        if value is not None:
            value = value.strip()

            if not value:
                raise ValueError("Department ID cannot be blank")

        return value

    @field_validator("skill_ids")
    @classmethod
    def validate_skill_ids(cls, value):
        if value is not None:
            cleaned = [item.strip() for item in value]

            if any(not item for item in cleaned):
                raise ValueError("Skill IDs cannot be blank")

            if len(cleaned) != len(set(cleaned)):
                raise ValueError("Duplicate skills are not allowed")

            return cleaned

        return value

    @field_validator("description")
    @classmethod
    def clean_description(cls, value):
        return value.strip() or None if value is not None else None

    model_config = ConfigDict(extra="forbid")


class DesignationResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None

    department_id: str
    department_name: Optional[str] = None

    skill_ids: list[str] = Field(default_factory=list)
    skill_details: list[DesignationSkillResponse] = Field(
        default_factory=list
    )

    is_active: bool = True

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DesignationListResponse(BaseModel):
    items: list[DesignationResponse]
    total: int
    skip: int
    limit: int
