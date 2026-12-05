
import re
from datetime import datetime, timezone
from typing import Any, Optional

from bson import ObjectId
from fastapi import HTTPException

from app.database.connection import database

from app.schemas.designation import (
    DesignationCreate,
    DesignationUpdate
)


# -----------------------------------------
# Database Collection
# -----------------------------------------

def get_designations_collection():

    if database.db is None:
        raise HTTPException(
            status_code=503,
            detail="Database connection is unavailable"
        )

    return database.db["designations"]


# -----------------------------------------
# Serialization
# -----------------------------------------

def serialize_designation(
    designation: dict
) -> dict[str, Any]:

    designation["id"] = str(designation.pop("_id"))

    return designation


# -----------------------------------------
# Validate Designation ID
# -----------------------------------------

def validate_designation_id(
    designation_id: str
) -> ObjectId:

    if not ObjectId.is_valid(designation_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid designation ID"
        )

    return ObjectId(designation_id)


# -----------------------------------------
# Check Duplicate Designation Name
# -----------------------------------------

def check_duplicate_designation(
    name: str,
    exclude_id: Optional[ObjectId] = None
):

    designations = get_designations_collection()

    filters = {
        "name": {
            "$regex": f"^{re.escape(name.strip())}$",
            "$options": "i"
        }
    }

    if exclude_id is not None:
        filters["_id"] = {"$ne": exclude_id}

    existing = designations.find_one(filters)

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Designation with this name already exists"
        )


# -----------------------------------------
# Create Designation
# -----------------------------------------

def create_designation(
    designation_data: DesignationCreate
) -> dict[str, Any]:

    designations = get_designations_collection()

    name = designation_data.name.strip()

    check_duplicate_designation(name)

    now = datetime.now(timezone.utc)

    designation_document = {
        "name": name,

        "description": (
            designation_data.description.strip()
            if designation_data.description
            else None
        ),

        "is_active": True,

        "created_at": now,

        "updated_at": now
    }

    result = designations.insert_one(
        designation_document
    )

    designation_document["_id"] = result.inserted_id

    return serialize_designation(
        designation_document
    )


# -----------------------------------------
# List Designations
# -----------------------------------------

def list_designations(
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 20
) -> dict[str, Any]:

    designations = get_designations_collection()

    filters = {}

    if is_active is not None:
        filters["is_active"] = is_active

    if search and search.strip():

        filters["name"] = {
            "$regex": re.escape(search.strip()),
            "$options": "i"
        }

    total = designations.count_documents(filters)

    designation_documents = list(
        designations.find(filters)
        .sort("name", 1)
        .skip(skip)
        .limit(limit)
    )

    return {
        "items": [
            serialize_designation(designation)
            for designation in designation_documents
        ],
        "total": total,
        "skip": skip,
        "limit": limit
    }


# -----------------------------------------
# Get Designation Details
# -----------------------------------------

def get_designation(
    designation_id: str
) -> dict[str, Any]:

    object_id = validate_designation_id(
        designation_id
    )

    designation = get_designations_collection().find_one({
        "_id": object_id
    })

    if not designation:
        raise HTTPException(
            status_code=404,
            detail="Designation not found"
        )

    return serialize_designation(designation)


# -----------------------------------------
# Update Designation
# -----------------------------------------

def update_designation(
    designation_id: str,
    designation_data: DesignationUpdate
) -> dict[str, Any]:

    object_id = validate_designation_id(
        designation_id
    )

    designations = get_designations_collection()

    existing = designations.find_one({
        "_id": object_id
    })

    if not existing:
        raise HTTPException(
            status_code=404,
            detail="Designation not found"
        )

    update_data = designation_data.model_dump(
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
                detail="Designation name cannot be null"
            )

        name = update_data["name"].strip()

        check_duplicate_designation(
            name,
            exclude_id=object_id
        )

        update_data["name"] = name

    if "description" in update_data:

        if update_data["description"] is not None:
            update_data["description"] = (
                update_data["description"].strip()
            )

    if (
        "is_active" in update_data
        and update_data["is_active"] is None
    ):
        raise HTTPException(
            status_code=422,
            detail="Designation status cannot be null"
        )

    update_data["updated_at"] = datetime.now(timezone.utc)

    designations.update_one(
        {"_id": object_id},
        {"$set": update_data}
    )

    updated_designation = designations.find_one({
        "_id": object_id
    })

    return serialize_designation(
        updated_designation
    )
