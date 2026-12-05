
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.user import UserRole


# -----------------------------------------
# Register Request
# -----------------------------------------

class RegisterRequest(BaseModel):

    name: str = Field(
        ...,
        min_length=2,
        max_length=100
    )

    email: EmailStr

    password: str = Field(
        ...,
        min_length=8,
        max_length=128
    )

    phone: Optional[str] = Field(
        default=None,
        min_length=10,
        max_length=15
    )

    model_config = ConfigDict(
        extra="forbid"
    )


# -----------------------------------------
# Login Request
# -----------------------------------------

class LoginRequest(BaseModel):

    email: EmailStr

    password: str = Field(
        ...,
        min_length=1,
        max_length=128
    )

    model_config = ConfigDict(
        extra="forbid"
    )


# -----------------------------------------
# Authenticated User
# -----------------------------------------

class AuthenticatedUser(BaseModel):

    id: str
    name: str
    email: EmailStr
    role: UserRole
    is_active: bool

    model_config = ConfigDict(
        from_attributes=True
    )


# -----------------------------------------
# Token Response
# -----------------------------------------

class TokenResponse(BaseModel):

    access_token: str

    token_type: str = "bearer"

    expires_in: int

    user: AuthenticatedUser


# -----------------------------------------
# Current User Response
# -----------------------------------------

class CurrentUserResponse(BaseModel):

    id: str
    name: str
    email: EmailStr
    role: UserRole
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )
