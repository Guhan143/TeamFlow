
from datetime import datetime

from bson import ObjectId

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator
)


# -----------------------------------------
# Team Create Schema
# -----------------------------------------

class TeamCreate(BaseModel):

    name: str = Field(
        ...,
        min_length=2,
        max_length=100,
        strip_whitespace=True
    )

    description: str | None = Field(
        default=None,
        max_length=500
    )

    manager_id: str

    # Exactly one Team Leader is required
    team_leader_id: str

    @field_validator("manager_id", "team_leader_id")
    @classmethod
    def validate_object_ids(cls, value: str) -> str:

        if not ObjectId.is_valid(value):
            raise ValueError("Invalid Object ID")

        return value

    model_config = ConfigDict(extra="forbid")


# -----------------------------------------
# Team Update Schema
# -----------------------------------------

class TeamUpdate(BaseModel):

    name: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    description: str | None = Field(
        default=None,
        max_length=500
    )

    model_config = ConfigDict(extra="forbid")


# -----------------------------------------
# Team Leader Assignment Schema
# -----------------------------------------

class TeamLeaderUpdate(BaseModel):

    # A valid replacement Team Leader is required
    team_leader_id: str

    @field_validator("team_leader_id")
    @classmethod
    def validate_team_leader_id(cls, value: str) -> str:

        if not ObjectId.is_valid(value):
            raise ValueError("Invalid Team Leader ID")

        return value

    model_config = ConfigDict(extra="forbid")


# -----------------------------------------
# Team Members Update Schema
# -----------------------------------------

class TeamMembersUpdate(BaseModel):

    member_ids: list[str] = Field(
        ...,
        min_length=1
    )

    @field_validator("member_ids")
    @classmethod
    def validate_member_ids(cls, values: list[str]) -> list[str]:

        for member_id in values:

            if not ObjectId.is_valid(member_id):
                raise ValueError(
                    f"Invalid member ID: {member_id}"
                )

        if len(values) != len(set(values)):
            raise ValueError(
                "Duplicate member IDs are not allowed"
            )

        return values

    model_config = ConfigDict(extra="forbid")


# -----------------------------------------
# Team Status Update Schema
# -----------------------------------------

class TeamStatusUpdate(BaseModel):

    is_active: bool

    model_config = ConfigDict(extra="forbid")


# -----------------------------------------
# Team Response Schema
# -----------------------------------------

class TeamResponse(BaseModel):

    id: str

    name: str

    description: str | None = None

    manager_id: str

    team_leader_id: str

    member_ids: list[str] = Field(
        default_factory=list
    )

    is_active: bool

    created_at: datetime

    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
