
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
# Get Collections
# -----------------------------------------

def get_resource_requests_collection():

    if database.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable"
        )

    return database.db["resource_requests"]


def get_projects_collection():
    return database.db["projects"]


def get_teams_collection():
    return database.db["teams"]


def get_skills_collection():
    return database.db["skills"]


# -----------------------------------------
# Validate ObjectId
# -----------------------------------------

def validate_object_id(value: str, field_name: str) -> ObjectId:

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

    request["id"] = str(request.pop("_id"))
    for field in [
        "project_id",
        "requested_by",
        "manager_id",
        "reviewed_by"
    ]:
        value = request.get(field)

        if isinstance(value, ObjectId):
            request[field] = str(value)

    request["skill_ids"] = [
        str(skill_id)
        for skill_id in request.get("skill_ids", [])
    ]

    return request


# -----------------------------------------
# Validate Requested Skills
# -----------------------------------------

def validate_requested_skills(
    skill_ids: list[str]
) -> list[ObjectId]:

    object_ids = []

    for skill_id in skill_ids:

        object_ids.append(
            validate_object_id(skill_id, "skill ID")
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

    team_ids = project.get("team_ids", [])

    if not team_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Project has no assigned teams"
        )

    assigned_team = get_teams_collection().find_one({
        "_id": {"$in": team_ids},
        "team_leader_id": current_user["_id"],
        "is_active": True
    })

    if not assigned_team:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned as Team Leader for this project"
        )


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

    if not isinstance(manager_id, ObjectId):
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
        if resource_request.get("manager_id") != current_user["_id"]:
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
