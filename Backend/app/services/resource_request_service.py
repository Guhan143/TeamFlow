
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status

from app.database.connection import database

from app.schemas.resource_request import (
    ResourceRequestCreate,
    ResourceRequestReview
)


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


def get_resource_requests_collection():
    return get_db()["resource_requests"]


def get_projects_collection():
    return get_db()["projects"]


def get_teams_collection():
    return get_db()["teams"]


def get_skills_collection():
    return get_db()["skills"]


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


# -----------------------------------------
# Serialize Resource Request
# -----------------------------------------

def serialize_resource_request(
    request: dict
) -> dict[str, Any]:

    result = request.copy()

    result["id"] = str(result.pop("_id"))

    for field in [
        "project_id",
        "requested_by",
        "manager_id",
        "reviewed_by"
    ]:
        value = result.get(field)

        if value is not None:
            result[field] = normalize_id(value)

    result["skill_ids"] = [
        normalize_id(skill_id)
        for skill_id in result.get("skill_ids", [])
    ]

    return result


# -----------------------------------------
# Validate Requested Skills
# -----------------------------------------

def validate_requested_skills(
    skill_ids: list[str]
) -> list[ObjectId]:

    if not skill_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one required skill must be selected"
        )

    object_ids = [
        validate_object_id(skill_id, "skill ID")
        for skill_id in skill_ids
    ]

    normalized_ids = [str(skill_id) for skill_id in object_ids]

    if len(set(normalized_ids)) != len(normalized_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Duplicate skills are not allowed"
        )

    active_count = get_skills_collection().count_documents({
        "_id": {"$in": object_ids},
        "is_active": True
    })

    if active_count != len(object_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="One or more skills are invalid or inactive"
        )

    return object_ids


# -----------------------------------------
# Validate Team Leader Project Access
# -----------------------------------------

def validate_team_leader_project(
    project: dict,
    current_user: dict
):

    if current_user.get("role") != "team_leader":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Team Leaders can create resource requests"
        )

    if project.get("is_active") is False:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resource requests cannot be created for inactive projects"
        )

    if project.get("is_deleted") is True:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project is unavailable"
        )

    team_ids = project.get("team_ids", [])

    if not team_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project has no assigned teams"
        )

    teams = list(
        get_teams_collection().find({
            "is_active": True,
            "is_deleted": {"$ne": True}
        })
    )

    assigned_team = next(
        (
            team
            for team in teams
            if any(
                same_id(project_team_id, team["_id"])
                for project_team_id in team_ids
            )
            and same_id(
                team.get("team_leader_id"),
                current_user["_id"]
            )
        ),
        None
    )

    if not assigned_team:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned as Team Leader for this project"
        )

    return assigned_team


# -----------------------------------------
# Create Resource Request
# -----------------------------------------

def create_resource_request(
    request_data: ResourceRequestCreate,
    current_user: dict
) -> dict[str, Any]:

    if current_user.get("role") != "team_leader":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Team Leaders can create resource requests"
        )

    project_id = validate_object_id(
        request_data.project_id,
        "project ID"
    )

    project = get_projects_collection().find_one({
        "_id": project_id
    })

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )

    validate_team_leader_project(
        project,
        current_user
    )

    skill_ids = validate_requested_skills(
        request_data.skill_ids
    )

    manager_id = project.get("manager_id")

    if not manager_id or not ObjectId.is_valid(str(manager_id)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project does not have a valid assigned Manager"
        )

    now = datetime.now(timezone.utc)

    request_document = {
        "project_id": project_id,
        "requested_by": current_user["_id"],
        "manager_id": manager_id,
        "skill_ids": skill_ids,
        "requested_members": request_data.requested_members,
        "reason": request_data.reason,
        "status": "pending",
        "reviewed_by": None,
        "review_note": None,
        "reviewed_at": None,
        "created_at": now,
        "updated_at": now
    }

    result = get_resource_requests_collection().insert_one(
        request_document
    )

    request_document["_id"] = result.inserted_id

    return serialize_resource_request(request_document)


# -----------------------------------------
# List Resource Requests
# -----------------------------------------

def list_resource_requests(
    current_user: dict,
    skip: int = 0,
    limit: int = 20
) -> dict[str, Any]:

    role = current_user.get("role")

    if role == "admin":
        filters = {}

    elif role == "team_manager":
        filters = {
            "manager_id": current_user["_id"]
        }

    elif role == "team_leader":
        filters = {
            "requested_by": current_user["_id"]
        }

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not allowed to view resource requests"
        )

    collection = get_resource_requests_collection()

    total = collection.count_documents(filters)

    requests = list(
        collection.find(filters)
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )

    return {
        "items": [
            serialize_resource_request(request)
            for request in requests
        ],
        "total": total,
        "skip": skip,
        "limit": limit
    }


# -----------------------------------------
# Review Resource Request
# -----------------------------------------

def review_resource_request(
    request_id: str,
    review_data: ResourceRequestReview,
    current_user: dict
) -> dict[str, Any]:

    role = current_user.get("role")

    if role not in ["admin", "team_manager"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admin or Team Manager can review resource requests"
        )

    object_id = validate_object_id(
        request_id,
        "resource request ID"
    )

    collection = get_resource_requests_collection()

    resource_request = collection.find_one({
        "_id": object_id
    })

    if not resource_request:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resource request not found"
        )

    if role == "team_manager":
        if not same_id(
            resource_request.get("manager_id"),
            current_user["_id"]
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot review requests assigned to another Manager"
            )

    if resource_request.get("status") != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This resource request has already been reviewed"
        )

    now = datetime.now(timezone.utc)

    result = collection.update_one(
        {
            "_id": object_id,
            "status": "pending"
        },
        {
            "$set": {
                "status": review_data.status,
                "reviewed_by": current_user["_id"],
                "review_note": review_data.review_note,
                "reviewed_at": now,
                "updated_at": now
            }
        }
    )

    if result.modified_count != 1:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Resource request was already reviewed"
        )

    updated_request = collection.find_one({
        "_id": object_id
    })

    return serialize_resource_request(updated_request)
