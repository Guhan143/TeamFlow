
from app.database.connection import (
    connect_to_mongodb,
    close_mongodb_connection,
    database
)

from app.core.security import verify_password


def main():
    connect_to_mongodb()

    try:
        users = database.db["users"]

        email = input("Enter admin email: ").strip().lower()
        password = input("Enter admin password: ")

        user = users.find_one({"email": email})

        if not user:
            print("Admin account not found.")
            return

        print("Account found:", user["email"])
        print("Role:", user["role"])
        print("Active:", user["is_active"])

        password_matches = verify_password(
            password,
            user["hashed_password"]
        )

        print("Password matches:", password_matches)

    finally:
        close_mongodb_connection()


if __name__ == "__main__":
    main()
