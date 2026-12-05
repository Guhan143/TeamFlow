
from datetime import datetime
from typing import Optional, Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    AwareDatetime,
    field_validator,
    model_validator
)


# -----------------------------------------
# Project Types
# -----------------------------------------

ProjectPriority = Literal[
    "low",
    "medium",
    "high",
    "critical"
]

ProjectStatus = Literal[
    "planning",
    "in_progress",
    "on_hold",
    "completed",
    "cancelled"
]


# -----------------------------------------
# Project Create Schema
# -----------------------------------------

class ProjectCreate(BaseModel):

    name: str = Field(
        min_length=3,
        max_length=150
    )

    description: Optional[str] = Field(
        default=None,
        max_length=2000
    )

    manager_id: Optional[str] = None

    team_ids: list[str] = Field(
        min_length=1,
        max_length=50
    )

    required_skills: list[str] = Field(
        default_factory=list,
        max_length=50
    )

    start_date: AwareDatetime

    deadline: AwareDatetime

    priority: ProjectPriority = "medium"

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:

        value = value.strip()

        if len(value) < 3:
            raise ValueError(
                "Project name must contain at least 3 characters"
            )

        return value

    @field_validator("description")
    @classmethod
    def validate_description(
        cls,
        value: Optional[str]
    ) -> Optional[str]:

        if value is not None:
            value = value.strip()

            if not value:
                return None

        return value

    @field_validator("manager_id")
    @classmethod
    def validate_manager_id(
        cls,
        value: Optional[str]
    ) -> Optional[str]:

        if value is not None:
            value = value.strip()

            if not value:
                raise ValueError(
                    "Manager ID cannot be empty"
                )

        return value

    @field_validator("team_ids")
    @classmethod
    def validate_team_ids(
        cls,
        value: list[str]
    ) -> list[str]:

        cleaned_ids = []

        for team_id in value:

            team_id = team_id.strip()

            if not team_id:
                raise ValueError(
                    "Team ID cannot be empty"
                )

            if team_id in cleaned_ids:
                raise ValueError(
                    "Duplicate team IDs are not allowed"
                )

            cleaned_ids.append(team_id)

        return cleaned_ids

    @field_validator("required_skills")
    @classmethod
    def validate_required_skills(
        cls,
        value: list[str]
    ) -> list[str]:

        cleaned_ids = []

        for skill_id in value:

            skill_id = skill_id.strip()

            if not skill_id:
                raise ValueError(
                    "Skill ID cannot be empty"
                )

            if skill_id in cleaned_ids:
                raise ValueError(
                    "Duplicate skill IDs are not allowed"
                )

            cleaned_ids.append(skill_id)

        return cleaned_ids

    @model_validator(mode="after")
    def validate_project_dates(self):

        if self.deadline <= self.start_date:
            raise ValueError(
                "Project deadline must be after the start date"
            )

        return self


# -----------------------------------------
# Project Update Schema
# -----------------------------------------

class ProjectUpdate(BaseModel):

    name: Optional[str] = Field(
        default=None,
        min_length=3,
        max_length=150
    )

    description: Optional[str] = Field(
        default=None,
        max_length=2000
    )

    required_skills: Optional[list[str]] = Field(
        default=None,
        max_length=50
    )

    start_date: Optional[AwareDatetime] = None

    deadline: Optional[AwareDatetime] = None

    priority: Optional[ProjectPriority] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):

        if value is not None:

            value = value.strip()

            if len(value) < 3:
                raise ValueError(
                    "Project name must contain at least 3 characters"
                )

        return value

    @field_validator("description")
    @classmethod
    def validate_description(cls, value):

        if value is not None:

            value = value.strip()

            if not value:
                return None

        return value

    @field_validator("required_skills")
    @classmethod
    def validate_required_skills(cls, value):

        if value is None:
            return value

        cleaned_ids = []

        for skill_id in value:

            skill_id = skill_id.strip()

            if not skill_id:
                raise ValueError(
                    "Skill ID cannot be empty"
                )

            if skill_id in cleaned_ids:
                raise ValueError(
                    "Duplicate skill IDs are not allowed"
                )

            cleaned_ids.append(skill_id)

        return cleaned_ids

    @model_validator(mode="after")
    def validate_project_dates(self):

        if (
            self.start_date is not None
            and self.deadline is not None
            and self.deadline <= self.start_date
        ):
            raise ValueError(
                "Project deadline must be after the start date"
            )

        return self


# -----------------------------------------
# Project Status Update Schema
# -----------------------------------------

class ProjectStatusUpdate(BaseModel):

    status: ProjectStatus


# -----------------------------------------
# Project Progress Update Schema
# -----------------------------------------

class ProjectProgressUpdate(BaseModel):

    progress: int = Field(
        ge=0,
        le=100
    )


# -----------------------------------------
# Project Teams Update Schema
# -----------------------------------------

class ProjectTeamsUpdate(BaseModel):

    team_ids: list[str] = Field(
        min_length=1,
        max_length=50
    )

    @field_validator("team_ids")
    @classmethod
    def validate_team_ids(cls, value):

        cleaned_ids = []

        for team_id in value:

            team_id = team_id.strip()

            if not team_id:
                raise ValueError(
                    "Team ID cannot be empty"
                )

            if team_id in cleaned_ids:
                raise ValueError(
                    "Duplicate team IDs are not allowed"
                )

            cleaned_ids.append(team_id)

        return cleaned_ids


# -----------------------------------------
# Project Skill Detail Schema
# -----------------------------------------

class ProjectSkillDetail(BaseModel):

    id: str

    name: str

    category: Optional[str] = None


# -----------------------------------------
# Project Response Schema
# -----------------------------------------

class ProjectResponse(BaseModel):

    id: str

    name: str

    description: Optional[str] = None

    manager_id: str

    manager_name: Optional[str] = None

    team_ids: list[str]

    required_skills: list[str] = Field(
        default_factory=list
    )

    required_skill_details: list[ProjectSkillDetail] = Field(
        default_factory=list
    )

    created_by: str

    start_date: datetime

    deadline: datetime

    priority: ProjectPriority

    status: ProjectStatus

    progress: int

    remaining_days: int

    is_overdue: bool

    created_at: datetime

    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )
