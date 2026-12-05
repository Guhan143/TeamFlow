import re
from datetime import datetime, timezone
from getpass import getpass

from pymongo.errors import DuplicateKeyError

from app.database.connection import (
    database,
    connect_to_mongodb,
    close_mongodb_connection,
)

from app.core.security import hash_password


def validate_email(email: str) -> bool:
    """Validate email format."""

    pattern = r"^[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}$"

    return bool(re.match(pattern, email))


def get_admin_details():
    """Collect and validate Admin information."""

    print("\n========== TEAMFLOW ADMIN CREATION ==========\n")

    name = input("Enter Admin Name: ").strip()

    if len(name) < 2:
        raise ValueError("Name must contain at least 2 characters.")

    email = input("Enter Admin Email: ").strip().lower()

    if not validate_email(email):
        raise ValueError("Please enter a valid email.")

    phone = input("Enter Phone Number (optional): ").strip()

    password = getpass("Enter Admin Password: ")

    if len(password) < 8:
        raise ValueError("Password must contain at least 8 characters.")

    confirm_password = getpass("Confirm Admin Password: ")

    if password != confirm_password:
        raise ValueError("Passwords do not match.")

    return {
        "name": name,
        "email": email,
        "phone": phone or None,
        "password": password,
    }


def create_admin():

    try:

        # 1. Connect to MongoDB
        connect_to_mongodb()

        db = database.db

        if db is None:
            raise RuntimeError("MongoDB database is not initialized.")

        users_collection = db["users"]

        # 2. Ensure email is unique at the database level
        users_collection.create_index("email", unique=True)

        # 3. Check existing Admin
        existing_admin = users_collection.find_one({"role": "admin"})

        if existing_admin:
            print("\nAn Admin account already exists.")
            return

        # 4. Get Admin details
        admin = get_admin_details()

        # 5. Check duplicate email
        existing_user = users_collection.find_one({"email": admin["email"]})

        if existing_user:
            raise ValueError("This email is already registered.")

        # 6. Hash password
        hashed_password = hash_password(admin["password"])

        # 7. Current timestamp
        current_time = datetime.now(timezone.utc)

        # 8. Prepare Admin document
        admin_data = {
            "name": admin["name"],
            "email": admin["email"],
            "hashed_password": hashed_password,
            "phone": admin["phone"],
            "role": "admin",
            "is_active": True,
            "created_by": None,
            "avatar_url": None,
            "last_login": None,
            "created_at": current_time,
            "updated_at": current_time,
        }

        # 9. Insert Admin
        result = users_collection.insert_one(admin_data)

        # 10. Success message
        print("\n======================================")
        print("     ADMIN CREATED SUCCESSFULLY!")
        print("======================================")

        print(f"Admin ID : {result.inserted_id}")
        print(f"Name     : {admin['name']}")
        print(f"Email    : {admin['email']}")
        print("Role     : admin")
        print("Status   : Active")

        print("======================================")

    except DuplicateKeyError:

        print("\nError: Email already exists.")

    except ValueError as error:

        print(f"\nValidation Error: {error}")

    except Exception as error:

        print(f"\nAdmin Creation Failed: {error}")

    finally:

        close_mongodb_connection()


if __name__ == "__main__":
    create_admin()