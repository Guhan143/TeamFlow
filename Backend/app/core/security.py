
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

import jwt

from pwdlib import PasswordHash

from jwt.exceptions import InvalidTokenError

from app.core.config import settings


# -----------------------------------------
# Password Hashing
# -----------------------------------------

password_hash = PasswordHash.recommended()


def hash_password(password: str) -> str:

    return password_hash.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:

    return password_hash.verify(
        plain_password,
        hashed_password
    )


# -----------------------------------------
# JWT Access Token Generation
# -----------------------------------------

def create_access_token(
    subject: str,
    role: str,
    expires_delta: Optional[timedelta] = None
) -> str:

    now = datetime.now(timezone.utc)

    if expires_delta is None:

        expires_delta = timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )

    expire = now + expires_delta

    payload: dict[str, Any] = {
        "sub": str(subject),
        "role": role,
        "type": "access",
        "iat": now,
        "exp": expire
    }

    return jwt.encode(
        payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM
    )


# -----------------------------------------
# JWT Token Verification
# -----------------------------------------

def decode_access_token(
    token: str
) -> dict[str, Any]:

    try:

        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM]
        )

        if payload.get("type") != "access":

            raise InvalidTokenError("Invalid token type")

        if not payload.get("sub"):

            raise InvalidTokenError("Token subject is missing")

        return payload

    except InvalidTokenError:

        raise


# -----------------------------------------
# Extract User ID From Token
# -----------------------------------------

def get_token_subject(token: str) -> str:

    payload = decode_access_token(token)

    return str(payload["sub"])
