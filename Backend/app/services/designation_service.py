
import re
from datetime import datetime, timezone
from typing import Any, Optional

from bson import ObjectId
from fastapi import HTTPException
from pymongo.errors import DuplicateKeyError

from app.database.connection import database

from app.schemas.designation import (
    DesignationCreate,
    DesignationUpdate,
)


# --------------------------------------------------
# DATABASE COLLECTIONS
# --------------------------------------------------

def get_collection(collection_name: str):

    if database.db is None:
        raise HTTPException(
            status_code=503,
            detail="Database connection is unavailable",
        )

    return database.db[collection_name]


def get_designations_collection():
    return get_collection("designations")


def get_departments_collection():
    return get_collection("departments")


def get_users_collection():
    return get_collection("users")


def get_skills_collection():
    return get_collection("skills")


# --------------------------------------------------
# COMMON HELPERS
# --------------------------------------------------

def normalize_designation_name(name: str) -> str:
    return name.strip().casefold()


def validate_object_id(
    value: str,
    message: str,
) -> ObjectId:

    if not ObjectId.is_valid(str(value)):
        raise HTTPException(
            status_code=400,
            detail=message,
        )

    return ObjectId(str(value))


def validate_designation_id(
    designation_id: str,
) -> ObjectId:

    return validate_object_id(
        designation_id,
        "Invalid designation ID",
    )


def validate_department_id(
    department_id: str,
) -> ObjectId:

    return validate_object_id(
        department_id,
        "Invalid department ID",
    )


def get_id_variants(value) -> list:

    """
    Support both BSON ObjectId and string references
    in existing MongoDB documents.
    """

    if value is None:
        return []

    value = str(value)

    if ObjectId.is_valid(value):
        return [
            ObjectId(value),
            value,
        ]

    return [value]


def get_id_variants_many(values) -> list:

    result = []
    seen = set()

    for value in values or []:

        for variant in get_id_variants(value):

            key = (
                type(variant).__name__,
                str(variant),
            )

            if key not in seen:
                seen.add(key)
                result.append(variant)

    return result


def ids_match(first, second) -> bool:

    if first is None or second is None:
        return False

    return str(first) == str(second)


# --------------------------------------------------
# DEPARTMENT VALIDATION
# --------------------------------------------------

def get_active_department(
    department_id: str,
) -> dict:

    department_object_id = validate_department_id(
        department_id
    )

    department = get_departments_collection().find_one({
        "_id": department_object_id,
    })

    if not department:
        raise HTTPException(
            status_code=404,
            detail="Department not found",
        )

    if department.get("is_active") is not True:
        raise HTTPException(
            status_code=400,
            detail=(
                "Cannot assign designation to an "
                "inactive department"
            ),
        )

    return department


# --------------------------------------------------
# SKILL VALIDATION
# --------------------------------------------------

def validate_skill_ids(
    skill_ids: Optional[list[str]],
) -> list[ObjectId]:

    """
    Only existing active skills can be newly assigned.
    """

    if skill_ids is None:
        raise HTTPException(
            status_code=422,
            detail="Skill IDs cannot be null",
        )

    if not skill_ids:
        return []

    object_ids = []

    for skill_id in skill_ids:

        if not ObjectId.is_valid(str(skill_id)):
            raise HTTPException(
                status_code=400,
                detail=f"Invalid skill ID: {skill_id}",
            )

        object_ids.append(
            ObjectId(str(skill_id))
        )

    if len(object_ids) != len(set(object_ids)):
        raise HTTPException(
            status_code=422,
            detail="Duplicate skills are not allowed",
        )

    skills = list(
        get_skills_collection().find({
            "_id": {
                "$in": object_ids,
            },
            "is_active": True,
        })
    )

    if len(skills) != len(object_ids):
        raise HTTPException(
            status_code=400,
            detail=(
                "One or more selected skills do not "
                "exist or are inactive"
            ),
        )

    return object_ids


# --------------------------------------------------
# SKILL DETAILS
# --------------------------------------------------

def get_skill_details(
    skill_ids: Optional[list],
) -> list[dict]:

    """
    Retrieve skill details.

    Supports ObjectId and string references.
    Preserves the selected skill order.
    """

    if not skill_ids:
        return []

    object_ids = []
    seen_ids = set()

    for skill_id in skill_ids:

        if isinstance(skill_id, ObjectId):
            object_id = skill_id

        elif (
            isinstance(skill_id, str)
            and ObjectId.is_valid(skill_id)
        ):
            object_id = ObjectId(skill_id)

        else:
            continue

        if object_id not in seen_ids:
            object_ids.append(object_id)
            seen_ids.add(object_id)

    if not object_ids:
        return []

    skills = get_skills_collection().find({
        "_id": {
            "$in": object_ids,
        },
    })

    skill_map = {
        str(skill["_id"]): {
            "id": str(skill["_id"]),
            "name": skill.get("name", ""),
            "category": skill.get("category"),
        }
        for skill in skills
    }

    result = []

    for skill_id in skill_ids:

        key = str(skill_id)

        if key in skill_map:
            result.append(skill_map[key])

    return result


# --------------------------------------------------
# USER ASSIGNMENT HELPERS
# --------------------------------------------------

def get_assigned_user_count(
    designation_id: ObjectId,
) -> int:

    """
    Existing users may store designation_id as either
    BSON ObjectId or string.
    """

    return get_users_collection().count_documents({
        "designation_id": {
            "$in": get_id_variants(designation_id),
        },
    })


# --------------------------------------------------
# SERIALIZATION
# --------------------------------------------------

def serialize_designation(
    designation: dict,
    department_name: Optional[str] = None,
    skill_details: Optional[list[dict]] = None,
) -> dict[str, Any]:

    result = dict(designation)

    result["id"] = str(
        result.pop("_id")
    )

    department_id = result.get("department_id")

    if department_id is not None:
        result["department_id"] = str(
            department_id
        )

    result["department_name"] = department_name

    stored_skill_ids = result.get(
        "skill_ids",
        [],
    )

    result["skill_ids"] = [
        str(skill_id)
        for skill_id in stored_skill_ids
    ]

    result["skill_details"] = (
        skill_details
        if skill_details is not None
        else get_skill_details(stored_skill_ids)
    )

    # Do not expose the internal normalized name.
    result.pop("name_key", None)

    return result


# --------------------------------------------------
# DEPARTMENT NAME
# --------------------------------------------------

def get_department_name(
    department_id,
) -> Optional[str]:

    if department_id is None:
        return None

    if not ObjectId.is_valid(str(department_id)):
        return None

    department = get_departments_collection().find_one(
        {
            "_id": ObjectId(str(department_id)),
        },
        {
            "name": 1,
        },
    )

    return (
        department.get("name")
        if department
        else None
    )


# --------------------------------------------------
# DUPLICATE VALIDATION
# --------------------------------------------------

def check_duplicate_designation(
    name: str,
    department_id: ObjectId,
    exclude_id: Optional[ObjectId] = None,
):

    designations = get_designations_collection()

    filters = {
        "department_id": {
            "$in": get_id_variants(department_id),
        },
        "name_key": normalize_designation_name(name),
    }

    if exclude_id is not None:
        filters["_id"] = {
            "$ne": exclude_id,
        }

    existing = designations.find_one(filters)

    # Fallback for older records that do not have name_key.
    if not existing:

        legacy_filters = {
            "department_id": {
                "$in": get_id_variants(department_id),
            },
            "name": {
                "$regex": f"^{re.escape(name.strip())}$",
                "$options": "i",
            },
        }

        if exclude_id is not None:
            legacy_filters["_id"] = {
                "$ne": exclude_id,
            }

        existing = designations.find_one(
            legacy_filters
        )

    if existing:
        raise HTTPException(
            status_code=409,
            detail=(
                "A designation with this name already "
                "exists in this department"
            ),
        )


# --------------------------------------------------
# CREATE DESIGNATION
# --------------------------------------------------

def create_designation(
    designation_data: DesignationCreate,
) -> dict[str, Any]:

    designations = get_designations_collection()

    name = designation_data.name.strip()

    department = get_active_department(
        designation_data.department_id
    )

    department_id = department["_id"]

    check_duplicate_designation(
        name,
        department_id,
    )

    skill_ids = validate_skill_ids(
        designation_data.skill_ids
    )

    now = datetime.now(timezone.utc)

    designation_document = {
        "name": name,
        "name_key": normalize_designation_name(name),
        "description": designation_data.description,
        "department_id": department_id,
        "skill_ids": skill_ids,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }

    try:

        result = designations.insert_one(
            designation_document
        )

        designation_document["_id"] = (
            result.inserted_id
        )

    except DuplicateKeyError:

        raise HTTPException(
            status_code=409,
            detail=(
                "A designation with this name already "
                "exists in this department"
            ),
        )

    return serialize_designation(
        designation_document,
        department.get("name"),
    )


# --------------------------------------------------
# LIST DESIGNATIONS
# --------------------------------------------------

def list_designations(
    department_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 20,
) -> dict[str, Any]:

    designations = get_designations_collection()

    filters = {}

    if department_id:

        department_object_id = validate_department_id(
            department_id
        )

        filters["department_id"] = {
            "$in": get_id_variants(
                department_object_id
            ),
        }

    if is_active is not None:
        filters["is_active"] = is_active

    if search and search.strip():

        search_text = re.escape(
            search.strip()
        )

        filters["name"] = {
            "$regex": search_text,
            "$options": "i",
        }

    total = designations.count_documents(
        filters
    )

    designation_documents = list(
        designations.find(filters)
        .sort("name", 1)
        .skip(skip)
        .limit(limit)
    )

    # ----------------------------------------------
    # FETCH DEPARTMENT NAMES
    # ----------------------------------------------

    department_ids = []

    for item in designation_documents:

        department_id_value = item.get(
            "department_id"
        )

        if (
            department_id_value is not None
            and ObjectId.is_valid(str(department_id_value))
        ):
            department_ids.append(
                ObjectId(str(department_id_value))
            )

    department_ids = list(set(department_ids))

    department_map = {}

    if department_ids:

        departments = get_departments_collection().find(
            {
                "_id": {
                    "$in": department_ids,
                },
            },
            {
                "name": 1,
            },
        )

        department_map = {
            str(item["_id"]): item.get("name")
            for item in departments
        }

    # ----------------------------------------------
    # FETCH SKILL DETAILS IN ONE QUERY
    # ----------------------------------------------

    all_skill_ids = []

    for item in designation_documents:
        all_skill_ids.extend(
            item.get("skill_ids", [])
        )

    all_skill_details = get_skill_details(
        all_skill_ids
    )

    skill_map = {
        skill["id"]: skill
        for skill in all_skill_details
    }

    # ----------------------------------------------
    # SERIALIZE RESULTS
    # ----------------------------------------------

    serialized_items = []

    for item in designation_documents:

        item_skill_details = [
            skill_map[str(skill_id)]
            for skill_id in item.get("skill_ids", [])
            if str(skill_id) in skill_map
        ]

        serialized_items.append(
            serialize_designation(
                item,
                department_map.get(
                    str(item.get("department_id"))
                ),
                skill_details=item_skill_details,
            )
        )

    return {
        "items": serialized_items,
        "total": total,
        "skip": skip,
        "limit": limit,
    }


# --------------------------------------------------
# GET DESIGNATION
# --------------------------------------------------

def get_designation(
    designation_id: str,
) -> dict[str, Any]:

    object_id = validate_designation_id(
        designation_id
    )

    designation = get_designations_collection().find_one({
        "_id": object_id,
    })

    if not designation:
        raise HTTPException(
            status_code=404,
            detail="Designation not found",
        )

    department_name = get_department_name(
        designation.get("department_id")
    )

    return serialize_designation(
        designation,
        department_name,
    )


# --------------------------------------------------
# UPDATE DESIGNATION
# --------------------------------------------------

def update_designation(
    designation_id: str,
    designation_data: DesignationUpdate,
) -> dict[str, Any]:

    object_id = validate_designation_id(
        designation_id
    )

    designations = get_designations_collection()

    existing = designations.find_one({
        "_id": object_id,
    })

    if not existing:
        raise HTTPException(
            status_code=404,
            detail="Designation not found",
        )

    update_data = designation_data.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No update information provided",
        )

    # ----------------------------------------------
    # VALIDATE SKILLS
    # ----------------------------------------------

    if "skill_ids" in update_data:

        update_data["skill_ids"] = validate_skill_ids(
            update_data["skill_ids"]
        )

    # ----------------------------------------------
    # RESOLVE CURRENT DEPARTMENT
    # ----------------------------------------------

    current_department_value = existing.get(
        "department_id"
    )

    if not ObjectId.is_valid(
        str(current_department_value)
    ):
        raise HTTPException(
            status_code=400,
            detail=(
                "Existing designation has an "
                "invalid department ID"
            ),
        )

    current_department_id = ObjectId(
        str(current_department_value)
    )

    final_department_id = current_department_id

    department_changed = False

    if "department_id" in update_data:

        if update_data["department_id"] is None:
            raise HTTPException(
                status_code=422,
                detail="Department ID cannot be null",
            )

        requested_department_id = validate_department_id(
            update_data["department_id"]
        )

        department_changed = not ids_match(
            current_department_id,
            requested_department_id,
        )

        if department_changed:

            department = get_active_department(
                str(requested_department_id)
            )

            final_department_id = department["_id"]

            assigned_count = get_assigned_user_count(
                object_id
            )

            if assigned_count > 0:
                raise HTTPException(
                    status_code=409,
                    detail=(
                        "Cannot change department because "
                        f"{assigned_count} user(s) are assigned "
                        "to this designation. Reassign those "
                        "users first."
                    ),
                )

            update_data["department_id"] = (
                final_department_id
            )

    # Validate the final Department even when it wasn't
    # included in the update request.
    final_department = get_active_department(
        str(final_department_id)
    )

    # ----------------------------------------------
    # VALIDATE NAME
    # ----------------------------------------------

    if "name" in update_data:

        if update_data["name"] is None:
            raise HTTPException(
                status_code=422,
                detail="Designation name cannot be null",
            )

        name = update_data["name"].strip()

        if len(name) < 2:
            raise HTTPException(
                status_code=422,
                detail=(
                    "Designation name must contain "
                    "at least 2 characters"
                ),
            )

        check_duplicate_designation(
            name,
            final_department_id,
            exclude_id=object_id,
        )

        update_data["name"] = name

        update_data["name_key"] = (
            normalize_designation_name(name)
        )

    # ----------------------------------------------
    # VALIDATE DESCRIPTION
    # ----------------------------------------------

    if "description" in update_data:

        description = update_data["description"]

        update_data["description"] = (
            description.strip()
            if description
            else None
        )

    # ----------------------------------------------
    # VALIDATE STATUS
    # ----------------------------------------------

    if (
        "is_active" in update_data
        and update_data["is_active"] is None
    ):
        raise HTTPException(
            status_code=422,
            detail="Designation status cannot be null",
        )

    final_is_active = update_data.get(
        "is_active",
        existing.get("is_active", True),
    )

    # ----------------------------------------------
    # PREVENT DEACTIVATION WITH ASSIGNED USERS
    # ----------------------------------------------

    is_becoming_inactive = (
        update_data.get("is_active") is False
        and existing.get("is_active", True) is not False
    )

    if is_becoming_inactive:

        assigned_count = get_assigned_user_count(
            object_id
        )

        if assigned_count > 0:
            raise HTTPException(
                status_code=409,
                detail=(
                    "Cannot deactivate this designation. "
                    f"{assigned_count} user(s) are assigned to it."
                ),
            )

    # ----------------------------------------------
    # FINAL ACTIVATION VALIDATION
    # ----------------------------------------------

    if final_is_active is True:

        if final_department.get("is_active") is not True:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Cannot activate this designation "
                    "because its department is inactive"
                ),
            )

    # ----------------------------------------------
    # SAVE UPDATE
    # ----------------------------------------------

    update_data["updated_at"] = datetime.now(
        timezone.utc
    )

    try:

        designations.update_one(
            {
                "_id": object_id,
            },
            {
                "$set": update_data,
            },
        )

    except DuplicateKeyError:

        raise HTTPException(
            status_code=409,
            detail=(
                "A designation with this name already "
                "exists in this department"
            ),
        )

    updated_designation = designations.find_one({
        "_id": object_id,
    })

    if not updated_designation:
        raise HTTPException(
            status_code=404,
            detail="Designation not found",
        )

    updated_department_name = get_department_name(
        updated_designation.get("department_id")
    )

    return serialize_designation(
        updated_designation,
        updated_department_name,
    )
