
from fastapi import APIRouter, Depends, status

from app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    TokenResponse,
    AuthenticatedUser
)

from app.schemas.user import UserResponse

from app.services.auth_service import (
    register_user,
    login_user
)

from app.core.dependencies import get_current_user


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"]
)


# -----------------------------------------
# Register Member
# Public registration always creates Member
# -----------------------------------------

@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register(data: RegisterRequest):

    user = register_user(data)

    return {
        "id": str(user["_id"]),
        "name": user["name"],
        "email": user["email"],
        "phone": user.get("phone"),
        "role": user["role"],
        "is_active": user["is_active"],
        "created_by": user.get("created_by"),
        "avatar_url": user.get("avatar_url"),
        "last_login": user.get("last_login"),
        "created_at": user["created_at"],
        "updated_at": user["updated_at"]
    }


# -----------------------------------------
# Login
# -----------------------------------------
@router.post(
    "/login",
    response_model=TokenResponse
)
def login(data: LoginRequest):

    return login_user(data)

# -----------------------------------------
# Get Current Logged-in User
# Protected Endpoint
# -----------------------------------------

@router.get(
    "/me",
    response_model=AuthenticatedUser
)
def get_me(
    current_user: dict = Depends(get_current_user)
):

    return {
        "id": str(current_user["_id"]),
        "name": current_user["name"],
        "email": current_user["email"],
        "role": current_user["role"],
        "is_active": current_user["is_active"]
    }
