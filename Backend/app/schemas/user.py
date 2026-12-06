
from datetime import datetime
from typing import Optional, Any
from enum import Enum

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator
)

from app.models.user import UserRole


# =========================================
# MANAGED USER ROLES
# =========================================

class ManagedUserRole(str, Enum):
    TEAM_MANAGER = "team_manager"
    TEAM_LEADER = "team_leader"
    MEMBER = "member"


# =========================================
# USER BASE SCHEMA
# =========================================

class UserBase(BaseModel):

    name: str = Field(
        min_length=2,
        max_length=100
    )

    email: EmailStr

    phone: Optional[str] = Field(
        default=None,
        min_length=10,
        max_length=15
    )


# =========================================
# PUBLIC REGISTRATION SCHEMA
# =========================================

class UserCreate(UserBase):

    password: str = Field(
        min_length=8,
        max_length=128
    )

    @field_validator("password")
    @classmethod
    def validate_password(cls, value: str) -> str:

        if not any(char.isupper() for char in value):
            raise ValueError(
                "Password must contain at least one uppercase letter"
            )

        if not any(char.islower() for char in value):
            raise ValueError(
                "Password must contain at least one lowercase letter"
            )

        if not any(char.isdigit() for char in value):
            raise ValueError(
                "Password must contain at least one number"
            )

        return value


# =========================================
# ADMIN USER CREATION SCHEMA
# =========================================

class AdminUserCreate(UserBase):

    password: str = Field(
        min_length=8,
        max_length=128
    )

    role: ManagedUserRole = ManagedUserRole.MEMBER

    designation_id: Optional[str] = None

    skills: list[str] = Field(
        default_factory=list,
        max_length=30
    )

    @field_validator("password")
    @classmethod
    def validate_password(cls, value: str) -> str:

        if not any(char.isupper() for char in value):
            raise ValueError(
                "Password must contain at least one uppercase letter"
            )

        if not any(char.islower() for char in value):
            raise ValueError(
                "Password must contain at least one lowercase letter"
            )

        if not any(char.isdigit() for char in value):
            raise ValueError(
                "Password must contain at least one number"
            )

        return value

    @field_validator("skills")
    @classmethod
    def validate_skills(cls, values: list[str]) -> list[str]:

        cleaned = []

        for skill in values:
            skill = skill.strip()

            if skill and skill not in cleaned:
                cleaned.append(skill)

        return cleaned


# =========================================
# USER UPDATE SCHEMA
# =========================================

class UserUpdate(BaseModel):

    name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    email: Optional[EmailStr] = None

    phone: Optional[str] = Field(
        default=None,
        min_length=10,
        max_length=15
    )

    role: Optional[ManagedUserRole] = None

    designation_id: Optional[str] = None

    skills: Optional[list[str]] = Field(
        default=None,
        max_length=30
    )

    is_active: Optional[bool] = None

    model_config = ConfigDict(
        extra="forbid"
    )

    @field_validator("skills")
    @classmethod
    def validate_skills(
        cls,
        values: Optional[list[str]]
    ) -> Optional[list[str]]:

        if values is None:
            return None

        cleaned = []

        for skill in values:
            skill = skill.strip()

            if skill and skill not in cleaned:
                cleaned.append(skill)

        return cleaned


# =========================================
# USER STATUS UPDATE SCHEMA
# =========================================

class UserStatusUpdate(BaseModel):

    is_active: bool


# =========================================
# USER RESPONSE SCHEMA
# =========================================

class UserResponse(BaseModel):

    id: str

    name: str

    email: EmailStr

    phone: Optional[str] = None

    role: UserRole

    designation_id: Optional[str] = None

    # Always return skill IDs here.
    skills: list[str] = Field(
        default_factory=list
    )

    is_active: bool

    created_by: Optional[str] = None

    avatar_url: Optional[str] = None

    last_login: Optional[datetime] = None

    created_at: datetime

    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True,
        populate_by_name=True
    )


# =========================================
# USER TEAM DETAILS
# =========================================

class UserTeamDetails(BaseModel):

    id: Optional[str] = None

    name: Optional[str] = None

    team_leader: Optional[str] = None

    team_manager: Optional[str] = None


# =========================================
# USER PERFORMANCE OVERVIEW
# =========================================

class UserPerformanceOverview(BaseModel):

    total_projects: int = 0

    completed_projects: int = 0

    ongoing_projects: int = 0

    overdue_projects: int = 0

    total_tasks: int = 0

    completed_tasks: int = 0

    pending_tasks: int = 0

    overdue_tasks: int = 0


# =========================================
# USER PROJECT DETAILS
# =========================================

class UserProjectDetails(BaseModel):

    id: str

    name: str

    due_date: Optional[datetime] = None

    status: str

    progress: int = 0

    completed_tasks: int = 0

    total_tasks: int = 0


# =========================================
# USER ACTIVITY DETAILS
# =========================================

class UserActivityDetails(BaseModel):

    id: str

    project_id: Optional[str] = None

    task_id: Optional[str] = None

    action: Optional[str] = None

    message: Optional[str] = None

    metadata: dict[str, Any] = Field(
        default_factory=dict
    )

    created_at: Optional[datetime] = None


# =========================================
# USER SKILL DETAILS
# =========================================

class UserSkillDetails(BaseModel):

    id: str

    name: str

    category: Optional[str] = None


# =========================================
# USER DETAILS RESPONSE
# =========================================

class UserDetailsResponse(UserResponse):

    designation: Optional[str] = None

    # Display-friendly skill information.
    # UserResponse.skills continues to contain IDs.
    skill_details: list[UserSkillDetails] = Field(
        default_factory=list
    )

    team: UserTeamDetails = Field(
        default_factory=UserTeamDetails
    )

    overview: UserPerformanceOverview = Field(
        default_factory=UserPerformanceOverview
    )

    current_projects: list[UserProjectDetails] = Field(
        default_factory=list
    )

    completed_projects: list[UserProjectDetails] = Field(
        default_factory=list
    )

    recent_activities: list[UserActivityDetails] = Field(
        default_factory=list
    )

# =========================================
# CURRENT USER PROFILE - SETTINGS
# =========================================

class UserDepartmentDetails(BaseModel):

    id: Optional[str] = None
    name: Optional[str] = None
    description: Optional[str] = None


class UserProfileUpdate(BaseModel):
    """
    Fields a logged-in user is allowed to update.

    Email, role, designation, skills, status and
    organization assignments are intentionally excluded.
    """

    name: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    phone: Optional[str] = Field(
        default=None,
        min_length=10,
        max_length=15
    )

    avatar_url: Optional[str] = Field(
        default=None,
        max_length=2048
    )

    model_config = ConfigDict(
        extra="forbid"
    )

    @field_validator("name")
    @classmethod
    def validate_profile_name(
        cls,
        value: Optional[str]
    ) -> Optional[str]:

        if value is None:
            return None

        value = value.strip()

        if len(value) < 2:
            raise ValueError(
                "Name must contain at least 2 characters"
            )

        return value

    @field_validator("phone")
    @classmethod
    def validate_profile_phone(
        cls,
        value: Optional[str]
    ) -> Optional[str]:

        if value is None:
            return None

        value = value.strip()

        if not value:
            return None

        return value

    @field_validator("avatar_url")
    @classmethod
    def validate_avatar_url(
        cls,
        value: Optional[str]
    ) -> Optional[str]:

        if value is None:
            return None

        value = value.strip()

        return value or None


class UserProfileResponse(UserResponse):

    designation: Optional[str] = None

    skill_details: list[UserSkillDetails] = Field(
        default_factory=list
    )

    department: UserDepartmentDetails = Field(
        default_factory=UserDepartmentDetails
    )

    team: UserTeamDetails = Field(
        default_factory=UserTeamDetails
    )
