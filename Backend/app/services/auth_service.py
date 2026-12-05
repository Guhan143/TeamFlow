
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId

from fastapi import HTTPException

from pymongo.errors import DuplicateKeyError

from app.database.connection import database

from app.core.security import (
    hash_password,
    verify_password,
    create_access_token
)

from app.core.config import settings

from app.schemas.auth import (
    RegisterRequest,
    LoginRequest
)


# -----------------------------------------
# Get Users Collection
# -----------------------------------------

def get_users_collection():

    if database.db is None:

        raise HTTPException(
            status_code=503,
            detail="Database connection is unavailable"
        )

    return database.db["users"]


# -----------------------------------------
# Register New Member
# -----------------------------------------

def register_user(
    user_data: RegisterRequest
) -> dict[str, Any]:

    users = get_users_collection()

    email = str(user_data.email).lower()

    existing_user = users.find_one({
        "email": email
    })

    if existing_user:

        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    now = datetime.now(timezone.utc)

    user_document = {

        "name": user_data.name,

        "email": email,

        "hashed_password": hash_password(
            user_data.password
        ),

        "phone": user_data.phone,

        # Public registration always creates a member
        "role": "member",

        "is_active": True,

        "created_by": None,

        "avatar_url": None,

        "last_login": None,

        "created_at": now,

        "updated_at": now
    }

    try:

        result = users.insert_one(user_document)

    except DuplicateKeyError:

        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    user_document["_id"] = result.inserted_id

    user_document.pop("hashed_password", None)

    return user_document


# -----------------------------------------
# Login User
# -----------------------------------------

def login_user(
    login_data: LoginRequest
) -> dict[str, Any]:

    users = get_users_collection()

    email = str(login_data.email).lower()

    user = users.find_one({
        "email": email
    })

    if not user:

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    if not verify_password(
        login_data.password,
        user["hashed_password"]
    ):

        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    if not user.get("is_active", False):

        raise HTTPException(
            status_code=403,
            detail="Your account is inactive"
        )

    access_token = create_access_token(
        subject=str(user["_id"]),
        role=user["role"]
    )

    now = datetime.now(timezone.utc)

    users.update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "last_login": now,
                "updated_at": now
            }
        }
    )

    return {

        "access_token": access_token,

        "token_type": "bearer",

        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,

        "user": {

            "id": str(user["_id"]),

            "name": user["name"],

            "email": user["email"],

            "role": user["role"],

            "is_active": user["is_active"]
        }
    }


# -----------------------------------------
# Get User By ID
# -----------------------------------------

def get_user_by_id(
    user_id: str
) -> dict[str, Any]:

    if not ObjectId.is_valid(user_id):

        raise HTTPException(
            status_code=400,
            detail="Invalid user ID"
        )

    users = get_users_collection()

    user = users.find_one({
        "_id": ObjectId(user_id)
    })

    if not user:

        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    user.pop("hashed_password", None)

    return user
