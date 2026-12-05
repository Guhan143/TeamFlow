from datetime import datetime, timezone
from typing import Any

from bson import ObjectId

from fastapi import HTTPException, status

from app.database.connection import database


# -----------------------------------------
# Database Collections
# -----------------------------------------

def get_collection(name: str):

    if database.db is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connection is unavailable"
        )

    return database.db[name]


def get_comments_collection():
    return get_collection("comments")


# -----------------------------------------
# ID Helpers
# MongoDB stores ObjectId; API payloads use strings.
# -----------------------------------------

def same_id(value1: Any, value2: Any) -> bool:

    if value1 is None or value2 is None:
        return False

    return str(value1) == str(value2)


# -----------------------------------------
# Validate Project Access
# -----------------------------------------

def get_accessible_project(
    project_id: str,
    current_user: dict
) -> dict:

    if not ObjectId.is_valid(project_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid project ID"
        )

    projects = get_collection("projects")
    teams = get_collection("teams")

    project = projects.find_one({
        "_id": ObjectId(project_id)
    })

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    role = current_user.get("role")
    user_id = current_user["_id"]

    # Admin: unrestricted project access.
    if role == "admin":
        return project

    # Team Manager: assigned projects only.
    if role == "team_manager":

        if not same_id(project.get("manager_id"), user_id):
            raise HTTPException(
                status_code=403,
                detail="You cannot access this project"
            )

        return project

    # Team Leader and Member: team-based project access.
    if role in ["team_leader", "member"]:

        project_team_ids = project.get("team_ids", [])

        if not project_team_ids:
            raise HTTPException(
                status_code=403,
                detail="You are not assigned to this project"
            )

        if role == "team_leader":

            accessible_team = teams.find_one({
                "_id": {"$in": project_team_ids},
                "team_leader_id": user_id,
                "is_active": True
            })

        else:

            accessible_team = teams.find_one({
                "_id": {"$in": project_team_ids},
                "member_ids": user_id,
                "is_active": True
            })

        if not accessible_team:
            raise HTTPException(
                status_code=403,
                detail="You are not assigned to this project"
            )

        return project

    raise HTTPException(
        status_code=403,
        detail="You do not have permission to access this project"
    )


# -----------------------------------------
# Validate Task Comment Access
# -----------------------------------------

def get_accessible_task(
    task_id: str,
    project_id: str,
    current_user: dict
) -> dict:

    if not ObjectId.is_valid(task_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid task ID"
        )

    tasks = get_collection("tasks")

    task = tasks.find_one({
        "_id": ObjectId(task_id),
        "is_deleted": False
    })

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found"
        )

    # Ensure task belongs to the requested project.
    if not same_id(task.get("project_id"), project_id):
        raise HTTPException(
            status_code=400,
            detail="Task does not belong to this project"
        )

    # Validate project access.
    get_accessible_project(
        project_id,
        current_user
    )

    role = current_user.get("role")
    user_id = current_user["_id"]

    teams = get_collection("teams")

    # Admin: all tasks in accessible projects.
    if role == "admin":
        return task

    # Team Manager: project access already verified above.
    if role == "team_manager":
        return task

    # Team Leader: tasks belonging to their team.
    if role == "team_leader":

        team = teams.find_one({
            "_id": task.get("team_id"),
            "team_leader_id": user_id,
            "is_active": True
        })

        if team:
            return task

    # Member: only tasks assigned to them.
    if role == "member":

        if any(
            same_id(member_id, user_id)
            for member_id in task.get("assigned_member_ids", [])
        ):
            return task

    raise HTTPException(
        status_code=403,
        detail="You do not have permission to access this task"
    )


# -----------------------------------------
# Create Comment
# -----------------------------------------

def create_comment(data, current_user):

    collection = get_comments_collection()

    project = get_accessible_project(
        data.project_id,
        current_user
    )

    task_id = None

    if data.task_id:

        get_accessible_task(
            task_id=data.task_id,
            project_id=data.project_id,
            current_user=current_user
        )

        task_id = ObjectId(data.task_id)

    content = data.content.strip()

    if not content:
        raise HTTPException(
            status_code=422,
            detail="Comment content cannot be empty"
        )

    now = datetime.now(timezone.utc)

    comment = {
        "project_id": project["_id"],
        "task_id": task_id,
        "user_id": current_user["_id"],
        "content": content,
        "created_at": now,
        "updated_at": None,
        "is_deleted": False
    }

    result = collection.insert_one(comment)

    return {
        "message": "Comment created successfully",
        "comment_id": str(result.inserted_id)
    }


# -----------------------------------------
# Get Project Comments
# -----------------------------------------

def get_project_comments(
    project_id: str,
    current_user: dict
):

    # Project authorization.
    get_accessible_project(
        project_id,
        current_user
    )

    collection = get_comments_collection()

    comments = list(
        collection.find({
            "project_id": ObjectId(project_id),
            "is_deleted": False
        }).sort("created_at", 1)
    )

    # Cache task access results so each task is checked once.
    task_access_cache: dict[str, bool] = {}

    response = []

    for comment in comments:

        # Project-level comments are available
        # to everyone with project access.
        # Task comments require task access.
        if comment.get("task_id"):

            task_key = str(comment["task_id"])

            if task_key not in task_access_cache:

                try:
                    get_accessible_task(
                        task_id=task_key,
                        project_id=project_id,
                        current_user=current_user
                    )
                    task_access_cache[task_key] = True

                except HTTPException as exc:

                    # Hide comments for inaccessible tasks.
                    if exc.status_code in (403, 404):
                        task_access_cache[task_key] = False
                    else:
                        raise

            if not task_access_cache[task_key]:
                continue

        response.append({
            "id": str(comment["_id"]),
            "project_id": str(comment["project_id"]),
            "task_id": (
                str(comment["task_id"])
                if comment.get("task_id")
                else None
            ),
            "user_id": str(comment["user_id"]),
            "content": comment["content"],
            "created_at": comment["created_at"],
            "updated_at": comment.get("updated_at")
        })

    return response


# -----------------------------------------
# Update Comment
# -----------------------------------------

def update_comment(
    comment_id: str,
    content: str,
    current_user: dict
):
    collection = get_comments_collection()

    if not ObjectId.is_valid(comment_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid comment ID"
        )

    comment = collection.find_one({
        "_id": ObjectId(comment_id),
        "is_deleted": False
    })

    if not comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Comment not found"
        )

    # Validate project access.
    get_accessible_project(
        str(comment["project_id"]),
        current_user
    )

    # Validate task access for task-specific comments.
    if comment.get("task_id"):
        get_accessible_task(
            task_id=str(comment["task_id"]),
            project_id=str(comment["project_id"]),
            current_user=current_user
        )

    # Only the comment owner can edit.
    if not same_id(
        comment.get("user_id"),
        current_user["_id"]
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only edit your own comments"
        )

    content = content.strip()

    if not content:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Comment content cannot be empty"
        )

    if len(content) > 2000:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Comment cannot exceed 2000 characters"
        )

    collection.update_one(
        {
            "_id": ObjectId(comment_id),
            "is_deleted": False
        },
        {
            "$set": {
                "content": content,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    return {
        "message": "Comment updated successfully"
    }


# -----------------------------------------
# Delete Comment (Soft Delete)
# -----------------------------------------

def delete_comment(
    comment_id: str,
    current_user: dict
):
    collection = get_comments_collection()

    if not ObjectId.is_valid(comment_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid comment ID"
        )

    comment = collection.find_one({
        "_id": ObjectId(comment_id),
        "is_deleted": False
    })

    if not comment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Comment not found"
        )

    # Validate project access.
    get_accessible_project(
        str(comment["project_id"]),
        current_user
    )

    # Validate task access for task-specific comments.
    if comment.get("task_id"):
        get_accessible_task(
            task_id=str(comment["task_id"]),
            project_id=str(comment["project_id"]),
            current_user=current_user
        )

    # Only the comment owner can delete.
    if not same_id(
        comment.get("user_id"),
        current_user["_id"]
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own comments"
        )

    collection.update_one(
        {
            "_id": ObjectId(comment_id),
            "is_deleted": False
        },
        {
            "$set": {
                "is_deleted": True,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    return {
        "message": "Comment deleted successfully"
    }

# -----------------------------------------
# Delete Comment (Soft Delete)
# -----------------------------------------

def delete_comment(
    comment_id: str,
    current_user: dict
):

    collection = get_comments_collection()

    if not ObjectId.is_valid(comment_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid comment ID"
        )

    comment = collection.find_one({
        "_id": ObjectId(comment_id),
        "is_deleted": False
    })

    if not comment:
        raise HTTPException(
            status_code=404,
            detail="Comment not found"
        )

    get_accessible_project(
        str(comment["project_id"]),
        current_user
    )

    if not same_id(comment.get("user_id"), current_user["_id"]):
        raise HTTPException(
            status_code=403,
            detail="You can only delete your own comments"
        )

    collection.update_one(
        {"_id": ObjectId(comment_id)},
        {
            "$set": {
                "is_deleted": True,
                "updated_at": datetime.now(timezone.utc)
            }
        }
    )

    return {
        "message": "Comment deleted successfully"
    }