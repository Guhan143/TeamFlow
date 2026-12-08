
import re
from datetime import datetime, timezone
from typing import Any, Optional

from bson import ObjectId
from fastapi import HTTPException, status
from pymongo.errors import DuplicateKeyError

from app.database.connection import database

from app.schemas.department import (
    DepartmentCreate,
    DepartmentUpdate,
    DepartmentStatusUpdate,
)


# =========================================
# COLLECTION HELPERS
# =========================================

def get_collection(name: str):

    if database.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable",
        )

    return database.db[name]


def get_departments_collection():
    return get_collection("departments")


def get_teams_collection():
    return get_collection("teams")


def get_users_collection():
    return get_collection("users")


def get_designations_collection():
    return get_collection("designations")


# =========================================
# COMMON HELPERS
# =========================================

def validate_department_id(department_id: str) -> ObjectId:

    if not ObjectId.is_valid(str(department_id)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid department ID",
        )

    return ObjectId(str(department_id))


def get_id_variants(value) -> list:

    if value is None:
        return []

    value = str(value)

    variants = [value]

    if ObjectId.is_valid(value):
        variants.insert(0, ObjectId(value))

    return variants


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


def normalize_department_name(name: str) -> str:

    return name.strip().casefold()


def serialize_department(
    department: dict,
) -> dict[str, Any]:

    result = department.copy()

    result.pop("name_key", None)

    if "_id" in result:
        result["id"] = str(result.pop("_id"))

    for field in (
        "created_by",
        "updated_by",
        "manager_id",
        "team_leader_id",
    ):
        if result.get(field) is not None:
            result[field] = str(result[field])

    return result


# =========================================
# FIND DEPARTMENT
# =========================================

def find_department(department_id: str) -> dict:

    object_id = validate_department_id(department_id)

    department = get_departments_collection().find_one({
        "_id": object_id,
    })

    if not department:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found",
        )

    return department


# =========================================
# DUPLICATE DEPARTMENT VALIDATION
# =========================================

def check_duplicate_department(
    name: str,
    exclude_id: Optional[ObjectId] = None,
):

    departments = get_departments_collection()

    name_key = normalize_department_name(name)

    query = {
        "name_key": name_key,
    }

    if exclude_id is not None:
        query["_id"] = {
            "$ne": exclude_id,
        }

    existing = departments.find_one(query)

    # Fallback for older records without name_key.
    if not existing:

        fallback_query = {
            "name": {
                "$regex": f"^{re.escape(name.strip())}$",
                "$options": "i",
            },
        }

        if exclude_id is not None:
            fallback_query["_id"] = {
                "$ne": exclude_id,
            }

        existing = departments.find_one(fallback_query)

    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Department name already exists",
        )


# =========================================
# VALIDATE MANAGER / TEAM LEADER
# =========================================

def validate_department_assignment(
    user_id: Optional[str],
    required_role: str,
    department_id: Optional[ObjectId] = None,
) -> Optional[ObjectId]:

    if user_id is None:
        return None

    if not ObjectId.is_valid(str(user_id)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {required_role} user ID",
        )

    user_object_id = ObjectId(str(user_id))

    users = get_users_collection()

    user = users.find_one({
        "_id": user_object_id,
    })

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=(
                f"{required_role.replace('_', ' ').title()} "
                "not found"
            ),
        )

    if user.get("role") != required_role:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Selected user must have the "
                f"{required_role.replace('_', ' ')} role"
            ),
        )

    if user.get("is_active") is not True:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot assign an inactive user",
        )

    assignment_field = (
        "manager_id"
        if required_role == "team_manager"
        else "team_leader_id"
    )

    existing_query = {
        assignment_field: {
            "$in": get_id_variants(user_object_id),
        },
    }

    if department_id is not None:
        existing_query["_id"] = {
            "$ne": department_id,
        }

    existing_department = (
        get_departments_collection().find_one(
            existing_query,
            {"name": 1},
        )
    )

    if existing_department:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"This user is already assigned as "
                f"{required_role.replace('_', ' ')} "
                "to another department"
            ),
        )

    return user_object_id


# =========================================
# DEPARTMENT TEAM ASSIGNMENT PROTECTION
# =========================================

def ensure_no_existing_teams_for_reassignment(
    department_id: ObjectId,
):

    """
    Prevent Manager or Team Leader reassignment while
    Teams are still associated with this Department.

    Existing Teams must be reassigned or removed first.
    """

    teams = get_teams_collection()

    existing_team = teams.find_one({
        "department_id": {
            "$in": get_id_variants(department_id),
        },
    })

    if existing_team:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Cannot change the Department Manager or "
                "Team Leader while Teams are assigned to "
                "this Department. Reassign or remove the "
                "existing Teams first."
            ),
        )


# =========================================
# DEPARTMENT USAGE COUNTS
# =========================================

def get_department_usage(
    department_id: ObjectId,
) -> dict[str, int]:

    teams = get_teams_collection()
    users = get_users_collection()
    designations = get_designations_collection()

    department_id_variants = get_id_variants(
        department_id
    )

    # -------------------------------------
    # TEAM COUNTS
    # -------------------------------------

    team_filter = {
        "department_id": {
            "$in": department_id_variants,
        },
    }

    total_teams = teams.count_documents(
        team_filter
    )

    active_teams = teams.count_documents({
        **team_filter,
        "is_active": True,
    })

    # -------------------------------------
    # DESIGNATION COUNTS
    # -------------------------------------

    department_designations = list(
        designations.find(
            {
                "department_id": {
                    "$in": department_id_variants,
                },
            },
            {
                "_id": 1,
                "is_active": 1,
            },
        )
    )

    all_designation_ids = [
        designation["_id"]
        for designation in department_designations
    ]

    active_designation_ids = [
        designation["_id"]
        for designation in department_designations
        if designation.get("is_active") is True
    ]

    # -------------------------------------
    # MEMBER COUNTS
    # Member -> Designation -> Department
    # -------------------------------------

    total_members = 0
    active_members = 0

    if all_designation_ids:

        total_members = users.count_documents({
            "role": "member",
            "designation_id": {
                "$in": get_id_variants_many(
                    all_designation_ids
                ),
            },
        })

    if active_designation_ids:

        active_members = users.count_documents({
            "role": "member",
            "is_active": True,
            "designation_id": {
                "$in": get_id_variants_many(
                    active_designation_ids
                ),
            },
        })

    return {
        "total_teams": total_teams,
        "active_teams": active_teams,
        "total_members": total_members,
        "active_members": active_members,
    }


# =========================================
# CREATE DEPARTMENT
# =========================================

def create_department(
    department_data: DepartmentCreate,
    current_user: dict,
) -> dict[str, Any]:

    departments = get_departments_collection()

    data = department_data.model_dump()

    name = data["name"].strip()

    manager_id = data.get("manager_id")
    team_leader_id = data.get("team_leader_id")

    if (
        manager_id is not None
        and team_leader_id is not None
        and ids_match(manager_id, team_leader_id)
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Manager and Team Leader must be different users",
        )

    check_duplicate_department(name)

    manager_object_id = validate_department_assignment(
        manager_id,
        "team_manager",
    )

    team_leader_object_id = validate_department_assignment(
        team_leader_id,
        "team_leader",
    )

    now = datetime.now(timezone.utc)

    department_document = {
        "name": name,
        "name_key": normalize_department_name(name),
        "description": data.get("description"),
        "manager_id": manager_object_id,
        "team_leader_id": team_leader_object_id,
        "is_active": True,
        "created_by": str(current_user["_id"]),
        "updated_by": None,
        "created_at": now,
        "updated_at": now,
    }

    try:

        result = departments.insert_one(
            department_document
        )

    except DuplicateKeyError:

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Department name already exists",
        )

    department_document["_id"] = result.inserted_id

    return serialize_department(
        department_document
    )


# =========================================
# LIST DEPARTMENTS
# =========================================

def list_departments(
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 20,
) -> dict[str, Any]:

    departments = get_departments_collection()

    filters: dict[str, Any] = {}

    if is_active is not None:
        filters["is_active"] = is_active

    if search and search.strip():

        pattern = {
            "$regex": re.escape(search.strip()),
            "$options": "i",
        }

        filters["$or"] = [
            {"name": pattern},
            {"description": pattern},
        ]

    total = departments.count_documents(filters)

    documents = list(
        departments.find(filters)
        .sort("name", 1)
        .skip(skip)
        .limit(limit)
    )

    return {
        "items": [
            serialize_department(department)
            for department in documents
        ],
        "total": total,
        "skip": skip,
        "limit": limit,
    }


# =========================================
# GET DEPARTMENT DETAILS
# =========================================

def get_department(
    department_id: str,
) -> dict[str, Any]:

    department = find_department(department_id)

    result = serialize_department(department)

    result.update(
        get_department_usage(
            department["_id"]
        )
    )

    return result


# =========================================
# UPDATE DEPARTMENT
# =========================================

def update_department(
    department_id: str,
    department_data: DepartmentUpdate,
    current_user: dict,
) -> dict[str, Any]:

    object_id = validate_department_id(department_id)

    departments = get_departments_collection()

    department = departments.find_one({
        "_id": object_id,
    })

    if not department:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found",
        )

    update_data = department_data.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No update information provided",
        )

    # -------------------------------------
    # DEPARTMENT NAME
    # -------------------------------------

    if "name" in update_data:

        name = update_data["name"]

        if name is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Department name cannot be null",
            )

        name = name.strip()

        if len(name) < 2:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Department name must contain at least 2 characters",
            )

        check_duplicate_department(
            name,
            exclude_id=object_id,
        )

        update_data["name"] = name

        update_data["name_key"] = (
            normalize_department_name(name)
        )

    # -------------------------------------
    # DESCRIPTION
    # -------------------------------------

    if "description" in update_data:

        update_data["description"] = (
            update_data["description"].strip()
            if update_data["description"]
            else None
        )

    # -------------------------------------
    # FINAL ASSIGNMENT VALUES
    # -------------------------------------

    current_manager_id = department.get(
        "manager_id"
    )

    current_team_leader_id = department.get(
        "team_leader_id"
    )

    final_manager_id = (
        update_data["manager_id"]
        if "manager_id" in update_data
        else current_manager_id
    )

    final_team_leader_id = (
        update_data["team_leader_id"]
        if "team_leader_id" in update_data
        else current_team_leader_id
    )

    # -------------------------------------
    # MANAGER / TEAM LEADER MUST DIFFER
    # -------------------------------------

    if (
        final_manager_id is not None
        and final_team_leader_id is not None
        and ids_match(
            final_manager_id,
            final_team_leader_id,
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Manager and Team Leader must be different users",
        )

    # -------------------------------------
    # CHECK EXISTING TEAM ASSIGNMENTS
    # -------------------------------------

    manager_changed = (
        "manager_id" in update_data
        and not ids_match(
            current_manager_id,
            final_manager_id,
        )
    )

    leader_changed = (
        "team_leader_id" in update_data
        and not ids_match(
            current_team_leader_id,
            final_team_leader_id,
        )
    )

    if manager_changed or leader_changed:

        ensure_no_existing_teams_for_reassignment(
            object_id
        )

    # -------------------------------------
    # VALIDATE MANAGER
    # -------------------------------------

    if "manager_id" in update_data:

        update_data["manager_id"] = (
            validate_department_assignment(
                update_data["manager_id"],
                "team_manager",
                department_id=object_id,
            )
        )

    # -------------------------------------
    # VALIDATE TEAM LEADER
    # -------------------------------------

    if "team_leader_id" in update_data:

        update_data["team_leader_id"] = (
            validate_department_assignment(
                update_data["team_leader_id"],
                "team_leader",
                department_id=object_id,
            )
        )

    # -------------------------------------
    # AUDIT INFORMATION
    # -------------------------------------

    update_data["updated_by"] = str(
        current_user["_id"]
    )

    update_data["updated_at"] = datetime.now(
        timezone.utc
    )

    try:

        departments.update_one(
            {"_id": object_id},
            {"$set": update_data},
        )

    except DuplicateKeyError:

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Department name already exists",
        )

    updated_department = departments.find_one({
        "_id": object_id,
    })

    return serialize_department(
        updated_department
    )


# =========================================
# UPDATE DEPARTMENT STATUS
# =========================================

def update_department_status(
    department_id: str,
    status_data: DepartmentStatusUpdate,
    current_user: dict,
) -> dict[str, Any]:

    object_id = validate_department_id(
        department_id
    )

    departments = get_departments_collection()

    department = departments.find_one({
        "_id": object_id,
    })

    if not department:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found",
        )

    new_status = status_data.is_active

    if department.get("is_active", True) == new_status:
        return serialize_department(
            department
        )

    if not new_status:

        usage = get_department_usage(
            object_id
        )

        # ---------------------------------
        # ACTIVE DESIGNATIONS
        # ---------------------------------

        active_designations = (
            get_designations_collection().count_documents({
                "department_id": {
                    "$in": get_id_variants(object_id),
                },
                "is_active": True,
            })
        )

        if (
            usage["active_teams"] > 0
            or usage["active_members"] > 0
            or active_designations > 0
        ):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    "Cannot deactivate this department while "
                    "active teams, members, or designations "
                    "are assigned. Deactivate or reassign "
                    "them first."
                ),
            )

    departments.update_one(
        {"_id": object_id},
        {
            "$set": {
                "is_active": new_status,
                "updated_by": str(current_user["_id"]),
                "updated_at": datetime.now(timezone.utc),
            }
        },
    )

    updated_department = departments.find_one({
        "_id": object_id,
    })

    return serialize_department(
        updated_department
    )
