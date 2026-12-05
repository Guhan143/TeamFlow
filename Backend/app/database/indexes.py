
from app.database.connection import database


def create_database_indexes():

    if database.db is None:
        raise RuntimeError("Database is not connected")

    database.db["users"].create_index(
        "email",
        unique=True
    )

    print("Database indexes created successfully!")
