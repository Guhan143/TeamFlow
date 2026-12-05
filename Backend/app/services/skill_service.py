
import re
from datetime import datetime, timezone
from typing import Any, Optional

from bson import ObjectId
from fastapi import HTTPException

from app.database.connection import database

from app.schemas.skill import (
    SkillCreate,
    SkillUpdate
)


# -----------------------------------------
# Database Collection
# -----------------------------------------

def get_skills_collection():

    if database.db is None:
        raise HTTPException(
            status_code=503,
            detail="Database connection is unavailable"
        )

    return database.db["skills"]


# -----------------------------------------
# Serialization
# -----------------------------------------

def serialize_skill(
    skill: dict
) -> dict[str, Any]:

    skill["id"] = str(skill.pop("_id"))

    return skill


# -----------------------------------------
# Validate Skill ID
# -----------------------------------------

def validate_skill_id(
    skill_id: str
) -> ObjectId:

    if not ObjectId.is_valid(skill_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid skill ID"
        )

    return ObjectId(skill_id)


# -----------------------------------------
# Check Duplicate Skill Name
# -----------------------------------------

def check_duplicate_skill(
    name: str,
    exclude_id: Optional[ObjectId] = None
):

    skills = get_skills_collection()

    filters = {
        "name": {
            "$regex": f"^{re.escape(name.strip())}$",
            "$options": "i"
        }
    }

    if exclude_id is not None:
        filters["_id"] = {"$ne": exclude_id}

    existing = skills.find_one(filters)

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Skill with this name already exists"
        )


# -----------------------------------------
# Create Skill
# -----------------------------------------

def create_skill(
    skill_data: SkillCreate
) -> dict[str, Any]:

    skills = get_skills_collection()

    name = skill_data.name.strip()

    check_duplicate_skill(name)

    now = datetime.now(timezone.utc)

    skill_document = {
        "name": name,

        "category": (
            skill_data.category.strip()
            if skill_data.category
            else None
        ),

        "description": (
            skill_data.description.strip()
            if skill_data.description
            else None
        ),

        "is_active": True,

        "created_at": now,

        "updated_at": now
    }

    result = skills.insert_one(
        skill_document
    )

    skill_document["_id"] = result.inserted_id

    return serialize_skill(skill_document)


# -----------------------------------------
# List Skills
# -----------------------------------------

def list_skills(
    is_active: Optional[bool] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 20
) -> dict[str, Any]:

    skills = get_skills_collection()

    filters = {}

    if is_active is not None:
        filters["is_active"] = is_active

    if category and category.strip():
        filters["category"] = {
            "$regex": f"^{re.escape(category.strip())}$",
            "$options": "i"
        }

    if search and search.strip():
        filters["name"] = {
            "$regex": re.escape(search.strip()),
            "$options": "i"
        }

    total = skills.count_documents(filters)

    skill_documents = list(
        skills.find(filters)
        .sort("name", 1)
        .skip(skip)
        .limit(limit)
    )

    return {
        "items": [
            serialize_skill(skill)
            for skill in skill_documents
        ],
        "total": total,
        "skip": skip,
        "limit": limit
    }


# -----------------------------------------
# Get Skill Details
# -----------------------------------------

def get_skill(
    skill_id: str
) -> dict[str, Any]:

    object_id = validate_skill_id(skill_id)

    skill = get_skills_collection().find_one({
        "_id": object_id
    })

    if not skill:
        raise HTTPException(
            status_code=404,
            detail="Skill not found"
        )

    return serialize_skill(skill)


# -----------------------------------------
# Update Skill
# -----------------------------------------

def update_skill(
    skill_id: str,
    skill_data: SkillUpdate
) -> dict[str, Any]:

    object_id = validate_skill_id(skill_id)

    skills = get_skills_collection()

    existing = skills.find_one({
        "_id": object_id
    })

    if not existing:
        raise HTTPException(
            status_code=404,
            detail="Skill not found"
        )

    update_data = skill_data.model_dump(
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
                detail="Skill name cannot be null"
            )

        name = update_data["name"].strip()

        check_duplicate_skill(
            name,
            exclude_id=object_id
        )

        update_data["name"] = name

    if "category" in update_data:

        if update_data["category"] is not None:
            update_data["category"] = (
                update_data["category"].strip()
            )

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
            detail="Skill status cannot be null"
        )

    update_data["updated_at"] = datetime.now(timezone.utc)

    skills.update_one(
        {"_id": object_id},
        {"$set": update_data}
    )

    updated_skill = skills.find_one({
        "_id": object_id
    })

    return serialize_skill(updated_skill)
