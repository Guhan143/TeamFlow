
from datetime import datetime, timezone
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class TeamModel(BaseModel):

    id: Optional[str] = Field(
        default=None,
        alias="_id"
    )

    name: str = Field(
        min_length=2,
        max_length=100
    )

    description: Optional[str] = Field(
        default=None,
        max_length=500
    )

    manager_id: str

    # Exactly one Team Leader per team
    team_leader_id: str

    # Members excluding the Team Leader
    member_ids: list[str] = Field(
        default_factory=list
    )

    is_active: bool = True

    created_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )

    model_config = ConfigDict(
        populate_by_name=True
    )
