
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


# =====================================================
# COMMON HELPERS
# =====================================================

def to_object_id(value: str, field_name: str = "ID") -> ObjectId:
    if not ObjectId.is_valid(str(value)):
        raise HTTPException(
            status_code=400,
            detail=f"Invalid {field_name}",
        )

    return ObjectId(str(value))


def get_id_variants(value) -> list:
    """
    Return both ObjectId and string representations.

    This supports existing records where references may
    have been stored in either format.
    """

    if value is None:
        return []

    value = str(value)

    variants = [value]

    if ObjectId.is_valid(value):
        variants.insert(0, ObjectId(value))

    return variants


def get_id_variants_many(values) -> list:
    """Return unique ObjectId/string representations."""

    result = []
    seen = set()

    for value in values or []:
        for variant in get_id_variants(value):
            key = (type(variant).__name__, str(variant))

            if key not in seen:
                seen.add(key)
                result.append(variant)

    return result


def ids_match(first, second) -> bool:
    """Compare IDs without depending on their BSON representation."""

    if first is None or second is None:
        return False

    return str(first) == str(second)


def current_user_id(current_user: dict) -> ObjectId:
    user_id = current_user.get("_id") or current_user.get("id")

    return to_object_id(
        user_id,
        "Current user ID",
    )


def serialize_team(team: dict) -> dict[str, Any]:
    """Serialize a MongoDB team without mutating its original document."""

    result = dict(team)

    team_id = result.pop("_id", None)
    result["id"] = str(team_id) if team_id else None

    for field in (
        "department_id",
        "manager_id",
        "team_leader_id",
    ):
        value = result.get(field)

        result[field] = (
            str(value) if value is not None else None
        )

    result["member_ids"] = [
        str(member_id)
        for member_id in result.get("member_ids", [])
    ]

    department_id = team.get("department_id")
    department = None

    if department_id:
        department = get_departments_collection().find_one({
            "_id": {
                "$in": get_id_variants(department_id)
            }
        })

    result["department_name"] = (
        department.get("name")
        if department
        else None
    )

    return result


def get_department_by_id(department_id) -> dict:
    department = get_departments_collection().find_one({
        "_id": {
            "$in": get_id_variants(department_id)
        },
        "is_active": True,
    })

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Active department not found",
        )

    return department


# =====================================================
# DEPARTMENT VALIDATION
# =====================================================

def get_manager_department(manager_id: str) -> dict:
    """
    A Team Manager must be an active user assigned
    as the manager of an active Department.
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
        "manager_id": {
            "$in": get_id_variants(manager_object_id)
        },
        "is_active": True,
    })

    if not department:
        raise HTTPException(
            status_code=400,
            detail=(
                "Team Manager is not assigned "
                "to an active department"
            ),
        )

    return department


def validate_department_leader(
    department: dict,
    team_leader_id: str,
) -> ObjectId:
    """
    Only the active Team Leader assigned to the
    Department can lead teams belonging to it.
    """

    leader_object_id = to_object_id(
        team_leader_id,
        "Team Leader ID",
    )

    assigned_leader_id = department.get(
        "team_leader_id"
    )

    if not assigned_leader_id:
        raise HTTPException(
            status_code=400,
            detail="This department has no assigned Team Leader",
        )

    if not ids_match(
        leader_object_id,
        assigned_leader_id,
    ):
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
# MEMBER VALIDATION
# =====================================================

def get_member_department(member: dict) -> ObjectId:
    """
    Members do not currently store department_id.

    Their Department is derived through:
        Member -> Designation -> Department
    """

    designation_id = member.get("designation_id")

    if not designation_id:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Member {member.get('name')} "
                "has no designation"
            ),
        )

    designation = get_designations_collection().find_one({
        "_id": {
            "$in": get_id_variants(designation_id)
        },
        "is_active": True,
    })

    if not designation:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Active designation not found for "
                f"{member.get('name')}"
            ),
        )

    department_id = designation.get("department_id")

    if not department_id:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Designation has no department for "
                f"{member.get('name')}"
            ),
        )

    return to_object_id(
        department_id,
        "Designation Department ID",
    )


def validate_members(
    member_ids: list[str],
    department_id: ObjectId,
    team_leader_id: ObjectId,
) -> list[ObjectId]:
    """
    Validate every member before updating the team.

    Requirements:
    - Valid Member ID.
    - No duplicate IDs.
    - Active user with member role.
    - Not the Team Leader.
    - Active Designation.
    - Designation belongs to this Department.
    """

    object_ids = [
        to_object_id(member_id, "Member ID")
        for member_id in member_ids
    ]

    if len(object_ids) != len(set(object_ids)):
        raise HTTPException(
            status_code=400,
            detail="Duplicate member IDs are not allowed",
        )

    if any(
        ids_match(member_id, team_leader_id)
        for member_id in object_ids
    ):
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

        member_department_id = get_member_department(
            member
        )

        if not ids_match(
            member_department_id,
            department_id,
        ):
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
# TEAM ACCESS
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

        if not ids_match(
            team.get("manager_id"),
            user_id,
        ):
            raise HTTPException(
                status_code=403,
                detail="You cannot access another manager's team",
            )

        return team

    if role == "team_leader":

        if not ids_match(
            team.get("team_leader_id"),
            user_id,
        ):
            raise HTTPException(
                status_code=403,
                detail=(
                    "You are not assigned as the leader "
                    "of this team"
                ),
            )

        return team

    if role == "member":

        member_ids = team.get("member_ids", [])

        if not any(
            ids_match(member_id, user_id)
            for member_id in member_ids
        ):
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

    if role == "team_manager" and not ids_match(
        manager_id,
        user_id,
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only create teams assigned to yourself",
        )

    # Department is determined by the assigned manager.
    department = get_manager_department(manager_id)

    department_id = department["_id"]

    manager_object_id = to_object_id(
        manager_id,
        "Manager ID",
    )

    # Verify that the supplied leader is the
    # Team Leader assigned to this Department.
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

    result = get_teams_collection().insert_one(
        team_document
    )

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
            "$in": get_id_variants(user_id)
        }

    elif role == "team_leader":
        filters["team_leader_id"] = {
            "$in": get_id_variants(user_id)
        }

    elif role == "member":
        filters["member_ids"] = {
            "$in": get_id_variants(user_id)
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

    if current_user.get("role") not in [
        "admin",
        "team_manager",
    ]:
        raise HTTPException(
            status_code=403,
            detail="Only Admins and Team Managers can update teams",
        )

    get_accessible_team(
        team_id,
        current_user,
    )

    update_data = team_data.model_dump(
        exclude_unset=True
    )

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
        update_data["description"] = (
            update_data["description"].strip()
        )

    update_data["updated_at"] = datetime.now(
        timezone.utc
    )

    team_object_id = to_object_id(
        team_id,
        "Team ID",
    )

    teams = get_teams_collection()

    teams.update_one(
        {"_id": team_object_id},
        {"$set": update_data},
    )

    updated = teams.find_one({
        "_id": team_object_id,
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

    if current_user.get("role") not in [
        "admin",
        "team_manager",
    ]:
        raise HTTPException(
            status_code=403,
            detail=(
                "Only Admins and Team Managers can "
                "assign a Team Leader"
            ),
        )

    team = get_accessible_team(
        team_id,
        current_user,
    )

    department_id = team.get("department_id")

    if not department_id:
        raise HTTPException(
            status_code=400,
            detail=(
                "This legacy team has no department. "
                "Migrate it first."
            ),
        )

    department = get_department_by_id(
        department_id
    )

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
            detail=(
                "Remove this user from members before "
                "assigning as Team Leader"
            ),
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

    if current_user.get("role") not in [
        "admin",
        "team_manager",
    ]:
        raise HTTPException(
            status_code=403,
            detail=(
                "Only Admins and Team Managers can "
                "manage team members"
            ),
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
            detail=(
                "Team department or Team Leader "
                "assignment is missing"
            ),
        )

    member_object_ids = validate_members(
        members_data.member_ids,
        to_object_id(
            department_id,
            "Department ID",
        ),
        to_object_id(
            team_leader_id,
            "Team Leader ID",
        ),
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

    if current_user.get("role") not in [
        "admin",
        "team_manager",
    ]:
        raise HTTPException(
            status_code=403,
            detail=(
                "Only Admins and Team Managers can "
                "change team status"
            ),
        )

    get_accessible_team(
        team_id,
        current_user,
    )

    team_object_id = to_object_id(
        team_id,
        "Team ID",
    )

    teams = get_teams_collection()

    teams.update_one(
        {"_id": team_object_id},
        {
            "$set": {
                "is_active": status_data.is_active,
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )

    updated = teams.find_one({
        "_id": team_object_id,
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

    if current_user.get("role") not in [
        "admin",
        "team_manager",
    ]:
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
            detail=(
                "Team department or Team Leader "
                "assignment is missing"
            ),
        )

    member_object_ids = validate_members(
        [member_id],
        to_object_id(
            department_id,
            "Department ID",
        ),
        to_object_id(
            team_leader_id,
            "Team Leader ID",
        ),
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

    if current_user.get("role") not in [
        "admin",
        "team_manager",
    ]:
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

    member_ids = team.get("member_ids", [])

    if not any(
        ids_match(existing_id, member_object_id)
        for existing_id in member_ids
    ):
        raise HTTPException(
            status_code=404,
            detail="Member is not assigned to this team",
        )

    teams = get_teams_collection()

    # Remove both representations in case legacy records
    # contain a string ID instead of an ObjectId.
    teams.update_one(
        {"_id": team["_id"]},
        {
            "$pull": {
                "member_ids": {
                    "$in": get_id_variants(member_object_id)
                }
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
