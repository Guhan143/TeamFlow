from datetime import timedelta

import pytest

from jwt.exceptions import InvalidTokenError

from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password
)


def test_create_and_decode_access_token():

    token = create_access_token(
        subject="65a123456789012345678901",
        role="admin"
    )

    payload = decode_access_token(token)

    assert payload["sub"] == "65a123456789012345678901"
    assert payload["role"] == "admin"
    assert payload["type"] == "access"


def test_invalid_token():

    with pytest.raises(InvalidTokenError):

        decode_access_token("invalid.token.value")


def test_expired_token():

    token = create_access_token(
        subject="65a123456789012345678901",
        role="member",
        expires_delta=timedelta(seconds=-1)
    )

    with pytest.raises(InvalidTokenError):

        decode_access_token(token)


def test_password_hashing():

    password = "TeamFlow@123"

    hashed_password = hash_password(password)

    assert hashed_password != password

    assert verify_password(
        password,
        hashed_password
    )


def test_wrong_password():

    hashed_password = hash_password("CorrectPassword@123")

    assert not verify_password(
        "WrongPassword@123",
        hashed_password
    )