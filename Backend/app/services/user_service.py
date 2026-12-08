
import re
from datetime import datetime, timezone
from typing import Any, Optional

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo.errors import DuplicateKeyError

from app.database.connection import database
from app.core.security import hash_password

from app.schemas.user import (
    AdminUserCreate,
    UserUpdate,
    UserStatusUpdate,
    ManagedUserRole,
)


# =========================================
# COLLECTION HELPERS
# =========================================

def get_collection(collection_name: str):
    if database.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable",
        )

    return database.db[collection_name]


def get_users_collection():
    return get_collection("users")


def get_departments_collection():
    return get_collection("departments")


def get_designations_collection():
    return get_collection("designations")


def get_skills_collection():
    return get_collection("skills")


def get_teams_collection():
    return get_collection("teams")


def get_projects_collection():
    return get_collection("projects")


def get_tasks_collection():
    return get_collection("tasks")


def get_activities_collection():
    return get_collection("activities")


# =========================================
# COMMON HELPERS
# =========================================

def validate_user_id(user_id: str) -> ObjectId:
    if not ObjectId.is_valid(str(user_id)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid user ID",
        )

    return ObjectId(str(user_id))


def normalize_role(role):
    if isinstance(role, ManagedUserRole):
        return role.value

    return role


def get_id_variants(value):
    """
    Return ObjectId and string versions of an ID.
    Supports databases containing either representation.
    """
    if value is None:
        return []

    value = str(value)
    variants = [value]

    if ObjectId.is_valid(value):
        variants.insert(0, ObjectId(value))

    return variants


def get_id_variants_many(values):
    """Return unique ObjectId/string variants for multiple IDs."""
    result = []
    seen = set()

    for value in values or []:
        for variant in get_id_variants(value):
            key = (type(variant).__name__, str(variant))

            if key not in seen:
                seen.add(key)
                result.append(variant)

    return result


def get_display_name(user: Optional[dict]) -> Optional[str]:
    if not user:
        return None

    return (
        user.get("full_name")
        or user.get("name")
        or user.get("email")
    )


def get_user_display_name(user_id) -> Optional[str]:
    if not user_id:
        return None

    user = get_users_collection().find_one(
        {"_id": {"$in": get_id_variants(user_id)}},
        {"name": 1, "full_name": 1, "email": 1},
    )

    return get_display_name(user)


def normalize_datetime(value):
    if not isinstance(value, datetime):
        return None

    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


# =========================================
# USER SERIALIZATION
# =========================================

def serialize_user(user: dict) -> dict[str, Any]:
    user = user.copy()

    # Never expose password hashes.
    user.pop("hashed_password", None)

    if "_id" in user:
        user["id"] = str(user.pop("_id"))

    if user.get("designation_id") is not None:
        user["designation_id"] = str(user["designation_id"])

    user["skills"] = [
        str(skill_id)
        for skill_id in user.get("skills", [])
    ]

    if user.get("created_by") is not None:
        user["created_by"] = str(user["created_by"])

    return user


def make_json_safe(value):
    """Recursively convert MongoDB ObjectIds to strings."""

    if isinstance(value, ObjectId):
        return str(value)

    if isinstance(value, dict):
        return {
            str(key): make_json_safe(item)
            for key, item in value.items()
        }

    if isinstance(value, (list, tuple)):
        return [
            make_json_safe(item)
            for item in value
        ]

    return value


# =========================================
# SKILL NAME RESOLUTION
# =========================================


# =========================================
# SKILL NAME RESOLUTION
# =========================================

def serialize_user_with_skill_names(
    user: dict,
) -> dict[str, Any]:

    serialized = serialize_user(user)

    skill_ids = user.get("skills", [])

    skill_details = []

    if not skill_ids:
        serialized["skill_details"] = []
        return serialized

    skill_id_variants = get_id_variants_many(
        skill_ids
    )

    # Fetch assigned skills, including inactive skills.
    skill_documents = get_skills_collection().find(
        {
            "_id": {
                "$in": skill_id_variants
            }
        },
        {
            "name": 1,
            "category": 1
        }
    )

    skill_map = {
        str(skill["_id"]): {
            "id": str(skill["_id"]),
            "name": skill.get(
                "name",
                "Unknown Skill"
            ),
            "category": skill.get("category")
        }
        for skill in skill_documents
    }

    # Preserve the original member skill order.
    for skill_id in skill_ids:

        skill_detail = skill_map.get(
            str(skill_id)
        )

        if skill_detail:
            skill_details.append(skill_detail)

        else:
            skill_details.append({
                "id": str(skill_id),
                "name": "Unknown Skill",
                "category": None
            })

    serialized["skill_details"] = skill_details

    return serialized

# =========================================
# USER / DESIGNATION NAME HELPERS
# =========================================

def get_user_name(user_id) -> Optional[str]:
    return get_user_display_name(user_id)


def get_designation_name(
    designation_id,
) -> Optional[str]:

    if not designation_id:
        return None

    designation = get_designations_collection().find_one(
        {
            "_id": {
                "$in": get_id_variants(designation_id)
            }
        },
        {
            "name": 1
        },
    )

    return designation.get("name") if designation else None


# =========================================
# ACTIVITY SERIALIZATION
# =========================================

def serialize_activity(activity: dict) -> dict[str, Any]:
    return {
        "id": str(activity["_id"]),
        "project_id": (
            str(activity["project_id"])
            if activity.get("project_id")
            else None
        ),
        "task_id": (
            str(activity["task_id"])
            if activity.get("task_id")
            else None
        ),
        "action": activity.get("action"),
        "message": activity.get("message"),
        "metadata": make_json_safe(
            activity.get("metadata", {})
        ),
        "created_at": activity.get("created_at"),
    }


# =========================================
# DESIGNATION VALIDATION
# =========================================

def validate_designation(
    designation_id: Optional[str],
) -> Optional[ObjectId]:

    if designation_id is None:
        return None

    if not ObjectId.is_valid(str(designation_id)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid designation ID",
        )

    object_id = ObjectId(str(designation_id))

    designation = get_designations_collection().find_one(
        {
            "_id": object_id,
            "is_active": True,
        }
    )

    if not designation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active designation not found",
        )

    return object_id


# =========================================
# SKILLS VALIDATION
# =========================================

def validate_skills(
    skill_ids: Optional[list[str]],
) -> list[ObjectId]:

    if not skill_ids:
        return []

    if len(skill_ids) != len(set(skill_ids)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Duplicate skill IDs are not allowed",
        )

    object_ids = []

    for skill_id in skill_ids:
        if not ObjectId.is_valid(str(skill_id)):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid skill ID",
            )

        object_ids.append(ObjectId(str(skill_id)))

    active_count = get_skills_collection().count_documents(
        {
            "_id": {"$in": object_ids},
            "is_active": True,
        }
    )

    if active_count != len(object_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="One or more skills are invalid or inactive",
        )

    return object_ids


# =========================================
# CREATE USER - ADMIN ONLY
# =========================================

def create_user(
    user_data: AdminUserCreate,
    current_user: dict,
) -> dict[str, Any]:

    users = get_users_collection()
    email = str(user_data.email).strip().lower()

    if users.find_one({"email": email}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered",
        )

    designation_id = validate_designation(
        user_data.designation_id
    )

    skill_ids = validate_skills(user_data.skills)
    now = datetime.now(timezone.utc)

    user_document = {
        "name": user_data.name.strip(),
        "email": email,
        "hashed_password": hash_password(user_data.password),
        "phone": user_data.phone,
        "role": normalize_role(user_data.role),
        "designation_id": designation_id,
        "skills": skill_ids,
        "is_active": True,
        "created_by": str(current_user["_id"]),
        "avatar_url": None,
        "last_login": None,
        "created_at": now,
        "updated_at": now,
    }

    try:
        result = users.insert_one(user_document)

    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered",
        )

    user_document["_id"] = result.inserted_id

    return serialize_user(user_document)


# =========================================
# LIST USERS - ADMIN ONLY
# =========================================

def list_users(
    role: Optional[ManagedUserRole] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 20,
) -> dict[str, Any]:

    users = get_users_collection()
    filters: dict[str, Any] = {}

    if role is not None:
        filters["role"] = normalize_role(role)

    if is_active is not None:
        filters["is_active"] = is_active

    if search and search.strip():
        pattern = {
            "$regex": re.escape(search.strip()),
            "$options": "i",
        }

        filters["$or"] = [
            {"name": pattern},
            {"email": pattern},
        ]

    total = users.count_documents(filters)

    user_documents = list(
        users.find(filters)
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )

    return {
        "items": [
            serialize_user(user)
            for user in user_documents
        ],
        "total": total,
        "skip": skip,
        "limit": limit,
    }


# =========================================
# GET USER DETAILS - ADMIN ONLY
# =========================================

def get_managed_user(user_id: str) -> dict[str, Any]:

    object_id = validate_user_id(user_id)

    users = get_users_collection()
    teams = get_teams_collection()
    projects = get_projects_collection()
    tasks = get_tasks_collection()
    activities = get_activities_collection()

    user = users.find_one({"_id": object_id})

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    user_id_variants = get_id_variants(object_id)

    # -------------------------------------
    # BASIC USER DETAILS AND SKILLS
    # -------------------------------------

    result = serialize_user_with_skill_names(user)

    result["designation"] = get_designation_name(
        user.get("designation_id")
    )

    # -------------------------------------
    # FIND USER TEAMS
    # -------------------------------------

    user_teams = list(
        teams.find(
            {
                "$or": [
                    {
                        "member_ids": {
                            "$in": user_id_variants
                        }
                    },
                    {
                        "team_leader_id": {
                            "$in": user_id_variants
                        }
                    },
                    {
                        "manager_id": {
                            "$in": user_id_variants
                        }
                    },
                ],
                "is_active": True,
            }
        ).sort("created_at", -1)
    )

    team_ids = [
        team["_id"]
        for team in user_teams
    ]

    # -------------------------------------
    # PRIMARY TEAM INFORMATION
    # -------------------------------------

    primary_team = user_teams[0] if user_teams else None

    team_details = {
        "id": None,
        "name": None,
        "team_leader": None,
        "team_manager": None,
    }

    if primary_team:
        team_details = {
            "id": str(primary_team["_id"]),
            "name": primary_team.get("name"),
            "team_leader": get_user_display_name(
                primary_team.get("team_leader_id")
            ),
            "team_manager": get_user_display_name(
                primary_team.get("manager_id")
            ),
        }

    result["team"] = team_details

    # -------------------------------------
    # TASKS ASSIGNED TO THIS USER
    # -------------------------------------

    assigned_tasks = list(
        tasks.find(
            {
                "assigned_member_ids": {
                    "$in": user_id_variants
                },
                "is_deleted": {"$ne": True},
            }
        ).sort("created_at", -1)
    )

    # -------------------------------------
    # FIND USER PROJECTS
    # -------------------------------------

    project_conditions = []

    # Projects belonging to the user's teams.
    if team_ids:
        project_conditions.append(
            {
                "team_ids": {
                    "$in": get_id_variants_many(team_ids)
                }
            }
        )

    # Projects managed by this user.
    project_conditions.append(
        {
            "manager_id": {
                "$in": user_id_variants
            }
        }
    )

    # Projects associated with the user's assigned tasks.
    task_project_ids = [
        task.get("project_id")
        for task in assigned_tasks
        if task.get("project_id") is not None
    ]

    if task_project_ids:
        project_conditions.append(
            {
                "_id": {
                    "$in": get_id_variants_many(task_project_ids)
                }
            }
        )

    project_documents = list(
        projects.find(
            {
                "$or": project_conditions
            }
        ).sort("created_at", -1)
    )

    # Remove duplicate projects.
    unique_projects = {
        str(project["_id"]): project
        for project in project_documents
    }

    project_documents = list(unique_projects.values())

    # -------------------------------------
    # PROJECT PERFORMANCE
    # -------------------------------------

    now = datetime.now(timezone.utc)

    current_projects = []
    completed_projects = []
    overdue_projects = 0

    for project in project_documents:
        project_id = project["_id"]

        # Count all non-deleted tasks in this project.
        project_tasks = list(
            tasks.find(
                {
                    "project_id": {
                        "$in": get_id_variants(project_id)
                    },
                    "is_deleted": {"$ne": True},
                },
                {
                    "status": 1,
                },
            )
        )

        total_project_tasks = len(project_tasks)

        completed_project_tasks = sum(
            1
            for task in project_tasks
            if task.get("status") == "completed"
        )

        deadline = normalize_datetime(
            project.get("deadline")
        )

        project_status = project.get("status", "planning")

        project_details = {
            "id": str(project_id),
            "name": project.get("name", "Unnamed Project"),
            "due_date": deadline,
            "status": project_status,
            "progress": project.get("progress", 0),
            "completed_tasks": completed_project_tasks,
            "total_tasks": total_project_tasks,
        }

        if project_status == "completed":
            completed_projects.append(project_details)

        elif project_status != "cancelled":
            current_projects.append(project_details)

            if deadline and deadline < now:
                overdue_projects += 1

    # -------------------------------------
    # TASK PERFORMANCE
    # -------------------------------------

    total_tasks = len(assigned_tasks)

    completed_statuses = {
        "completed",
    }

    pending_statuses = {
        "todo",
        "in_progress",
        "review",
        "changes_requested",
    }

    excluded_overdue_statuses = {
        "completed",
        "cancelled",
    }

    completed_tasks = sum(
        1
        for task in assigned_tasks
        if task.get("status") in completed_statuses
    )

    pending_tasks = sum(
        1
        for task in assigned_tasks
        if task.get("status") in pending_statuses
    )

    overdue_tasks = 0

    for task in assigned_tasks:
        task_status = task.get("status")

        if task_status in excluded_overdue_statuses:
            continue

        due_date = normalize_datetime(
            task.get("due_date")
        )

        if due_date and due_date < now:
            overdue_tasks += 1

    # -------------------------------------
    # PERFORMANCE OVERVIEW
    # -------------------------------------

    result["overview"] = {
        "total_projects": len(project_documents),
        "completed_projects": len(completed_projects),
        "ongoing_projects": len(current_projects),
        "overdue_projects": overdue_projects,
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "pending_tasks": pending_tasks,
        "overdue_tasks": overdue_tasks,
    }

    result["current_projects"] = current_projects
    result["completed_projects"] = completed_projects

    # -------------------------------------
    # RECENT ACTIVITIES
    # -------------------------------------

    recent_activity_documents = list(
        activities.find(
            {
                "user_id": {
                    "$in": user_id_variants
                }
            }
        ).sort("created_at", -1).limit(10)
    )

    result["recent_activities"] = [
        serialize_activity(activity)
        for activity in recent_activity_documents
    ]

    return result


# =========================================
# UPDATE USER - ADMIN ONLY
# =========================================

def update_user(
    user_id: str,
    user_data: UserUpdate,
) -> dict[str, Any]:

    object_id = validate_user_id(user_id)
    users = get_users_collection()

    target = users.find_one({"_id": object_id})

    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if target.get("role") == "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin accounts cannot be modified through user management",
        )

    update_data = user_data.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No update information provided",
        )

    if update_data.get("role") is not None:
        update_data["role"] = normalize_role(
            update_data["role"]
        )

    if "designation_id" in update_data:
        update_data["designation_id"] = validate_designation(
            update_data["designation_id"]
        )

    if "skills" in update_data:
        update_data["skills"] = validate_skills(
            update_data["skills"]
        )

    if update_data.get("email") is not None:
        email = str(update_data["email"]).strip().lower()

        existing = users.find_one(
            {
                "email": email,
                "_id": {"$ne": object_id},
            }
        )

        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email is already registered",
            )

        update_data["email"] = email

    if update_data.get("name") is not None:
        update_data["name"] = update_data["name"].strip()

    update_data["updated_at"] = datetime.now(timezone.utc)

    try:
        users.update_one(
            {"_id": object_id},
            {"$set": update_data},
        )

    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered",
        )

    updated_user = users.find_one({"_id": object_id})

    return serialize_user(updated_user)


# =========================================
# UPDATE USER STATUS - ADMIN ONLY
# =========================================

def update_user_status(
    user_id: str,
    status_data: UserStatusUpdate,
) -> dict[str, Any]:

    object_id = validate_user_id(user_id)
    users = get_users_collection()

    target = users.find_one({"_id": object_id})

    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    if target.get("role") == "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin account status cannot be changed here",
        )

    users.update_one(
        {"_id": object_id},
        {
            "$set": {
                "is_active": status_data.is_active,
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )

    updated_user = users.find_one({"_id": object_id})

    return serialize_user(updated_user)

# =========================================
# CURRENT USER PROFILE - GET
# =========================================

def get_current_user_profile(
    current_user: dict
) -> dict[str, Any]:

    user_id = current_user["_id"]

    user_id_variants = get_id_variants(user_id)

    # -------------------------------------
    # BASIC PROFILE
    # -------------------------------------

    result = serialize_user_with_skill_names(
        current_user
    )

    result["designation"] = get_designation_name(
        current_user.get("designation_id")
    )

    # -------------------------------------
    # FIND USER'S ACTIVE TEAM
    # -------------------------------------

    team = get_teams_collection().find_one(
        {
            "$or": [
                {
                    "member_ids": {
                        "$in": user_id_variants
                    }
                },
                {
                    "team_leader_id": {
                        "$in": user_id_variants
                    }
                },
                {
                    "manager_id": {
                        "$in": user_id_variants
                    }
                }
            ],
            "is_active": True
        },
        sort=[("created_at", -1)]
    )

    team_details = {
        "id": None,
        "name": None,
        "team_leader": None,
        "team_manager": None
    }

    department = None

    # -------------------------------------
    # TEAM INFORMATION
    # -------------------------------------

    if team:

        team_details = {
            "id": str(team["_id"]),
            "name": team.get("name"),
            "team_leader": get_user_display_name(
                team.get("team_leader_id")
            ),
            "team_manager": get_user_display_name(
                team.get("manager_id")
            )
        }

        department_id = team.get("department_id")

        if department_id:

            department = get_departments_collection().find_one(
                {
                    "_id": {
                        "$in": get_id_variants(
                            department_id
                        )
                    }
                }
            )

    # -------------------------------------
    # DEPARTMENT FALLBACK
    # Handles department managers and
    # team leaders without an active team.
    # -------------------------------------

    if not department:

        department = get_departments_collection().find_one(
            {
                "$or": [
                    {
                        "manager_id": {
                            "$in": user_id_variants
                        }
                    },
                    {
                        "team_leader_id": {
                            "$in": user_id_variants
                        }
                    }
                ]
            }
        )

    department_details = {
        "id": None,
        "name": None,
        "description": None
    }

    if department:

        department_details = {
            "id": str(department["_id"]),
            "name": department.get("name"),
            "description": department.get("description")
        }

    # -------------------------------------
    # FINAL PROFILE
    # -------------------------------------

    result["department"] = department_details
    result["team"] = team_details

    return result


# =========================================
# CURRENT USER PROFILE - UPDATE
# =========================================

def update_current_user_profile(
    current_user: dict,
    profile_data
) -> dict[str, Any]:

    users = get_users_collection()

    user_id = current_user["_id"]

    update_data = profile_data.model_dump(
        exclude_unset=True
    )

    if not update_data:

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No profile information provided"
        )

    # Only fields defined in UserProfileUpdate
    # can reach this update operation.

    if "name" in update_data:

        if update_data["name"] is not None:

            update_data["name"] = (
                update_data["name"].strip()
            )

    if "phone" in update_data:

        if update_data["phone"] is not None:

            update_data["phone"] = (
                update_data["phone"].strip() or None
            )

    if "avatar_url" in update_data:

        if update_data["avatar_url"] is not None:

            update_data["avatar_url"] = (
                update_data["avatar_url"].strip() or None
            )

    update_data["updated_at"] = datetime.now(
        timezone.utc
    )

    users.update_one(
        {"_id": user_id},
        {
            "$set": update_data
        }
    )

    updated_user = users.find_one(
        {"_id": user_id}
    )

    if not updated_user:

        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User profile not found"
        )

    return get_current_user_profile(
        updated_user
    )

# =========================================
# MANAGER TEAM MEMBER ACCESS
# =========================================

def get_manager_member_scope(current_user: dict) -> tuple[list, list]:
    """
    Return active teams and member IDs belonging to the
    current manager. Never return members from another manager.
    """
    if normalize_role(current_user.get("role")) != "team_manager":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only team managers can access this resource",
        )

    manager_ids = get_id_variants(current_user["_id"])

    teams = list(
        get_teams_collection().find({
            "manager_id": {"$in": manager_ids},
            "is_active": True,
        }).sort("created_at", -1)
    )

    member_ids = []
    seen = set()

    for team in teams:
        for member_id in team.get("member_ids", []):
            key = str(member_id)
            if key not in seen:
                seen.add(key)
                member_ids.append(member_id)

    return teams, member_ids


def get_manager_member_task_data(
    member_id,
    team_ids: list,
) -> list[dict]:
    """Return only tasks assigned to this member in manager teams."""
    if not team_ids:
        return []

    return list(
        get_tasks_collection().find({
            "team_id": {"$in": get_id_variants_many(team_ids)},
            "assigned_member_ids": {
                "$in": get_id_variants(member_id)
            },
            "is_deleted": {"$ne": True},
        }).sort("created_at", -1)
    )


def build_manager_member_summary(
    user: dict,
    teams: list,
    team_ids: list,
) -> dict:
    """Build a safe directory row with manager-scoped performance."""
    member_id = user["_id"]

    member_teams = [
        team for team in teams
        if any(
            str(item) == str(member_id)
            for item in team.get("member_ids", [])
        )
    ]

    tasks = get_manager_member_task_data(member_id, team_ids)

    now = datetime.now(timezone.utc)

    completed = sum(
        1 for task in tasks
        if task.get("status") == "completed"
    )

    in_progress = sum(
        1 for task in tasks
        if task.get("status") == "in_progress"
    )

    in_review = sum(
        1 for task in tasks
        if task.get("status") == "review"
    )

    overdue = 0

    for task in tasks:
        if task.get("status") in {"completed", "cancelled"}:
            continue

        due_date = normalize_datetime(task.get("due_date"))

        if due_date and due_date < now:
            overdue += 1

    designation = get_designation_name(
        user.get("designation_id")
    )

    return {
        "id": str(member_id),
        "name": get_display_name(user),
        "email": user.get("email"),
        "phone": user.get("phone"),
        "role": user.get("role"),
        "designation_id": (
            str(user["designation_id"])
            if user.get("designation_id") else None
        ),
        "designation": designation,
        "skills": [str(item) for item in user.get("skills", [])],
        "skill_details": serialize_user_with_skill_names(
            user
        ).get("skill_details", []),
        "is_active": user.get("is_active", False),
        "avatar_url": user.get("avatar_url"),
        "last_login": user.get("last_login"),
        "created_at": user.get("created_at"),
        "teams": [
            {
                "id": str(team["_id"]),
                "name": team.get("name"),
                "team_leader": get_user_display_name(
                    team.get("team_leader_id")
                ),
            }
            for team in member_teams
        ],
        "overview": {
            "total_tasks": len(tasks),
            "completed_tasks": completed,
            "in_progress_tasks": in_progress,
            "review_tasks": in_review,
            "overdue_tasks": overdue,
        },
    }


# =========================================
# MANAGER - LIST TEAM MEMBERS
# =========================================

def list_manager_members(
    current_user: dict,
    search: Optional[str] = None,
    team_id: Optional[str] = None,
    designation_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    skip: int = 0,
    limit: int = 20,
) -> dict[str, Any]:

    teams, member_ids = get_manager_member_scope(current_user)

    if not member_ids:
        return {
            "items": [],
            "total": 0,
            "skip": skip,
            "limit": limit,
            "summary": {
                "total_members": 0,
                "active_members": 0,
                "inactive_members": 0,
                "total_tasks": 0,
                "completed_tasks": 0,
                "overdue_tasks": 0,
            },
        }

    # Restrict the team filter to this manager's teams.
    scoped_teams = teams

    if team_id:
        if not ObjectId.is_valid(team_id):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid team ID",
            )

        scoped_teams = [
            team for team in teams
            if str(team["_id"]) == team_id
        ]

        if not scoped_teams:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Team not found in your managed teams",
            )

    scoped_team_ids = [team["_id"] for team in scoped_teams]

    scoped_member_ids = []
    seen = set()

    for team in scoped_teams:
        for item in team.get("member_ids", []):
            key = str(item)
            if key not in seen:
                seen.add(key)
                scoped_member_ids.append(item)

    filters: dict[str, Any] = {
        "_id": {"$in": get_id_variants_many(scoped_member_ids)},
        "role": "member",
    }

    if is_active is not None:
        filters["is_active"] = is_active

    if designation_id:
        if not ObjectId.is_valid(designation_id):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid designation ID",
            )

        filters["designation_id"] = {
            "$in": get_id_variants(designation_id)
        }

    if search and search.strip():
        pattern = {
            "$regex": re.escape(search.strip()),
            "$options": "i",
        }

        filters["$or"] = [
            {"name": pattern},
            {"email": pattern},
            {"phone": pattern},
        ]

    users_collection = get_users_collection()

    total = users_collection.count_documents(filters)

    user_documents = list(
        users_collection.find(filters)
        .sort("name", 1)
        .skip(skip)
        .limit(limit)
    )

    items = [
        build_manager_member_summary(
            user,
            scoped_teams,
            scoped_team_ids,
        )
        for user in user_documents
    ]

    # Summary covers all members in the selected team scope,
    # not only the current page.
    all_users = list(
        users_collection.find({
            "_id": {
                "$in": get_id_variants_many(scoped_member_ids)
            },
            "role": "member",
        })
    )

    active_members = sum(
        1 for user in all_users
        if user.get("is_active", False)
    )

    total_tasks = 0
    completed_tasks = 0
    overdue_tasks = 0

    for user in all_users:
        tasks = get_manager_member_task_data(
            user["_id"],
            scoped_team_ids,
        )

        total_tasks += len(tasks)

        for task in tasks:
            if task.get("status") == "completed":
                completed_tasks += 1

            if task.get("status") not in {"completed", "cancelled"}:
                due_date = normalize_datetime(
                    task.get("due_date")
                )

                if due_date and due_date < datetime.now(timezone.utc):
                    overdue_tasks += 1

    return {
        "items": items,
        "total": total,
        "skip": skip,
        "limit": limit,
        "summary": {
            "total_members": len(all_users),
            "active_members": active_members,
            "inactive_members": len(all_users) - active_members,
            "total_tasks": total_tasks,
            "completed_tasks": completed_tasks,
            "overdue_tasks": overdue_tasks,
        },
    }


# =========================================
# MANAGER - MEMBER DETAILS
# =========================================

def get_manager_member_details(
    user_id: str,
    current_user: dict,
) -> dict[str, Any]:

    teams, member_ids = get_manager_member_scope(current_user)

    object_id = validate_user_id(user_id)

    # Membership check before retrieving any profile information.
    if not any(str(item) == str(object_id) for item in member_ids):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member not found in your managed teams",
        )

    user = get_users_collection().find_one({
        "_id": object_id,
        "role": "member",
    })

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member not found",
        )

    member_teams = [
        team for team in teams
        if any(
            str(item) == str(object_id)
            for item in team.get("member_ids", [])
        )
    ]

    team_ids = [team["_id"] for team in member_teams]

    result = serialize_user_with_skill_names(user)

    result["designation"] = get_designation_name(
        user.get("designation_id")
    )

    result["teams"] = [
        {
            "id": str(team["_id"]),
            "name": team.get("name"),
            "description": team.get("description"),
            "team_leader": get_user_display_name(
                team.get("team_leader_id")
            ),
            "team_manager": get_user_display_name(
                team.get("manager_id")
            ),
        }
        for team in member_teams
    ]

    tasks = get_manager_member_task_data(
        object_id,
        team_ids,
    )

    now = datetime.now(timezone.utc)

    completed_tasks = sum(
        1 for task in tasks
        if task.get("status") == "completed"
    )

    pending_tasks = sum(
        1 for task in tasks
        if task.get("status") in {
            "todo",
            "in_progress",
            "review",
            "changes_requested",
        }
    )

    overdue_tasks = 0

    for task in tasks:
        if task.get("status") in {"completed", "cancelled"}:
            continue

        due_date = normalize_datetime(task.get("due_date"))

        if due_date and due_date < now:
            overdue_tasks += 1

    # Only projects associated with this member's managed teams.
    project_documents = list(
        get_projects_collection().find({
            "team_ids": {
                "$in": get_id_variants_many(team_ids)
            }
        }).sort("created_at", -1)
    ) if team_ids else []

    project_details = []

    for project in project_documents:
        project_tasks = [
            task for task in tasks
            if str(task.get("project_id")) == str(project["_id"])
        ]

        project_completed = sum(
            1 for task in project_tasks
            if task.get("status") == "completed"
        )

        project_details.append({
            "id": str(project["_id"]),
            "name": project.get("name", "Unnamed Project"),
            "status": project.get("status", "planning"),
            "progress": project.get("progress", 0),
            "deadline": normalize_datetime(
                project.get("deadline")
            ),
            "total_tasks": len(project_tasks),
            "completed_tasks": project_completed,
        })

    task_details = []

    for task in tasks[:50]:
        task_details.append({
            "id": str(task["_id"]),
            "title": task.get("title"),
            "description": task.get("description"),
            "project_id": (
                str(task["project_id"])
                if task.get("project_id") else None
            ),
            "team_id": (
                str(task["team_id"])
                if task.get("team_id") else None
            ),
            "priority": task.get("priority"),
            "status": task.get("status"),
            "progress": task.get("progress", 0),
            "due_date": normalize_datetime(
                task.get("due_date")
            ),
            "created_at": normalize_datetime(
                task.get("created_at")
            ),
            "submission": make_json_safe(
                task.get("submission")
            ),
            "review_note": task.get("review_note"),
        })

    # Activities are limited to the member's tasks/projects
    # within the current manager's team scope.
    task_ids = [task["_id"] for task in tasks]
    project_ids = [project["_id"] for project in project_documents]

    activity_conditions = []

    if task_ids:
        activity_conditions.append({
            "task_id": {
                "$in": get_id_variants_many(task_ids)
            }
        })

    if project_ids:
        activity_conditions.append({
            "project_id": {
                "$in": get_id_variants_many(project_ids)
            }
        })

    activities = []

    if activity_conditions:
        activity_documents = list(
            get_activities_collection().find({
                "user_id": {
                    "$in": get_id_variants(object_id)
                },
                "$or": activity_conditions,
            }).sort("created_at", -1).limit(10)
        )

        activities = [
            serialize_activity(item)
            for item in activity_documents
        ]

    result["overview"] = {
        "total_projects": len(project_details),
        "total_tasks": len(tasks),
        "completed_tasks": completed_tasks,
        "pending_tasks": pending_tasks,
        "overdue_tasks": overdue_tasks,
    }

    result["projects"] = project_details
    result["tasks"] = task_details
    result["recent_activities"] = activities

    return result
# =========================================
# TEAM LEADER - MEMBER DETAILS ACCESS
# =========================================

def get_team_leader_member_details(
    user_id: str,
    current_user: dict,
) -> dict[str, Any]:
    """
    Return full details for a member belonging to
    one of the current Team Leader's assigned teams.

    Team Leaders cannot access arbitrary users or
    members belonging to other teams.
    """

    if normalize_role(current_user.get("role")) != "team_leader":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only team leaders can access this resource",
        )

    object_id = validate_user_id(user_id)

    leader_id_variants = get_id_variants(
        current_user["_id"]
    )

    # -------------------------------------
    # FIND TEAMS LED BY CURRENT USER
    # -------------------------------------

    leader_teams = list(
        get_teams_collection().find({
            "team_leader_id": {
                "$in": leader_id_variants
            }
        }).sort("created_at", -1)
    )

    # A Team Leader can only access members
    # belonging to their own assigned teams.
    member_teams = [
        team
        for team in leader_teams
        if any(
            str(member_id) == str(object_id)
            for member_id in team.get("member_ids", [])
        )
    ]

    if not member_teams:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member not found in your assigned teams",
        )

    # -------------------------------------
    # FIND MEMBER
    # -------------------------------------

    user = get_users_collection().find_one({
        "_id": object_id,
        "role": "member",
    })

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Member not found",
        )

    # -------------------------------------
    # BASIC MEMBER INFORMATION
    # -------------------------------------

    result = serialize_user_with_skill_names(user)

    result["designation"] = get_designation_name(
        user.get("designation_id")
    )

    # -------------------------------------
    # MEMBER TEAM INFORMATION
    # -------------------------------------

    team_ids = [
        team["_id"]
        for team in member_teams
    ]

    result["teams"] = [
        {
            "id": str(team["_id"]),
            "name": team.get("name"),
            "description": team.get("description"),
            "team_leader": get_user_display_name(
                team.get("team_leader_id")
            ),
            "team_manager": get_user_display_name(
                team.get("manager_id")
            ),
        }
        for team in member_teams
    ]

    # -------------------------------------
    # TASKS ASSIGNED TO MEMBER
    # WITHIN THEIR TEAM SCOPE
    # -------------------------------------

    member_tasks = list(
        get_tasks_collection().find({
            "team_id": {
                "$in": get_id_variants_many(team_ids)
            },
            "assigned_member_ids": {
                "$in": get_id_variants(object_id)
            },
            "is_deleted": {"$ne": True},
        }).sort("created_at", -1)
    )

    now = datetime.now(timezone.utc)

    completed_tasks = sum(
        1
        for task in member_tasks
        if task.get("status") == "completed"
    )

    pending_tasks = sum(
        1
        for task in member_tasks
        if task.get("status") in {
            "todo",
            "in_progress",
            "review",
            "changes_requested",
        }
    )

    overdue_tasks = 0

    for task in member_tasks:
        if task.get("status") in {
            "completed",
            "cancelled",
        }:
            continue

        due_date = normalize_datetime(
            task.get("due_date")
        )

        if due_date and due_date < now:
            overdue_tasks += 1

    # -------------------------------------
    # PROJECTS ASSOCIATED WITH MEMBER TEAMS
    # -------------------------------------

    project_documents = list(
        get_projects_collection().find({
            "team_ids": {
                "$in": get_id_variants_many(team_ids)
            }
        }).sort("created_at", -1)
    )

    current_projects = []
    completed_projects = []

    for project in project_documents:
        project_id = project["_id"]

        # Count only tasks assigned to this member
        # within this project's team scope.
        project_tasks = [
            task
            for task in member_tasks
            if str(task.get("project_id")) == str(project_id)
        ]

        project_completed_tasks = sum(
            1
            for task in project_tasks
            if task.get("status") == "completed"
        )

        project_details = {
            "id": str(project_id),
            "name": project.get(
                "name",
                "Unnamed Project",
            ),
            "due_date": normalize_datetime(
                project.get("deadline")
            ),
            "status": project.get(
                "status",
                "planning",
            ),
            "progress": project.get("progress", 0),
            "completed_tasks": project_completed_tasks,
            "total_tasks": len(project_tasks),
        }

        project_status = str(
            project.get("status", "planning")
        ).lower()

        if project_status == "completed":
            completed_projects.append(project_details)

        elif project_status != "cancelled":
            current_projects.append(project_details)

    # -------------------------------------
    # PERFORMANCE OVERVIEW
    # -------------------------------------

    result["overview"] = {
        "total_projects": len(project_documents),
        "ongoing_projects": len(current_projects),
        "completed_projects": len(completed_projects),
        "total_tasks": len(member_tasks),
        "completed_tasks": completed_tasks,
        "pending_tasks": pending_tasks,
        "overdue_tasks": overdue_tasks,
    }

    result["current_projects"] = current_projects
    result["completed_projects"] = completed_projects

    return result