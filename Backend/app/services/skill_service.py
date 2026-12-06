
import re
from datetime import datetime, timezone
from typing import Any, Optional

from bson import ObjectId
from fastapi import HTTPException

from app.database.connection import database
from app.schemas.skill import SkillCreate, SkillUpdate


# =========================================
# COLLECTION HELPERS
# =========================================

def get_collection(collection_name: str):
    if database.db is None:
        raise HTTPException(
            status_code=503,
            detail="Database connection is unavailable",
        )

    return database.db[collection_name]


def get_skills_collection():
    return get_collection("skills")


def get_users_collection():
    return get_collection("users")


# =========================================
# ID HELPERS
# =========================================

def get_id_variants(value):
    """Return ObjectId and string variants for a MongoDB ID."""
    if value is None:
        return []

    value = str(value)
    variants = [value]

    if ObjectId.is_valid(value):
        variants.insert(0, ObjectId(value))

    return variants


def validate_skill_id(skill_id: str) -> ObjectId:
    if not ObjectId.is_valid(skill_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid skill ID",
        )

    return ObjectId(skill_id)


# =========================================
# SERIALIZATION
# =========================================

def serialize_skill(skill: dict) -> dict[str, Any]:
    result = skill.copy()

    result["id"] = str(result.pop("_id"))

    result.setdefault("description", None)
    result.setdefault("is_active", True)
    result.setdefault("member_count", 0)

    return result


def serialize_skill_member(user: dict) -> dict[str, Any]:
    return {
        "id": str(user["_id"]),
        "name": user.get("name") or user.get("full_name") or "Unnamed member",
        "email": user.get("email"),
        "role": user.get("role"),
        "designation_id": (
            str(user["designation_id"])
            if user.get("designation_id") is not None
            else None
        ),
        "is_active": user.get("is_active", True),
    }


# =========================================
# MEMBER COUNT
# =========================================

def get_skill_member_count(skill_id: str) -> int:
    """
    Count users assigned to a skill.

    Supports both ObjectId and string skill references.
    """
    return get_users_collection().count_documents({
        "skills": {
            "$in": get_id_variants(skill_id)
        }
    })


def get_skill_members(
    skill_id: str,
    skip: int = 0,
    limit: int = 20,
) -> dict[str, Any]:

    object_id = validate_skill_id(skill_id)

    skill = get_skills_collection().find_one({
        "_id": object_id
    })

    if not skill:
        raise HTTPException(
            status_code=404,
            detail="Skill not found",
        )

    users = get_users_collection()

    filters = {
        "skills": {
            "$in": get_id_variants(skill_id)
        }
    }

    total = users.count_documents(filters)

    member_documents = list(
        users.find(
            filters,
            {
                "name": 1,
                "full_name": 1,
                "email": 1,
                "role": 1,
                "designation_id": 1,
                "is_active": 1,
            },
        )
        .sort("name", 1)
        .skip(skip)
        .limit(limit)
    )

    return {
        "items": [
            serialize_skill_member(member)
            for member in member_documents
        ],
        "total": total,
        "skip": skip,
        "limit": limit,
    }


# =========================================
# DUPLICATE VALIDATION
# =========================================

def check_duplicate_skill(
    name: str,
    exclude_id: Optional[ObjectId] = None,
):
    filters = {
        "name": {
            "$regex": f"^{re.escape(name.strip())}$",
            "$options": "i",
        }
    }

    if exclude_id is not None:
        filters["_id"] = {"$ne": exclude_id}

    if get_skills_collection().find_one(filters):
        raise HTTPException(
            status_code=409,
            detail="Skill with this name already exists",
        )


# =========================================
# CREATE SKILL
# =========================================

def create_skill(skill_data: SkillCreate) -> dict[str, Any]:
    skills = get_skills_collection()

    name = skill_data.name.strip()
    check_duplicate_skill(name)

    now = datetime.now(timezone.utc)

    skill_document = {
        "name": name,
        "category": skill_data.category.strip(),
        "description": (
            skill_data.description.strip()
            if skill_data.description
            else None
        ),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    result = skills.insert_one(skill_document)
    skill_document["_id"] = result.inserted_id
    skill_document["member_count"] = 0

    return serialize_skill(skill_document)


# =========================================
# LIST SKILLS
# =========================================

def list_skills(
    is_active: Optional[bool] = None,
    category: Optional[str] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 20,
) -> dict[str, Any]:

    skills = get_skills_collection()
    filters = {}

    if is_active is not None:
        filters["is_active"] = is_active

    if category and category.strip():
        filters["category"] = {
            "$regex": f"^{re.escape(category.strip())}$",
            "$options": "i",
        }

    if search and search.strip():
        filters["name"] = {
            "$regex": re.escape(search.strip()),
            "$options": "i",
        }

    total = skills.count_documents(filters)

    skill_documents = list(
        skills.find(filters)
        .sort("name", 1)
        .skip(skip)
        .limit(limit)
    )

    items = []

    for skill in skill_documents:
        skill["member_count"] = get_skill_member_count(
            str(skill["_id"])
        )
        items.append(serialize_skill(skill))

    return {
        "items": items,
        "total": total,
        "skip": skip,
        "limit": limit,
    }


# =========================================
# GET SKILL DETAILS
# =========================================

def get_skill(skill_id: str) -> dict[str, Any]:
    object_id = validate_skill_id(skill_id)

    skill = get_skills_collection().find_one({
        "_id": object_id
    })

    if not skill:
        raise HTTPException(
            status_code=404,
            detail="Skill not found",
        )

    skill["member_count"] = get_skill_member_count(skill_id)

    return serialize_skill(skill)


# =========================================
# UPDATE SKILL
# =========================================

def update_skill(
    skill_id: str,
    skill_data: SkillUpdate,
) -> dict[str, Any]:

    object_id = validate_skill_id(skill_id)
    skills = get_skills_collection()

    existing = skills.find_one({
        "_id": object_id
    })

    if not existing:
        raise HTTPException(
            status_code=404,
            detail="Skill not found",
        )

    update_data = skill_data.model_dump(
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
                detail="Skill name cannot be null",
            )

        name = update_data["name"].strip()

        check_duplicate_skill(
            name,
            exclude_id=object_id,
        )

        update_data["name"] = name

    if "category" in update_data:
        if update_data["category"] is None:
            raise HTTPException(
                status_code=422,
                detail="Skill category cannot be null",
            )

        update_data["category"] = update_data["category"].strip()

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
            detail="Skill status cannot be null",
        )

    update_data["updated_at"] = datetime.now(timezone.utc)

    skills.update_one(
        {"_id": object_id},
        {"$set": update_data},
    )

    return get_skill(skill_id)
