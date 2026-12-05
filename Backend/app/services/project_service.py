from datetime import datetime, timezone
from typing import Any, Optional

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import DESCENDING

from app.database.connection import database

from app.services.activity_service import log_activity

from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectStatusUpdate,
    ProjectProgressUpdate,
    ProjectTeamsUpdate
)


# -----------------------------------------
# Database Collections
# -----------------------------------------

def _get_collection(name: str):
    if database.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable"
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
    metadata=None
):
    """
    Record project activity.

    Activity logging failures must not interrupt
    the main project operation.
    """

    try:
        return log_activity(
            project_id=str(project["_id"]),
            user_id=str(current_user["_id"]),
            action=action,
            message=message,
            metadata=metadata or {}
        )

    except Exception as exc:
        print(
            f"Activity logging failed for '{action}': {exc}"
        )
        return None


# -----------------------------------------
# Value Normalization Helper
# -----------------------------------------

def normalize_value(value):
    """
    Convert Enum values and ObjectIds into
    MongoDB-friendly, JSON-friendly values.
    """

    if isinstance(value, ObjectId):
        return str(value)

    if isinstance(value, list):
        return [
            normalize_value(item)
            for item in value
        ]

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

def validate_object_id(
    value: str,
    field_name: str
) -> ObjectId:

    if not isinstance(value, str) or not ObjectId.is_valid(value):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {field_name}"
        )

    return ObjectId(value)


# -----------------------------------------
# Safe ID Lookup Helpers (ObjectId + string)
# -----------------------------------------

def id_variants(value) -> list:
    """
    Return every format a stored ID may use:
    the ObjectId form and the string form.
    """

    if value is None:
        return []

    text = str(value)

    variants = [text]

    if ObjectId.is_valid(text):
        variants.insert(0, ObjectId(text))

    return variants


def id_variants_many(values) -> list:
    """
    Same as id_variants() for a list of IDs,
    without duplicates.
    """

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
    """
    Convert datetime into timezone-aware UTC.

    PyMongo may return naive UTC datetimes.
    """

    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


# -----------------------------------------
# Project Serialization
# -----------------------------------------

def serialize_project(project: dict) -> dict[str, Any]:
    # Avoid modifying the original MongoDB document.
    project = project.copy()

    project_id = str(project.pop("_id"))
    manager_id = project.get("manager_id")

    project["id"] = project_id
    project["manager_id"] = str(manager_id)

    # -------------------------------------
    # Get Team Manager Name
    # (supports ObjectId and string IDs)
    # -------------------------------------

    manager = None

    if manager_id is not None:
        manager = get_users_collection().find_one(
            {"_id": {"$in": id_variants(manager_id)}},
            {
                "full_name": 1,
                "name": 1,
                "email": 1
            }
        )

    project["manager_name"] = (
        (
            manager.get("full_name")
            or manager.get("name")
            or manager.get("email")
        )
        if manager
        else None
    )

    # -------------------------------------
    # Get Required Skill Details
    # (supports ObjectId and string IDs)
    # -------------------------------------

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
                    "category": 1
                }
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
            ).get("category")
        }
        for skill_id in required_skill_ids
    ]

    # Keep the original ID list for frontend/API compatibility.
    project["required_skills"] = [
        str(skill_id)
        for skill_id in required_skill_ids
    ]

    project["created_by"] = str(project["created_by"])

    project["team_ids"] = [
        str(team_id)
        for team_id in project.get("team_ids", [])
    ]

    project["start_date"] = ensure_utc(
        project["start_date"]
    )

    project["deadline"] = ensure_utc(
        project["deadline"]
    )

    now = datetime.now(timezone.utc)

    remaining_days = (
        project["deadline"].date() - now.date()
    ).days

    project["remaining_days"] = remaining_days

    project["is_overdue"] = (
        remaining_days < 0
        and project.get("status") not in [
            "completed",
            "cancelled"
        ]
    )

    return project


# -----------------------------------------
# Validate Active Team Manager
# -----------------------------------------

def validate_manager(manager_id: str) -> dict:

    manager_object_id = validate_object_id(
        manager_id,
        "manager ID"
    )

    manager = get_users_collection().find_one({
        "_id": {"$in": id_variants(manager_object_id)},
        "role": "team_manager",
        "is_active": True
    })

    if not manager:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active Team Manager not found"
        )

    return manager


# -----------------------------------------
# Validate Assigned Teams
# -----------------------------------------

def validate_project_teams(
    team_ids: list[str],
    manager_id: str
) -> list[ObjectId]:

    teams = get_teams_collection()

    manager_object_id = validate_object_id(
        manager_id,
        "manager ID"
    )

    team_object_ids = []

    for team_id in team_ids:

        team_object_id = validate_object_id(
            team_id,
            "team ID"
        )

        team_object_ids.append(team_object_id)

    if not team_object_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one team must be assigned"
        )

    if len(set(team_object_ids)) != len(team_object_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Duplicate team assignments are not allowed"
        )

    assigned_teams = list(
        teams.find({
            "_id": {"$in": id_variants_many(team_object_ids)},
            "is_active": True
        })
    )

    if len(assigned_teams) != len(team_object_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="One or more teams do not exist or are inactive"
        )

    for team in assigned_teams:

        if str(team["manager_id"]) != str(manager_object_id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    f"Team '{team['name']}' does not belong "
                    "to the selected Team Manager"
                )
            )

    return team_object_ids


# -----------------------------------------
# Validate Required Project Skills
# -----------------------------------------

def validate_project_skills(
    skill_ids: list[str]
) -> list[ObjectId]:

    skills = get_skills_collection()

    skill_object_ids = []

    for skill_id in skill_ids:

        skill_object_id = validate_object_id(
            skill_id,
            "skill ID"
        )

        if skill_object_id in skill_object_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Duplicate required skills are not allowed"
            )

        skill_object_ids.append(skill_object_id)

    if not skill_object_ids:
        return []

    active_skills = list(
        skills.find({
            "_id": {"$in": id_variants_many(skill_object_ids)},
            "is_active": True
        })
    )

    if len(active_skills) != len(skill_object_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "One or more required skills do not exist "
                "or are inactive"
            )
        )

    return skill_object_ids


# -----------------------------------------
# Project Resource Authorization
# -----------------------------------------

def get_accessible_project(
    project_id: str,
    current_user: dict
) -> dict:

    project_object_id = validate_object_id(
        project_id,
        "project ID"
    )

    project = get_projects_collection().find_one({
        "_id": project_object_id
    })

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )

    role = current_user.get("role")

    user_id = current_user["_id"]

    user_id_variants = id_variants(user_id)

    # Admin can access every project.
    if role == "admin":
        return project

    # Team Manager can access assigned projects.
    if role == "team_manager":

        if str(project["manager_id"]) != str(user_id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot access another manager's project"
            )

        return project

    assigned_team_ids = id_variants_many(
        project.get("team_ids", [])
    )

    # Team Leader can access projects containing
    # at least one active team they lead.
    if role == "team_leader":

        accessible_team = get_teams_collection().find_one({
            "_id": {"$in": assigned_team_ids},
            "team_leader_id": {"$in": user_id_variants},
            "is_active": True
        })

        if not accessible_team:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not assigned to this project"
            )

        return project

    # Member can access projects through active membership.
    if role == "member":

        accessible_team = get_teams_collection().find_one({
            "_id": {"$in": assigned_team_ids},
            "member_ids": {"$in": user_id_variants},
            "is_active": True
        })

        if not accessible_team:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not assigned to this project"
            )

        return project

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have permission to access this project"
    )


# -----------------------------------------
# Project Skill Matching & Analysis
# -----------------------------------------

def _extract_skill_ids(user: dict) -> set[str]:
    """
    Extract skill IDs from a user's skills field.

    Supports:
    - "skill_id" strings
    - ObjectId values
    - {"skill_id": ...} / {"_id": ...} / {"id": ...}
    - nested objects and lists
    """

    skill_ids = set()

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
            skill_ids.add(str(value))
            return

        if isinstance(value, list):

            for item in value:
                add_skill_id(item)

    skills = user.get("skills", []) or []

    if not isinstance(skills, list):
        skills = [skills]

    for item in skills:
        add_skill_id(item)

    return skill_ids


def _percentage(part: int, total: int) -> int:

    if total == 0:
        return 0

    return round((part / total) * 100)


def get_project_skill_matching(
    project_id: str,
    current_user: dict
) -> dict[str, Any]:

    role = current_user.get("role")

    if role not in ["admin", "team_manager", "team_leader"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to analyze project skills"
        )

    project = get_accessible_project(
        project_id,
        current_user
    )

    project_team_ids = id_variants_many(
        project.get("team_ids", [])
    )

    team_filter = {
        "_id": {"$in": project_team_ids},
        "is_active": True
    }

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
            detail="No active teams found for this project"
        )

    # Collect team members.
    member_ids = []

    for team in teams:
        member_ids.extend(team.get("member_ids", []))

    users_collection = get_users_collection()

    members = list(
        users_collection.find({
            "_id": {"$in": id_variants_many(member_ids)},
            "is_active": True
        })
    ) if member_ids else []

    # Load required skills.
    required_skill_object_ids = project.get(
        "required_skills",
        []
    ) or []

    skill_documents = list(
        get_skills_collection().find({
            "_id": {
                "$in": id_variants_many(required_skill_object_ids)
            }
        })
    ) if required_skill_object_ids else []

    skills_by_id = {
        str(skill["_id"]): skill
        for skill in skill_documents
    }

    required_skill_ids = [
        str(skill_id)
        for skill_id in required_skill_object_ids
    ]

    total_required = len(required_skill_ids)

    def skill_name(skill_id: str) -> Optional[str]:
        skill = skills_by_id.get(skill_id)
        return skill.get("name") if skill else None

    def skill_category(skill_id: str) -> Optional[str]:
        skill = skills_by_id.get(skill_id)
        return skill.get("category") if skill else None

    # Load designation names.
    designation_raw_ids = [
        member["designation_id"]
        for member in members
        if member.get("designation_id") is not None
    ]

    designation_names = {}

    if designation_raw_ids:

        designation_documents = get_designations_collection().find({
            "_id": {"$in": id_variants_many(designation_raw_ids)}
        })

        designation_names = {
            str(designation["_id"]): designation.get("name")
            for designation in designation_documents
        }

    # Individual member matching.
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
                    "name": skill_name(skill_id)
                }
                for skill_id in matched_ids
            ],
            "missing_skills": [
                {
                    "id": skill_id,
                    "name": skill_name(skill_id)
                }
                for skill_id in missing_ids
            ],
            "matched_count": len(matched_ids),
            "required_count": total_required,
            "match_percentage": _percentage(
                len(matched_ids),
                total_required
            )
        })

    member_results.sort(
        key=lambda result: result["match_percentage"],
        reverse=True
    )

    member_lookup = {
        result["id"]: result
        for result in member_results
    }

    # Required skill analysis.
    skill_analysis = []

    for skill_id in required_skill_ids:

        matching_members = [
            {
                "id": member_key,
                "name": member_lookup[member_key]["name"],
                "designation": member_lookup[member_key]["designation"]
            }
            for member_key, matched_set in member_matched_sets.items()
            if skill_id in matched_set
        ]

        is_available = len(matching_members) > 0

        skill_analysis.append({
            "skill_id": str(skill_id),
            "skill_name": skill_name(skill_id) or "Unknown skill",
            "category": skill_category(skill_id),
            "is_available": is_available,
            "matching_member_count": len(matching_members),
            "matching_members": matching_members
        })

    missing_skills = [
        {
            "skill_id": skill["skill_id"],
            "skill_name": skill["skill_name"],
            "category": skill["category"]
        }
        for skill in skill_analysis
        if not skill["is_available"]
    ]

    available_skill_count = sum(
        1
        for skill in skill_analysis
        if skill["is_available"]
    )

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
            total_required
        ),
        "required_skills": skill_analysis,
        "member_matches": member_results,
        "missing_skills": missing_skills
    }


# -----------------------------------------
# Project Skill Gap Analysis
# -----------------------------------------

def get_project_skill_gaps(
    project_id: str,
    current_user: dict
) -> dict[str, Any]:

    analysis = get_project_skill_matching(
        project_id=project_id,
        current_user=current_user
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
                    0
                ),
                "status": "missing"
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
        )
    }


# -----------------------------------------
# Create Project
# -----------------------------------------

def create_project(
    project_data: ProjectCreate,
    current_user: dict
) -> dict[str, Any]:

    projects = get_projects_collection()

    role = current_user.get("role")

    current_user_id = current_user["_id"]

    if role not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admins and Team Managers can create projects"
        )

    # Manager assignment rules.
    if role == "team_manager":

        manager_id = str(current_user_id)

        if (
            project_data.manager_id is not None
            and project_data.manager_id != manager_id
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only create projects assigned to yourself"
            )

    else:

        if not project_data.manager_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Admin must assign a Team Manager"
            )

        manager_id = project_data.manager_id

    validate_manager(manager_id)

    team_object_ids = validate_project_teams(
        project_data.team_ids,
        manager_id
    )

    skill_object_ids = validate_project_skills(
        project_data.required_skills
    )

    now = datetime.now(timezone.utc)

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
        "created_at": now,
        "updated_at": now
    }

    result = projects.insert_one(project_document)

    project_document["_id"] = result.inserted_id

    record_project_activity(
        project=project_document,
        current_user=current_user,
        action="project_created",
        message=f"Created project '{project_document['name']}'",
        metadata={
            "project_name": project_document["name"],
            "manager_id": str(project_document["manager_id"]),
            "team_ids": [
                str(team_id)
                for team_id in project_document["team_ids"]
            ],
            "priority": project_document["priority"]
        }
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
    skip: int = 0,
    limit: int = 20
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
        "limit": limit
    }

    if role == "admin":
        pass

    elif role == "team_manager":

        filters["manager_id"] = {"$in": user_id_variants}

    elif role in ["team_leader", "member"]:

        team_query = {"is_active": True}

        if role == "team_leader":
            team_query["team_leader_id"] = {"$in": user_id_variants}
        else:
            team_query["member_ids"] = {"$in": user_id_variants}

        user_teams = list(
            get_teams_collection().find(
                team_query,
                {"_id": 1}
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
            detail="You do not have permission to view projects"
        )

    if project_status is not None:
        filters["status"] = project_status

    if priority is not None:
        filters["priority"] = priority

    if team_id is not None:

        team_object_id = validate_object_id(
            team_id,
            "team ID"
        )

        existing_team_filter = filters.get("team_ids")

        if existing_team_filter:

            allowed = {
                str(item)
                for item in existing_team_filter["$in"]
            }

            if str(team_object_id) not in allowed:
                return empty_result

        filters["team_ids"] = {
            "$in": id_variants(team_object_id)
        }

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
        "limit": limit
    }


# -----------------------------------------
# Get Project Details
# -----------------------------------------

def get_project(
    project_id: str,
    current_user: dict
) -> dict[str, Any]:

    project = get_accessible_project(
        project_id,
        current_user
    )

    return serialize_project(project)


# -----------------------------------------
# Update Project Details
# -----------------------------------------

def update_project(
    project_id: str,
    project_data: ProjectUpdate,
    current_user: dict
) -> dict[str, Any]:

    role = current_user.get("role")

    if role not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admins and Team Managers can update projects"
        )

    project = get_accessible_project(
        project_id,
        current_user
    )

    update_data = project_data.model_dump(
        exclude_unset=True
    )

    if "required_skills" in update_data:

        if update_data["required_skills"] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    "Required skills cannot be null. "
                    "Use an empty list to clear them."
                )
            )

        update_data["required_skills"] = validate_project_skills(
            update_data["required_skills"]
        )

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No update information provided"
        )

    for field in ["name", "start_date", "deadline", "priority"]:

        if field in update_data and update_data[field] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{field} cannot be null"
            )

    new_start_date = ensure_utc(
        update_data.get("start_date", project["start_date"])
    )

    new_deadline = ensure_utc(
        update_data.get("deadline", project["deadline"])
    )

    if new_deadline <= new_start_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project deadline must be after the start date"
        )

    for field in ["start_date", "deadline"]:

        if field in update_data and update_data[field] is not None:
            update_data[field] = ensure_utc(update_data[field])

    if "name" in update_data:
        update_data["name"] = update_data["name"].strip()

    if "description" in update_data and update_data["description"] is not None:
        update_data["description"] = update_data["description"].strip()

    # Normalize Enum and ObjectId values before saving.
    # Required skills are restored to ObjectIds afterwards.
    required_skills_value = update_data.get("required_skills")

    update_data = normalize_value(update_data)

    if required_skills_value is not None:
        update_data["required_skills"] = required_skills_value

    changed_fields = [
        field
        for field in update_data
        if field != "updated_at"
    ]

    update_data["updated_at"] = datetime.now(timezone.utc)

    projects = get_projects_collection()

    projects.update_one(
        {"_id": project["_id"]},
        {"$set": update_data}
    )

    updated_project = projects.find_one({
        "_id": project["_id"]
    })

    record_project_activity(
        project=updated_project,
        current_user=current_user,
        action="project_updated",
        message=f"Updated project '{updated_project['name']}'",
        metadata={
            "updated_fields": changed_fields
        }
    )

    return serialize_project(updated_project)


# -----------------------------------------
# Update Project Status
# -----------------------------------------

def update_project_status(
    project_id: str,
    status_data: ProjectStatusUpdate,
    current_user: dict
) -> dict[str, Any]:

    if current_user.get("role") not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot change project status"
        )

    project = get_accessible_project(
        project_id,
        current_user
    )

    new_status = normalize_value(status_data.status)

    previous_status = project["status"]

    update_data = {
        "status": new_status,
        "updated_at": datetime.now(timezone.utc)
    }

    if new_status == "completed":
        update_data["progress"] = 100

    projects = get_projects_collection()

    projects.update_one(
        {"_id": project["_id"]},
        {"$set": update_data}
    )

    updated_project = projects.find_one({
        "_id": project["_id"]
    })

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
            "new_status": new_status
        }
    )

    return serialize_project(updated_project)


# -----------------------------------------
# Update Project Progress
# -----------------------------------------

def update_project_progress(
    project_id: str,
    progress_data: ProjectProgressUpdate,
    current_user: dict
) -> dict[str, Any]:

    if current_user.get("role") not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot update project progress"
        )

    project = get_accessible_project(
        project_id,
        current_user
    )

    progress = progress_data.progress

    previous_progress = project.get("progress", 0)
    previous_status = project["status"]

    new_status = previous_status

    if progress == 100:
        new_status = "completed"

    elif new_status == "completed":
        new_status = "in_progress"

    projects = get_projects_collection()

    projects.update_one(
        {"_id": project["_id"]},
        {
            "$set": {
                "progress": progress,
                "status": new_status,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    updated_project = projects.find_one({
        "_id": project["_id"]
    })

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
            "previous_status": previous_status,
            "new_status": new_status
        }
    )

    return serialize_project(updated_project)


# -----------------------------------------
# Update Project Teams
# -----------------------------------------

def update_project_teams(
    project_id: str,
    teams_data: ProjectTeamsUpdate,
    current_user: dict
) -> dict[str, Any]:

    if current_user.get("role") not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot manage project teams"
        )

    project = get_accessible_project(
        project_id,
        current_user
    )

    previous_team_ids = [
        str(team_id)
        for team_id in project.get("team_ids", [])
    ]

    team_object_ids = validate_project_teams(
        teams_data.team_ids,
        str(project["manager_id"])
    )

    new_team_ids = [
        str(team_id)
        for team_id in team_object_ids
    ]

    projects = get_projects_collection()

    projects.update_one(
        {"_id": project["_id"]},
        {
            "$set": {
                "team_ids": team_object_ids,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    updated_project = projects.find_one({
        "_id": project["_id"]
    })

    record_project_activity(
        project=updated_project,
        current_user=current_user,
        action="project_teams_updated",
        message=f"Updated teams assigned to project '{project['name']}'",
        metadata={
            "previous_team_ids": previous_team_ids,
            "new_team_ids": new_team_ids
        }
    )

    return serialize_project(updated_project)


# -----------------------------------------
# Delete Project
# -----------------------------------------

def delete_project(
    project_id: str,
    current_user: dict
) -> dict[str, Any]:

    if current_user.get("role") not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot delete projects"
        )

    project = get_accessible_project(
        project_id,
        current_user
    )

    # Record activity before permanent deletion.
    record_project_activity(
        project=project,
        current_user=current_user,
        action="project_deleted",
        message=f"Deleted project '{project['name']}'",
        metadata={
            "project_name": project["name"],
            "manager_id": str(project["manager_id"]),
            "team_ids": [
                str(team_id)
                for team_id in project.get("team_ids", [])
            ]
        }
    )

    get_projects_collection().delete_one({
        "_id": project["_id"]
    })

    return {
        "message": "Project deleted successfully",
        "project_id": str(project["_id"])
    }