
from copy import deepcopy
from datetime import datetime, timezone
from typing import Any, Optional

from pymongo import DESCENDING
from bson import ObjectId
from fastapi import HTTPException, status

from app.database.connection import database
from app.services.activity_service import log_activity

from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectStatusUpdate,
    ProjectProgressUpdate,
    ProjectTeamsUpdate,
    ProjectWorkUpdate,
    ProjectCompletionSubmit,
    ProjectReviewDecision,
)


# -----------------------------------------
# Completion Review Constants
# -----------------------------------------

REVIEW_LOCKED_STATUSES = [
    "tl_review",
    "manager_review",
    "completed",
]

REVIEW_DECISIONS = [
    "approved",
    "changes_requested",
    "on_hold",
]


# -----------------------------------------
# Database Collections
# -----------------------------------------

def _get_collection(name: str):
    if database.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable",
        )

    return database.db[name]


def get_projects_collection():
    return _get_collection("projects")


def get_teams_collection():
    return _get_collection("teams")


def get_users_collection():
    return _get_collection("users")


def get_skills_collection():
    return _get_collection("skills")


def get_designations_collection():
    return _get_collection("designations")


# -----------------------------------------
# Project Activity Helper
# -----------------------------------------

def record_project_activity(
    project,
    current_user,
    action,
    message,
    metadata=None,
):
    """
    Activity logging failures must not interrupt
    the main project operation.
    """

    try:
        return log_activity(
            project_id=str(project["_id"]),
            user_id=str(current_user["_id"]),
            action=action,
            message=message,
            metadata=metadata or {},
        )

    except Exception as exc:
        print(f"Activity logging failed for '{action}': {exc}")
        return None


# -----------------------------------------
# Value Normalization Helper
# -----------------------------------------

def normalize_value(value):
    """Convert Enum values and ObjectIds into JSON-friendly values."""

    if isinstance(value, ObjectId):
        return str(value)

    if isinstance(value, list):
        return [normalize_value(item) for item in value]

    if isinstance(value, dict):
        return {
            key: normalize_value(item)
            for key, item in value.items()
        }

    if hasattr(value, "value"):
        return normalize_value(value.value)

    return value


# -----------------------------------------
# ObjectId Validation
# -----------------------------------------

def validate_object_id(value: str, field_name: str) -> ObjectId:

    if not isinstance(value, str) or not ObjectId.is_valid(value):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {field_name}",
        )

    return ObjectId(value)


# -----------------------------------------
# Safe ID Lookup Helpers
# -----------------------------------------

def id_variants(value) -> list:
    """Return ObjectId and string forms of a stored ID."""

    if value is None:
        return []

    text = str(value)
    variants = [text]

    if ObjectId.is_valid(text):
        variants.insert(0, ObjectId(text))

    return variants


def id_variants_many(values) -> list:
    """Return unique ObjectId/string variants for multiple IDs."""

    result = []
    seen = set()

    for value in values or []:
        for variant in id_variants(value):
            key = (type(variant).__name__, str(variant))

            if key not in seen:
                seen.add(key)
                result.append(variant)

    return result


# -----------------------------------------
# Datetime Helpers
# -----------------------------------------

def ensure_utc(value: datetime) -> datetime:
    """Convert datetime into timezone-aware UTC."""

    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


# -----------------------------------------
# Nested Serialization Helper
# -----------------------------------------

def serialize_value(value):
    """Recursively convert ObjectIds, datetimes and Enums."""

    if isinstance(value, ObjectId):
        return str(value)

    if isinstance(value, datetime):
        return ensure_utc(value)

    if isinstance(value, list):
        return [serialize_value(item) for item in value]

    if isinstance(value, dict):
        return {
            key: serialize_value(item)
            for key, item in value.items()
        }

    if hasattr(value, "value"):
        return serialize_value(value.value)

    return value


# -----------------------------------------
# Completion Review Helpers
# -----------------------------------------

def get_user_display_name(user: Optional[dict]) -> Optional[str]:

    if not user:
        return None

    return (
        user.get("full_name")
        or user.get("name")
        or user.get("email")
    )


def _default_manager_review() -> dict:
    return {
        "status": "waiting",
        "reviewed_by": None,
        "reviewer_name": None,
        "reviewed_at": None,
        "comments": None,
    }


def get_completion_review(project: dict) -> dict:
    """
    Return a normalized copy of the completion review.

    Supports older MongoDB records that used:
    - pending instead of waiting
    - history instead of review_history
    - reviewed_by_name instead of reviewer_name
    """

    review = deepcopy(project.get("completion_review") or {})

    review.setdefault("status", "not_submitted")
    review.setdefault("submitted_by", None)
    review.setdefault("submitted_by_name", None)
    review.setdefault("submitted_at", None)
    review.setdefault("completion_notes", None)
    review.setdefault("evidence_links", [])
    review.setdefault("team_leader_reviews", [])

    if "review_history" not in review:
        review["review_history"] = review.pop("history", [])

    review.setdefault("review_history", [])

    # Normalize Team Leader review entries.
    for entry in review["team_leader_reviews"]:

        if entry.get("status") == "pending":
            entry["status"] = "waiting"

        if "reviewer_name" not in entry:
            entry["reviewer_name"] = entry.pop(
                "reviewed_by_name",
                None,
            )

    # Normalize Manager review.
    manager_review = review.get("manager_review") or {}

    if manager_review.get("status") == "pending":
        manager_review["status"] = "waiting"

    if "reviewer_name" not in manager_review:
        manager_review["reviewer_name"] = manager_review.pop(
            "reviewed_by_name",
            None,
        )

    manager_review.setdefault("status", "waiting")
    manager_review.setdefault("reviewed_by", None)
    manager_review.setdefault("reviewer_name", None)
    manager_review.setdefault("reviewed_at", None)
    manager_review.setdefault("comments", None)

    review["manager_review"] = manager_review

    return review


def build_history_entry(
    action: str,
    user: dict,
    comments: Optional[str] = None,
    extra: Optional[dict] = None,
) -> dict:
    """Create a history entry for an action performed by a user."""

    entry = {
        "action": action,
        "performed_by": str(user["_id"]),
        "performer_name": get_user_display_name(user) or "Unknown",
        "role": user.get("role") or "unknown",
        "comments": comments,
        "created_at": utc_now(),
    }

    if extra:
        entry.update(extra)

    return entry


def build_system_history_entry(
    action: str,
    comments: Optional[str] = None,
    extra: Optional[dict] = None,
) -> dict:

    entry = {
        "action": action,
        "performed_by": "system",
        "performer_name": "System",
        "role": "system",
        "comments": comments,
        "created_at": utc_now(),
    }

    if extra:
        entry.update(extra)

    return entry
# -----------------------------------------
# Member Authorization
# -----------------------------------------


def ensure_project_member(
    project: dict,
    current_user: dict,
) -> dict:
    """Ensure Member belongs to an active team assigned to project."""

    team = get_teams_collection().find_one({
        "_id": {
            "$in": id_variants_many(project.get("team_ids", []))
        },
        "member_ids": {
            "$in": id_variants(current_user["_id"])
        },
        "is_active": True,
    })

    if not team:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned to this project",
        )

    return team


# -----------------------------------------
# Optimistic Concurrency Helper
# -----------------------------------------

def save_project_if_unchanged(
    project: dict,
    update_data: dict,
) -> dict:
    """
    Update only if the project has not changed since it was read.
    Supports MongoDB operators such as $set and $push.
    """

    projects = get_projects_collection()

    query = {"_id": project["_id"]}

    if project.get("updated_at") is not None:
        query["updated_at"] = project["updated_at"]
    else:
        query["updated_at"] = {"$exists": False}

    update_operations = deepcopy(update_data)

    if not any(key.startswith("$") for key in update_operations):
        update_operations = {"$set": update_operations}

    update_operations.setdefault("$set", {})
    update_operations["$set"]["updated_at"] = utc_now()

    result = projects.update_one(
        query,
        update_operations,
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "This project was changed by someone else. "
                "Refresh and try again."
            ),
        )

    return projects.find_one({"_id": project["_id"]})


# -----------------------------------------
# Reset Team Leader Reviews
# -----------------------------------------

def reset_team_leader_reviews(review: dict) -> None:
    """
    Reset all Team Leader reviews and Manager review
    when a member submits a revised completion request.
    """

    for entry in review.get("team_leader_reviews", []):
        entry["status"] = "waiting"
        entry["comments"] = None
        entry["reviewed_by"] = None
        entry["reviewer_name"] = None
        entry["reviewed_at"] = None

    review["manager_review"] = _default_manager_review()


# -----------------------------------------
# Review Decision Validation
# -----------------------------------------

def parse_review_decision(review_data: ProjectReviewDecision):

    decision = normalize_value(review_data.decision)

    if decision not in REVIEW_DECISIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Decision must be one of: "
                + ", ".join(REVIEW_DECISIONS)
            ),
        )

    comments = (
        getattr(review_data, "comments", None) or ""
    ).strip()

    if decision in ["changes_requested", "on_hold"] and not comments:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Comments are required for this decision",
        )

    return decision, (comments or None)


# -----------------------------------------
# Project Serialization
# -----------------------------------------

def serialize_project(project: dict) -> dict[str, Any]:

    project = project.copy()

    project_id = str(project.pop("_id"))
    manager_id = project.get("manager_id")

    project["id"] = project_id
    project["manager_id"] = (
        str(manager_id) if manager_id is not None else None
    )

    # Team Manager name.
    manager = None

    if manager_id is not None:
        manager = get_users_collection().find_one(
            {"_id": {"$in": id_variants(manager_id)}},
            {
                "full_name": 1,
                "name": 1,
                "email": 1,
            },
        )

    project["manager_name"] = get_user_display_name(manager)

    # Required skill details.
    required_skill_ids = project.get("required_skills", []) or []

    skill_documents = []

    if required_skill_ids:
        skill_documents = list(
            get_skills_collection().find(
                {
                    "_id": {
                        "$in": id_variants_many(required_skill_ids)
                    }
                },
                {
                    "name": 1,
                    "category": 1,
                },
            )
        )

    skills_by_id = {
        str(skill["_id"]): skill
        for skill in skill_documents
    }

    project["required_skill_details"] = [
        {
            "id": str(skill_id),
            "name": (
                skills_by_id.get(str(skill_id), {}).get("name")
                or "Skill name unavailable"
            ),
            "category": skills_by_id.get(
                str(skill_id), {}
            ).get("category"),
        }
        for skill_id in required_skill_ids
    ]

    project["required_skills"] = [
        str(skill_id)
        for skill_id in required_skill_ids
    ]

    if project.get("created_by") is not None:
        project["created_by"] = str(project["created_by"])

    project["team_ids"] = [
        str(team_id)
        for team_id in project.get("team_ids", [])
    ]

    if project.get("start_date") is not None:
        project["start_date"] = ensure_utc(project["start_date"])

    if project.get("deadline") is not None:
        project["deadline"] = ensure_utc(project["deadline"])

        now = datetime.now(timezone.utc)

        remaining_days = (
            project["deadline"].date() - now.date()
        ).days

        project["remaining_days"] = remaining_days

        project["is_overdue"] = (
            remaining_days < 0
            and project.get("status") not in [
                "completed",
                "cancelled",
            ]
        )

    # Completion review.
    completion_review = serialize_value(
        get_completion_review(project)
    )

    project["completion_review"] = completion_review
    project["completion_status"] = completion_review["status"]

    # Work update history.
    work_updates = []

    for item in project.get("work_updates", []) or []:
        item = deepcopy(item)

        if "work_description" not in item:
            item["work_description"] = item.pop("notes", None)

        work_updates.append(item)

    project["work_updates"] = serialize_value(work_updates)

    return project


# -----------------------------------------
# Validate Active Team Manager
# -----------------------------------------

def validate_manager(manager_id: str) -> dict:

    manager_object_id = validate_object_id(
        manager_id,
        "manager ID",
    )

    manager = get_users_collection().find_one({
        "_id": {"$in": id_variants(manager_object_id)},
        "role": "team_manager",
        "is_active": True,
    })

    if not manager:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active Team Manager not found",
        )

    return manager


# -----------------------------------------
# Validate Assigned Teams
# -----------------------------------------

def validate_project_teams(
    team_ids: list[str],
    manager_id: str,
    allow_empty: bool = False,
) -> list[ObjectId]:

    teams = get_teams_collection()

    manager_object_id = validate_object_id(
        manager_id,
        "manager ID",
    )

    team_object_ids = []

    for team_id in team_ids or []:
        team_object_id = validate_object_id(
            team_id,
            "team ID",
        )

        team_object_ids.append(team_object_id)

    if not team_object_ids:
        if allow_empty:
            return []

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one team must be assigned",
        )

    if len(set(team_object_ids)) != len(team_object_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Duplicate team assignments are not allowed",
        )

    assigned_teams = list(
        teams.find({
            "_id": {"$in": id_variants_many(team_object_ids)},
            "is_active": True,
        })
    )

    if len(assigned_teams) != len(team_object_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="One or more teams do not exist or are inactive",
        )

    for team in assigned_teams:
        if str(team["manager_id"]) != str(manager_object_id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    f"Team '{team['name']}' does not belong "
                    "to the selected Team Manager"
                ),
            )

    return team_object_ids


# -----------------------------------------
# Validate Required Project Skills
# -----------------------------------------

def validate_project_skills(
    skill_ids: list[str],
) -> list[ObjectId]:

    skills = get_skills_collection()
    skill_object_ids = []

    for skill_id in skill_ids:
        skill_object_id = validate_object_id(
            skill_id,
            "skill ID",
        )

        if skill_object_id in skill_object_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Duplicate required skills are not allowed",
            )

        skill_object_ids.append(skill_object_id)

    if not skill_object_ids:
        return []

    active_skills = list(
        skills.find({
            "_id": {"$in": id_variants_many(skill_object_ids)},
            "is_active": True,
        })
    )

    if len(active_skills) != len(skill_object_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "One or more required skills do not exist "
                "or are inactive"
            ),
        )

    return skill_object_ids


# -----------------------------------------
# Project Resource Authorization
# -----------------------------------------

def get_accessible_project(
    project_id: str,
    current_user: dict,
) -> dict:

    project_object_id = validate_object_id(
        project_id,
        "project ID",
    )

    project = get_projects_collection().find_one({
        "_id": project_object_id
    })

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )

    role = current_user.get("role")
    user_id = current_user["_id"]
    user_id_variants = id_variants(user_id)

    if role == "admin":
        return project

    if role == "team_manager":
        if str(project["manager_id"]) != str(user_id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot access another manager's project",
            )

        return project

    assigned_team_ids = id_variants_many(
        project.get("team_ids", [])
    )

    if role == "team_leader":
        accessible_team = get_teams_collection().find_one({
            "_id": {"$in": assigned_team_ids},
            "team_leader_id": {"$in": user_id_variants},
            "is_active": True,
        })

        if not accessible_team:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not assigned to this project",
            )

        return project

    if role == "member":
        accessible_team = get_teams_collection().find_one({
            "_id": {"$in": assigned_team_ids},
            "member_ids": {"$in": user_id_variants},
            "is_active": True,
        })

        if not accessible_team:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not assigned to this project",
            )

        return project

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have permission to access this project",
    )


# -----------------------------------------
# Member Project Work Update
# -----------------------------------------

def update_project_work(
    project_id: str,
    work_data: ProjectWorkUpdate,
    current_user: dict,
) -> dict[str, Any]:

    if current_user.get("role") != "member":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Members can update their project work",
        )

    project = get_accessible_project(project_id, current_user)
    ensure_project_member(project, current_user)

    if project.get("status") in ["completed", "cancelled"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Work cannot be updated on a completed "
                "or cancelled project"
            ),
        )

    review = get_completion_review(project)

    if review.get("status") in REVIEW_LOCKED_STATUSES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Work cannot be updated while the project "
                "is in completion review"
            ),
        )

    update_data = work_data.model_dump(exclude_unset=True)

    progress = update_data.get("progress")
    work_description = update_data.get("work_description")

    if isinstance(work_description, str):
        work_description = work_description.strip() or None

    if progress is None and work_description is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide progress or a work description to update",
        )

    if progress is not None and not 0 <= progress <= 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Progress must be between 0 and 100",
        )

    previous_progress = project.get("progress", 0)
    now = utc_now()

    set_data = {}

    if progress is not None:
        set_data["progress"] = progress

    if project.get("status") == "planning":
        set_data["status"] = "in_progress"

    work_entry = {
        "user_id": str(current_user["_id"]),
        "user_name": get_user_display_name(current_user),
        "work_description": work_description,
        "previous_progress": previous_progress,
        "progress": (
            progress if progress is not None else previous_progress
        ),
        "created_at": now,
    }

    updated_project = save_project_if_unchanged(
        project,
        {
            "$set": set_data,
            "$push": {
                "work_updates": work_entry,
            },
        },
    )

    record_project_activity(
        project=updated_project,
        current_user=current_user,
        action="project_work_updated",
        message=f"Updated work on project '{updated_project['name']}'",
        metadata={
            "previous_progress": previous_progress,
            "new_progress": updated_project.get("progress", 0),
            "has_work_description": work_description is not None,
        },
    )

    return serialize_project(updated_project)


# -----------------------------------------
# Submit Project For Completion Review
# -----------------------------------------

def submit_project_completion(
    project_id: str,
    submission_data: ProjectCompletionSubmit,
    current_user: dict,
) -> dict[str, Any]:

    if current_user.get("role") != "member":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Members can submit project completion",
        )

    project = get_accessible_project(project_id, current_user)
    ensure_project_member(project, current_user)

    if project.get("status") in ["completed", "cancelled"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "A completed or cancelled project "
                "cannot be submitted for review"
            ),
        )

    if project.get("progress", 0) != 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Project progress must be 100% before "
                "submitting completion for review"
            ),
        )

    review = get_completion_review(project)

    if review["status"] not in ["not_submitted", "changes_requested"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Project completion has already been submitted "
                "and is awaiting review"
            ),
        )

    completion_notes = (
        getattr(submission_data, "completion_notes", None) or ""
    ).strip()

    if not completion_notes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Completion notes are required",
        )

    evidence_links = [
        str(link)
        for link in (
            getattr(submission_data, "evidence_links", None) or []
        )
    ]

    # Validate assigned teams.
    assigned_team_ids = project.get("team_ids", []) or []

    if not assigned_team_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project must have assigned teams before submission",
        )

    teams = list(
        get_teams_collection().find({
            "_id": {
                "$in": id_variants_many(assigned_team_ids)
            },
            "is_active": True,
        })
    )

    found_team_ids = {str(team["_id"]) for team in teams}
    expected_team_ids = {str(team_id) for team_id in assigned_team_ids}

    if found_team_ids != expected_team_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Every assigned project team must exist and be active "
                "before completion submission"
            ),
        )

    # Load active Team Leaders.
    leader_ids = [
        team.get("team_leader_id")
        for team in teams
        if team.get("team_leader_id") is not None
    ]

    leaders = list(
        get_users_collection().find({
            "_id": {"$in": id_variants_many(leader_ids)},
            "role": "team_leader",
            "is_active": True,
        })
    )

    leaders_by_id = {
        str(leader["_id"]): leader
        for leader in leaders
    }

    # Create fresh Team Leader reviews for this submission.
    team_leader_reviews = []

    for team in teams:
        leader_id = team.get("team_leader_id")
        leader = leaders_by_id.get(str(leader_id))

        if leader_id is None or leader is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Team '{team.get('name')}' does not have "
                    "an active Team Leader"
                ),
            )

        team_leader_reviews.append({
            "team_id": str(team["_id"]),
            "team_name": team.get("name"),
            "team_leader_id": str(leader["_id"]),
            "team_leader_name": get_user_display_name(leader),
            "status": "waiting",
            "comments": None,
            "reviewed_by": None,
            "reviewer_name": None,
            "reviewed_at": None,
        })

    is_resubmission = review["status"] == "changes_requested"

    # Preserve all previous review history.
    history = list(review.get("review_history", []))

    history.append(
        build_history_entry(
            action=(
                "completion_resubmitted"
                if is_resubmission
                else "completion_submitted"
            ),
            user=current_user,
            comments=completion_notes,
            extra={
                "evidence_links": evidence_links,
            },
        )
    )

    new_review = {
        "status": "tl_review",
        "submitted_by": str(current_user["_id"]),
        "submitted_by_name": get_user_display_name(current_user),
        "submitted_at": utc_now(),
        "completion_notes": completion_notes,
        "evidence_links": evidence_links,
        "team_leader_reviews": team_leader_reviews,
        "manager_review": _default_manager_review(),
        "review_history": history,
    }

    updated_project = save_project_if_unchanged(
        project,
        {
            "$set": {
                "completion_review": new_review,
            },
        },
    )

    record_project_activity(
        project=updated_project,
        current_user=current_user,
        action=(
            "project_completion_resubmitted"
            if is_resubmission
            else "project_completion_submitted"
        ),
        message=(
            f"Submitted project '{updated_project['name']}' "
            "for completion review"
        ),
        metadata={
            "team_review_count": len(team_leader_reviews),
            "evidence_link_count": len(evidence_links),
            "is_resubmission": is_resubmission,
        },
    )

    return serialize_project(updated_project)


# -----------------------------------------
# Team Leader Completion Review
# -----------------------------------------

def review_project_completion_by_team_leader(
    project_id: str,
    review_data: ProjectReviewDecision,
    current_user: dict,
) -> dict[str, Any]:

    if current_user.get("role") != "team_leader":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Team Leaders can perform this review",
        )

    project = get_accessible_project(project_id, current_user)
    review = get_completion_review(project)

    if review.get("status") != "tl_review":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project is not waiting for Team Leader review",
        )

    decision, comments = parse_review_decision(review_data)

    current_user_key = str(current_user["_id"])

    my_entries = [
        entry
        for entry in review["team_leader_reviews"]
        if str(entry.get("team_leader_id")) == current_user_key
    ]

    if not my_entries:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not a reviewer for this project",
        )

    if any(entry.get("status") == "approved" for entry in my_entries):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You have already approved your assigned team review",
        )

    now = utc_now()
    reviewer_name = get_user_display_name(current_user) or "Unknown"

    if decision == "changes_requested":

        for entry in my_entries:
            entry["status"] = "changes_requested"
            entry["comments"] = comments
            entry["reviewed_by"] = current_user_key
            entry["reviewer_name"] = reviewer_name
            entry["reviewed_at"] = now

        review["status"] = "changes_requested"

        review["review_history"].append(
            build_history_entry(
                action="team_leader_changes_requested",
                user=current_user,
                comments=comments,
                extra={
                    "team_ids": [
                        entry.get("team_id") for entry in my_entries
                    ],
                },
            )
        )

    elif decision == "on_hold":

        for entry in my_entries:
            entry["status"] = "on_hold"
            entry["comments"] = comments
            entry["reviewed_by"] = current_user_key
            entry["reviewer_name"] = reviewer_name
            entry["reviewed_at"] = now

        review["review_history"].append(
            build_history_entry(
                action="team_leader_on_hold",
                user=current_user,
                comments=comments,
                extra={
                    "team_ids": [
                        entry.get("team_id") for entry in my_entries
                    ],
                },
            )
        )

    elif decision == "approved":

        for entry in my_entries:
            entry["status"] = "approved"
            entry["comments"] = comments
            entry["reviewed_by"] = current_user_key
            entry["reviewer_name"] = reviewer_name
            entry["reviewed_at"] = now

        review["review_history"].append(
            build_history_entry(
                action="team_leader_approved",
                user=current_user,
                comments=comments,
                extra={
                    "team_ids": [
                        entry.get("team_id") for entry in my_entries
                    ],
                },
            )
        )

        all_approved = all(
            entry.get("status") == "approved"
            for entry in review.get("team_leader_reviews", [])
        )

        if all_approved:
            review["status"] = "manager_review"

            review["review_history"].append(
                build_system_history_entry(
                    action="all_team_leaders_approved",
                    comments=(
                        "All assigned Team Leaders approved "
                        "the submission"
                    ),
                )
            )

    updated_project = save_project_if_unchanged(
        project,
        {
            "$set": {
                "completion_review": review,
            },
        },
    )

    record_project_activity(
        project=updated_project,
        current_user=current_user,
        action=f"project_completion_tl_{decision}",
        message=(
            f"Team Leader '{decision}' completion review for "
            f"project '{updated_project['name']}'"
        ),
        metadata={
            "decision": decision,
            "completion_status": review["status"],
        },
    )

    return serialize_project(updated_project)


# -----------------------------------------
# Team Manager Completion Review
# -----------------------------------------

def review_project_completion_by_manager(
    project_id: str,
    review_data: ProjectReviewDecision,
    current_user: dict,
) -> dict[str, Any]:

    if current_user.get("role") != "team_manager":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Team Managers can perform this review",
        )

    project = get_accessible_project(project_id, current_user)
    review = get_completion_review(project)

    if review.get("status") != "manager_review":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Project is not waiting for Manager review. "
                "Every Team Leader must approve first."
            ),
        )

    if not review.get("team_leader_reviews") or not all(
        entry.get("status") == "approved"
        for entry in review["team_leader_reviews"]
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Not every Team Leader has approved yet",
        )

    decision, comments = parse_review_decision(review_data)

    now = utc_now()
    update_data = {}

    if decision == "approved":

        review["status"] = "completed"

        review["manager_review"] = {
            "status": "approved",
            "reviewed_by": str(current_user["_id"]),
            "reviewer_name": get_user_display_name(current_user),
            "reviewed_at": now,
            "comments": comments,
        }

        review["review_history"].append(
            build_history_entry(
                action="manager_approved",
                user=current_user,
                comments=comments,
            )
        )

        update_data["status"] = "completed"
        update_data["progress"] = 100

    elif decision == "changes_requested":

        review["status"] = "changes_requested"

        review["manager_review"] = {
            "status": "changes_requested",
            "reviewed_by": str(current_user["_id"]),
            "reviewer_name": get_user_display_name(current_user),
            "reviewed_at": now,
            "comments": comments,
        }

        review["review_history"].append(
            build_history_entry(
                action="manager_changes_requested",
                user=current_user,
                comments=comments,
            )
        )

        update_data["status"] = "in_progress"

    else:

        review["manager_review"] = {
            "status": "on_hold",
            "reviewed_by": str(current_user["_id"]),
            "reviewer_name": get_user_display_name(current_user),
            "reviewed_at": now,
            "comments": comments,
        }

        review["review_history"].append(
            build_history_entry(
                action="manager_on_hold",
                user=current_user,
                comments=comments,
            )
        )

    update_data["completion_review"] = review

    updated_project = save_project_if_unchanged(
        project,
        update_data,
    )

    record_project_activity(
        project=updated_project,
        current_user=current_user,
        action="project_manager_review",
        message=(
            f"Manager review ({decision}) on project "
            f"'{updated_project['name']}'"
        ),
        metadata={
            "decision": decision,
            "comments": comments,
            "completion_status": review["status"],
        },
    )

    return serialize_project(updated_project)


# -----------------------------------------
# Router-Compatible Review Function Names
# -----------------------------------------

def review_project_as_team_leader(
    project_id: str,
    review_data: ProjectReviewDecision,
    current_user: dict,
) -> dict[str, Any]:

    return review_project_completion_by_team_leader(
        project_id=project_id,
        review_data=review_data,
        current_user=current_user,
    )


def review_project_as_manager(
    project_id: str,
    review_data: ProjectReviewDecision,
    current_user: dict,
) -> dict[str, Any]:

    return review_project_completion_by_manager(
        project_id=project_id,
        review_data=review_data,
        current_user=current_user,
    )

# -----------------------------------------
# PART 1 ENDS HERE
# PART 2 STARTS WITH PROJECT SKILL MATCHING
# -----------------------------------------
# -----------------------------------------
# Project Skill Matching & Analysis
# -----------------------------------------


def _extract_skill_ids(user: dict) -> set[str]:
    """
    Extract skill IDs from a user's skills field.

    Supports:
    - String skill IDs
    - ObjectId values
    - {"skill_id": ...}
    - {"_id": ...}
    - {"id": ...}
    - Nested lists and objects
    """

    skill_ids: set[str] = set()

    def add_skill_id(value):

        if value is None:
            return

        if isinstance(value, dict):

            nested_id = (
                value.get("skill_id")
                or value.get("_id")
                or value.get("id")
            )

            if nested_id is not None:
                add_skill_id(nested_id)

            return

        if isinstance(value, (str, ObjectId)):

            skill_id = str(value).strip()

            if skill_id:
                skill_ids.add(skill_id)

            return

        if isinstance(value, (list, tuple, set)):

            for item in value:
                add_skill_id(item)

    skills = user.get("skills", []) or []

    if not isinstance(skills, (list, tuple, set)):
        skills = [skills]

    for item in skills:
        add_skill_id(item)

    return skill_ids


def _percentage(part: int, total: int) -> int:
    """Calculate percentage safely."""

    if total <= 0:
        return 0

    return round((part / total) * 100)


def get_project_skill_matching(
    project_id: str,
    current_user: dict,
) -> dict[str, Any]:

    role = current_user.get("role")

    if role not in ["admin", "team_manager", "team_leader"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to analyze project skills",
        )

    project = get_accessible_project(
        project_id,
        current_user,
    )

    project_team_ids = id_variants_many(
        project.get("team_ids", [])
    )

    team_filter = {
        "_id": {"$in": project_team_ids},
        "is_active": True,
    }

    # Team Leaders can analyze only their assigned teams.
    if role == "team_leader":

        team_filter["team_leader_id"] = {
            "$in": id_variants(current_user["_id"])
        }

    teams = list(
        get_teams_collection().find(team_filter)
    )

    if not teams:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active teams found for this project",
        )

    # -----------------------------------------
    # Collect Team Members
    # -----------------------------------------

    member_ids = []

    for team in teams:
        member_ids.extend(
            team.get("member_ids", []) or []
        )

    # Remove duplicate member IDs.
    unique_member_ids = list({
        str(member_id): member_id
        for member_id in member_ids
    }.values())

    users_collection = get_users_collection()

    members = (
        list(
            users_collection.find({
                "_id": {
                    "$in": id_variants_many(unique_member_ids)
                },
                "is_active": True,
            })
        )
        if unique_member_ids
        else []
    )

    # -----------------------------------------
    # Load Required Skills
    # -----------------------------------------

    required_skill_object_ids = (
        project.get("required_skills", []) or []
    )

    # Remove duplicate required skill IDs.
    required_skill_ids = list(dict.fromkeys(
        str(skill_id)
        for skill_id in required_skill_object_ids
    ))

    skill_documents = (
        list(
            get_skills_collection().find({
                "_id": {
                    "$in": id_variants_many(
                        required_skill_object_ids
                    )
                }
            })
        )
        if required_skill_object_ids
        else []
    )

    skills_by_id = {
        str(skill["_id"]): skill
        for skill in skill_documents
    }

    total_required = len(required_skill_ids)

    def skill_name(skill_id: str) -> Optional[str]:

        skill = skills_by_id.get(skill_id)

        return skill.get("name") if skill else None

    def skill_category(skill_id: str) -> Optional[str]:

        skill = skills_by_id.get(skill_id)

        return skill.get("category") if skill else None

    # -----------------------------------------
    # Load Designation Names
    # -----------------------------------------

    designation_raw_ids = [
        member["designation_id"]
        for member in members
        if member.get("designation_id") is not None
    ]

    designation_names = {}

    if designation_raw_ids:

        designation_documents = (
            get_designations_collection().find({
                "_id": {
                    "$in": id_variants_many(designation_raw_ids)
                }
            })
        )

        designation_names = {
            str(designation["_id"]): designation.get("name")
            for designation in designation_documents
        }

    # -----------------------------------------
    # Individual Member Skill Matching
    # -----------------------------------------

    member_results = []

    member_matched_sets: dict[str, set[str]] = {}

    for member in members:

        member_skill_ids = _extract_skill_ids(member)

        matched_ids = [
            skill_id
            for skill_id in required_skill_ids
            if skill_id in member_skill_ids
        ]

        missing_ids = [
            skill_id
            for skill_id in required_skill_ids
            if skill_id not in member_skill_ids
        ]

        member_key = str(member["_id"])

        member_matched_sets[member_key] = set(matched_ids)

        designation_id = member.get("designation_id")

        member_results.append({
            "id": member_key,

            "name": (
                member.get("full_name")
                or member.get("name")
                or member.get("email")
            ),

            "designation": (
                designation_names.get(str(designation_id))
                if designation_id is not None
                else None
            ),

            "matched_skills": [
                {
                    "id": skill_id,
                    "name": skill_name(skill_id),
                }
                for skill_id in matched_ids
            ],

            "missing_skills": [
                {
                    "id": skill_id,
                    "name": skill_name(skill_id),
                }
                for skill_id in missing_ids
            ],

            "matched_count": len(matched_ids),
            "required_count": total_required,

            "match_percentage": _percentage(
                len(matched_ids),
                total_required,
            ),
        })

    # Highest skill match first.
    member_results.sort(
        key=lambda result: result["match_percentage"],
        reverse=True,
    )

    member_lookup = {
        result["id"]: result
        for result in member_results
    }

    # -----------------------------------------
    # Required Skill Availability Analysis
    # -----------------------------------------

    skill_analysis = []

    for skill_id in required_skill_ids:

        matching_members = [
            {
                "id": member_key,
                "name": member_lookup[member_key]["name"],
                "designation": member_lookup[member_key]["designation"],
            }

            for member_key, matched_set in member_matched_sets.items()

            if skill_id in matched_set
        ]

        is_available = len(matching_members) > 0

        skill_analysis.append({
            "skill_id": skill_id,

            "skill_name": (
                skill_name(skill_id) or "Unknown skill"
            ),

            "category": skill_category(skill_id),

            "is_available": is_available,

            "matching_member_count": len(matching_members),

            "matching_members": matching_members,
        })

    # -----------------------------------------
    # Missing Skills
    # -----------------------------------------

    missing_skills = [
        {
            "skill_id": skill["skill_id"],
            "skill_name": skill["skill_name"],
            "category": skill["category"],
        }

        for skill in skill_analysis

        if not skill["is_available"]
    ]

    available_skill_count = sum(
        1
        for skill in skill_analysis
        if skill["is_available"]
    )

    # -----------------------------------------
    # Final Skill Matching Response
    # -----------------------------------------

    return {
        "project_id": str(project["_id"]),
        "project_name": project.get("name"),

        "total_teams": len(teams),
        "total_members": len(member_results),

        "required_skill_count": total_required,
        "available_skill_count": available_skill_count,
        "missing_skill_count": len(missing_skills),

        "coverage_percentage": _percentage(
            available_skill_count,
            total_required,
        ),

        "required_skills": skill_analysis,
        "member_matches": member_results,
        "missing_skills": missing_skills,
    }


# -----------------------------------------
# Project Skill Gap Analysis
# -----------------------------------------

def get_project_skill_gaps(
    project_id: str,
    current_user: dict,
) -> dict[str, Any]:

    analysis = get_project_skill_matching(
        project_id=project_id,
        current_user=current_user,
    )

    skill_gaps = []

    for skill in analysis.get("required_skills", []):

        if not skill.get("is_available", False):

            skill_gaps.append({
                "skill_id": skill["skill_id"],
                "skill_name": skill["skill_name"],
                "category": skill.get("category"),

                "matching_member_count": skill.get(
                    "matching_member_count",
                    0,
                ),

                "status": "missing",
            })

    return {
        "project_id": analysis["project_id"],
        "project_name": analysis["project_name"],

        "total_teams": analysis["total_teams"],
        "total_members": analysis["total_members"],

        "required_skill_count": analysis["required_skill_count"],
        "available_skill_count": analysis["available_skill_count"],
        "missing_skill_count": len(skill_gaps),

        "coverage_percentage": analysis["coverage_percentage"],

        "has_skill_gaps": len(skill_gaps) > 0,

        "skill_gaps": skill_gaps,

        "message": (
            "Project has missing skill requirements"
            if skill_gaps
            else "All required skills are available"
        ),
    }


# -----------------------------------------
# Create Project
# -----------------------------------------

def create_project(
    project_data: ProjectCreate,
    current_user: dict,
) -> dict[str, Any]:

    projects = get_projects_collection()

    role = current_user.get("role")
    current_user_id = current_user["_id"]

    if role not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admins and Team Managers can create projects",
        )

    # -----------------------------------------
    # Determine Project Manager
    # -----------------------------------------

    if role == "team_manager":

        manager_id = str(current_user_id)

        if (
            project_data.manager_id is not None
            and project_data.manager_id != manager_id
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only create projects assigned to yourself",
            )

    else:

        if not project_data.manager_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Admin must assign a Team Manager",
            )

        manager_id = project_data.manager_id

    validate_manager(manager_id)

    # -----------------------------------------
    # Validate Teams and Skills
    # -----------------------------------------

    team_object_ids = validate_project_teams(
        team_ids=project_data.team_ids,
        manager_id=manager_id,
        allow_empty=True,
    )

    skill_object_ids = validate_project_skills(
        project_data.required_skills
    )

    now = utc_now()

    # -----------------------------------------
    # Project Document
    # -----------------------------------------

    project_document = {
        "name": project_data.name,
        "description": project_data.description,

        "manager_id": ObjectId(manager_id),

        "team_ids": team_object_ids,
        "required_skills": skill_object_ids,

        "created_by": current_user_id,

        "start_date": ensure_utc(project_data.start_date),
        "deadline": ensure_utc(project_data.deadline),

        "priority": normalize_value(project_data.priority),

        "status": "planning",
        "progress": 0,

        "completion_review": get_completion_review({}),

        "work_updates": [],

        "created_at": now,
        "updated_at": now,
    }

    result = projects.insert_one(project_document)

    project_document["_id"] = result.inserted_id

    # -----------------------------------------
    # Activity Log
    # -----------------------------------------

    record_project_activity(
        project=project_document,
        current_user=current_user,
        action="project_created",

        message=f"Created project '{project_document['name']}'",

        metadata={
            "project_name": project_document["name"],

            "manager_id": str(
                project_document["manager_id"]
            ),

            "team_ids": [
                str(team_id)
                for team_id in project_document["team_ids"]
            ],

            "priority": project_document["priority"],
        },
    )

    return serialize_project(project_document)


# -----------------------------------------
# List Projects
# -----------------------------------------

def list_projects(
    current_user: dict,
    project_status: Optional[str] = None,
    priority: Optional[str] = None,
    team_id: Optional[str] = None,
    assignment_status: Optional[str] = None,
    skip: int = 0,
    limit: int = 20,
) -> dict[str, Any]:

    projects = get_projects_collection()

    role = current_user.get("role")

    user_id = current_user["_id"]

    user_id_variants = id_variants(user_id)

    filters = {}

    empty_result = {
        "items": [],
        "total": 0,
        "skip": skip,
        "limit": limit,
    }

    # -----------------------------------------
    # Validate Assignment Filter
    # -----------------------------------------

    if assignment_status not in [None, "pending", "assigned"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid assignment status",
        )

    if assignment_status is not None and role not in [
        "admin",
        "team_manager",
    ]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "Only Admins and Team Managers "
                "can filter project assignment status"
            ),
        )

    # -----------------------------------------
    # Role-Based Project Access
    # -----------------------------------------

    if role == "admin":

        pass

    elif role == "team_manager":

        filters["manager_id"] = {
            "$in": user_id_variants
        }

    elif role in ["team_leader", "member"]:

        team_query = {
            "is_active": True
        }

        if role == "team_leader":

            team_query["team_leader_id"] = {
                "$in": user_id_variants
            }

        else:

            team_query["member_ids"] = {
                "$in": user_id_variants
            }

        user_teams = list(
            get_teams_collection().find(
                team_query,
                {"_id": 1},
            )
        )

        user_team_ids = [
            team["_id"]
            for team in user_teams
        ]

        if not user_team_ids:
            return empty_result

        filters["team_ids"] = {
            "$in": id_variants_many(user_team_ids)
        }

    else:

        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view projects",
        )

    # -----------------------------------------
    # Status Filter
    # -----------------------------------------

    if project_status is not None:
        filters["status"] = project_status

    # -----------------------------------------
    # Priority Filter
    # -----------------------------------------

    if priority is not None:
        filters["priority"] = priority

    # -----------------------------------------
    # Assignment Status Filter
    # -----------------------------------------

    if assignment_status == "pending":

        filters["$or"] = [
            {"team_ids": {"$exists": False}},
            {"team_ids": []},
            {"team_ids": None},
        ]

    elif assignment_status == "assigned":

        filters["team_ids"] = {
            "$exists": True,
            "$nin": [[], None],
        }

    # -----------------------------------------
    # Specific Team Filter
    # -----------------------------------------

    if team_id is not None:

        team_object_id = validate_object_id(
            team_id,
            "team ID",
        )

        # A project cannot simultaneously be unassigned
        # and assigned to a specific team.
        if assignment_status == "pending":
            return empty_result

        existing_team_filter = filters.get("team_ids")

        # Members and Team Leaders can only filter
        # within their own accessible teams.
        if (
            existing_team_filter
            and "$in" in existing_team_filter
        ):

            allowed_team_ids = {
                str(item)
                for item in existing_team_filter["$in"]
            }

            requested_team_ids = {
                str(item)
                for item in id_variants(team_object_id)
            }

            if not allowed_team_ids.intersection(
                requested_team_ids
            ):
                return empty_result

        # For assigned projects, a specific team filter
        # itself guarantees that the project is assigned.
        filters["team_ids"] = {
            "$in": id_variants(team_object_id)
        }

    # -----------------------------------------
    # Database Query
    # -----------------------------------------

    total = projects.count_documents(filters)

    project_documents = list(
        projects.find(filters)
        .sort("created_at", DESCENDING)
        .skip(skip)
        .limit(limit)
    )

    return {
        "items": [
            serialize_project(project)
            for project in project_documents
        ],

        "total": total,
        "skip": skip,
        "limit": limit,
    }


# -----------------------------------------
# Get Project Details
# -----------------------------------------

def get_project(
    project_id: str,
    current_user: dict,
) -> dict[str, Any]:

    project = get_accessible_project(
        project_id,
        current_user,
    )

    return serialize_project(project)


# -----------------------------------------
# Update Project Details
# -----------------------------------------

def update_project(
    project_id: str,
    project_data: ProjectUpdate,
    current_user: dict,
) -> dict[str, Any]:

    role = current_user.get("role")

    if role not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admins and Team Managers can update projects",
        )

    project = get_accessible_project(
        project_id,
        current_user,
    )

    update_data = project_data.model_dump(
        exclude_unset=True
    )

    # -----------------------------------------
    # Validate Required Skills
    # -----------------------------------------

    if "required_skills" in update_data:

        if update_data["required_skills"] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    "Required skills cannot be null. "
                    "Use an empty list to clear them."
                ),
            )

        update_data["required_skills"] = validate_project_skills(
            update_data["required_skills"]
        )

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No update information provided",
        )

    # -----------------------------------------
    # Validate Required Fields
    # -----------------------------------------

    for field in ["name", "start_date", "deadline", "priority"]:

        if field in update_data and update_data[field] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{field} cannot be null",
            )

    # -----------------------------------------
    # Validate Project Dates
    # -----------------------------------------

    new_start_date = ensure_utc(
        update_data.get(
            "start_date",
            project["start_date"],
        )
    )

    new_deadline = ensure_utc(
        update_data.get(
            "deadline",
            project["deadline"],
        )
    )

    if new_deadline <= new_start_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project deadline must be after the start date",
        )

    for field in ["start_date", "deadline"]:

        if field in update_data and update_data[field] is not None:

            update_data[field] = ensure_utc(
                update_data[field]
            )

    # -----------------------------------------
    # Normalize Text Fields
    # -----------------------------------------

    if "name" in update_data:

        update_data["name"] = update_data["name"].strip()

    if (
        "description" in update_data
        and update_data["description"] is not None
    ):

        update_data["description"] = (
            update_data["description"].strip()
        )

    # Preserve validated ObjectId skill values.
    required_skills_value = update_data.get(
        "required_skills"
    )

    update_data = normalize_value(update_data)

    if required_skills_value is not None:

        update_data["required_skills"] = (
            required_skills_value
        )

    changed_fields = list(update_data.keys())

    # -----------------------------------------
    # Save Changes
    # -----------------------------------------

    updated_project = save_project_if_unchanged(
        project,
        {
            "$set": update_data,
        },
    )

    # -----------------------------------------
    # Activity Log
    # -----------------------------------------

    record_project_activity(
        project=updated_project,
        current_user=current_user,
        action="project_updated",

        message=f"Updated project '{updated_project['name']}'",

        metadata={
            "updated_fields": changed_fields,
        },
    )

    return serialize_project(updated_project)


# -----------------------------------------
# Update Project Status
# -----------------------------------------

def update_project_status(
    project_id: str,
    status_data: ProjectStatusUpdate,
    current_user: dict,
) -> dict[str, Any]:

    if current_user.get("role") not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot change project status",
        )

    project = get_accessible_project(
        project_id,
        current_user,
    )

    new_status = normalize_value(
        status_data.status
    )

    # Only Manager approval can complete a project.
    if new_status == "completed":

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "A project can only be completed through the "
                "completion review approval workflow"
            ),
        )

    if project.get("status") == "completed":

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A completed project's status cannot be changed",
        )

    review = get_completion_review(project)

    if review.get("status") in REVIEW_LOCKED_STATUSES:

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Project status cannot be changed during "
                "or after completion review"
            ),
        )

    previous_status = project["status"]

    updated_project = save_project_if_unchanged(
        project,
        {
            "$set": {
                "status": new_status,
            },
        },
    )

    record_project_activity(
        project=updated_project,
        current_user=current_user,
        action="project_status_updated",

        message=(
            f"Changed project status from "
            f"'{previous_status}' to '{new_status}'"
        ),

        metadata={
            "previous_status": previous_status,
            "new_status": new_status,
        },
    )

    return serialize_project(updated_project)


# -----------------------------------------
# Update Project Progress
# -----------------------------------------

def update_project_progress(
    project_id: str,
    progress_data: ProjectProgressUpdate,
    current_user: dict,
) -> dict[str, Any]:

    if current_user.get("role") not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot update project progress",
        )

    project = get_accessible_project(
        project_id,
        current_user,
    )

    if project.get("status") == "completed":

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Completed project progress cannot be changed",
        )

    review = get_completion_review(project)

    if review.get("status") in REVIEW_LOCKED_STATUSES:

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Project progress cannot be changed during "
                "or after completion review"
            ),
        )

    progress = progress_data.progress

    previous_progress = project.get("progress", 0)

    # Reaching 100% does not complete the project.
    # Manager approval is still required.
    updated_project = save_project_if_unchanged(
        project,
        {
            "$set": {
                "progress": progress,
            },
        },
    )

    record_project_activity(
        project=updated_project,
        current_user=current_user,
        action="project_progress_updated",

        message=(
            f"Updated project progress from "
            f"{previous_progress}% to {progress}%"
        ),

        metadata={
            "previous_progress": previous_progress,
            "new_progress": progress,
        },
    )

    return serialize_project(updated_project)


# -----------------------------------------
# Update Project Teams
# -----------------------------------------

def update_project_teams(
    project_id: str,
    teams_data: ProjectTeamsUpdate,
    current_user: dict,
) -> dict[str, Any]:

    role = current_user.get("role")

    if role not in ["admin", "team_manager"]:

        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "Only Admin or the assigned Team Manager "
                "can change project teams"
            ),
        )

    project = get_accessible_project(
        project_id,
        current_user,
    )

    review = get_completion_review(project)

    if review.get("status") in REVIEW_LOCKED_STATUSES:

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Project teams cannot be changed during "
                "or after completion review"
            ),
        )

    previous_team_ids = [
        str(team_id)
        for team_id in project.get("team_ids", [])
    ]

    # allow_empty=True lets an existing project become
    # unassigned when its teams are removed.
    team_object_ids = validate_project_teams(
        team_ids=teams_data.team_ids,
        manager_id=str(project["manager_id"]),
        allow_empty=True,
    )

    new_team_ids = [
        str(team_id)
        for team_id in team_object_ids
    ]

    updated_project = save_project_if_unchanged(
        project,
        {
            "$set": {
                "team_ids": team_object_ids,
            },
        },
    )

    record_project_activity(
        project=updated_project,
        current_user=current_user,
        action="project_teams_updated",

        message=(
            f"Updated teams assigned to project '{project['name']}'"
        ),

        metadata={
            "previous_team_ids": previous_team_ids,
            "new_team_ids": new_team_ids,
        },
    )

    return serialize_project(updated_project)


# -----------------------------------------
# Delete Project
# -----------------------------------------

def delete_project(
    project_id: str,
    current_user: dict,
) -> dict[str, Any]:

    if current_user.get("role") not in ["admin", "team_manager"]:

        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot delete projects",
        )

    project = get_accessible_project(
        project_id,
        current_user,
    )

    # -----------------------------------------
    # Record Activity Before Deletion
    # -----------------------------------------

    record_project_activity(
        project=project,
        current_user=current_user,
        action="project_deleted",

        message=f"Deleted project '{project['name']}'",

        metadata={
            "project_name": project["name"],

            "manager_id": str(
                project["manager_id"]
            ),

            "team_ids": [
                str(team_id)
                for team_id in project.get("team_ids", [])
            ],
        },
    )

    # -----------------------------------------
    # Delete Project
    # -----------------------------------------

    get_projects_collection().delete_one({
        "_id": project["_id"]
    })

    return {
        "message": "Project deleted successfully",
        "project_id": str(project["_id"]),
    }
