
import pytest

from bson import ObjectId
from fastapi.testclient import TestClient
from pymongo import MongoClient

from app.main import app
from app.core.dependencies import get_current_user
from app.core.config import settings
from app.database.connection import database


@pytest.fixture
def client():
    app.dependency_overrides.clear()

    # Avoid running the application's MongoDB lifespan.
    test_client = TestClient(app)

    yield test_client

    test_client.close()
    app.dependency_overrides.clear()


@pytest.fixture
def override_user():

    def _override(role: str):

        user = {
            "_id": ObjectId("65a123456789012345678901"),
            "name": "TeamFlow Test User",
            "email": f"{role}@teamflow.test",
            "role": role,
            "is_active": True
        }

        app.dependency_overrides[get_current_user] = lambda: user

        return user

    return _override


@pytest.fixture
def test_db():

    # Safety check: never delete the development database.
    if settings.TEST_DATABASE_NAME == settings.DATABASE_NAME:
        raise RuntimeError(
            "Test database must be different from development database."
        )

    mongo_client = MongoClient(
        settings.MONGODB_URL,
        serverSelectionTimeoutMS=5000
    )

    original_db = database.db

    try:
        # Verify MongoDB connection.
        mongo_client.admin.command("ping")

        # Reset the dedicated test database.
        mongo_client.drop_database(settings.TEST_DATABASE_NAME)

        test_database = mongo_client[settings.TEST_DATABASE_NAME]

        # Redirect application database operations.
        database.db = test_database

        yield test_database

    finally:
        # Restore the original database.
        database.db = original_db

        # Clean up only the test database.
        mongo_client.drop_database(settings.TEST_DATABASE_NAME)
        mongo_client.close()
