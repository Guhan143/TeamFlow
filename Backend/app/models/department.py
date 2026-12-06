
from datetime import datetime, timezone
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class DepartmentModel(BaseModel):

    id: Optional[str] = Field(
        default=None,
        alias="_id"
    )

    name: str = Field(
        min_length=2,
        max_length=100
    )

    name_key: str

    description: Optional[str] = Field(
        default=None,
        max_length=500
    )

    # One manager and one team leader per department.
    manager_id: Optional[str] = None

    team_leader_id: Optional[str] = None

    is_active: bool = True

    created_by: Optional[str] = None

    updated_by: Optional[str] = None

    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    model_config = ConfigDict(
        populate_by_name=True,
        use_enum_values=True
    )
