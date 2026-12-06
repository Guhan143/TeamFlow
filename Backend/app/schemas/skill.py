
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class SkillCreate(BaseModel):
    name: str = Field(
        ...,
        min_length=2,
        max_length=100,
        strip_whitespace=True,
    )

    category: str = Field(
        ...,
        min_length=2,
        max_length=100,
        strip_whitespace=True,
    )

    description: Optional[str] = Field(
        default=None,
        max_length=500,
    )

    model_config = ConfigDict(extra="forbid")


class SkillUpdate(BaseModel):
    name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100,
        strip_whitespace=True,
    )

    category: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100,
        strip_whitespace=True,
    )

    description: Optional[str] = Field(
        default=None,
        max_length=500,
    )

    is_active: Optional[bool] = None

    model_config = ConfigDict(extra="forbid")


class SkillResponse(BaseModel):
    id: str
    name: str
    category: str
    description: Optional[str] = None
    is_active: bool = True
    member_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SkillListResponse(BaseModel):
    items: list[SkillResponse]
    total: int
    skip: int
    limit: int


class SkillMemberResponse(BaseModel):
    id: str
    name: str
    email: Optional[str] = None
    role: Optional[str] = None
    designation_id: Optional[str] = None
    is_active: bool = True


class SkillMemberListResponse(BaseModel):
    items: list[SkillMemberResponse]
    total: int
    skip: int
    limit: int
