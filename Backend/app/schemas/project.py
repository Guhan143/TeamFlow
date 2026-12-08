
from datetime import datetime
from typing import Optional, Literal
from urllib.parse import urlsplit

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    AwareDatetime,
    AliasChoices,
    field_validator,
    model_validator,
)


# ==================================================
# PROJECT TYPES
# ==================================================

ProjectPriority = Literal[
    "low",
    "medium",
    "high",
    "critical",
]

ProjectStatus = Literal[
    "planning",
    "in_progress",
    "on_hold",
    "completed",
    "cancelled",
]

ReviewStageStatus = Literal[
    "waiting",
    "on_hold",
    "changes_requested",
    "approved",
]

CompletionReviewStatus = Literal[
    "not_submitted",
    "tl_review",
    "manager_review",
    "changes_requested",
    "completed",
]

ReviewDecision = Literal[
    "approved",
    "on_hold",
    "changes_requested",
]


# ==================================================
# COMMON VALIDATION HELPERS
# ==================================================

def clean_optional_text(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None

    value = value.strip()

    return value if value else None


def validate_unique_ids(values: list[str]) -> list[str]:
    cleaned_ids = []

    for item in values:
        item = item.strip()

        if not item:
            raise ValueError("ID cannot be empty")

        if item in cleaned_ids:
            raise ValueError("Duplicate IDs are not allowed")

        cleaned_ids.append(item)

    return cleaned_ids


# ==================================================
# PROJECT CREATE
# ==================================================

class ProjectCreate(BaseModel):

    name: str = Field(min_length=3, max_length=150)

    description: Optional[str] = Field(
        default=None,
        max_length=2000,
    )

    manager_id: Optional[str] = None

    team_ids: list[str] = Field(
        default_factory=list,
        max_length=50,
    )

    required_skills: list[str] = Field(
        default_factory=list,
        max_length=50,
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
    def validate_description(cls, value):
        return clean_optional_text(value)

    @field_validator("manager_id")
    @classmethod
    def validate_manager_id(cls, value):
        if value is not None:
            value = value.strip()

            if not value:
                raise ValueError(
                    "Manager ID cannot be empty"
                )

        return value

    @field_validator("team_ids")
    @classmethod
    def validate_team_ids(cls, value):
        return validate_unique_ids(value)

    @field_validator("required_skills")
    @classmethod
    def validate_required_skills(cls, value):
        return validate_unique_ids(value)

    @model_validator(mode="after")
    def validate_project_dates(self):
        if self.deadline <= self.start_date:
            raise ValueError(
                "Project deadline must be after the start date"
            )

        return self


# ==================================================
# PROJECT UPDATE
# ==================================================

class ProjectUpdate(BaseModel):

    name: Optional[str] = Field(
        default=None,
        min_length=3,
        max_length=150,
    )

    description: Optional[str] = Field(
        default=None,
        max_length=2000,
    )

    required_skills: Optional[list[str]] = Field(
        default=None,
        max_length=50,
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
        return clean_optional_text(value)

    @field_validator("required_skills")
    @classmethod
    def validate_required_skills(cls, value):
        if value is None:
            return value

        return validate_unique_ids(value)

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


# ==================================================
# PROJECT STATUS UPDATE
# ==================================================

class ProjectStatusUpdate(BaseModel):

    status: ProjectStatus


# ==================================================
# PROJECT PROGRESS UPDATE
# ==================================================

class ProjectProgressUpdate(BaseModel):

    progress: int = Field(
        ge=0,
        le=100,
    )


# ==================================================
# PROJECT TEAMS UPDATE
# ==================================================

class ProjectTeamsUpdate(BaseModel):

    team_ids: list[str] = Field(
        min_length=1,
        max_length=50,
    )

    @field_validator("team_ids")
    @classmethod
    def validate_team_ids(cls, value):
        return validate_unique_ids(value)


# ==================================================
# MEMBER PROJECT WORK UPDATE
# ==================================================

class ProjectWorkUpdate(BaseModel):
    """
    Members update project progress and work description.

    Reaching 100% does not officially complete a project.
    """

    progress: int = Field(
        ge=0,
        le=100,
    )

    work_description: Optional[str] = Field(
        default=None,
        max_length=3000,
    )

    @field_validator("work_description")
    @classmethod
    def validate_work_description(cls, value):
        return clean_optional_text(value)


# ==================================================
# PROJECT WORK UPDATE HISTORY
# ==================================================

class ProjectWorkUpdateHistoryItem(BaseModel):

    user_id: str

    user_name: Optional[str] = None

    work_description: Optional[str] = None

    previous_progress: int = Field(
        ge=0,
        le=100,
    )

    progress: int = Field(
        ge=0,
        le=100,
    )

    created_at: datetime


# ==================================================
# MEMBER COMPLETION SUBMISSION
# ==================================================

class ProjectCompletionSubmit(BaseModel):

    completion_notes: str = Field(
        min_length=10,
        max_length=5000,
    )

    evidence_links: list[str] = Field(
        default_factory=list,
        max_length=10,
    )

    @field_validator("completion_notes")
    @classmethod
    def validate_completion_notes(cls, value):
        value = value.strip()

        if len(value) < 10:
            raise ValueError(
                "Please provide meaningful completion notes"
            )

        return value

    @field_validator("evidence_links")
    @classmethod
    def validate_evidence_links(cls, value):
        cleaned_links = []

        for link in value:
            link = link.strip()

            if not link:
                raise ValueError(
                    "Evidence link cannot be empty"
                )

            if len(link) > 2048:
                raise ValueError(
                    "Evidence links cannot exceed 2048 characters"
                )

            parsed_link = urlsplit(link)

            if (
                parsed_link.scheme not in ["http", "https"]
                or not parsed_link.netloc
                or not parsed_link.hostname
            ):
                raise ValueError(
                    "Evidence links must be valid HTTP or HTTPS URLs"
                )

            if link not in cleaned_links:
                cleaned_links.append(link)

        return cleaned_links


# ==================================================
# TEAM LEADER / MANAGER REVIEW REQUEST
# ==================================================

class ProjectReviewDecision(BaseModel):

    decision: ReviewDecision

    comments: Optional[str] = Field(
        default=None,
        max_length=3000,
    )

    @field_validator("comments")
    @classmethod
    def validate_comments(cls, value):
        return clean_optional_text(value)

    @model_validator(mode="after")
    def validate_review_comments(self):

        if (
            self.decision in ["on_hold", "changes_requested"]
            and not self.comments
        ):
            raise ValueError(
                "Comments are required when putting a review "
                "on hold or requesting changes"
            )

        return self


# ==================================================
# INDIVIDUAL REVIEW STAGE RESPONSE
# ==================================================

class ProjectReviewStageResponse(BaseModel):

    status: ReviewStageStatus = "waiting"

    reviewed_by: Optional[str] = None

    reviewer_name: Optional[str] = None

    reviewed_at: Optional[datetime] = None

    comments: Optional[str] = None


# ==================================================
# TEAM LEADER REVIEW RESPONSE
# ==================================================

class ProjectTeamLeaderReviewResponse(BaseModel):

    team_id: str

    team_name: Optional[str] = None

    team_leader_id: str

    team_leader_name: Optional[str] = None

    status: ReviewStageStatus = "waiting"

    reviewed_by: Optional[str] = None

    reviewer_name: Optional[str] = None

    reviewed_at: Optional[datetime] = None

    comments: Optional[str] = None


# ==================================================
# PROJECT REVIEW HISTORY
# ==================================================

class ProjectReviewHistoryItem(BaseModel):

    action: str

    performed_by: str = Field(
        validation_alias=AliasChoices(
            "performed_by",
            "user_id",
        ),
    )

    performer_name: Optional[str] = Field(
        default=None,
        validation_alias=AliasChoices(
            "performer_name",
            "user_name",
        ),
    )

    role: str

    comments: Optional[str] = None

    created_at: datetime = Field(
        validation_alias=AliasChoices(
            "created_at",
            "timestamp",
        ),
    )


# ==================================================
# PROJECT COMPLETION REVIEW RESPONSE
# ==================================================

class ProjectCompletionReviewResponse(BaseModel):

    status: CompletionReviewStatus = "not_submitted"

    submitted_by: Optional[str] = None

    submitted_by_name: Optional[str] = None

    submitted_at: Optional[datetime] = None

    completion_notes: Optional[str] = None

    evidence_links: list[str] = Field(
        default_factory=list,
    )

    team_leader_reviews: list[
        ProjectTeamLeaderReviewResponse
    ] = Field(
        default_factory=list,
    )

    manager_review: ProjectReviewStageResponse = Field(
        default_factory=ProjectReviewStageResponse,
    )

    review_history: list[
        ProjectReviewHistoryItem
    ] = Field(
        default_factory=list,
    )


# ==================================================
# PROJECT SKILL DETAIL
# ==================================================

class ProjectSkillDetail(BaseModel):

    id: str

    name: str

    category: Optional[str] = None


# ==================================================
# PROJECT RESPONSE
# ==================================================

class ProjectResponse(BaseModel):

    id: str

    name: str

    description: Optional[str] = None

    manager_id: str

    manager_name: Optional[str] = None

    team_ids: list[str]

    required_skills: list[str] = Field(
        default_factory=list,
    )

    required_skill_details: list[
        ProjectSkillDetail
    ] = Field(
        default_factory=list,
    )

    created_by: str

    start_date: datetime

    deadline: datetime

    priority: ProjectPriority

    status: ProjectStatus

    progress: int = Field(
        ge=0,
        le=100,
    )

    remaining_days: int

    is_overdue: bool

    created_at: datetime

    updated_at: datetime

    completion_review: ProjectCompletionReviewResponse = Field(
        default_factory=ProjectCompletionReviewResponse,
    )

    work_updates: list[
        ProjectWorkUpdateHistoryItem
    ] = Field(
        default_factory=list,
    )

    model_config = ConfigDict(
        from_attributes=True,
    )
