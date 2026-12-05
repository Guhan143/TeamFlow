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
    TeamStatusUpdate
)


# -----------------------------------------
# Database Collections
# -----------------------------------------

def get_teams_collection():

    if database.db is None:
        raise HTTPException(
            status_code=503,
            detail="Database connection is unavailable"
        )

    return database.db["teams"]


def get_users_collection():

    if database.db is None:
        raise HTTPException(
            status_code=503,
            detail="Database connection is unavailable"
        )

    return database.db["users"]


# -----------------------------------------
# Serialization
# -----------------------------------------

def serialize_team(team: dict) -> dict[str, Any]:

    team_id = team.pop("_id")

    team["id"] = str(team_id)

    team["manager_id"] = str(team["manager_id"])

    # Older teams created before the mandatory-leader rule
    # may not have a Team Leader.
    team_leader_id = team.get("team_leader_id")

    team["team_leader_id"] = (
        str(team_leader_id)
        if team_leader_id
        else None
    )

    team["member_ids"] = [
        str(member_id)
        for member_id in team.get("member_ids", [])
    ]

    return team


# -----------------------------------------
# Validate Team Manager
# -----------------------------------------

def validate_manager(manager_id: str) -> dict:

    users = get_users_collection()

    if not ObjectId.is_valid(manager_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid manager ID"
        )

    manager = users.find_one({
        "_id": ObjectId(manager_id),
        "role": "team_manager",
        "is_active": True
    })

    if not manager:
        raise HTTPException(
            status_code=404,
            detail="Active Team Manager not found"
        )

    return manager


# -----------------------------------------
# Validate Team Leader
# -----------------------------------------

def validate_team_leader(
    team_leader_id: str
) -> ObjectId:

    if not team_leader_id or not ObjectId.is_valid(team_leader_id):
        raise HTTPException(
            status_code=400,
            detail="A valid Team Leader ID is required"
        )

    users = get_users_collection()

    team_leader = users.find_one({
        "_id": ObjectId(team_leader_id),
        "role": "team_leader",
        "is_active": True
    })

    if not team_leader:
        raise HTTPException(
            status_code=404,
            detail="Active Team Leader not found"
        )

    return ObjectId(team_leader_id)


# -----------------------------------------
# Validate Team Members
# -----------------------------------------

def validate_members(
    member_ids: list[str]
) -> list[ObjectId]:

    users = get_users_collection()

    object_ids = []

    for member_id in member_ids:

        if not ObjectId.is_valid(member_id):
            raise HTTPException(
                status_code=400,
                detail=f"Invalid member ID: {member_id}"
            )

        object_ids.append(ObjectId(member_id))

    if not object_ids:
        return []

    members = list(users.find({
        "_id": {"$in": object_ids},
        "role": "member",
        "is_active": True
    }))

    if len(members) != len(object_ids):
        raise HTTPException(
            status_code=400,
            detail=(
                "One or more members do not exist, are inactive, "
                "or do not have the member role"
            )
        )

    return object_ids


# -----------------------------------------
# Team Access Authorization
# -----------------------------------------

def get_accessible_team(
    team_id: str,
    current_user: dict
) -> dict:

    if not ObjectId.is_valid(team_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid team ID"
        )

    teams = get_teams_collection()

    team = teams.find_one({
        "_id": ObjectId(team_id)
    })

    if not team:
        raise HTTPException(
            status_code=404,
            detail="Team not found"
        )

    role = current_user.get("role")
    user_id = str(current_user["_id"])

    # Admin can access every team.
    if role == "admin":
        return team

    # Manager can access their own teams.
    if role == "team_manager":

        if str(team["manager_id"]) != user_id:
            raise HTTPException(
                status_code=403,
                detail="You cannot access another manager's team"
            )

        return team

    # Team Leader can access only assigned teams.
    if role == "team_leader":

        team_leader_id = team.get("team_leader_id")

        if not team_leader_id or str(team_leader_id) != user_id:
            raise HTTPException(
                status_code=403,
                detail="You are not assigned as the leader of this team"
            )

        return team

    # Member can access only teams they belong to.
    if role == "member":

        member_ids = [
            str(member_id)
            for member_id in team.get("member_ids", [])
        ]

        if user_id not in member_ids:
            raise HTTPException(
                status_code=403,
                detail="You are not a member of this team"
            )

        return team

    raise HTTPException(
        status_code=403,
        detail="You do not have permission to access this team"
    )


# -----------------------------------------
# Create Team
# -----------------------------------------

def create_team(
    team_data: TeamCreate,
    current_user: dict
) -> dict[str, Any]:

    teams = get_teams_collection()

    role = current_user.get("role")
    current_user_id = str(current_user["_id"])

    if role not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=403,
            detail="Only Admins and Team Managers can create teams"
        )

    manager_id = team_data.manager_id

    # A Team Manager can create only their own team.
    if role == "team_manager" and manager_id != current_user_id:
        raise HTTPException(
            status_code=403,
            detail="You can only create teams assigned to yourself"
        )

    validate_manager(manager_id)

    # Team Leader is mandatory for every team.
    team_leader_object_id = validate_team_leader(
        team_data.team_leader_id
    )

    now = datetime.now(timezone.utc)

    team_document = {
        "name": team_data.name.strip(),

        "description": (
            team_data.description.strip()
            if team_data.description
            else None
        ),

        "manager_id": ObjectId(manager_id),

        "team_leader_id": team_leader_object_id,

        "member_ids": [],

        "is_active": True,

        "created_at": now,

        "updated_at": now
    }

    result = teams.insert_one(team_document)

    team_document["_id"] = result.inserted_id

    return serialize_team(team_document)


# -----------------------------------------
# List Teams
# -----------------------------------------

def list_teams(
    current_user: dict,
    is_active: Optional[bool] = None,
    skip: int = 0,
    limit: int = 20
) -> dict[str, Any]:

    teams = get_teams_collection()

    role = current_user.get("role")
    user_id = ObjectId(current_user["_id"])

    filters = {}

    if role == "admin":
        pass

    elif role == "team_manager":

        filters["manager_id"] = user_id

    elif role == "team_leader":

        filters["team_leader_id"] = user_id

    elif role == "member":

        filters["member_ids"] = user_id

    else:
        raise HTTPException(
            status_code=403,
            detail="You do not have permission to view teams"
        )

    if is_active is not None:
        filters["is_active"] = is_active

    total = teams.count_documents(filters)

    team_documents = list(
        teams.find(filters)
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )

    return {
        "items": [
            serialize_team(team)
            for team in team_documents
        ],
        "total": total,
        "skip": skip,
        "limit": limit
    }


# -----------------------------------------
# Get Team Details
# -----------------------------------------

def get_team(
    team_id: str,
    current_user: dict
) -> dict[str, Any]:

    team = get_accessible_team(
        team_id,
        current_user
    )

    return serialize_team(team)


# -----------------------------------------
# Update Team Details
# -----------------------------------------

def update_team(
    team_id: str,
    team_data: TeamUpdate,
    current_user: dict
) -> dict[str, Any]:

    role = current_user.get("role")

    if role not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=403,
            detail="Only Admins and Team Managers can update teams"
        )

    get_accessible_team(team_id, current_user)

    update_data = team_data.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No update information provided"
        )

    if "name" in update_data:

        if update_data["name"] is None:
            raise HTTPException(
                status_code=422,
                detail="Team name cannot be null"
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
        {"_id": ObjectId(team_id)},
        {"$set": update_data}
    )

    updated_team = teams.find_one({
        "_id": ObjectId(team_id)
    })

    return serialize_team(updated_team)


# -----------------------------------------
# Assign / Replace Team Leader
# A team must always have a Team Leader,
# so this endpoint replaces the leader and
# never removes it.
# -----------------------------------------

def update_team_leader(
    team_id: str,
    leader_data: TeamLeaderUpdate,
    current_user: dict
) -> dict[str, Any]:

    role = current_user.get("role")

    if role not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=403,
            detail="Only Admins and Team Managers can assign a Team Leader"
        )

    team = get_accessible_team(team_id, current_user)

    # A valid, active Team Leader is always required.
    team_leader_object_id = validate_team_leader(
        leader_data.team_leader_id
    )

    # The new Team Leader must not already be a team member.
    member_id_strings = {
        str(member_id)
        for member_id in team.get("member_ids", [])
    }

    if str(team_leader_object_id) in member_id_strings:
        raise HTTPException(
            status_code=400,
            detail=(
                "This user is already a team member. "
                "Remove them from the member list before "
                "assigning them as Team Leader"
            )
        )

    teams = get_teams_collection()

    teams.update_one(
        {"_id": ObjectId(team_id)},
        {
            "$set": {
                "team_leader_id": team_leader_object_id,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    updated_team = teams.find_one({
        "_id": ObjectId(team_id)
    })

    return serialize_team(updated_team)


# -----------------------------------------
# Add / Replace Team Members
# -----------------------------------------

def update_team_members(
    team_id: str,
    members_data: TeamMembersUpdate,
    current_user: dict
) -> dict[str, Any]:

    role = current_user.get("role")

    if role not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=403,
            detail="Only Admins and Team Managers can manage team members"
        )

    team = get_accessible_team(team_id, current_user)

    member_object_ids = validate_members(
        members_data.member_ids
    )

    # Team Leader must stay separate from the members.
    team_leader_id = team.get("team_leader_id")

    if team_leader_id and str(team_leader_id) in {
        str(member_id)
        for member_id in member_object_ids
    }:
        raise HTTPException(
            status_code=400,
            detail="Team Leader cannot be added to the member list"
        )

    teams = get_teams_collection()

    teams.update_one(
        {"_id": ObjectId(team_id)},
        {
            "$set": {
                "member_ids": member_object_ids,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    updated_team = teams.find_one({
        "_id": ObjectId(team_id)
    })

    return serialize_team(updated_team)


# -----------------------------------------
# Activate / Deactivate Team
# -----------------------------------------

def update_team_status(
    team_id: str,
    status_data: TeamStatusUpdate,
    current_user: dict
) -> dict[str, Any]:

    role = current_user.get("role")

    if role not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=403,
            detail="Only Admins and Team Managers can change team status"
        )

    get_accessible_team(team_id, current_user)

    teams = get_teams_collection()

    teams.update_one(
        {"_id": ObjectId(team_id)},
        {
            "$set": {
                "is_active": status_data.is_active,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    updated_team = teams.find_one({
        "_id": ObjectId(team_id)
    })

    return serialize_team(updated_team)


# -----------------------------------------
# Add Individual Team Member
# -----------------------------------------

def add_team_member(
    team_id: str,
    member_id: str,
    current_user: dict
) -> dict[str, Any]:

    team = get_accessible_team(
        team_id,
        current_user
    )

    if current_user.get("role") not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=403,
            detail="You do not have permission to manage team members"
        )

    if not ObjectId.is_valid(member_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid member ID"
        )

    member_object_id = ObjectId(member_id)

    # Team Leader must stay separate from the members.
    team_leader_id = team.get("team_leader_id")

    if team_leader_id and str(team_leader_id) == str(member_object_id):
        raise HTTPException(
            status_code=400,
            detail="Team Leader cannot be added as a team member"
        )

    member = get_users_collection().find_one({
        "_id": member_object_id,
        "role": "member",
        "is_active": True
    })

    if not member:
        raise HTTPException(
            status_code=400,
            detail="Active Member account not found"
        )

    teams = get_teams_collection()

    teams.update_one(
        {"_id": team["_id"]},
        {
            "$addToSet": {
                "member_ids": member_object_id
            },
            "$set": {
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    updated_team = teams.find_one({
        "_id": team["_id"]
    })

    return serialize_team(updated_team)


# -----------------------------------------
# Remove Individual Team Member
# -----------------------------------------

def remove_team_member(
    team_id: str,
    member_id: str,
    current_user: dict
) -> dict[str, Any]:

    team = get_accessible_team(
        team_id,
        current_user
    )

    if current_user.get("role") not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=403,
            detail="You do not have permission to manage team members"
        )

    if not ObjectId.is_valid(member_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid member ID"
        )

    member_object_id = ObjectId(member_id)

    if member_object_id not in team.get("member_ids", []):
        raise HTTPException(
            status_code=404,
            detail="Member is not assigned to this team"
        )

    teams = get_teams_collection()

    teams.update_one(
        {"_id": team["_id"]},
        {
            "$pull": {
                "member_ids": member_object_id
            },
            "$set": {
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    updated_team = teams.find_one({
        "_id": team["_id"]
    })

    return serialize_team(updated_team)