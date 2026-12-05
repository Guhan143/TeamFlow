
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


# -----------------------------------------
# Skill Create Schema
# -----------------------------------------

class SkillCreate(BaseModel):

    name: str = Field(
        ...,
        min_length=2,
        max_length=100,
        strip_whitespace=True
    )

    category: str = Field(
        ...,
        min_length=2,
        max_length=100,
        strip_whitespace=True
    )

    description: Optional[str] = Field(
        default=None,
        max_length=500
    )

    model_config = ConfigDict(extra="forbid")


# -----------------------------------------
# Skill Update Schema
# -----------------------------------------

class SkillUpdate(BaseModel):

    name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    category: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    description: Optional[str] = Field(
        default=None,
        max_length=500
    )

    is_active: Optional[bool] = None

    model_config = ConfigDict(extra="forbid")


# -----------------------------------------
# Skill Response Schema
# -----------------------------------------

class SkillResponse(BaseModel):

    id: str

    name: str

    category: str

    description: Optional[str] = None

    is_active: bool = True

    created_at: datetime

    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# -----------------------------------------
# Skill List Response Schema
# -----------------------------------------

class SkillListResponse(BaseModel):

    items: list[SkillResponse]

    total: int

    skip: int

    limit: int
