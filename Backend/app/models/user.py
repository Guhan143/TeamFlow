
from datetime import datetime, timezone
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


# -----------------------------------------
# User Roles
# -----------------------------------------

class UserRole(str, Enum):

    ADMIN = "admin"

    TEAM_MANAGER = "team_manager"

    TEAM_LEADER = "team_leader"

    MEMBER = "member"


# -----------------------------------------
# User Model
# -----------------------------------------

class UserModel(BaseModel):

    id: Optional[str] = Field(
        default=None,
        alias="_id"
    )

    name: str = Field(
        min_length=2,
        max_length=100
    )

    email: str

    hashed_password: str

    # System permission role
    role: UserRole = UserRole.MEMBER

    # Professional designation
    designation_id: Optional[str] = None

    # Professional skills
    skills: list[str] = Field(
        default_factory=list
    )

    is_active: bool = True

    created_by: Optional[str] = None

    phone: Optional[str] = None

    avatar_url: Optional[str] = None

    last_login: Optional[datetime] = None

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
