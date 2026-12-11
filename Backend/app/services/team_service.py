from datetime import datetime, timezone
from typing import Any, Iterable, Optional

from bson import ObjectId
from fastapi import HTTPException

from app.database.connection import database

from app.schemas.team import (
    TeamCreate,
    TeamUpdate,
    TeamLeaderUpdate,
    TeamMembersUpdate,
    TeamStatusUpdate,
)


# =====================================================
# CONSTANTS
# =====================================================

ROLE_ADMIN = "admin"
ROLE_MANAGER = "team_manager"
ROLE_LEADER = "team_leader"
ROLE_MEMBER = "member"

MANAGE_ROLES = {ROLE_ADMIN, ROLE_MANAGER}

# Never load password fields when reading users.
USER_PROJECTION = {
    "password": 0,
    "hashed_password": 0,
}


# =====================================================
# DATABASE COLLECTIONS
# =====================================================

def get_collection(name: str):
    if database.db is None:
        raise HTTPException(
            status_code=503,
            detail="Database connection is unavailable",
        )

    return database.db[name]


def get_teams_collection():
    return get_collection("teams")


def get_users_collection():
    return get_collection("users")


def get_departments_collection():
    return get_collection("departments")


def get_designations_collection():
    return get_collection("designations")


def get_skills_collection():
    return get_collection("skills")


# =====================================================
# COMMON HELPERS
# =====================================================

def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def to_object_id(value: Any, field_name: str = "ID") -> ObjectId:
    if isinstance(value, ObjectId):
        return value

    if not ObjectId.is_valid(str(value)):
        raise HTTPException(
            status_code=400,
            detail=f"Invalid {field_name}",
        )

    return ObjectId(str(value))


def safe_object_id(value: Any) -> Optional[ObjectId]:
    """
    Convert a value to ObjectId without raising an exception.

    Useful when serializing legacy records that may contain
    invalid or outdated references.
    """
    if isinstance(value, ObjectId):
        return value

    if value and ObjectId.is_valid(str(value)):
        return ObjectId(str(value))

    return None


def str_or_none(value: Any) -> Optional[str]:
    return str(value) if value else None


def current_user_id(current_user: dict) -> ObjectId:
    return to_object_id(
        current_user.get("_id"),
        "Current user ID",
    )


def ids_match(first: Any, second: Any) -> bool:
    """Compare ObjectId and string representations safely."""
    if first is None or second is None:
        return False

    return str(first) == str(second)


def id_query_values(value: ObjectId) -> list:
    """
    Support both ObjectId and string references in queries.
    New records should continue using ObjectId.
    """
    return [value, str(value)]


def ids_query_values(values: Iterable[ObjectId]) -> list:
    """Same as id_query_values, for many IDs at once."""
    values = list(values)
    return values + [str(value) for value in values]


def require_manage_role(current_user: dict, detail: str) -> None:
    if current_user.get("role") not in MANAGE_ROLES:
        raise HTTPException(
            status_code=403,
            detail=detail,
        )


# =====================================================
# USER HELPERS
# =====================================================

def get_user_name(user: Optional[dict]) -> str:
    if not user:
        return "Unknown User"

    return (
        user.get("name")
        or user.get("full_name")
        or "Unknown User"
    )


def parse_skill_refs(user: dict) -> list[tuple[str, Any]]:
    """
    Read a user's skills in their original order.

    Returns ("id", ObjectId) or ("name", str) entries.
    Supports skills stored as:
    - ObjectId
    - ObjectId string
    - Dictionary containing id / _id
    - Dictionary containing name
    - Plain skill name
    """

    raw_skills = user.get("skills") or []

    if not isinstance(raw_skills, list):
        return []

    refs = []

    for skill in raw_skills:

        if isinstance(skill, dict):
            skill_name = skill.get("name")

            if skill_name:
                refs.append(("name", str(skill_name)))
                continue

            object_id = safe_object_id(
                skill.get("id") or skill.get("_id")
            )

            if object_id:
                refs.append(("id", object_id))

            continue

        object_id = safe_object_id(skill)

        if object_id:
            refs.append(("id", object_id))

        elif isinstance(skill, str) and skill.strip():
            refs.append(("name", skill.strip()))

    return refs


def load_user_context(users: Iterable[dict]) -> dict[str, dict]:
    """
    Load designations and skills for many users in two queries
    instead of querying once per user.
    """

    users = list(users)

    designation_ids = {
        object_id
        for user in users
        if (object_id := safe_object_id(user.get("designation_id")))
    }

    skill_ids = {
        value
        for user in users
        for kind, value in parse_skill_refs(user)
        if kind == "id"
    }

    designations = {}

    if designation_ids:
        designations = {
            str(document["_id"]): document
            for document in get_designations_collection().find(
                {"_id": {"$in": list(designation_ids)}},
                {"name": 1, "department_id": 1, "is_active": 1},
            )
        }

    skills = {}

    if skill_ids:
        skills = {
            str(document["_id"]): document.get("name")
            for document in get_skills_collection().find(
                {"_id": {"$in": list(skill_ids)}},
                {"name": 1},
            )
        }

    return {
        "designations": designations,
        "skills": skills,
    }


def resolve_designation_name(user: dict, context: dict) -> Optional[str]:
    designation_id = safe_object_id(user.get("designation_id"))

    if not designation_id:
        return None

    designation = context["designations"].get(str(designation_id))

    return designation.get("name") if designation else None


def resolve_skill_names(user: dict, context: dict) -> list[str]:
    names = []

    for kind, value in parse_skill_refs(user):
        if kind == "name":
            name = value
        else:
            name = context["skills"].get(str(value))

        # Remove duplicates while keeping order.
        if name and str(name) not in names:
            names.append(str(name))

    return names


def get_user_designation(user: dict) -> Optional[str]:
    """Single-user helper. Prefer load_user_context for lists."""
    return resolve_designation_name(user, load_user_context([user]))


def get_user_skills(user: dict) -> list[str]:
    """Single-user helper. Prefer load_user_context for lists."""
    return resolve_skill_names(user, load_user_context([user]))


def build_member_summary(user: dict, context: dict) -> dict[str, Any]:
    return {
        "id": str(user["_id"]),
        "name": get_user_name(user),
        "email": user.get("email"),
        "phone": user.get("phone"),
        "designation": resolve_designation_name(user, context),
        "skills": resolve_skill_names(user, context),
        "is_active": user.get("is_active"),
        "avatar_url": user.get("avatar_url"),
    }


# =====================================================
# TEAM SERIALIZATION
# =====================================================

def _serialize_team(
    team: dict,
    departments: dict[str, dict],
    users: dict[str, dict],
    context: dict,
) -> dict[str, Any]:

    result = dict(team)

    # -------------------------------------------------
    # Team and relationship IDs
    # -------------------------------------------------

    team_id = result.pop("_id", None)
    result["id"] = str_or_none(team_id)

    department_id = team.get("department_id")
    manager_id = team.get("manager_id")
    team_leader_id = team.get("team_leader_id")
    member_ids = team.get("member_ids") or []

    result["department_id"] = str_or_none(department_id)
    result["manager_id"] = str_or_none(manager_id)
    result["team_leader_id"] = str_or_none(team_leader_id)
    result["member_ids"] = [
        str(member_id)
        for member_id in member_ids
        if member_id
    ]

    # -------------------------------------------------
    # Department
    # -------------------------------------------------

    department = (
        departments.get(str(department_id))
        if department_id
        else None
    )

    result["department_name"] = (
        department.get("name") if department else None
    )

    # -------------------------------------------------
    # Manager
    # -------------------------------------------------

    manager = users.get(str(manager_id)) if manager_id else None

    if manager and manager.get("role") != ROLE_MANAGER:
        manager = None

    result["manager_name"] = (
        get_user_name(manager) if manager else None
    )

    # -------------------------------------------------
    # Team Leader
    # -------------------------------------------------

    leader = users.get(str(team_leader_id)) if team_leader_id else None

    if leader and leader.get("role") != ROLE_LEADER:
        leader = None

    if leader:
        result["team_leader_name"] = get_user_name(leader)
        result["team_leader"] = {
            "id": str(leader["_id"]),
            "name": get_user_name(leader),
            "designation": resolve_designation_name(leader, context),
        }
    else:
        result["team_leader_name"] = None
        result["team_leader"] = None

    # -------------------------------------------------
    # Members (original order preserved)
    # -------------------------------------------------

    members = []
    seen = set()

    for member_id in member_ids:
        key = str(member_id)

        if key in seen:
            continue

        seen.add(key)
        member = users.get(key)

        if member and member.get("role") == ROLE_MEMBER:
            members.append(build_member_summary(member, context))

    result["members"] = members
    result["member_count"] = len(members)

    return result


def serialize_teams(teams: list[dict]) -> list[dict[str, Any]]:
    """
    Serialize many teams with a fixed number of queries:
    departments, users, designations and skills are each
    loaded once for the whole list.
    """

    teams = [team for team in teams if team]

    if not teams:
        return []

    department_ids = set()
    user_ids = set()

    for team in teams:
        department_id = safe_object_id(team.get("department_id"))

        if department_id:
            department_ids.add(department_id)

        for key in ("manager_id", "team_leader_id"):
            user_id = safe_object_id(team.get(key))

            if user_id:
                user_ids.add(user_id)

        for member_id in team.get("member_ids") or []:
            user_id = safe_object_id(member_id)

            if user_id:
                user_ids.add(user_id)

    departments = {}

    if department_ids:
        departments = {
            str(document["_id"]): document
            for document in get_departments_collection().find(
                {"_id": {"$in": list(department_ids)}},
                {"name": 1},
            )
        }

    users = {}

    if user_ids:
        users = {
            str(document["_id"]): document
            for document in get_users_collection().find(
                {"_id": {"$in": list(user_ids)}},
                USER_PROJECTION,
            )
        }

    context = load_user_context(users.values())

    return [
        _serialize_team(team, departments, users, context)
        for team in teams
    ]


def serialize_team(team: dict) -> dict[str, Any]:
    return serialize_teams([team])[0]


# =====================================================
# DEPARTMENT HELPERS
# =====================================================

def get_department_by_id(department_id: Any) -> dict:
    department_object_id = to_object_id(
        department_id,
        "Department ID",
    )

    department = get_departments_collection().find_one({
        "_id": department_object_id,
        "is_active": True,
    })

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Active department not found",
        )

    return department


def get_manager_department(manager_id: Any) -> dict:
    """
    A manager must be assigned to an active department.
    The department's manager_id determines the relationship.
    """

    manager_object_id = to_object_id(
        manager_id,
        "Manager ID",
    )

    manager = get_users_collection().find_one(
        {
            "_id": manager_object_id,
            "role": ROLE_MANAGER,
            "is_active": True,
        },
        {"_id": 1},
    )

    if not manager:
        raise HTTPException(
            status_code=404,
            detail="Active Team Manager not found",
        )

    department = get_departments_collection().find_one({
        "manager_id": {"$in": id_query_values(manager_object_id)},
        "is_active": True,
    })

    if not department:
        raise HTTPException(
            status_code=400,
            detail="Team Manager is not assigned to an active department",
        )

    return department


# =====================================================
# DEPARTMENT LEADER VALIDATION
# =====================================================

def validate_department_leader(
    department: dict,
    team_leader_id: Any,
) -> ObjectId:
    """
    Only the Team Leader assigned to this department
    can lead its teams.
    """

    leader_object_id = to_object_id(
        team_leader_id,
        "Team Leader ID",
    )

    assigned_leader_id = safe_object_id(
        department.get("team_leader_id")
    )

    if not assigned_leader_id:
        raise HTTPException(
            status_code=400,
            detail="This department has no assigned Team Leader",
        )

    if leader_object_id != assigned_leader_id:
        raise HTTPException(
            status_code=400,
            detail="Team Leader is not assigned to this department",
        )

    leader = get_users_collection().find_one(
        {
            "_id": leader_object_id,
            "role": ROLE_LEADER,
            "is_active": True,
        },
        {"_id": 1},
    )

    if not leader:
        raise HTTPException(
            status_code=404,
            detail="Active Team Leader not found",
        )

    return leader_object_id


# =====================================================
# MEMBER VALIDATION
# =====================================================

def validate_members(
    member_ids: list[str],
    department_id: Any,
    team_leader_id: Any,
) -> list[ObjectId]:
    """
    Members do not store department_id directly.
    Their department comes from:
    Member -> designation_id -> designation -> department_id
    """

    department_object_id = to_object_id(
        department_id,
        "Department ID",
    )

    leader_object_id = to_object_id(
        team_leader_id,
        "Team Leader ID",
    )

    object_ids = [
        to_object_id(member_id, "Member ID")
        for member_id in member_ids
    ]

    if len(object_ids) != len(set(object_ids)):
        raise HTTPException(
            status_code=400,
            detail="Duplicate member IDs are not allowed",
        )

    if leader_object_id in object_ids:
        raise HTTPException(
            status_code=400,
            detail="Team Leader cannot be added as a team member",
        )

    if not object_ids:
        return []

    # Load all members in one query.
    members = {
        str(document["_id"]): document
        for document in get_users_collection().find(
            {
                "_id": {"$in": object_ids},
                "role": ROLE_MEMBER,
                "is_active": True,
            },
            {"name": 1, "full_name": 1, "designation_id": 1},
        )
    }

    for member_object_id in object_ids:
        if str(member_object_id) not in members:
            raise HTTPException(
                status_code=400,
                detail=f"Active Member not found: {member_object_id}",
            )

    # Load all their designations in one query.
    designation_ids = {
        object_id
        for member in members.values()
        if (object_id := safe_object_id(member.get("designation_id")))
    }

    designations = {}

    if designation_ids:
        designations = {
            str(document["_id"]): document
            for document in get_designations_collection().find(
                {
                    "_id": {"$in": list(designation_ids)},
                    "is_active": True,
                },
                {"department_id": 1},
            )
        }

    for member_object_id in object_ids:
        member = members[str(member_object_id)]
        member_name = get_user_name(member)

        if not member.get("designation_id"):
            raise HTTPException(
                status_code=400,
                detail=f"Member {member_name} has no designation",
            )

        designation_id = safe_object_id(member.get("designation_id"))
        designation = (
            designations.get(str(designation_id))
            if designation_id
            else None
        )

        if not designation:
            raise HTTPException(
                status_code=400,
                detail=f"Active designation not found for {member_name}",
            )

        member_department_id = safe_object_id(
            designation.get("department_id")
        )

        if not member_department_id:
            raise HTTPException(
                status_code=400,
                detail=f"Designation has no valid department for {member_name}",
            )

        if member_department_id != department_object_id:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Member {member_name} does not belong "
                    "to this team's department"
                ),
            )

    return object_ids


# =====================================================
# TEAM ACCESS CONTROL
# =====================================================

def get_accessible_team(
    team_id: str,
    current_user: dict,
) -> dict:

    team_object_id = to_object_id(
        team_id,
        "Team ID",
    )

    team = get_teams_collection().find_one({
        "_id": team_object_id,
    })

    if not team:
        raise HTTPException(
            status_code=404,
            detail="Team not found",
        )

    role = current_user.get("role")
    user_id = current_user_id(current_user)

    if role == ROLE_ADMIN:
        return team

    if role == ROLE_MANAGER:
        if not ids_match(team.get("manager_id"), user_id):
            raise HTTPException(
                status_code=403,
                detail="You cannot access another manager's team",
            )

        return team

    if role == ROLE_LEADER:
        if not ids_match(team.get("team_leader_id"), user_id):
            raise HTTPException(
                status_code=403,
                detail="You are not assigned as the leader of this team",
            )

        return team

    if role == ROLE_MEMBER:
        member_ids = team.get("member_ids") or []

        if not any(ids_match(member_id, user_id) for member_id in member_ids):
            raise HTTPException(
                status_code=403,
                detail="You are not a member of this team",
            )

        return team

    raise HTTPException(
        status_code=403,
        detail="You do not have permission to access this team",
    )


def get_team_for_update(team_id: str) -> dict:
    """Re-read a team after an update and serialize it."""
    updated = get_teams_collection().find_one({
        "_id": to_object_id(team_id, "Team ID"),
    })

    if not updated:
        raise HTTPException(
            status_code=404,
            detail="Team not found",
        )

    return serialize_team(updated)


# =====================================================
# MANAGER CONTEXT (for the Create Team form)
# =====================================================

def get_manager_context(
    manager_id: str,
    current_user: dict,
) -> dict[str, Any]:
    """
    Return the manager's department and its assigned Team Leader,
    so the form can auto-fill the leader instead of guessing.
    """

    require_manage_role(
        current_user,
        "Only Admins and Team Managers can view this information",
    )

    if (
        current_user.get("role") == ROLE_MANAGER
        and not ids_match(manager_id, current_user_id(current_user))
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only view your own department",
        )

    department = get_manager_department(manager_id)

    team_leader = None
    leader_id = safe_object_id(department.get("team_leader_id"))

    if leader_id:
        leader = get_users_collection().find_one(
            {
                "_id": leader_id,
                "role": ROLE_LEADER,
                "is_active": True,
            },
            USER_PROJECTION,
        )

        if leader:
            context = load_user_context([leader])

            team_leader = {
                "id": str(leader["_id"]),
                "name": get_user_name(leader),
                "designation": resolve_designation_name(leader, context),
            }

    return {
        "manager_id": str(to_object_id(manager_id, "Manager ID")),
        "department_id": str(department["_id"]),
        "department_name": department.get("name"),
        "team_leader": team_leader,
    }


# =====================================================
# ELIGIBLE MEMBERS (for the Manage Members modal)
# =====================================================

def list_eligible_members(
    team_id: str,
    current_user: dict,
) -> list[dict[str, Any]]:
    """
    Active members whose designation belongs to the team's
    department and who are not already on the team.
    """

    require_manage_role(
        current_user,
        "You do not have permission to manage team members",
    )

    team = get_accessible_team(
        team_id,
        current_user,
    )

    department_id = safe_object_id(team.get("department_id"))

    if not department_id:
        return []

    designation_ids = [
        document["_id"]
        for document in get_designations_collection().find(
            {
                "department_id": {"$in": id_query_values(department_id)},
                "is_active": True,
            },
            {"_id": 1},
        )
    ]

    if not designation_ids:
        return []

    existing_ids = {
        str(member_id)
        for member_id in team.get("member_ids") or []
    }

    leader_id = str_or_none(team.get("team_leader_id"))

    users = [
        user
        for user in get_users_collection().find(
            {
                "role": ROLE_MEMBER,
                "is_active": True,
                "designation_id": {
                    "$in": ids_query_values(designation_ids),
                },
            },
            USER_PROJECTION,
        ).sort("name", 1)
        if str(user["_id"]) not in existing_ids
        and str(user["_id"]) != leader_id
    ]

    context = load_user_context(users)

    return [
        build_member_summary(user, context)
        for user in users
    ]


# =====================================================
# CREATE TEAM
# =====================================================

def create_team(
    team_data: TeamCreate,
    current_user: dict,
) -> dict[str, Any]:

    require_manage_role(
        current_user,
        "Only Admins and Team Managers can create teams",
    )

    role = current_user.get("role")
    user_id = current_user_id(current_user)
    manager_id = team_data.manager_id

    if role == ROLE_MANAGER and not ids_match(manager_id, user_id):
        raise HTTPException(
            status_code=403,
            detail="You can only create teams assigned to yourself",
        )

    # Resolve department through its assigned manager.
    department = get_manager_department(manager_id)

    manager_object_id = to_object_id(
        manager_id,
        "Manager ID",
    )

    # If no leader is supplied, use the department's assigned leader.
    requested_leader_id = (
        getattr(team_data, "team_leader_id", None)
        or department.get("team_leader_id")
    )

    if not requested_leader_id:
        raise HTTPException(
            status_code=400,
            detail="This department has no assigned Team Leader",
        )

    leader_object_id = validate_department_leader(
        department,
        requested_leader_id,
    )

    now = utc_now()

    team_document = {
        "name": team_data.name.strip(),
        "description": (
            team_data.description.strip()
            if team_data.description
            else None
        ),
        "department_id": department["_id"],
        "manager_id": manager_object_id,
        "team_leader_id": leader_object_id,
        "member_ids": [],
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    result = get_teams_collection().insert_one(team_document)
    team_document["_id"] = result.inserted_id

    return serialize_team(team_document)


# =====================================================
# LIST TEAMS
# =====================================================

def list_teams(
    current_user: dict,
    is_active: Optional[bool] = None,
    skip: int = 0,
    limit: int = 20,
) -> dict[str, Any]:

    role = current_user.get("role")
    user_id = current_user_id(current_user)

    filters: dict[str, Any] = {}

    if role == ROLE_ADMIN:
        pass

    elif role == ROLE_MANAGER:
        filters["manager_id"] = {"$in": id_query_values(user_id)}

    elif role == ROLE_LEADER:
        filters["team_leader_id"] = {"$in": id_query_values(user_id)}

    elif role == ROLE_MEMBER:
        filters["member_ids"] = {"$in": id_query_values(user_id)}

    else:
        raise HTTPException(
            status_code=403,
            detail="You do not have permission to view teams",
        )

    if is_active is not None:
        filters["is_active"] = is_active

    teams = get_teams_collection()

    total = teams.count_documents(filters)

    documents = list(
        teams.find(filters)
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )

    return {
        "items": serialize_teams(documents),
        "total": total,
        "skip": skip,
        "limit": limit,
    }


# =====================================================
# GET TEAM DETAILS
# =====================================================

def get_team(
    team_id: str,
    current_user: dict,
) -> dict[str, Any]:

    team = get_accessible_team(
        team_id,
        current_user,
    )

    return serialize_team(team)


# =====================================================
# UPDATE TEAM DETAILS
# =====================================================

def update_team(
    team_id: str,
    team_data: TeamUpdate,
    current_user: dict,
) -> dict[str, Any]:

    require_manage_role(
        current_user,
        "Only Admins and Team Managers can update teams",
    )

    team = get_accessible_team(
        team_id,
        current_user,
    )

    update_data = team_data.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No update information provided",
        )

    if "name" in update_data:
        if update_data["name"] is None:
            raise HTTPException(
                status_code=422,
                detail="Team name cannot be null",
            )

        update_data["name"] = update_data["name"].strip()

        if len(update_data["name"]) < 2:
            raise HTTPException(
                status_code=422,
                detail="Team name must contain at least 2 characters",
            )

    if update_data.get("description") is not None:
        update_data["description"] = (
            update_data["description"].strip() or None
        )

    update_data["updated_at"] = utc_now()

    get_teams_collection().update_one(
        {"_id": team["_id"]},
        {"$set": update_data},
    )

    return get_team_for_update(team["_id"])


# =====================================================
# UPDATE TEAM LEADER
# =====================================================

def update_team_leader(
    team_id: str,
    leader_data: TeamLeaderUpdate,
    current_user: dict,
) -> dict[str, Any]:

    require_manage_role(
        current_user,
        "Only Admins and Team Managers can assign a Team Leader",
    )

    team = get_accessible_team(
        team_id,
        current_user,
    )

    department_id = team.get("department_id")

    if not department_id:
        raise HTTPException(
            status_code=400,
            detail="This legacy team has no department. Migrate it first.",
        )

    department = get_department_by_id(department_id)

    leader_object_id = validate_department_leader(
        department,
        leader_data.team_leader_id,
    )

    if any(
        ids_match(member_id, leader_object_id)
        for member_id in team.get("member_ids") or []
    ):
        raise HTTPException(
            status_code=400,
            detail="Remove this user from members before assigning as Team Leader",
        )

    get_teams_collection().update_one(
        {"_id": team["_id"]},
        {
            "$set": {
                "team_leader_id": leader_object_id,
                "updated_at": utc_now(),
            }
        },
    )

    return get_team_for_update(team["_id"])


# =====================================================
# UPDATE TEAM MEMBERS (replace the whole list)
# =====================================================

def update_team_members(
    team_id: str,
    members_data: TeamMembersUpdate,
    current_user: dict,
) -> dict[str, Any]:

    require_manage_role(
        current_user,
        "Only Admins and Team Managers can manage team members",
    )

    team = get_accessible_team(
        team_id,
        current_user,
    )

    department_id = team.get("department_id")
    team_leader_id = team.get("team_leader_id")

    if not department_id or not team_leader_id:
        raise HTTPException(
            status_code=400,
            detail="Team department or Team Leader assignment is missing",
        )

    member_object_ids = validate_members(
        members_data.member_ids,
        department_id,
        team_leader_id,
    )

    get_teams_collection().update_one(
        {"_id": team["_id"]},
        {
            "$set": {
                "member_ids": member_object_ids,
                "updated_at": utc_now(),
            }
        },
    )

    return get_team_for_update(team["_id"])


# =====================================================
# UPDATE TEAM STATUS
# =====================================================

def update_team_status(
    team_id: str,
    status_data: TeamStatusUpdate,
    current_user: dict,
) -> dict[str, Any]:

    require_manage_role(
        current_user,
        "Only Admins and Team Managers can change team status",
    )

    team = get_accessible_team(
        team_id,
        current_user,
    )

    get_teams_collection().update_one(
        {"_id": team["_id"]},
        {
            "$set": {
                "is_active": status_data.is_active,
                "updated_at": utc_now(),
            }
        },
    )

    return get_team_for_update(team["_id"])


# =====================================================
# ADD INDIVIDUAL MEMBER
# =====================================================

def add_team_member(
    team_id: str,
    member_id: str,
    current_user: dict,
) -> dict[str, Any]:

    require_manage_role(
        current_user,
        "You do not have permission to manage team members",
    )

    team = get_accessible_team(
        team_id,
        current_user,
    )

    department_id = team.get("department_id")
    team_leader_id = team.get("team_leader_id")

    if not department_id or not team_leader_id:
        raise HTTPException(
            status_code=400,
            detail="Team department or Team Leader assignment is missing",
        )

    member_object_id = validate_members(
        [member_id],
        department_id,
        team_leader_id,
    )[0]

    if any(
        ids_match(existing_id, member_object_id)
        for existing_id in team.get("member_ids") or []
    ):
        raise HTTPException(
            status_code=400,
            detail="Member is already assigned to this team",
        )

    get_teams_collection().update_one(
        {"_id": team["_id"]},
        {
            "$addToSet": {"member_ids": member_object_id},
            "$set": {"updated_at": utc_now()},
        },
    )

    return get_team_for_update(team["_id"])


# =====================================================
# REMOVE INDIVIDUAL MEMBER
# =====================================================

def remove_team_member(
    team_id: str,
    member_id: str,
    current_user: dict,
) -> dict[str, Any]:

    require_manage_role(
        current_user,
        "You do not have permission to manage team members",
    )

    team = get_accessible_team(
        team_id,
        current_user,
    )

    member_object_id = to_object_id(
        member_id,
        "Member ID",
    )

    if not any(
        ids_match(existing_id, member_object_id)
        for existing_id in team.get("member_ids") or []
    ):
        raise HTTPException(
            status_code=404,
            detail="Member is not assigned to this team",
        )

    get_teams_collection().update_one(
        {"_id": team["_id"]},
        {
            "$pull": {
                "member_ids": {"$in": id_query_values(member_object_id)},
            },
            "$set": {"updated_at": utc_now()},
        },
    )

    return get_team_for_update(team["_id"])