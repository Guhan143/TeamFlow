from datetime import datetime, timezone
from typing import Any


from bson import ObjectId
from fastapi import HTTPException, status


from app.services.activity_service import log_activity
from app.services.notification_service import create_notification


from app.database.connection import database
from app.models.task import build_task_document
from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskAssignmentUpdate,
    TaskProgressUpdate,
    TaskSubmission,
    TaskReview
)


# =========================================
# DATABASE HELPERS
# =========================================

def get_db():
    return database.db if hasattr(database, "db") else database


def get_collection(name: str):
    return get_db()[name]


def get_tasks_collection():
    return get_collection("tasks")


def get_projects_collection():
    return get_collection("projects")


def get_teams_collection():
    return get_collection("teams")


def get_users_collection():
    return get_collection("users")


# =========================================
# COMMON HELPERS
# =========================================

def now_utc():
    return datetime.now(timezone.utc)


def normalize_datetime(value: datetime) -> datetime:
    """Convert a datetime to timezone-aware UTC."""
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def validate_object_id(value: str, field: str) -> ObjectId:
    if not ObjectId.is_valid(value):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {field}"
        )

    return ObjectId(value)


def same_id(value1, value2) -> bool:
    if value1 is None or value2 is None:
        return False

    return str(value1) == str(value2)


def serialize_task(task: dict) -> dict:
    task = task.copy()

    task["id"] = str(task.pop("_id"))

    for field in [
        "project_id",
        "team_id",
        "created_by",
        "reviewed_by"
    ]:
        if task.get(field) is not None:
            task[field] = str(task[field])

    task["assigned_member_ids"] = [
        str(member_id)
        for member_id in task.get("assigned_member_ids", [])
    ]

    # Serialize nested submission data.
    submission = task.get("submission")

    if submission:
        submission = submission.copy()

        if submission.get("submitted_by") is not None:
            submission["submitted_by"] = str(
                submission["submitted_by"]
            )

        task["submission"] = submission

    return task


def get_current_role(current_user: dict) -> str:
    return current_user.get("role", "")


# =========================================
# ACTIVITY LOGGING
# =========================================

def record_task_activity(
    task: dict,
    current_user: dict,
    action: str,
    message: str,
    metadata: dict | None = None
):
    """
    Record a task activity event.

    Logging must never break the main task operation,
    so any logging error is swallowed here.
    """

    try:
        return log_activity(
            project_id=str(task["project_id"]),
            task_id=str(task["_id"]),
            user_id=str(current_user["_id"]),
            action=action,
            message=message,
            metadata=metadata or {}
        )

    except Exception as exc:
        print(f"Activity logging failed for '{action}': {exc}")
        return None


# =========================================
# NOTIFICATION LOGGING
# =========================================

def record_task_notification(
    task: dict,
    recipient_id,
    current_user: dict,
    title: str,
    message: str,
    notification_type: str
):
    """
    Create a task notification.

    Notification failures must never break
    the main task operation.
    """

    try:
        return create_notification(
            recipient_id=str(recipient_id),
            title=title,
            message=message,
            notification_type=notification_type,
            actor_id=str(current_user["_id"]),
            project_id=str(task["project_id"]),
            task_id=str(task["_id"])
        )

    except Exception as exc:
        print(
            f"Notification logging failed "
            f"for '{notification_type}': {exc}"
        )
        return None


def notify_task_assigned_members(
    task: dict,
    member_ids: list,
    current_user: dict
):
    """
    Notify newly assigned members individually.
    """

    for member_id in set(str(item) for item in member_ids):

        record_task_notification(
            task=task,
            recipient_id=member_id,
            current_user=current_user,
            title="New Task Assigned",
            message=(
                f"You have been assigned a new task: "
                f"{task['title']}"
            ),
            notification_type="task_assigned"
        )


# =========================================
# PROJECT AND TEAM ACCESS
# =========================================

def get_project_and_team(
    project_id: ObjectId,
    team_id: ObjectId,
    current_user: dict,
    allow_manager: bool = False
):
    project = get_projects_collection().find_one({
        "_id": project_id
    })

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )

    team = get_teams_collection().find_one({
        "_id": team_id,
        "is_active": True
    })

    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active team not found"
        )

    project_team_ids = project.get("team_ids", [])

    if not any(
        same_id(item, team_id)
        for item in project_team_ids
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This team is not assigned to the project"
        )

    role = get_current_role(current_user)
    user_id = current_user["_id"]

    if role == "admin":
        return project, team

    if role == "team_manager" and allow_manager:
        if (
            same_id(project.get("manager_id"), user_id)
            and same_id(team.get("manager_id"), user_id)
        ):
            return project, team

    if role == "team_leader":
        if same_id(team.get("team_leader_id"), user_id):
            return project, team

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have access to this project or team"
    )


# =========================================
# MEMBER VALIDATION
# No allocation dependency
# =========================================

def validate_team_members(
    team_id: ObjectId,
    member_ids: list[ObjectId]
):
    """
    Validate that every selected user:
    1. Exists.
    2. Has the member role.
    3. Is active.
    4. Belongs to the selected team.

    An active resource allocation is NOT required.
    """

    if not member_ids:
        return

    team = get_teams_collection().find_one({
        "_id": team_id,
        "is_active": True
    })

    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active team not found"
        )

    team_member_ids = {
        str(member_id)
        for member_id in team.get("member_ids", [])
    }

    users = list(
        get_users_collection().find({
            "_id": {"$in": member_ids},
            "role": "member",
            "is_active": True
        })
    )

    users_by_id = {
        str(user["_id"]): user
        for user in users
    }

    for member_id in member_ids:
        member_key = str(member_id)

        if member_key not in users_by_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid or inactive member: {member_key}"
            )

        if member_key not in team_member_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Member {member_key} does not belong to this team"
            )


# =========================================
# TASK ACCESS
# =========================================

def get_task_or_404(task_id: str):
    task_object_id = validate_object_id(
        task_id,
        "task ID"
    )

    task = get_tasks_collection().find_one({
        "_id": task_object_id,
        "is_deleted": False
    })

    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found"
        )

    return task


def validate_task_view_access(
    task: dict,
    current_user: dict
):
    role = get_current_role(current_user)
    user_id = current_user["_id"]

    if role == "admin":
        return

    if role == "team_manager":
        project = get_projects_collection().find_one({
            "_id": task["project_id"],
            "manager_id": user_id
        })

        if project:
            return

    elif role == "team_leader":
        team = get_teams_collection().find_one({
            "_id": task["team_id"],
            "team_leader_id": user_id,
            "is_active": True
        })

        if team:
            return

    elif role == "member":
        assigned = any(
            same_id(member_id, user_id)
            for member_id in task.get("assigned_member_ids", [])
        )

        if assigned:
            return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have permission to access this task"
    )


def validate_task_management_access(
    task: dict,
    current_user: dict
):
    role = get_current_role(current_user)

    if role == "admin":
        return

    if role == "team_leader":
        team = get_teams_collection().find_one({
            "_id": task["team_id"],
            "team_leader_id": current_user["_id"],
            "is_active": True
        })

        if team:
            return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Only the responsible Team Leader or Admin can manage this task"
    )


# =========================================
# CREATE TASK
# =========================================

def create_task(
    payload: TaskCreate,
    current_user: dict
) -> dict:

    role = get_current_role(current_user)

    if role not in ["admin", "team_leader"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admin or Team Leader can create tasks"
        )

    project_id = validate_object_id(
        payload.project_id,
        "project ID"
    )

    team_id = validate_object_id(
        payload.team_id,
        "team ID"
    )

    project, team = get_project_and_team(
        project_id,
        team_id,
        current_user
    )

    if project.get("status") in ["completed", "cancelled"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot create tasks for a completed or cancelled project"
        )

    due_date = normalize_datetime(payload.due_date)

    if due_date <= now_utc():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Task deadline must be in the future"
        )

    member_ids = [
        validate_object_id(member_id, "member ID")
        for member_id in payload.assigned_member_ids
    ]

    validate_team_members(
        team_id,
        member_ids
    )

    task_document = build_task_document(
        project_id=project_id,
        team_id=team_id,
        title=payload.title,
        description=payload.description,
        assigned_member_ids=member_ids,
        created_by=current_user["_id"],
        priority=payload.priority,
        due_date=due_date
    )

    result = get_tasks_collection().insert_one(
        task_document
    )

    task_document["_id"] = result.inserted_id

    record_task_activity(
        task=task_document,
        current_user=current_user,
        action="task_created",
        message=f"Created task: {payload.title}",
        metadata={
            "task_title": payload.title,
            "priority": getattr(
                payload.priority,
                "value",
                payload.priority
            ),
            "assigned_member_ids": [
                str(member_id)
                for member_id in member_ids
            ]
        }
    )

    # Notify initially assigned members.
    if member_ids:
        notify_task_assigned_members(
            task=task_document,
            member_ids=member_ids,
            current_user=current_user
        )

    return serialize_task(task_document)


# =========================================
# LIST TASKS
# =========================================

def list_tasks(
    current_user: dict,
    skip: int = 0,
    limit: int = 20,
    project_id: str | None = None,
    team_id: str | None = None,
    task_status: str | None = None
) -> dict:

    role = get_current_role(current_user)
    user_id = current_user["_id"]

    conditions = [
        {"is_deleted": False}
    ]

    if role == "admin":
        pass

    elif role == "team_manager":
        projects = list(
            get_projects_collection().find(
                {"manager_id": user_id},
                {"_id": 1}
            )
        )

        project_ids = [
            project["_id"]
            for project in projects
        ]

        conditions.append({
            "project_id": {"$in": project_ids}
        })

    elif role == "team_leader":
        teams = list(
            get_teams_collection().find(
                {
                    "team_leader_id": user_id,
                    "is_active": True
                },
                {"_id": 1}
            )
        )

        team_ids = [
            team["_id"]
            for team in teams
        ]

        conditions.append({
            "team_id": {"$in": team_ids}
        })

    elif role == "member":
        conditions.append({
            "assigned_member_ids": user_id
        })

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )

    # Additional filters are combined with access rules.
    # They cannot override the user's permitted scope.

    if project_id:
        conditions.append({
            "project_id": validate_object_id(
                project_id,
                "project ID"
            )
        })

    if team_id:
        conditions.append({
            "team_id": validate_object_id(
                team_id,
                "team ID"
            )
        })

    if task_status:
        conditions.append({
            "status": task_status
        })

    query = {"$and": conditions}

    collection = get_tasks_collection()

    total = collection.count_documents(query)

    tasks = list(
        collection.find(query)
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )

    return {
        "items": [
            serialize_task(task)
            for task in tasks
        ],
        "total": total,
        "skip": skip,
        "limit": limit
    }


# =========================================
# GET TASK BY ID
# =========================================

def get_task_by_id(
    task_id: str,
    current_user: dict
) -> dict:

    task = get_task_or_404(task_id)

    validate_task_view_access(
        task,
        current_user
    )

    return serialize_task(task)


# =========================================
# UPDATE TASK DETAILS
# =========================================

def update_task(
    task_id: str,
    payload: TaskUpdate,
    current_user: dict
) -> dict:

    task = get_task_or_404(task_id)

    validate_task_management_access(
        task,
        current_user
    )

    if task["status"] in ["completed", "cancelled"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Completed or cancelled tasks cannot be edited"
        )

    update_data = payload.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least one field to update"
        )

    if "title" in update_data:
        if not update_data["title"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Task title cannot be empty"
            )

    if "due_date" in update_data:
        if update_data["due_date"] is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Task deadline cannot be empty"
            )

        due_date = normalize_datetime(
            update_data["due_date"]
        )

        if due_date <= now_utc():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Task deadline must be in the future"
            )

        update_data["due_date"] = due_date

    # Capture the user-facing fields before adding updated_at.
    updated_fields = list(update_data.keys())

    update_data["updated_at"] = now_utc()

    get_tasks_collection().update_one(
        {"_id": task["_id"]},
        {"$set": update_data}
    )

    updated_task = get_tasks_collection().find_one({
        "_id": task["_id"]
    })

    record_task_activity(
        task=updated_task,
        current_user=current_user,
        action="task_updated",
        message=f"Updated task: {updated_task['title']}",
        metadata={
            "updated_fields": updated_fields
        }
    )

    return serialize_task(updated_task)


# =========================================
# ASSIGN MEMBERS
# =========================================

def assign_task_members(
    task_id: str,
    payload: TaskAssignmentUpdate,
    current_user: dict
) -> dict:

    task = get_task_or_404(task_id)

    validate_task_management_access(
        task,
        current_user
    )

    if task["status"] in ["completed", "cancelled"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot assign members to a completed or cancelled task"
        )

    member_ids = [
        validate_object_id(member_id, "member ID")
        for member_id in payload.assigned_member_ids
    ]

    # Only team membership and active user status are checked.
    # Active resource allocation is NOT required.

    validate_team_members(
        task["team_id"],
        member_ids
    )

    old_member_ids = [
        str(member_id)
        for member_id in task.get("assigned_member_ids", [])
    ]

    get_tasks_collection().update_one(
        {"_id": task["_id"]},
        {
            "$set": {
                "assigned_member_ids": member_ids,
                "updated_at": now_utc()
            }
        }
    )

    updated_task = get_tasks_collection().find_one({
        "_id": task["_id"]
    })

    new_member_ids = [
        str(member_id)
        for member_id in updated_task.get("assigned_member_ids", [])
    ]

    # Identify members who are newly assigned.
    newly_assigned_member_ids = (
        set(new_member_ids) - set(old_member_ids)
    )

    # Notify only newly assigned members.
    if newly_assigned_member_ids:
        notify_task_assigned_members(
            task=updated_task,
            member_ids=list(newly_assigned_member_ids),
            current_user=current_user
        )

    record_task_activity(
        task=updated_task,
        current_user=current_user,
        action="task_assigned",
        message="Updated task member assignments",
        metadata={
            "previous_member_ids": old_member_ids,
            "assigned_member_ids": new_member_ids
        }
    )

    return serialize_task(updated_task)


# =========================================
# UPDATE TASK PROGRESS
# =========================================

def update_task_progress(
    task_id: str,
    payload: TaskProgressUpdate,
    current_user: dict
) -> dict:

    task = get_task_or_404(task_id)

    if get_current_role(current_user) != "member":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only assigned members can update task progress"
        )

    validate_task_view_access(
        task,
        current_user
    )

    if task["status"] in ["completed", "cancelled", "review"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This task cannot be updated at its current status"
        )

    if payload.progress >= 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Submit the task for review instead of setting progress to 100"
        )

    new_status = (
        "in_progress"
        if payload.progress > 0
        else "todo"
    )

    get_tasks_collection().update_one(
        {"_id": task["_id"]},
        {
            "$set": {
                "progress": payload.progress,
                "status": new_status,
                "updated_at": now_utc()
            }
        }
    )

    updated_task = get_tasks_collection().find_one({
        "_id": task["_id"]
    })

    record_task_activity(
        task=updated_task,
        current_user=current_user,
        action="task_progress_updated",
        message=f"Updated task progress to {payload.progress}%",
        metadata={
            "previous_progress": task.get("progress", 0),
            "new_progress": payload.progress,
            "previous_status": task.get("status"),
            "new_status": new_status
        }
    )

    return serialize_task(updated_task)


# =========================================
# SUBMIT TASK
# =========================================

def submit_task(
    task_id: str,
    payload: TaskSubmission,
    current_user: dict
) -> dict:

    task = get_task_or_404(task_id)

    if get_current_role(current_user) != "member":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only assigned members can submit tasks"
        )

    validate_task_view_access(
        task,
        current_user
    )

    if task["status"] in ["completed", "cancelled", "review"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Task cannot be submitted at its current status"
        )

    submission = {
        "submitted_by": current_user["_id"],
        "submission_note": payload.submission_note,
        "attachment_urls": payload.attachment_urls,
        "submitted_at": now_utc()
    }

    get_tasks_collection().update_one(
        {"_id": task["_id"]},
        {
            "$set": {
                "submission": submission,
                "progress": 100,
                "status": "review",
                "updated_at": now_utc()
            }
        }
    )

    updated_task = get_tasks_collection().find_one({
        "_id": task["_id"]
    })

    record_task_activity(
        task=updated_task,
        current_user=current_user,
        action="task_submitted",
        message=f"Submitted task for review: {task['title']}",
        metadata={
            "submission_note": payload.submission_note,
            "attachment_count": len(payload.attachment_urls or [])
        }
    )

    return serialize_task(updated_task)


# =========================================
# REVIEW TASK SUBMISSION
# =========================================

def review_task(
    task_id: str,
    payload: TaskReview,
    current_user: dict
) -> dict:

    task = get_task_or_404(task_id)

    validate_task_management_access(
        task,
        current_user
    )

    if task["status"] != "review":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only submitted tasks can be reviewed"
        )

    if (
        payload.decision == "changes_requested"
        and not payload.review_note
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A review note is required when requesting changes"
        )

    new_status = (
        "completed"
        if payload.decision == "approved"
        else "changes_requested"
    )

    update_data = {
        "status": new_status,
        "reviewed_by": current_user["_id"],
        "review_note": payload.review_note,
        "reviewed_at": now_utc(),
        "updated_at": now_utc()
    }

    get_tasks_collection().update_one(
        {"_id": task["_id"]},
        {"$set": update_data}
    )

    updated_task = get_tasks_collection().find_one({
        "_id": task["_id"]
    })

    is_approved = payload.decision == "approved"

    record_task_activity(
        task=updated_task,
        current_user=current_user,
        action=(
            "task_approved"
            if is_approved
            else "task_changes_requested"
        ),
        message=(
            f"Approved task: {task['title']}"
            if is_approved
            else f"Requested changes for task: {task['title']}"
        ),
        metadata={
            "decision": payload.decision,
            "review_note": payload.review_note
        }
    )

    return serialize_task(updated_task)


# =========================================
# SOFT DELETE TASK
# =========================================

def delete_task(
    task_id: str,
    current_user: dict
) -> dict:

    task = get_task_or_404(task_id)

    validate_task_management_access(
        task,
        current_user
    )

    if task["status"] == "review":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete a task awaiting review"
        )

    get_tasks_collection().update_one(
        {"_id": task["_id"]},
        {
            "$set": {
                "is_deleted": True,
                "updated_at": now_utc()
            }
        }
    )

    record_task_activity(
        task=task,
        current_user=current_user,
        action="task_deleted",
        message=f"Deleted task: {task['title']}"
    )

    return {
        "message": "Task deleted successfully",
        "task_id": str(task["_id"])
    }