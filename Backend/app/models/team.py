
from datetime import datetime, timezone
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class TeamModel(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")

    name: str = Field(min_length=2, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)

    # Department association
    department_id: str

    manager_id: str
    team_leader_id: str

    member_ids: list[str] = Field(default_factory=list)

    is_active: bool = True

    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    model_config = ConfigDict(populate_by_name=True)
