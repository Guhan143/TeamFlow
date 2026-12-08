
import re
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError

from app.database.connection import database
from app.schemas.allocation import AllocationCreate


# -----------------------------------------
# Database Collections
# -----------------------------------------

def get_db():
    if database.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable"
        )

    return database.db


def get_allocations_collection():
    return get_db()["allocations"]


def get_resource_requests_collection():
    return get_db()["resource_requests"]


def get_projects_collection():
    return get_db()["projects"]


def get_teams_collection():
    return get_db()["teams"]


def get_users_collection():
    return get_db()["users"]


def get_allocation_counters_collection():
    return get_db()["counters"]


# -----------------------------------------
# Common Helpers
# -----------------------------------------

def normalize_id(value: Any) -> str:
    if value is None:
        return ""

    if isinstance(value, dict):
        value = value.get("id") or value.get("_id")

    return str(value) if value is not None else ""


def same_id(value1: Any, value2: Any) -> bool:
    return normalize_id(value1) == normalize_id(value2)


def validate_object_id(
    value: str,
    field_name: str
) -> ObjectId:
    value = str(value).strip() if value is not None else ""

    if not ObjectId.is_valid(value):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {field_name}"
        )

    return ObjectId(value)


def get_skill_ids(values: list[Any]) -> set[str]:
    result = set()

    for value in values or []:
        skill_id = normalize_id(value)

        if skill_id:
            result.add(skill_id)

    return result


# -----------------------------------------
# Allocation Number Generation
# -----------------------------------------

def ensure_allocation_indexes():
    get_allocations_collection().create_index(
        "allocation_number",
        unique=True,
        sparse=True,
        name="unique_allocation_number"
    )


def get_existing_allocation_sequence() -> int:
    highest_number = 0

    cursor = get_allocations_collection().find(
        {
            "allocation_number": {
                "$regex": r"^ALC-\d+$"
            }
        },
        {
            "allocation_number": 1
        }
    )

    for allocation in cursor:
        number = allocation.get("allocation_number", "")
        match = re.fullmatch(r"ALC-(\d+)", number)

        if match:
            highest_number = max(
                highest_number,
                int(match.group(1))
            )

    return highest_number


def generate_allocation_number() -> str:
    ensure_allocation_indexes()

    counters_collection = get_allocation_counters_collection()
    counter_id = "allocation_number"

    if not counters_collection.find_one({"_id": counter_id}):
        existing_sequence = get_existing_allocation_sequence()

        try:
            counters_collection.update_one(
                {"_id": counter_id},
                {
                    "$setOnInsert": {
                        "sequence": existing_sequence
                    }
                },
                upsert=True
            )
        except DuplicateKeyError:
            pass

    counter = counters_collection.find_one_and_update(
        {"_id": counter_id},
        {"$inc": {"sequence": 1}},
        return_document=ReturnDocument.AFTER
    )

    if not counter:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to generate allocation reference"
        )

    return f"ALC-{counter['sequence']:06d}"


# -----------------------------------------
# Serialize Allocation
# -----------------------------------------

def serialize_allocation(allocation: dict) -> dict[str, Any]:
    result = allocation.copy()

    result["id"] = str(result.pop("_id"))

    for field in [
        "resource_request_id",
        "project_id",
        "team_id",
        "allocated_by"
    ]:
        value = result.get(field)

        if value is not None:
            result[field] = str(value)

    result["member_ids"] = [
        normalize_id(member_id)
        for member_id in result.get("member_ids", [])
    ]

    return result


# -----------------------------------------
# Permission
# -----------------------------------------

def validate_allocation_permission(current_user: dict):
    if current_user.get("role") not in [
        "admin",
        "team_manager"
    ]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admin or Team Manager can allocate resources"
        )


# -----------------------------------------
# Validate Project and Team
# -----------------------------------------

def validate_project_and_team(
    project: dict,
    team: dict,
    current_user: dict
):
    project_team_ids = project.get("team_ids", [])

    team_is_assigned = any(
        same_id(existing_id, team["_id"])
        for existing_id in project_team_ids
    )

    if not team_is_assigned:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected team is not assigned to this project"
        )

    if team.get("is_active") is not True:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected team is inactive"
        )

    if team.get("is_deleted") is True:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected team is unavailable"
        )

    if project.get("is_active") is False:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected project is inactive"
        )

    if project.get("is_deleted") is True:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected project is unavailable"
        )

    if current_user.get("role") == "team_manager":
        user_id = current_user["_id"]

        if not same_id(project.get("manager_id"), user_id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot allocate resources to another Manager's project"
            )

        if not same_id(team.get("manager_id"), user_id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot allocate resources to another Manager's team"
            )


# -----------------------------------------
# Validate Selected Members
# -----------------------------------------

def validate_selected_members(
    member_ids: list[ObjectId]
) -> list[dict]:
    users_collection = get_users_collection()

    members = list(
        users_collection.find({
            "_id": {"$in": member_ids},
            "role": "member",
            "is_active": True
        })
    )

    valid_members = [
        member
        for member in members
        if member.get("is_deleted") is not True
    ]

    if len(valid_members) != len(member_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="One or more selected members are invalid or inactive"
        )

    return valid_members


# -----------------------------------------
# Validate Cumulative Request Allocation
# -----------------------------------------

def validate_request_allocation(
    request_id: ObjectId,
    resource_request: dict,
    member_ids: list[ObjectId]
):
    allocations_collection = get_allocations_collection()

    existing_allocations = list(
        allocations_collection.find({
            "resource_request_id": request_id,
            "status": "active"
        })
    )

    existing_member_ids = {
        normalize_id(member_id)
        for allocation in existing_allocations
        for member_id in allocation.get("member_ids", [])
    }

    new_member_ids = {
        normalize_id(member_id)
        for member_id in member_ids
    }

    duplicate_members = existing_member_ids & new_member_ids

    if duplicate_members:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="One or more members are already allocated to this resource request"
        )

    requested_members = resource_request.get("requested_members")

    if (
        not isinstance(requested_members, int)
        or isinstance(requested_members, bool)
        or requested_members < 1
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resource request has an invalid approved member count"
        )

    total_allocated = len(existing_member_ids | new_member_ids)

    if total_allocated > requested_members:
        remaining = max(
            requested_members - len(existing_member_ids),
            0
        )

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Only {remaining} more member(s) can be allocated "
                "for this resource request"
            )
        )

    # Validate required skills across all allocations
    # belonging to this resource request.

    required_skills = get_skill_ids(
        resource_request.get("skill_ids", [])
    )

    all_allocated_member_ids = list(
        existing_member_ids | new_member_ids
    )

    object_member_ids = [
        ObjectId(member_id)
        for member_id in all_allocated_member_ids
        if ObjectId.is_valid(member_id)
    ]

    allocated_members = list(
        get_users_collection().find(
            {
                "_id": {"$in": object_member_ids},
                "role": "member",
                "is_active": True
            }
        )
    )

    covered_skills = set()

    for member in allocated_members:
        covered_skills.update(
            get_skill_ids(
                member.get("skill_ids")
                or member.get("skills", [])
            )
        )

    missing_skills = required_skills - covered_skills

    if missing_skills:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "message": "Allocated members do not collectively cover all required skills",
                "missing_skill_ids": sorted(missing_skills)
            }
        )

    return existing_allocations


# -----------------------------------------
# Create Resource Allocation
# -----------------------------------------

def create_allocation(
    allocation_data: AllocationCreate,
    current_user: dict
) -> dict[str, Any]:

    validate_allocation_permission(current_user)

    request_id = validate_object_id(
        allocation_data.resource_request_id,
        "resource request ID"
    )

    project_id = validate_object_id(
        allocation_data.project_id,
        "project ID"
    )

    team_id = validate_object_id(
        allocation_data.team_id,
        "team ID"
    )

    if not allocation_data.member_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one member must be selected"
        )

    member_ids = [
        validate_object_id(member_id, "member ID")
        for member_id in allocation_data.member_ids
    ]

    normalized_member_ids = [
        str(member_id)
        for member_id in member_ids
    ]

    if len(set(normalized_member_ids)) != len(normalized_member_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Duplicate members are not allowed"
        )

    # 1. Get resource request.

    requests_collection = get_resource_requests_collection()

    resource_request = requests_collection.find_one({
        "_id": request_id
    })

    if not resource_request:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource request not found"
        )

    if resource_request.get("status") != "approved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only approved resource requests can be allocated"
        )

    # 2. Validate project matches the resource request.

    if not same_id(
        resource_request.get("project_id"),
        project_id
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project does not match the resource request"
        )

    # 3. Validate Manager ownership of the request.

    if current_user.get("role") == "team_manager":
        if not same_id(
            resource_request.get("manager_id"),
            current_user["_id"]
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This request belongs to another Manager"
            )

    # 4. Get project.

    project = get_projects_collection().find_one({
        "_id": project_id
    })

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )

    # 5. Get team.

    team = get_teams_collection().find_one({
        "_id": team_id
    })

    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found"
        )

    validate_project_and_team(
        project,
        team,
        current_user
    )

    # 6. Validate selected members.

    validate_selected_members(member_ids)

    # 7. Prevent duplicate active allocation
    # of the same member to the same project.

    duplicate_allocation = get_allocations_collection().find_one({
        "project_id": project_id,
        "status": "active",
        "member_ids": {"$in": member_ids}
    })

    if duplicate_allocation:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="One or more members are already allocated to this project"
        )

    # 8. Validate cumulative request capacity and skills.

    validate_request_allocation(
        request_id,
        resource_request,
        member_ids
    )

    # 9. Generate allocation number.

    allocation_number = generate_allocation_number()

    now = datetime.now(timezone.utc)

    allocation_document = {
        "allocation_number": allocation_number,
        "resource_request_id": request_id,
        "project_id": project_id,
        "team_id": team_id,
        "member_ids": member_ids,
        "allocated_by": current_user["_id"],
        "status": "active",
        "notes": allocation_data.notes,
        "created_at": now,
        "updated_at": now
    }

    # 10. Add selected members to the team.
    # The allocation workflow is responsible for adding them.

    existing_team_member_ids = {
        normalize_id(member_id)
        for member_id in team.get("member_ids", [])
    }

    newly_added_member_ids = [
        member_id
        for member_id in member_ids
        if normalize_id(member_id) not in existing_team_member_ids
    ]

    team_result = get_teams_collection().update_one(
        {
            "_id": team_id,
            "is_active": True,
            "is_deleted": {"$ne": True}
        },
        {
            "$addToSet": {
                "member_ids": {
                    "$each": member_ids
                }
            },
            "$set": {
                "updated_at": now
            }
        }
    )

    if team_result.matched_count != 1:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Team is inactive or unavailable. Please refresh and try again"
        )

    # 11. Insert allocation.
    # Roll back newly added team members if insertion fails.

    try:
        result = get_allocations_collection().insert_one(
            allocation_document
        )

        allocation_document["_id"] = result.inserted_id

    except Exception:
        if newly_added_member_ids:
            get_teams_collection().update_one(
                {"_id": team_id},
                {
                    "$pull": {
                        "member_ids": {
                            "$in": newly_added_member_ids
                        }
                    },
                    "$set": {
                        "updated_at": datetime.now(timezone.utc)
                    }
                }
            )

        raise

    return serialize_allocation(allocation_document)


# -----------------------------------------
# List Resource Allocations
# -----------------------------------------

def list_allocations(
    current_user: dict,
    skip: int = 0,
    limit: int = 20
) -> dict[str, Any]:

    role = current_user.get("role")
    allocations_collection = get_allocations_collection()

    if role == "admin":
        filters = {}

    elif role == "team_manager":
        project_ids = [
            project["_id"]
            for project in get_projects_collection().find(
                {
                    "manager_id": current_user["_id"]
                },
                {"_id": 1}
            )
        ]

        filters = {
            "project_id": {"$in": project_ids}
        }

    elif role == "team_leader":
        team_ids = [
            team["_id"]
            for team in get_teams_collection().find(
                {
                    "team_leader_id": current_user["_id"],
                    "is_active": True
                },
                {"_id": 1}
            )
        ]

        filters = {
            "team_id": {"$in": team_ids}
        }

    elif role == "member":
        filters = {
            "member_ids": current_user["_id"]
        }

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not allowed to view allocations"
        )

    total = allocations_collection.count_documents(filters)

    allocations = list(
        allocations_collection.find(filters)
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )

    return {
        "items": [
            serialize_allocation(item)
            for item in allocations
        ],
        "total": total,
        "skip": skip,
        "limit": limit
    }


# -----------------------------------------
# Get Resource Allocation by ID
# -----------------------------------------

def get_allocation_by_id(
    allocation_id: str,
    current_user: dict
) -> dict[str, Any]:

    role = current_user.get("role")

    object_id = validate_object_id(
        allocation_id,
        "allocation ID"
    )

    allocation = get_allocations_collection().find_one({
        "_id": object_id
    })

    if not allocation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource allocation not found"
        )

    if role == "admin":
        return serialize_allocation(allocation)

    if role == "team_manager":
        project = get_projects_collection().find_one({
            "_id": allocation["project_id"],
            "manager_id": current_user["_id"]
        })

        if not project:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot access this allocation"
            )

    elif role == "team_leader":
        team = get_teams_collection().find_one({
            "_id": allocation["team_id"],
            "team_leader_id": current_user["_id"],
            "is_active": True
        })

        if not team:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot access this allocation"
            )

    elif role == "member":
        is_assigned = any(
            same_id(member_id, current_user["_id"])
            for member_id in allocation.get("member_ids", [])
        )

        if not is_assigned:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only access your own allocations"
            )

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not allowed to view allocations"
        )

    return serialize_allocation(allocation)


# -----------------------------------------
# Update Allocation
# -----------------------------------------

def update_allocation(
    allocation_id: str,
    payload,
    current_user: dict
) -> dict[str, Any]:

    validate_allocation_permission(current_user)

    object_id = validate_object_id(
        allocation_id,
        "allocation ID"
    )

    allocations_collection = get_allocations_collection()

    allocation = allocations_collection.find_one({
        "_id": object_id
    })

    if not allocation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource allocation not found"
        )

    if current_user.get("role") == "team_manager":
        project = get_projects_collection().find_one({
            "_id": allocation["project_id"],
            "manager_id": current_user["_id"]
        })

        if not project:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot update this allocation"
            )

    if allocation.get("status") == "released":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Released allocations cannot be updated"
        )

    update_data = payload.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least one field to update"
        )

    # Only notes and release status are editable here.
    allowed_fields = {"notes", "status"}

    invalid_fields = set(update_data) - allowed_fields

    if invalid_fields:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "message": "Unsupported allocation update fields",
                "fields": sorted(invalid_fields)
            }
        )

    if "status" in update_data:
        if update_data["status"] != "released":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An active allocation can only be released"
            )

    update_data["updated_at"] = datetime.now(timezone.utc)

    result = allocations_collection.update_one(
        {
            "_id": object_id,
            "status": "active"
        },
        {
            "$set": update_data
        }
    )

    if result.modified_count != 1:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Allocation was changed by another request. Please refresh."
        )

    updated_allocation = allocations_collection.find_one({
        "_id": object_id
    })

    return serialize_allocation(updated_allocation)
