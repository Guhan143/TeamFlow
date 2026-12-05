
from bson import ObjectId

from fastapi import Depends, HTTPException, status

from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)

from jwt.exceptions import InvalidTokenError

from app.core.security import decode_access_token
from app.database.connection import database


# -----------------------------------------
# Bearer Token Authentication
# -----------------------------------------

bearer_scheme = HTTPBearer(auto_error=False)


# -----------------------------------------
# Get Current Authenticated User
# -----------------------------------------

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)
) -> dict:

    # 1. Check whether token exists
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token is required",
            headers={"WWW-Authenticate": "Bearer"}
        )

    token = credentials.credentials

    # 2. Decode and validate JWT
    try:
        payload = decode_access_token(token)
        user_id = payload.get("sub")

        if not isinstance(user_id, str) or not ObjectId.is_valid(user_id):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid user ID in token",
                headers={"WWW-Authenticate": "Bearer"}
            )

    except InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
            headers={"WWW-Authenticate": "Bearer"}
        )

    # 3. Check database connection
    if database.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable"
        )

    # 4. Find current user in MongoDB
    user = database.db["users"].find_one({
        "_id": ObjectId(user_id)
    })

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found",
            headers={"WWW-Authenticate": "Bearer"}
        )

    # 5. Check account status
    if user.get("is_active") is not True:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is inactive"
        )

    # 6. Remove sensitive information
    user.pop("hashed_password", None)

    # Database role is the source of truth.
    # Never trust an outdated JWT role claim.

    return user


# -----------------------------------------
# Role-Based Access Control
# -----------------------------------------

def require_roles(*allowed_roles: str):

    def role_checker(
        current_user: dict = Depends(get_current_user)
    ) -> dict:

        user_role = current_user.get("role")

        if user_role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to access this resource"
            )

        return current_user

    return role_checker


# -----------------------------------------
# Individual Role Dependencies
# -----------------------------------------

require_admin = require_roles("admin")

require_team_manager = require_roles("team_manager")

require_team_leader = require_roles("team_leader")

require_member = require_roles("member")


# -----------------------------------------
# Combined Role Dependencies
# -----------------------------------------

require_admin_or_manager = require_roles(
    "admin",
    "team_manager"
)

require_manager_or_team_leader = require_roles(
    "team_manager",
    "team_leader"
)

require_admin_manager_or_team_leader = require_roles(
    "admin",
    "team_manager",
    "team_leader"
)
