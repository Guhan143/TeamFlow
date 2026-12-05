from pymongo import MongoClient

from app.core.config import settings


class Database:

    client: MongoClient | None = None

    db = None


database = Database()


def connect_to_mongodb():

    print("Connecting to MongoDB...")

    try:

        database.client = MongoClient(
            settings.MONGODB_URL,
            serverSelectionTimeoutMS=5000
        )

        # Verify actual database connectivity
        database.client.admin.command("ping")

        database.db = database.client[
            settings.DATABASE_NAME
        ]

        print("MongoDB connected successfully!")

        print(
            f"Database: {settings.DATABASE_NAME}"
        )

    except Exception as error:

        print("MongoDB connection failed!")

        raise RuntimeError(
            f"Database connection error: {error}"
        ) from error


def close_mongodb_connection():

    if database.client is not None:

        database.client.close()

        database.client = None

        database.db = None

        print("MongoDB connection closed.")
