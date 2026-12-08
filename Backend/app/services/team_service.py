from datetime import datetime, timezone
from typing import Any, Optional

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


# =====================================================
# USER SERIALIZATION HELPERS
# =====================================================

def get_user_name(user: dict) -> str:
    return (
        user.get("name")
        or user.get("full_name")
        or "Unknown User"
    )


def get_user_designation(user: dict) -> Optional[str]:
    designation_id = safe_object_id(user.get("designation_id"))

    if not designation_id:
        return None

    designation = get_designations_collection().find_one({
        "_id": designation_id,
    })

    return designation.get("name") if designation else None


def get_user_skills(user: dict) -> list[str]:
    """
    Return a user's skill names.

    Supports skill references stored as:
    - ObjectId
    - ObjectId string
    - Dictionary containing id / _id
    - Dictionary containing name
    - Plain skill name
    """

    raw_skills = user.get("skills") or []

    if not isinstance(raw_skills, list):
        return []

    skill_ids = []
    skill_names = []

    for skill in raw_skills:

        if isinstance(skill, dict):
            skill_id = skill.get("id") or skill.get("_id")
            skill_name = skill.get("name")

            if skill_name:
                skill_names.append(str(skill_name))

            elif skill_id:
                object_id = safe_object_id(skill_id)

                if object_id:
                    skill_ids.append(object_id)

            continue

        object_id = safe_object_id(skill)

        if object_id:
            skill_ids.append(object_id)

        elif isinstance(skill, str) and skill.strip():
            # Plain skill name stored directly on the user.
            skill_names.append(skill.strip())

    # Resolve skill IDs into skill names.
    if skill_ids:
        skill_documents = get_skills_collection().find({
            "_id": {"$in": skill_ids},
        })

        lookup = {
            str(document["_id"]): document.get("name")
            for document in skill_documents
        }

        # Preserve the original order of the user's skills.
        for skill_id in skill_ids:
            name = lookup.get(str(skill_id))

            if name:
                skill_names.append(str(name))

    # Remove duplicates while keeping order.
    unique_names = []

    for name in skill_names:
        if name not in unique_names:
            unique_names.append(name)

    return unique_names


# =====================================================
# TEAM SERIALIZATION
# =====================================================

def serialize_team(team: dict) -> dict[str, Any]:
    """
    Serialize a team with department, Team Leader,
    member designation, and skill information.
    """

    result = dict(team)

    # -------------------------------------------------
    # Team and relationship IDs
    # -------------------------------------------------

    team_id = result.pop("_id", None)
    result["id"] = str(team_id) if team_id else None

    department_id = team.get("department_id")
    manager_id = team.get("manager_id")
    team_leader_id = team.get("team_leader_id")
    member_ids = team.get("member_ids") or []

    result["department_id"] = (
        str(department_id) if department_id else None
    )

    result["manager_id"] = (
        str(manager_id) if manager_id else None
    )

    result["team_leader_id"] = (
        str(team_leader_id) if team_leader_id else None
    )

    result["member_ids"] = [
        str(member_id)
        for member_id in member_ids
        if member_id
    ]

    # -------------------------------------------------
    # Department name
    # -------------------------------------------------

    department_name = None
    department_object_id = safe_object_id(department_id)

    if department_object_id:
        department = get_departments_collection().find_one({
            "_id": department_object_id,
        })

        if department:
            department_name = department.get("name")

    result["department_name"] = department_name

    # -------------------------------------------------
    # Team Leader details
    # -------------------------------------------------

    team_leader = None
    team_leader_name = None
    leader_object_id = safe_object_id(team_leader_id)

    if leader_object_id:
        leader = get_users_collection().find_one({
            "_id": leader_object_id,
            "role": "team_leader",
        })

        if leader:
            team_leader_name = get_user_name(leader)

            team_leader = {
                "id": str(leader["_id"]),
                "name": team_leader_name,
                "designation": get_user_designation(leader),
            }

    result["team_leader_name"] = team_leader_name
    result["team_leader"] = team_leader

    # -------------------------------------------------
    # Team Member details
    # -------------------------------------------------

    # -------------------------------------------------
    # Team Member details
    # -------------------------------------------------

    members = []

    member_object_ids = [
        safe_object_id(member_id)
        for member_id in member_ids
    ]

    valid_member_ids = [
        member_id
        for member_id in member_object_ids
        if member_id is not None
    ]

    if valid_member_ids:
        member_documents = get_users_collection().find({
            "_id": {"$in": valid_member_ids},
            "role": "member",
        })

        member_lookup = {
            str(member["_id"]): member
            for member in member_documents
        }

        # Preserve the original member order.
        for member_id in member_ids:
            member = member_lookup.get(str(member_id))

            if member:
                members.append({
                    "id": str(member["_id"]),
                    "name": get_user_name(member),
                    "email": member.get("email"),
                    "phone": member.get("phone"),
                    "designation": get_user_designation(member),
                    "skills": get_user_skills(member),
                    "is_active": member.get("is_active"),
                    "avatar_url": member.get("avatar_url"),
                })

    result["members"] = members
    result["member_count"] = len(members)

    return result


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


def get_manager_department(manager_id: str) -> dict:
    """
    A manager must be assigned to an active department.
    The department's manager_id determines the relationship.
    """

    manager_object_id = to_object_id(
        manager_id,
        "Manager ID",
    )

    manager = get_users_collection().find_one({
        "_id": manager_object_id,
        "role": "team_manager",
        "is_active": True,
    })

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
    team_leader_id: str,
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

    leader = get_users_collection().find_one({
        "_id": leader_object_id,
        "role": "team_leader",
        "is_active": True,
    })

    if not leader:
        raise HTTPException(
            status_code=404,
            detail="Active Team Leader not found",
        )

    return leader_object_id


# =====================================================
# MEMBER DEPARTMENT VALIDATION
# =====================================================

def get_member_department(member: dict) -> ObjectId:
    """
    Members do not currently store department_id.

    Their department is obtained through:
    Member -> designation_id -> designation -> department_id
    """

    designation_id = member.get("designation_id")

    if not designation_id:
        raise HTTPException(
            status_code=400,
            detail=f"Member {member.get('name')} has no designation",
        )

    designation_object_id = to_object_id(
        designation_id,
        "Member designation ID",
    )

    designation = get_designations_collection().find_one({
        "_id": designation_object_id,
        "is_active": True,
    })

    if not designation:
        raise HTTPException(
            status_code=400,
            detail=f"Active designation not found for {member.get('name')}",
        )

    department_id = safe_object_id(
        designation.get("department_id")
    )

    if not department_id:
        raise HTTPException(
            status_code=400,
            detail=f"Designation has no valid department for {member.get('name')}",
        )

    return department_id


def validate_members(
    member_ids: list[str],
    department_id: ObjectId,
    team_leader_id: ObjectId,
) -> list[ObjectId]:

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

    users = get_users_collection()
    validated_ids = []

    for member_object_id in object_ids:
        member = users.find_one({
            "_id": member_object_id,
            "role": "member",
            "is_active": True,
        })

        if not member:
            raise HTTPException(
                status_code=400,
                detail=f"Active Member not found: {member_object_id}",
            )

        member_department_id = get_member_department(member)

        if member_department_id != department_object_id:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Member {member.get('name')} does not belong "
                    "to this team's department"
                ),
            )

        validated_ids.append(member_object_id)

    return validated_ids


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

    if role == "admin":
        return team

    if role == "team_manager":
        if not ids_match(team.get("manager_id"), user_id):
            raise HTTPException(
                status_code=403,
                detail="You cannot access another manager's team",
            )

        return team

    if role == "team_leader":
        if not ids_match(team.get("team_leader_id"), user_id):
            raise HTTPException(
                status_code=403,
                detail="You are not assigned as the leader of this team",
            )

        return team

    if role == "member":
        member_ids = team.get("member_ids", [])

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


# =====================================================
# CREATE TEAM
# =====================================================

def create_team(
    team_data: TeamCreate,
    current_user: dict,
) -> dict[str, Any]:

    role = current_user.get("role")
    user_id = current_user_id(current_user)

    if role not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=403,
            detail="Only Admins and Team Managers can create teams",
        )

    manager_id = team_data.manager_id

    if role == "team_manager" and not ids_match(manager_id, user_id):
        raise HTTPException(
            status_code=403,
            detail="You can only create teams assigned to yourself",
        )

    # Resolve department through its assigned manager.
    department = get_manager_department(manager_id)
    department_id = department["_id"]

    manager_object_id = to_object_id(
        manager_id,
        "Manager ID",
    )

    # Verify the supplied leader is the department's assigned leader.
    leader_object_id = validate_department_leader(
        department,
        team_data.team_leader_id,
    )

    now = datetime.now(timezone.utc)

    team_document = {
        "name": team_data.name.strip(),
        "description": (
            team_data.description.strip()
            if team_data.description
            else None
        ),
        "department_id": department_id,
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

    filters = {}

    if role == "admin":
        pass

    elif role == "team_manager":
        filters["manager_id"] = {
            "$in": id_query_values(user_id),
        }

    elif role == "team_leader":
        filters["team_leader_id"] = {
            "$in": id_query_values(user_id),
        }

    elif role == "member":
        filters["member_ids"] = {
            "$in": id_query_values(user_id),
        }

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
        "items": [
            serialize_team(team)
            for team in documents
        ],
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

    if current_user.get("role") not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=403,
            detail="Only Admins and Team Managers can update teams",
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

    if (
        "description" in update_data
        and update_data["description"] is not None
    ):
        update_data["description"] = update_data["description"].strip()

    update_data["updated_at"] = datetime.now(timezone.utc)

    teams = get_teams_collection()

    teams.update_one(
        {"_id": team["_id"]},
        {"$set": update_data},
    )

    updated = teams.find_one({
        "_id": team["_id"],
    })

    return serialize_team(updated)


# =====================================================
# UPDATE TEAM LEADER
# =====================================================

def update_team_leader(
    team_id: str,
    leader_data: TeamLeaderUpdate,
    current_user: dict,
) -> dict[str, Any]:

    if current_user.get("role") not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=403,
            detail="Only Admins and Team Managers can assign a Team Leader",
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
        for member_id in team.get("member_ids", [])
    ):
        raise HTTPException(
            status_code=400,
            detail="Remove this user from members before assigning as Team Leader",
        )

    teams = get_teams_collection()

    teams.update_one(
        {"_id": team["_id"]},
        {
            "$set": {
                "team_leader_id": leader_object_id,
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )

    updated = teams.find_one({
        "_id": team["_id"],
    })

    return serialize_team(updated)


# =====================================================
# UPDATE TEAM MEMBERS
# =====================================================

def update_team_members(
    team_id: str,
    members_data: TeamMembersUpdate,
    current_user: dict,
) -> dict[str, Any]:

    if current_user.get("role") not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=403,
            detail="Only Admins and Team Managers can manage team members",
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

    teams = get_teams_collection()

    teams.update_one(
        {"_id": team["_id"]},
        {
            "$set": {
                "member_ids": member_object_ids,
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )

    updated = teams.find_one({
        "_id": team["_id"],
    })

    return serialize_team(updated)


# =====================================================
# UPDATE TEAM STATUS
# =====================================================

def update_team_status(
    team_id: str,
    status_data: TeamStatusUpdate,
    current_user: dict,
) -> dict[str, Any]:

    if current_user.get("role") not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=403,
            detail="Only Admins and Team Managers can change team status",
        )

    team = get_accessible_team(
        team_id,
        current_user,
    )

    teams = get_teams_collection()

    teams.update_one(
        {"_id": team["_id"]},
        {
            "$set": {
                "is_active": status_data.is_active,
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )

    updated = teams.find_one({
        "_id": team["_id"],
    })

    return serialize_team(updated)


# =====================================================
# ADD INDIVIDUAL MEMBER
# =====================================================

def add_team_member(
    team_id: str,
    member_id: str,
    current_user: dict,
) -> dict[str, Any]:

    if current_user.get("role") not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=403,
            detail="You do not have permission to manage team members",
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
        [member_id],
        department_id,
        team_leader_id,
    )

    teams = get_teams_collection()

    teams.update_one(
        {"_id": team["_id"]},
        {
            "$addToSet": {
                "member_ids": member_object_ids[0],
            },
            "$set": {
                "updated_at": datetime.now(timezone.utc),
            },
        },
    )

    updated = teams.find_one({
        "_id": team["_id"],
    })

    return serialize_team(updated)


# =====================================================
# REMOVE INDIVIDUAL MEMBER
# =====================================================

def remove_team_member(
    team_id: str,
    member_id: str,
    current_user: dict,
) -> dict[str, Any]:

    if current_user.get("role") not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=403,
            detail="You do not have permission to manage team members",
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
        for existing_id in team.get("member_ids", [])
    ):
        raise HTTPException(
            status_code=404,
            detail="Member is not assigned to this team",
        )

    teams = get_teams_collection()

    teams.update_one(
        {"_id": team["_id"]},
        {
            "$pull": {
                "member_ids": {
                    "$in": id_query_values(member_object_id),
                },
            },
            "$set": {
                "updated_at": datetime.now(timezone.utc),
            },
        },
    )

    updated = teams.find_one({
        "_id": team["_id"],
    })

    return serialize_team(updated)