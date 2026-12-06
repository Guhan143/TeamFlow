
from bson import ObjectId

from app.database.connection import database


# =========================================
# NORMALIZE NAME
# =========================================

def normalize_name(name: str) -> str:
    return name.strip().casefold()


# =========================================
# CREATE INDEX SAFELY
# =========================================

def create_index_if_missing(
    collection,
    keys,
    unique: bool = False,
    name: str | None = None
):
    """
    Create an index only when an equivalent index
    does not already exist.
    """

    existing_indexes = collection.index_information()

    expected_keys = (
        [(keys, 1)]
        if isinstance(keys, str)
        else list(keys)
    )

    for index_name, index_info in existing_indexes.items():

        existing_keys = index_info.get("key", [])

        if (
            existing_keys == expected_keys
            and index_info.get("unique", False) == unique
        ):
            return index_name

    options = {
        "unique": unique
    }

    if name:
        options["name"] = name

    return collection.create_index(
        keys,
        **options
    )


# =========================================
# MIGRATE NAME KEYS
# =========================================

def migrate_name_keys(
    collection,
    collection_label: str
):
    """
    Populate normalized name_key fields
    and detect duplicate names before indexing.

    Used for globally unique collections,
    such as Departments.
    """

    seen_names = {}

    documents = collection.find(
        {},
        {
            "name": 1,
            "name_key": 1
        }
    )

    for document in documents:

        name = document.get("name")

        if not isinstance(name, str):
            raise RuntimeError(
                f"{collection_label} {document['_id']} "
                "has an invalid name"
            )

        name = name.strip()
        name_key = normalize_name(name)

        if not name_key:
            raise RuntimeError(
                f"{collection_label} {document['_id']} "
                "has an empty name"
            )

        if name_key in seen_names:
            raise RuntimeError(
                f"Duplicate {collection_label.lower()} names found: "
                f"{seen_names[name_key]} and {name}. "
                "Resolve duplicates before creating the unique index."
            )

        seen_names[name_key] = name

        if document.get("name_key") != name_key:
            collection.update_one(
                {"_id": document["_id"]},
                {
                    "$set": {
                        "name_key": name_key
                    }
                }
            )


# =========================================
# MIGRATE DESIGNATION DATA
# =========================================

def migrate_designation_data(
    designations,
    departments
):
    """
    Migrate existing designations to department-based
    uniqueness.

    Requirements:
    - Every designation must have a valid department_id.
    - Department must exist.
    - department_id is stored as BSON ObjectId.
    - name_key is normalized.
    - Duplicate names are checked within each department.
    """

    print("Migrating designation records...")

    seen_designations = {}

    designation_documents = list(
        designations.find(
            {},
            {
                "name": 1,
                "name_key": 1,
                "department_id": 1
            }
        )
    )

    for designation in designation_documents:

        designation_id = designation["_id"]

        name = designation.get("name")

        if not isinstance(name, str):
            raise RuntimeError(
                f"Designation {designation_id} has an invalid name."
            )

        name = name.strip()

        if not name:
            raise RuntimeError(
                f"Designation {designation_id} has an empty name."
            )

        department_id = designation.get("department_id")

        if department_id is None:
            raise RuntimeError(
                f"Designation '{name}' ({designation_id}) "
                "has no department_id. Assign it to a department "
                "before starting the backend."
            )

        if isinstance(department_id, str):

            if not ObjectId.is_valid(department_id):
                raise RuntimeError(
                    f"Designation '{name}' ({designation_id}) "
                    "has an invalid department_id."
                )

            department_id = ObjectId(department_id)

        elif not isinstance(department_id, ObjectId):
            raise RuntimeError(
                f"Designation '{name}' ({designation_id}) "
                "has an unsupported department_id format."
            )

        department = departments.find_one(
            {"_id": department_id},
            {"name": 1}
        )

        if not department:
            raise RuntimeError(
                f"Designation '{name}' ({designation_id}) "
                f"references a department that does not exist: "
                f"{department_id}"
            )

        name_key = normalize_name(name)

        uniqueness_key = (
            str(department_id),
            name_key
        )

        if uniqueness_key in seen_designations:

            previous_name = seen_designations[uniqueness_key]

            raise RuntimeError(
                f"Duplicate designation found in department "
                f"'{department.get('name')}': "
                f"'{previous_name}' and '{name}'. "
                "Resolve duplicates before starting the backend."
            )

        seen_designations[uniqueness_key] = name

        update_fields = {}

        if designation.get("name_key") != name_key:
            update_fields["name_key"] = name_key

        if designation.get("department_id") != department_id:
            update_fields["department_id"] = department_id

        if update_fields:
            designations.update_one(
                {"_id": designation_id},
                {
                    "$set": update_fields
                }
            )

    print(
        f"Designation migration completed: "
        f"{len(designation_documents)} records checked."
    )


# =========================================
# REMOVE OLD GLOBAL DESIGNATION INDEX
# =========================================

def remove_old_designation_unique_index(
    designations
):
    """
    Remove old unique single-field name_key indexes.

    This happens only after designation migration
    and department-level duplicate validation.
    """

    existing_indexes = designations.index_information()

    for index_name, index_info in existing_indexes.items():

        index_keys = index_info.get("key", [])

        is_old_global_name_index = (
            index_keys == [("name_key", 1)]
            and index_info.get("unique", False) is True
        )

        if is_old_global_name_index:

            print(
                f"Removing old global designation index: "
                f"{index_name}"
            )

            designations.drop_index(index_name)


# =========================================
# CREATE DATABASE INDEXES
# =========================================

def create_database_indexes():

    if database.db is None:
        raise RuntimeError(
            "Database is not connected"
        )

    print("Creating database indexes...")

    # =====================================
    # USERS
    # =====================================

    users = database.db["users"]

    create_index_if_missing(
        users,
        "email",
        unique=True,
        name="unique_user_email"
    )

    print("Users indexes ready.")

    # =====================================
    # DEPARTMENTS
    # =====================================

    departments = database.db["departments"]

    migrate_name_keys(
        departments,
        "Department"
    )

    create_index_if_missing(
        departments,
        "name_key",
        unique=True,
        name="unique_department_name_key"
    )

    create_index_if_missing(
        departments,
        "is_active",
        name="departments_is_active"
    )

    create_index_if_missing(
        departments,
        "created_at",
        name="departments_created_at"
    )

    print("Departments indexes ready.")

    # =====================================
    # DESIGNATIONS
    # =====================================

    designations = database.db["designations"]

    migrate_designation_data(
        designations,
        departments
    )

    remove_old_designation_unique_index(
        designations
    )

    create_index_if_missing(
        designations,
        [
            ("department_id", 1),
            ("name_key", 1)
        ],
        unique=True,
        name="unique_department_designation"
    )

    create_index_if_missing(
        designations,
        "department_id",
        name="designation_department_id"
    )

    create_index_if_missing(
        designations,
        "is_active",
        name="designations_is_active"
    )

    print("Designations indexes ready.")

    # =====================================
    # TEAMS
    # =====================================

    teams = database.db["teams"]

    # Department filtering
    create_index_if_missing(
        teams,
        "department_id",
        name="teams_department_id"
    )

    # Manager filtering
    create_index_if_missing(
        teams,
        "manager_id",
        name="teams_manager_id"
    )

    # Team Leader filtering
    create_index_if_missing(
        teams,
        "team_leader_id",
        name="teams_team_leader_id"
    )

    # Member filtering
    create_index_if_missing(
        teams,
        "member_ids",
        name="teams_member_ids"
    )

    # Active / inactive filtering
    create_index_if_missing(
        teams,
        "is_active",
        name="teams_is_active"
    )

    # Department + active team filtering
    create_index_if_missing(
        teams,
        [
            ("department_id", 1),
            ("is_active", 1)
        ],
        name="teams_department_active"
    )

    # Department + Manager filtering
    create_index_if_missing(
        teams,
        [
            ("department_id", 1),
            ("manager_id", 1)
        ],
        name="teams_department_manager"
    )

    # Department + Team Leader filtering
    create_index_if_missing(
        teams,
        [
            ("department_id", 1),
            ("team_leader_id", 1)
        ],
        name="teams_department_leader"
    )

    print("Teams indexes ready.")

    # =====================================
    # SKILLS
    # =====================================

    skills = database.db["skills"]

    create_index_if_missing(
        skills,
        "is_active",
        name="skills_is_active"
    )

    print("Skills indexes ready.")

    print("Database indexes created successfully!")
