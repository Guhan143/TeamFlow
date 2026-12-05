
from app.core.config import settings


def test_test_database_connection(test_db):

    assert test_db.name == settings.TEST_DATABASE_NAME

    assert test_db.name != settings.DATABASE_NAME
