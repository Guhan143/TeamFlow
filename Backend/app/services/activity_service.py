from datetime import datetime, timezone

from bson import ObjectId
from fastapi import HTTPException, status

from app.database.connection import database


def get_db():
    return database.db if hasattr(database, "db") else database


def get_collection(name):
    return get_db()[name]


def same_id(value1, value2):
    if value1 is None or value2 is None:
        return False

    return str(value1) == str(value2)


def validate_object_id(value, field_name):
    if not ObjectId.is_valid(str(value)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {field_name}"
        )

    return ObjectId(str(value))


def serialize_activity(activity):
    return {
        "id": str(activity["_id"]),
        "project_id": str(activity["project_id"]),
        "task_id": (
            str(activity["task_id"])
            if activity.get("task_id")
            else None
        ),
        "user_id": str(activity["user_id"]),
        "action": activity["action"],
        "message": activity["message"],
        "metadata": activity.get("metadata", {}),
        "created_at": activity["created_at"]
    }


# --------------------------------------------------
# CREATE ACTIVITY
# --------------------------------------------------

def log_activity(
    project_id,
    user_id,
    action,
    message,
    task_id=None,
    metadata=None
):
    project_oid = validate_object_id(project_id, "project ID")
    user_oid = validate_object_id(user_id, "user ID")

    task_oid = (
        validate_object_id(task_id, "task ID")
        if task_id
        else None
    )

    activity = {
        "_id": ObjectId(),
        "project_id": project_oid,
        "task_id": task_oid,
        "user_id": user_oid,
        "action": action,
        "message": message,
        "metadata": metadata or {},
        "created_at": datetime.now(timezone.utc)
    }

    get_collection("activities").insert_one(activity)

    return serialize_activity(activity)


# --------------------------------------------------
# PROJECT ACCESS
# --------------------------------------------------

def get_accessible_project(project_id, current_user):
    project_oid = validate_object_id(project_id, "project ID")

    project = get_collection("projects").find_one({
        "_id": project_oid
    })

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )

    user_id = current_user["_id"]
    role = current_user["role"]

    if role == "admin":
        return project

    if role == "team_manager":
        if same_id(project.get("manager_id"), user_id):
            return project

    team_ids = project.get("team_ids", [])

    teams = list(get_collection("teams").find({
        "_id": {"$in": [
            ObjectId(str(team_id))
            for team_id in team_ids
            if ObjectId.is_valid(str(team_id))
        ]},
        "is_active": True
    }))

    if role == "team_leader":
        for team in teams:
            if same_id(team.get("team_leader_id"), user_id):
                return project

    if role == "member":
        for team in teams:
            member_ids = team.get("member_ids", [])

            if any(
                same_id(member_id, user_id)
                for member_id in member_ids
            ):
                return project

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have access to this project"
    )


# --------------------------------------------------
# TASK ACCESS
# --------------------------------------------------

def can_view_task(task, current_user):
    role = current_user["role"]
    user_id = current_user["_id"]

    if role == "admin":
        return True

    if role == "team_manager":
        project = get_collection("projects").find_one({
            "_id": task["project_id"]
        })

        return bool(
            project
            and same_id(project.get("manager_id"), user_id)
        )

    if role == "team_leader":
        team = get_collection("teams").find_one({
            "_id": task["team_id"],
            "is_active": True
        })

        return bool(
            team
            and same_id(team.get("team_leader_id"), user_id)
        )

    if role == "member":
        assigned_members = task.get("assigned_member_ids", [])

        return any(
            same_id(member_id, user_id)
            for member_id in assigned_members
        )

    return False


# --------------------------------------------------
# GET PROJECT ACTIVITIES
# --------------------------------------------------

def get_project_activities(
    project_id,
    current_user,
    limit=50
):
    project = get_accessible_project(project_id, current_user)

    activities = list(
        get_collection("activities")
        .find({"project_id": project["_id"]})
        .sort("created_at", -1)
        .limit(limit)
    )

    result = []

    for activity in activities:
        task_id = activity.get("task_id")

        # Project-level activities are visible to
        # everyone who has access to the project.
        if task_id is None:
            result.append(serialize_activity(activity))
            continue

        # Deleted tasks are included so that the
        # "task_deleted" event stays visible to users
        # who were allowed to see the task.
        task = get_collection("tasks").find_one({
            "_id": task_id
        })

        if not task:
            continue

        if can_view_task(task, current_user):
            result.append(serialize_activity(activity))

    return result


# --------------------------------------------------
# GET TASK ACTIVITIES
# --------------------------------------------------

def get_task_activities(task_id, current_user):
    task_oid = validate_object_id(task_id, "task ID")

    task = get_collection("tasks").find_one({
        "_id": task_oid,
        "is_deleted": False
    })

    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )

    get_accessible_project(
        task["project_id"],
        current_user
    )

    if not can_view_task(task, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this task"
        )

    activities = list(
        get_collection("activities")
        .find({
            "task_id": task_oid,
            "project_id": task["project_id"]
        })
        .sort("created_at", -1)
    )

    return [
        serialize_activity(activity)
        for activity in activities
    ]