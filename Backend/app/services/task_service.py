
from datetime import datetime, timezone

from bson import ObjectId
from fastapi import HTTPException, status

from app.database.connection import database
from app.models.task import build_task_document

from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskAssignmentUpdate,
    TaskProgressUpdate,
    TaskSubmission,
    TaskReview,
    TaskAdminReview,
    TaskCommentCreate,
)

from app.services.activity_service import log_activity
from app.services.notification_service import create_notification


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
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def id_query_values(value) -> list:
    """
    Match MongoDB references stored as either ObjectId or string.
    """

    if value is None:
        return []

    value_str = str(value)

    if ObjectId.is_valid(value_str):
        object_id = ObjectId(value_str)
        return [object_id, value_str]

    return [value]


def validate_object_id(value: str, field: str) -> ObjectId:
    if not ObjectId.is_valid(value):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {field}",
        )

    return ObjectId(value)


def same_id(value1, value2) -> bool:
    if value1 is None or value2 is None:
        return False

    return str(value1) == str(value2)


def get_current_role(current_user: dict) -> str:
    return current_user.get("role", "")


def get_user_name(user: dict | None) -> str | None:
    if not user:
        return None

    return (
        user.get("name")
        or user.get("full_name")
        or "Unknown User"
    )


def find_user(user_id):
    if not user_id:
        return None

    return get_users_collection().find_one({
        "_id": {
            "$in": id_query_values(user_id)
        }
    })


def find_team(team_id):
    if not team_id:
        return None

    return get_teams_collection().find_one({
        "_id": {
            "$in": id_query_values(team_id)
        }
    })


def find_project(project_id):
    if not project_id:
        return None

    return get_projects_collection().find_one({
        "_id": {
            "$in": id_query_values(project_id)
        }
    })


# =========================================
# SUBMISSION HISTORY HELPERS
# =========================================


def build_submission_history_entry(
    submission: dict,
    attempt: int,
) -> dict:
    """
    Create one submission attempt history record.
    """

    return {
        "attempt": attempt,
        "submitted_by": submission.get("submitted_by"),
        "submitted_by_role": submission.get("submitted_by_role"),
        "submission_note": submission.get("submission_note"),
        "attachment_urls": submission.get("attachment_urls", []),
        "submitted_at": submission.get("submitted_at"),
        "reviewer_id": submission.get("reviewer_id"),
        "reviewer_role": submission.get("reviewer_role"),
        "review": submission.get("review"),
    }


def get_submission_history(task: dict) -> list:
    """
    Return existing submission history.

    Supports older task documents that were created before
    submission_history was introduced.
    """

    history = list(task.get("submission_history") or [])

    current_submission = task.get("submission")

    if not current_submission:
        return history

    current_submitted_at = current_submission.get("submitted_at")

    already_exists = any(
        same_id(
            item.get("submitted_by"),
            current_submission.get("submitted_by"),
        )
        and item.get("submitted_at") == current_submitted_at
        for item in history
    )

    if not already_exists:
        next_attempt = len(history) + 1

        history.append(
            build_submission_history_entry(
                current_submission,
                next_attempt,
            )
        )

    return history


def serialize_history_review(review: dict | None) -> dict | None:
    if not review:
        return None

    review = review.copy()

    if review.get("reviewed_by") is not None:
        review["reviewed_by"] = str(review["reviewed_by"])

    return review


def serialize_submission_history(history: list) -> list:
    serialized = []

    for entry in history or []:
        entry = entry.copy()

        for field in [
            "submitted_by",
            "reviewer_id",
        ]:
            if entry.get(field) is not None:
                entry[field] = str(entry[field])

        entry["attachment_urls"] = (
            entry.get("attachment_urls") or []
        )

        entry["review"] = serialize_history_review(
            entry.get("review")
        )

        serialized.append(entry)

    return serialized


def enrich_submission_history(history: list) -> list:
    """
    Add submitter and reviewer names to history records.
    """

    enriched = []

    for entry in history or []:
        entry = entry.copy()

        submitter = find_user(entry.get("submitted_by"))
        reviewer = find_user(entry.get("reviewer_id"))

        entry["submitted_by_name"] = get_user_name(submitter)
        entry["reviewer_name"] = get_user_name(reviewer)

        review = entry.get("review")

        if review:
            review = review.copy()

            reviewed_by = find_user(
                review.get("reviewed_by")
            )

            review["reviewed_by_name"] = get_user_name(
                reviewed_by
            )

            entry["review"] = review

        enriched.append(entry)

    return enriched


# =========================================
# TASK SERIALIZATION
# =========================================


def serialize_task(task: dict) -> dict:
    task = task.copy()

    task["id"] = str(task.pop("_id"))

    for field in [
        "project_id",
        "team_id",
        "created_by",
        "reviewed_by",
    ]:
        if task.get(field) is not None:
            task[field] = str(task[field])

    task["assigned_member_ids"] = [
        str(member_id)
        for member_id in task.get("assigned_member_ids", [])
    ]

    # Current submission
    submission = task.get("submission")

    if submission:
        submission = submission.copy()

        for field in [
            "submitted_by",
            "reviewer_id",
        ]:
            if submission.get(field) is not None:
                submission[field] = str(submission[field])

        task["submission"] = submission

    # Submission history
    task["submission_history"] = serialize_submission_history(
        task.get("submission_history", [])
    )

    # Comments
    serialized_comments = []

    for comment in task.get("comments", []):
        comment = comment.copy()

        if comment.get("_id") is not None:
            comment["id"] = str(comment.pop("_id"))

        if comment.get("user_id") is not None:
            comment["user_id"] = str(comment["user_id"])

        serialized_comments.append(comment)

    task["comments"] = serialized_comments

    return task


# =========================================
# TASK DETAIL ENRICHMENT
# =========================================


def get_task_detail_data(task: dict) -> dict:
    result = serialize_task(task)

    # -------------------------------------
    # PROJECT DETAILS
    # -------------------------------------

    project = find_project(task.get("project_id"))

    result["project"] = None
    result["project_name"] = None

    if project:
        project_name = (
            project.get("name")
            or project.get("title")
            or "Unknown Project"
        )

        result["project"] = {
            "id": str(project["_id"]),
            "name": project_name,
        }

        result["project_name"] = project_name

    # -------------------------------------
    # TEAM DETAILS
    # -------------------------------------

    team = find_team(task.get("team_id"))

    result["team"] = None
    result["team_name"] = None
    result["team_leader"] = None
    result["team_manager"] = None

    if team:
        result["team_name"] = team.get("name")

        leader = find_user(
            team.get("team_leader_id")
        )

        manager = find_user(
            team.get("manager_id")
        )

        if leader:
            result["team_leader"] = {
                "id": str(leader["_id"]),
                "name": get_user_name(leader),
            }

        if manager:
            result["team_manager"] = {
                "id": str(manager["_id"]),
                "name": get_user_name(manager),
            }

        result["team"] = {
            "id": str(team["_id"]),
            "name": team.get("name"),
            "team_leader": result["team_leader"],
            "team_manager": result["team_manager"],
        }

    # -------------------------------------
    # TASK CREATOR
    # -------------------------------------

    creator = find_user(task.get("created_by"))

    result["creator"] = None
    result["created_by_name"] = None

    if creator:
        creator_name = get_user_name(creator)

        result["creator"] = {
            "id": str(creator["_id"]),
            "name": creator_name,
        }

        result["created_by_name"] = creator_name

    # -------------------------------------
    # CURRENT SUBMISSION DETAILS
    # -------------------------------------

    submission = result.get("submission")

    if submission:
        submitted_by = find_user(
            submission.get("submitted_by")
        )

        reviewer = find_user(
            submission.get("reviewer_id")
        )

        submission["submitted_by_name"] = get_user_name(
            submitted_by
        )

        submission["reviewer_name"] = get_user_name(
            reviewer
        )

        result["submission"] = submission

    # -------------------------------------
    # SUBMISSION HISTORY DETAILS
    # -------------------------------------

    result["submission_history"] = enrich_submission_history(
        result.get("submission_history", [])
    )

    return result


# =========================================
# ACTIVITY LOGGING
# =========================================


def record_task_activity(
    task: dict,
    current_user: dict,
    action: str,
    message: str,
    metadata: dict | None = None,
):
    try:
        return log_activity(
            project_id=str(task["project_id"]),
            task_id=str(task["_id"]),
            user_id=str(current_user["_id"]),
            action=action,
            message=message,
            metadata=metadata or {},
        )

    except Exception as exc:
        print(
            f"Activity logging failed for '{action}': {exc}"
        )
        return None


# =========================================
# NOTIFICATIONS
# =========================================


def record_task_notification(
    task: dict,
    recipient_id,
    current_user: dict,
    title: str,
    message: str,
    notification_type: str,
):
    try:
        return create_notification(
            recipient_id=str(recipient_id),
            title=title,
            message=message,
            notification_type=notification_type,
            actor_id=str(current_user["_id"]),
            project_id=str(task["project_id"]),
            task_id=str(task["_id"]),
        )

    except Exception as exc:
        print(
            f"Notification failed for "
            f"'{notification_type}': {exc}"
        )
        return None


def get_task_participants(task: dict) -> set[str]:
    recipients = {
        str(member_id)
        for member_id in task.get("assigned_member_ids", [])
    }

    team = find_team(task.get("team_id"))

    if team and team.get("team_leader_id"):
        recipients.add(str(team["team_leader_id"]))

    project = find_project(task.get("project_id"))

    if project and project.get("manager_id"):
        recipients.add(str(project["manager_id"]))

    return recipients


def notify_task_participants(
    task: dict,
    current_user: dict,
    title: str,
    message: str,
    notification_type: str,
    exclude_actor: bool = True,
    exclude_user_ids: set[str] | None = None,
):
    recipients = get_task_participants(task)

    if exclude_actor:
        recipients.discard(str(current_user["_id"]))

    if exclude_user_ids:
        recipients -= exclude_user_ids

    for recipient_id in recipients:
        record_task_notification(
            task=task,
            recipient_id=recipient_id,
            current_user=current_user,
            title=title,
            message=message,
            notification_type=notification_type,
        )


def notify_task_assigned_members(
    task: dict,
    member_ids: list,
    current_user: dict,
):
    for member_id in set(
        str(item) for item in member_ids
    ):
        record_task_notification(
            task=task,
            recipient_id=member_id,
            current_user=current_user,
            title="New Task Assigned",
            message=(
                f"You have been assigned a new task: "
                f"{task['title']}"
            ),
            notification_type="task_assigned",
        )


# =========================================
# PROJECT AND TEAM ACCESS
# =========================================


def get_project_and_team(
    project_id: ObjectId,
    team_id: ObjectId,
    current_user: dict,
    allow_manager: bool = False,
):
    project = find_project(project_id)

    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found",
        )

    team = get_teams_collection().find_one({
        "_id": {
            "$in": id_query_values(team_id)
        },
        "is_active": True,
    })

    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active team not found",
        )

    project_team_ids = project.get("team_ids", [])

    if not any(
        same_id(item, team_id)
        for item in project_team_ids
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This team is not assigned to the project",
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
        detail="You do not have access to this project or team",
    )


# =========================================
# MEMBER VALIDATION
# =========================================


def validate_team_members(
    team_id: ObjectId,
    member_ids: list[ObjectId],
):
    if not member_ids:
        return

    team = get_teams_collection().find_one({
        "_id": {
            "$in": id_query_values(team_id)
        },
        "is_active": True,
    })

    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active team not found",
        )

    team_member_ids = {
        str(member_id)
        for member_id in team.get("member_ids", [])
    }

    user_ids = []

    for member_id in member_ids:
        user_ids.extend(id_query_values(member_id))

    users = list(
        get_users_collection().find({
            "_id": {"$in": user_ids},
            "role": "member",
            "is_active": True,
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
                detail=(
                    f"Invalid or inactive member: {member_key}"
                ),
            )

        if member_key not in team_member_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Member {member_key} does not belong "
                    "to this team"
                ),
            )


# =========================================
# TASK ACCESS
# =========================================


def get_task_or_404(task_id: str):
    task_object_id = validate_object_id(
        task_id,
        "task ID",
    )

    task = get_tasks_collection().find_one({
        "_id": task_object_id,
        "is_deleted": False,
    })

    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task not found",
        )

    return task


def validate_task_view_access(
    task: dict,
    current_user: dict,
):
    role = get_current_role(current_user)
    user_id = current_user["_id"]
    user_id_values = id_query_values(user_id)

    if role == "admin":
        return

    if role == "team_manager":
        project = get_projects_collection().find_one({
            "_id": {
                "$in": id_query_values(task.get("project_id"))
            },
            "manager_id": {
                "$in": user_id_values
            },
        })

        if project:
            return

    elif role == "team_leader":
        team = get_teams_collection().find_one({
            "_id": {
                "$in": id_query_values(task.get("team_id"))
            },
            "team_leader_id": {
                "$in": user_id_values
            },
            "is_active": True,
        })

        if team:
            return

    elif role == "member":
        assigned_member_ids = task.get(
            "assigned_member_ids",
            [],
        )

        if any(
            same_id(member_id, user_id)
            for member_id in assigned_member_ids
        ):
            return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have permission to access this task",
    )


def validate_task_management_access(
    task: dict,
    current_user: dict,
):
    role = get_current_role(current_user)
    user_id = current_user["_id"]
    user_id_values = id_query_values(user_id)

    if role == "admin":
        return

    if role == "team_manager":
        project = get_projects_collection().find_one({
            "_id": {
                "$in": id_query_values(task.get("project_id"))
            },
            "manager_id": {
                "$in": user_id_values
            },
        })

        team = get_teams_collection().find_one({
            "_id": {
                "$in": id_query_values(task.get("team_id"))
            },
            "manager_id": {
                "$in": user_id_values
            },
            "is_active": True,
        })

        if project and team:
            return

    if role == "team_leader":
        team = get_teams_collection().find_one({
            "_id": {
                "$in": id_query_values(task.get("team_id"))
            },
            "team_leader_id": {
                "$in": user_id_values
            },
            "is_active": True,
        })

        if team:
            return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have permission to manage this task",
    )


# =========================================
# TASK REVIEWER
# =========================================


def get_task_reviewer(
    task: dict,
    submitter_role: str,
):
    """
    Member submission      -> Team Leader
    Team Leader submission -> Project Manager
    """

    team = find_team(task.get("team_id"))
    project = find_project(task.get("project_id"))

    if not team or not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Task team or project not found",
        )

    if submitter_role == "member":
        reviewer_id = team.get("team_leader_id")

        if not reviewer_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    "This team does not have an assigned "
                    "Team Leader"
                ),
            )

        return reviewer_id, "team_leader"

    if submitter_role == "team_leader":
        reviewer_id = project.get("manager_id")

        if not reviewer_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    "This project does not have an assigned "
                    "Team Manager"
                ),
            )

        return reviewer_id, "team_manager"

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail=(
            "Only Members and Team Leaders can submit "
            "tasks for review"
        ),
    )


def validate_task_reviewer(
    task: dict,
    current_user: dict,
):
    submission = task.get("submission") or {}

    reviewer_id = submission.get("reviewer_id")
    reviewer_role = submission.get("reviewer_role")

    if not reviewer_id or not reviewer_role:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Task submission has no assigned reviewer",
        )

    if not same_id(reviewer_id, current_user["_id"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not the assigned reviewer for this task",
        )

    if get_current_role(current_user) != reviewer_role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "Your role is not authorized to review "
                "this submission"
            ),
        )


def validate_task_not_closed(task: dict):
    if task.get("status") in ["completed", "cancelled"]:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Completed or cancelled tasks cannot be modified",
        )


# =========================================
# CREATE TASK
# =========================================


def create_task(
    payload: TaskCreate,
    current_user: dict,
) -> dict:

    role = get_current_role(current_user)

    if role not in [
        "admin",
        "team_manager",
        "team_leader",
    ]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to create tasks",
        )

    project_id = validate_object_id(
        payload.project_id,
        "project ID",
    )

    team_id = validate_object_id(
        payload.team_id,
        "team ID",
    )

    project, team = get_project_and_team(
        project_id,
        team_id,
        current_user,
        allow_manager=True,
    )

    if project.get("status") in ["completed", "cancelled"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Cannot create tasks for a completed "
                "or cancelled project"
            ),
        )

    due_date = normalize_datetime(payload.due_date)

    if due_date <= now_utc():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Task deadline must be in the future",
        )

    member_ids = [
        validate_object_id(member_id, "member ID")
        for member_id in payload.assigned_member_ids
    ]

    validate_team_members(team_id, member_ids)

    task_document = build_task_document(
        project_id=project_id,
        team_id=team_id,
        title=payload.title,
        description=payload.description,
        assigned_member_ids=member_ids,
        created_by=current_user["_id"],
        priority=payload.priority,
        due_date=due_date,
    )

    task_document.setdefault("comments", [])
    task_document.setdefault("submission_history", [])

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
            "priority": payload.priority,
            "assigned_member_ids": [
                str(member_id)
                for member_id in member_ids
            ],
        },
    )

    if member_ids:
        notify_task_assigned_members(
            task=task_document,
            member_ids=member_ids,
            current_user=current_user,
        )

    notify_task_participants(
        task=task_document,
        current_user=current_user,
        title="New Task Created",
        message=f"A new task was created: {payload.title}",
        notification_type="task_created",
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
    task_status: str | None = None,
) -> dict:

    role = get_current_role(current_user)
    user_id_values = id_query_values(
        current_user["_id"]
    )

    conditions = [
        {"is_deleted": False}
    ]

    # ADMIN
    if role == "admin":
        pass

    # TEAM MANAGER
    elif role == "team_manager":
        projects = list(
            get_projects_collection().find(
                {
                    "manager_id": {
                        "$in": user_id_values
                    }
                },
                {"_id": 1},
            )
        )

        project_ids = []

        for project in projects:
            project_ids.extend(
                id_query_values(project["_id"])
            )

        conditions.append({
            "project_id": {
                "$in": project_ids
            }
        })

    # TEAM LEADER
    elif role == "team_leader":
        teams = list(
            get_teams_collection().find(
                {
                    "team_leader_id": {
                        "$in": user_id_values
                    },
                    "is_active": True,
                },
                {"_id": 1},
            )
        )

        team_ids = []

        for team in teams:
            team_ids.extend(
                id_query_values(team["_id"])
            )

        conditions.append({
            "team_id": {
                "$in": team_ids
            }
        })

    # MEMBER
    elif role == "member":
        conditions.append({
            "assigned_member_ids": {
                "$in": user_id_values
            }
        })

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )

    # PROJECT FILTER
    if project_id:
        project_object_id = validate_object_id(
            project_id,
            "project ID",
        )

        conditions.append({
            "project_id": {
                "$in": id_query_values(project_object_id)
            }
        })

    # TEAM FILTER
    if team_id:
        team_object_id = validate_object_id(
            team_id,
            "team ID",
        )

        conditions.append({
            "team_id": {
                "$in": id_query_values(team_object_id)
            }
        })

    # STATUS FILTER
    if task_status:
        conditions.append({
            "status": task_status
        })

    query = {
        "$and": conditions
    }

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
        "limit": limit,
    }


# =========================================
# GET TASK BY ID
# =========================================


def get_task_by_id(
    task_id: str,
    current_user: dict,
) -> dict:

    task = get_task_or_404(task_id)

    validate_task_view_access(
        task,
        current_user,
    )

    return get_task_detail_data(task)


# =========================================
# UPDATE TASK DETAILS
# =========================================


def update_task(
    task_id: str,
    payload: TaskUpdate,
    current_user: dict,
) -> dict:

    task = get_task_or_404(task_id)

    validate_task_management_access(
        task,
        current_user,
    )

    validate_task_not_closed(task)

    update_data = payload.model_dump(
        exclude_unset=True
    )

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide at least one field to update",
        )

    if "title" in update_data:
        if not update_data["title"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Task title cannot be empty",
            )

    if "description" in update_data:
        update_data["description"] = (
            update_data["description"] or None
        )

    if "due_date" in update_data:
        if update_data["due_date"] is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Task deadline cannot be empty",
            )

        due_date = normalize_datetime(
            update_data["due_date"]
        )

        if due_date <= now_utc():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Task deadline must be in the future",
            )

        update_data["due_date"] = due_date

    updated_fields = list(update_data.keys())
    update_data["updated_at"] = now_utc()

    get_tasks_collection().update_one(
        {"_id": task["_id"]},
        {"$set": update_data},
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
        },
    )

    notify_task_participants(
        task=updated_task,
        current_user=current_user,
        title="Task Updated",
        message=(
            f"Task details were updated: "
            f"{updated_task['title']}"
        ),
        notification_type="task_updated",
    )

    return serialize_task(updated_task)


# =========================================
# ASSIGN MEMBERS
# =========================================


def assign_task_members(
    task_id: str,
    payload: TaskAssignmentUpdate,
    current_user: dict,
) -> dict:

    task = get_task_or_404(task_id)

    validate_task_management_access(
        task,
        current_user,
    )

    validate_task_not_closed(task)

    member_ids = [
        validate_object_id(member_id, "member ID")
        for member_id in payload.assigned_member_ids
    ]

    validate_team_members(
        task["team_id"],
        member_ids,
    )

    old_member_ids = {
        str(member_id)
        for member_id in task.get(
            "assigned_member_ids",
            [],
        )
    }

    get_tasks_collection().update_one(
        {"_id": task["_id"]},
        {
            "$set": {
                "assigned_member_ids": member_ids,
                "updated_at": now_utc(),
            }
        },
    )

    updated_task = get_tasks_collection().find_one({
        "_id": task["_id"]
    })

    new_member_ids = {
        str(member_id)
        for member_id in updated_task.get(
            "assigned_member_ids",
            [],
        )
    }

    newly_assigned = new_member_ids - old_member_ids

    if newly_assigned:
        notify_task_assigned_members(
            task=updated_task,
            member_ids=list(newly_assigned),
            current_user=current_user,
        )

    record_task_activity(
        task=updated_task,
        current_user=current_user,
        action="task_assigned",
        message="Updated task member assignments",
        metadata={
            "previous_member_ids": list(old_member_ids),
            "assigned_member_ids": list(new_member_ids),
        },
    )

    return serialize_task(updated_task)


# =========================================
# UPDATE TASK PROGRESS
# =========================================


def update_task_progress(
    task_id: str,
    payload: TaskProgressUpdate,
    current_user: dict,
) -> dict:

    task = get_task_or_404(task_id)

    role = get_current_role(current_user)

    if role == "member":
        validate_task_view_access(
            task,
            current_user,
        )

    elif role in [
        "admin",
        "team_manager",
        "team_leader",
    ]:
        validate_task_management_access(
            task,
            current_user,
        )

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You cannot update task progress",
        )

    validate_task_not_closed(task)

    if task.get("status") == "review":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This task is awaiting review",
        )

    if payload.progress >= 100:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "Submit the task for review instead of "
                "setting progress to 100"
            ),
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
                "updated_at": now_utc(),
            }
        },
    )

    updated_task = get_tasks_collection().find_one({
        "_id": task["_id"]
    })

    record_task_activity(
        task=updated_task,
        current_user=current_user,
        action="task_progress_updated",
        message=(
            f"Updated task progress to "
            f"{payload.progress}%"
        ),
        metadata={
            "previous_progress": task.get("progress", 0),
            "new_progress": payload.progress,
            "previous_status": task.get("status"),
            "new_status": new_status,
        },
    )

    notify_task_participants(
        task=updated_task,
        current_user=current_user,
        title="Task Progress Updated",
        message=(
            f"{task['title']} progress is now "
            f"{payload.progress}%"
        ),
        notification_type="task_progress_updated",
    )

    return serialize_task(updated_task)


# =========================================
# SUBMIT TASK
# =========================================


def submit_task(
    task_id: str,
    payload: TaskSubmission,
    current_user: dict,
) -> dict:

    task = get_task_or_404(task_id)

    role = get_current_role(current_user)

    if role == "member":
        validate_task_view_access(
            task,
            current_user,
        )

    elif role == "team_leader":
        validate_task_management_access(
            task,
            current_user,
        )

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "Only assigned Members and Team Leaders "
                "can submit tasks"
            ),
        )

    validate_task_not_closed(task)

    if task.get("status") == "review":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Task is already awaiting review",
        )

    reviewer_id, reviewer_role = get_task_reviewer(
        task,
        role,
    )

    submission = {
        "submitted_by": current_user["_id"],
        "submitted_by_role": role,
        "submission_note": payload.submission_note,
        "attachment_urls": payload.attachment_urls or [],
        "submitted_at": now_utc(),
        "reviewer_id": reviewer_id,
        "reviewer_role": reviewer_role,
        "review": None,
    }

    # Preserve previous attempts.
    history = get_submission_history(task)

    next_attempt = len(history) + 1

    history.append(
        build_submission_history_entry(
            submission,
            next_attempt,
        )
    )

    result = get_tasks_collection().update_one(
        {
            "_id": task["_id"],
            "status": {
                "$ne": "review"
            },
        },
        {
            "$set": {
                "submission": submission,
                "submission_history": history,
                "progress": 100,
                "status": "review",
                "reviewed_by": None,
                "review_note": None,
                "reviewed_at": None,
                "updated_at": now_utc(),
            }
        },
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Task submission could not be completed. "
                "The task may already be awaiting review."
            ),
        )

    updated_task = get_tasks_collection().find_one({
        "_id": task["_id"]
    })

    record_task_activity(
        task=updated_task,
        current_user=current_user,
        action="task_submitted",
        message=(
            f"Submitted task for review: "
            f"{task['title']}"
        ),
        metadata={
            "attempt": next_attempt,
            "submission_note": payload.submission_note,
            "reviewer_id": str(reviewer_id),
            "reviewer_role": reviewer_role,
            "attachment_count": len(
                payload.attachment_urls or []
            ),
        },
    )

    record_task_notification(
        task=updated_task,
        recipient_id=reviewer_id,
        current_user=current_user,
        title="Task Awaiting Review",
        message=(
            f"{task['title']} was submitted by "
            f"{get_user_name(current_user)}"
        ),
        notification_type="task_submitted",
    )

    notify_task_participants(
        task=updated_task,
        current_user=current_user,
        title="Task Submitted",
        message=(
            f"Task submitted for review: "
            f"{task['title']}"
        ),
        notification_type="task_submitted",
        exclude_user_ids={
            str(reviewer_id)
        },
    )

    return serialize_task(updated_task)


# =========================================
# REVIEW TASK SUBMISSION
# =========================================


def review_task(
    task_id: str,
    payload: TaskReview,
    current_user: dict,
) -> dict:

    task = get_task_or_404(task_id)

    if task.get("status") != "review":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only submitted tasks can be reviewed",
        )

    validate_task_reviewer(
        task,
        current_user,
    )

    if (
        payload.decision == "changes_requested"
        and not payload.review_note
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "A review note is required when "
                "requesting changes"
            ),
        )

    is_approved = payload.decision == "approved"

    new_status = (
        "completed"
        if is_approved
        else "changes_requested"
    )

    reviewed_at = now_utc()

    review_record = {
        "decision": payload.decision,
        "review_note": payload.review_note,
        "reviewed_by": current_user["_id"],
        "reviewed_at": reviewed_at,
        "is_admin_override": False,
    }

    history = get_submission_history(task)

    if not history:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Submission history could not be found",
        )

    # Update the current attempt's review.
    history[-1]["review"] = review_record

    result = get_tasks_collection().update_one(
        {
            "_id": task["_id"],
            "status": "review",
            "submission.reviewer_id": {
                "$in": id_query_values(current_user["_id"])
            },
            "submission.reviewer_role": get_current_role(
                current_user
            ),
        },
        {
            "$set": {
                "submission_history": history,
                "status": new_status,
                "reviewed_by": current_user["_id"],
                "review_note": payload.review_note,
                "reviewed_at": reviewed_at,
                "updated_at": reviewed_at,
            }
        },
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Task review could not be completed",
        )

    updated_task = get_tasks_collection().find_one({
        "_id": task["_id"]
    })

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
            "review_note": payload.review_note,
            "submitted_by": str(
                (task.get("submission") or {}).get(
                    "submitted_by",
                    "",
                )
            ),
        },
    )

    notify_task_participants(
        task=updated_task,
        current_user=current_user,
        title=(
            "Task Approved"
            if is_approved
            else "Changes Requested"
        ),
        message=(
            f"Task approved: {task['title']}"
            if is_approved
            else (
                f"Changes requested for: "
                f"{task['title']}"
            )
        ),
        notification_type=(
            "task_approved"
            if is_approved
            else "task_changes_requested"
        ),
    )

    return serialize_task(updated_task)


# =========================================
# ADMIN TASK REVIEW OVERRIDE
# =========================================


def admin_review_task(
    task_id: str,
    payload: TaskAdminReview,
    current_user: dict,
) -> dict:
    """
    Admin can override a submission decision.

    This is separate from normal assigned-reviewer
    authorization.

    Admin can:
        - Approve a task awaiting review.
        - Request changes on a task awaiting review.
        - Override a previous Team Leader/Manager decision.

    Every Admin action is recorded in submission history.
    """

    if get_current_role(current_user) != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Admin can override task reviews",
        )

    task = get_task_or_404(task_id)

    if not task.get("submission"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This task has no submission to review",
        )

    allowed_statuses = [
        "review",
        "completed",
        "changes_requested",
    ]

    if task.get("status") not in allowed_statuses:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Admin can only override submitted "
                "tasks that are awaiting review or "
                "have already been reviewed"
            ),
        )

    is_approved = payload.decision == "approved"

    new_status = (
        "completed"
        if is_approved
        else "changes_requested"
    )

    reviewed_at = now_utc()

    admin_review_record = {
        "decision": payload.decision,
        "review_note": payload.admin_note,
        "reviewed_by": current_user["_id"],
        "reviewed_at": reviewed_at,
        "is_admin_override": True,
    }

    history = get_submission_history(task)

    if not history:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Submission history could not be found",
        )

    # Keep the original assigned reviewer information.
    # Admin is recorded as the person who overrode the decision.
    history[-1]["review"] = admin_review_record

    result = get_tasks_collection().update_one(
        {
            "_id": task["_id"],
            "status": task.get("status"),
            "submission.submitted_at": (
                task["submission"].get("submitted_at")
            ),
        },
        {
            "$set": {
                "submission_history": history,
                "status": new_status,
                "reviewed_by": current_user["_id"],
                "review_note": payload.admin_note,
                "reviewed_at": reviewed_at,
                "updated_at": reviewed_at,
                "admin_review_override": {
                    "decision": payload.decision,
                    "admin_id": current_user["_id"],
                    "admin_note": payload.admin_note,
                    "overridden_at": reviewed_at,
                },
            }
        },
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Admin review override could not be completed. "
                "The task may have changed. Refresh and try again."
            ),
        )

    updated_task = get_tasks_collection().find_one({
        "_id": task["_id"]
    })

    record_task_activity(
        task=updated_task,
        current_user=current_user,
        action="admin_task_review_override",
        message=(
            f"Admin {'approved' if is_approved else 'requested changes for'} "
            f"task: {task['title']}"
        ),
        metadata={
            "decision": payload.decision,
            "admin_note": payload.admin_note,
            "previous_status": task.get("status"),
            "new_status": new_status,
            "original_reviewer_id": str(
                (task.get("submission") or {}).get(
                    "reviewer_id",
                    "",
                )
            ),
            "submitted_by": str(
                (task.get("submission") or {}).get(
                    "submitted_by",
                    "",
                )
            ),
            "is_admin_override": True,
        },
    )

    notify_task_participants(
        task=updated_task,
        current_user=current_user,
        title=(
            "Task Approved by Admin"
            if is_approved
            else "Admin Requested Changes"
        ),
        message=(
            f"Admin approved task: {task['title']}"
            if is_approved
            else (
                f"Admin requested changes for: "
                f"{task['title']}"
            )
        ),
        notification_type=(
            "task_approved"
            if is_approved
            else "task_changes_requested"
        ),
    )

    return get_task_detail_data(updated_task)


# =========================================
# TASK COMMENTS / DISCUSSION
# =========================================


def serialize_task_comment(
    comment: dict,
    task: dict,
) -> dict:
    return {
        "id": str(comment.get("_id")),
        "task_id": str(task["_id"]),
        "project_id": str(task["project_id"]),
        "author_id": str(comment["user_id"]),
        "author_name": comment.get(
            "user_name",
            "Team Member",
        ),
        "author_role": comment.get(
            "user_role",
            "member",
        ),
        "message": comment["message"],
        "created_at": comment["created_at"],
    }


def create_task_comment(
    task_id: str,
    payload: TaskCommentCreate,
    current_user: dict,
) -> dict:

    task = get_task_or_404(task_id)

    validate_task_view_access(
        task,
        current_user,
    )

    comment = {
        "_id": ObjectId(),
        "user_id": current_user["_id"],
        "user_name": (
            current_user.get("name")
            or current_user.get("full_name")
            or "Team Member"
        ),
        "user_role": get_current_role(current_user),
        "message": payload.message,
        "created_at": now_utc(),
    }

    get_tasks_collection().update_one(
        {"_id": task["_id"]},
        {
            "$push": {
                "comments": comment
            },
            "$set": {
                "updated_at": now_utc()
            },
        },
    )

    record_task_activity(
        task=task,
        current_user=current_user,
        action="task_comment_added",
        message=(
            f"Added a comment to task: "
            f"{task['title']}"
        ),
        metadata={
            "comment_id": str(comment["_id"])
        },
    )

    notify_task_participants(
        task=task,
        current_user=current_user,
        title="New Task Comment",
        message=(
            f"New discussion on task: "
            f"{task['title']}"
        ),
        notification_type="task_comment",
    )

    return serialize_task_comment(
        comment,
        task,
    )


def list_task_comments(
    task_id: str,
    current_user: dict,
) -> list[dict]:

    task = get_task_or_404(task_id)

    validate_task_view_access(
        task,
        current_user,
    )

    return [
        serialize_task_comment(comment, task)
        for comment in task.get("comments", [])
    ]


# =========================================
# SOFT DELETE TASK
# =========================================


def delete_task(
    task_id: str,
    current_user: dict,
) -> dict:

    task = get_task_or_404(task_id)

    validate_task_management_access(
        task,
        current_user,
    )

    if task.get("status") == "review":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete a task awaiting review",
        )

    get_tasks_collection().update_one(
        {"_id": task["_id"]},
        {
            "$set": {
                "is_deleted": True,
                "updated_at": now_utc(),
            }
        },
    )

    record_task_activity(
        task=task,
        current_user=current_user,
        action="task_deleted",
        message=f"Deleted task: {task['title']}",
    )

    return {
        "message": "Task deleted successfully",
        "task_id": str(task["_id"]),
    }
