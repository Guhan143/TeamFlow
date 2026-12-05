
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


# -----------------------------------------
# Designation Create Schema
# -----------------------------------------

class DesignationCreate(BaseModel):

    name: str = Field(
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
# Designation Update Schema
# -----------------------------------------

class DesignationUpdate(BaseModel):

    name: Optional[str] = Field(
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
# Designation Response Schema
# -----------------------------------------

class DesignationResponse(BaseModel):

    id: str

    name: str

    description: Optional[str] = None

    is_active: bool = True

    created_at: datetime

    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# -----------------------------------------
# Designation List Response Schema
# -----------------------------------------

class DesignationListResponse(BaseModel):

    items: list[DesignationResponse]

    total: int

    skip: int

    limit: int
