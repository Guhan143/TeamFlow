from datetime import datetime, timezone

from bson import ObjectId
from fastapi import HTTPException, status

from app.database.connection import database
from app.models.notification import build_notification_document


# =========================================
# DATABASE HELPERS
# =========================================

def get_db():
    return database.db if hasattr(database, "db") else database


def get_notifications_collection():
    return get_db()["notifications"]


def get_teams_collection():
    return get_db()["teams"]


def get_users_collection():
    return get_db()["users"]


# =========================================
# COMMON HELPERS
# =========================================

def now_utc():
    return datetime.now(timezone.utc)


def validate_object_id(value: str, field: str) -> ObjectId:
    if not ObjectId.is_valid(value):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid {field}"
        )

    return ObjectId(value)


def get_user_display_name(user: dict | None) -> str:
    if not user:
        return "Unknown User"

    name = (
        user.get("name")
        or user.get("full_name")
    )

    if name:
        return name

    first_name = user.get("first_name") or ""
    last_name = user.get("last_name") or ""
    full_name = f"{first_name} {last_name}".strip()

    return full_name or user.get("email") or "Unknown User"


def serialize_notification(notification: dict) -> dict:
    notification = notification.copy()

    notification["id"] = str(notification.pop("_id"))

    actor_id = notification.get("actor_id")
    recipient_id = notification.get("recipient_id")

    users_collection = get_users_collection()

    # Get sender details
    actor = (
        users_collection.find_one({"_id": actor_id})
        if actor_id else None
    )

    # Get recipient details
    recipient = (
        users_collection.find_one({"_id": recipient_id})
        if recipient_id else None
    )

    notification["actor_name"] = get_user_display_name(actor)
    notification["recipient_name"] = get_user_display_name(recipient)

    notification["actor_role"] = (
        actor.get("role") if actor else None
    )
    notification["recipient_role"] = (
        recipient.get("role") if recipient else None
    )

    for field in [
        "recipient_id",
        "actor_id",
        "project_id",
        "task_id"
    ]:
        if notification.get(field) is not None:
            notification[field] = str(notification[field])

    return notification


def validate_notification_content(title: str, message: str):
    if (
        not title
        or not message
        or not title.strip()
        or not message.strip()
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Title and message are required"
        )


def unique_object_ids(values: list[ObjectId]) -> list[ObjectId]:
    return list(dict.fromkeys(values))


# =========================================
# CREATE NOTIFICATION
# =========================================

def create_notification(
    recipient_id: str,
    title: str,
    message: str,
    notification_type: str,
    actor_id: str | None = None,
    project_id: str | None = None,
    task_id: str | None = None
) -> dict:

    recipient_object_id = validate_object_id(
        recipient_id,
        "recipient ID"
    )

    actor_object_id = (
        validate_object_id(actor_id, "actor ID")
        if actor_id else None
    )

    project_object_id = (
        validate_object_id(project_id, "project ID")
        if project_id else None
    )

    task_object_id = (
        validate_object_id(task_id, "task ID")
        if task_id else None
    )

    validate_notification_content(title, message)

    notification_document = build_notification_document(
        recipient_id=recipient_object_id,
        title=title.strip(),
        message=message.strip(),
        notification_type=notification_type,
        actor_id=actor_object_id,
        project_id=project_object_id,
        task_id=task_object_id
    )

    result = get_notifications_collection().insert_one(
        notification_document
    )

    notification_document["_id"] = result.inserted_id

    return serialize_notification(notification_document)


# =========================================
# GET USER NOTIFICATIONS
# =========================================

def get_user_notifications(
    current_user: dict,
    skip: int = 0,
    limit: int = 20,
    unread_only: bool = False
) -> dict:

    user_id = current_user["_id"]

    query = {
        "recipient_id": user_id
    }

    if unread_only:
        query["is_read"] = False

    collection = get_notifications_collection()

    filtered_total = collection.count_documents(query)

    unread_count = collection.count_documents({
        "recipient_id": user_id,
        "is_read": False
    })

    notifications = list(
        collection.find(query)
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )

    return {
        "items": [
            serialize_notification(item)
            for item in notifications
        ],
        "total": filtered_total,
        "unread_count": unread_count,
        "skip": skip,
        "limit": limit
    }


# =========================================
# GET UNREAD COUNT
# =========================================

def get_unread_notification_count(
    current_user: dict
) -> dict:

    unread_count = get_notifications_collection().count_documents({
        "recipient_id": current_user["_id"],
        "is_read": False
    })

    return {
        "unread_count": unread_count
    }


# =========================================
# MARK ONE NOTIFICATION AS READ
# =========================================

def mark_notification_as_read(
    notification_id: str,
    current_user: dict
) -> dict:

    notification_object_id = validate_object_id(
        notification_id,
        "notification ID"
    )

    collection = get_notifications_collection()

    notification = collection.find_one({
        "_id": notification_object_id,
        "recipient_id": current_user["_id"]
    })

    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found"
        )

    if not notification.get("is_read", False):
        collection.update_one(
            {"_id": notification_object_id},
            {
                "$set": {
                    "is_read": True,
                    "read_at": now_utc()
                }
            }
        )

    updated_notification = collection.find_one({
        "_id": notification_object_id
    })

    return serialize_notification(updated_notification)


# =========================================
# MARK ALL NOTIFICATIONS AS READ
# =========================================

def mark_all_notifications_as_read(
    current_user: dict
) -> dict:

    result = get_notifications_collection().update_many(
        {
            "recipient_id": current_user["_id"],
            "is_read": False
        },
        {
            "$set": {
                "is_read": True,
                "read_at": now_utc()
            }
        }
    )

    return {
        "message": "All notifications marked as read",
        "modified_count": result.modified_count
    }


# =========================================
# DELETE RECEIVED NOTIFICATION
# =========================================

def delete_notification(
    notification_id: str,
    current_user: dict
) -> dict:

    notification_object_id = validate_object_id(
        notification_id,
        "notification ID"
    )

    result = get_notifications_collection().delete_one({
        "_id": notification_object_id,
        "recipient_id": current_user["_id"]
    })

    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found"
        )

    return {
        "message": "Notification deleted successfully",
        "notification_id": notification_id
    }


# =========================================
# COMMON SENT NOTIFICATION HELPERS
# =========================================

def get_sent_notifications(
    current_user: dict,
    required_role: str,
    skip: int = 0,
    limit: int = 20
) -> dict:

    if current_user.get("role") != required_role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Only {required_role} users can access sent notifications"
        )

    query = {
        "actor_id": current_user["_id"]
    }

    collection = get_notifications_collection()

    total = collection.count_documents(query)

    notifications = list(
        collection.find(query)
        .sort("created_at", -1)
        .skip(skip)
        .limit(limit)
    )

    return {
        "items": [
            serialize_notification(item)
            for item in notifications
        ],
        "total": total,
        "skip": skip,
        "limit": limit
    }


def delete_sent_notification(
    notification_id: str,
    current_user: dict,
    required_role: str
) -> dict:

    if current_user.get("role") != required_role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Only {required_role} users can delete sent notifications"
        )

    notification_object_id = validate_object_id(
        notification_id,
        "notification ID"
    )

    result = get_notifications_collection().delete_one({
        "_id": notification_object_id,
        "actor_id": current_user["_id"]
    })

    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sent notification not found"
        )

    return {
        "message": "Sent notification deleted successfully",
        "notification_id": notification_id
    }


# =========================================
# MANAGER NOTIFICATION HELPERS
# =========================================

def validate_manager_recipients(
    current_user: dict,
    recipient_ids: list[str]
) -> list[ObjectId]:

    manager_id = current_user["_id"]

    managed_teams = list(
        get_teams_collection().find({
            "manager_id": manager_id,
            "is_active": True
        })
    )

    if not managed_teams:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have any active managed teams"
        )

    allowed_recipient_ids = set()

    for team in managed_teams:
        leader_id = team.get("team_leader_id")

        if leader_id:
            allowed_recipient_ids.add(str(leader_id))

        for member_id in team.get("member_ids", []):
            allowed_recipient_ids.add(str(member_id))

    validated_ids = []

    for recipient_id in recipient_ids:
        recipient_object_id = validate_object_id(
            recipient_id,
            "recipient ID"
        )

        if str(recipient_object_id) not in allowed_recipient_ids:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    f"You cannot send notifications to "
                    f"recipient {recipient_id}"
                )
            )

        validated_ids.append(recipient_object_id)

    return unique_object_ids(validated_ids)


# =========================================
# MANAGER SEND NOTIFICATION
# =========================================

def manager_send_notification(
    current_user: dict,
    recipient_ids: list[str],
    title: str,
    message: str,
    notification_type: str = "announcement",
    project_id: str | None = None,
    task_id: str | None = None
) -> dict:

    if current_user.get("role") != "team_manager":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Team Managers can use this endpoint"
        )

    validate_notification_content(title, message)

    if not recipient_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Select at least one recipient"
        )

    validated_recipients = validate_manager_recipients(
        current_user,
        recipient_ids
    )

    created_notifications = []

    for recipient_id in validated_recipients:
        notification = create_notification(
            recipient_id=str(recipient_id),
            title=title,
            message=message,
            notification_type=notification_type,
            actor_id=str(current_user["_id"]),
            project_id=project_id,
            task_id=task_id
        )

        created_notifications.append(notification)

    return {
        "message": "Notifications sent successfully",
        "recipient_count": len(created_notifications),
        "items": created_notifications
    }


# =========================================
# MANAGER SENT NOTIFICATIONS
# =========================================

def get_manager_sent_notifications(
    current_user: dict,
    skip: int = 0,
    limit: int = 20
) -> dict:

    return get_sent_notifications(
        current_user=current_user,
        required_role="team_manager",
        skip=skip,
        limit=limit
    )


# =========================================
# MANAGER DELETE SENT NOTIFICATION
# =========================================

def manager_delete_sent_notification(
    notification_id: str,
    current_user: dict
) -> dict:

    return delete_sent_notification(
        notification_id=notification_id,
        current_user=current_user,
        required_role="team_manager"
    )


# =========================================
# TEAM LEADER: GET COMPOSER DATA
# =========================================

def get_team_leader_composer_data(
    current_user: dict
) -> dict:

    if current_user.get("role") != "team_leader":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Team Leaders can access composer data"
        )

    team_leader_id = current_user["_id"]

    teams = list(
        get_teams_collection().find({
            "team_leader_id": team_leader_id,
            "is_active": True
        })
    )

    formatted_teams = []

    for team in teams:
        members = []

        # Use embedded member summaries if your team documents
        # already contain them.
        for member in team.get("members", []):
            if not isinstance(member, dict):
                continue

            if member.get("is_active") is False:
                continue

            member_id = member.get("id") or member.get("_id")

            if not member_id:
                continue

            members.append({
                "id": str(member_id),
                "name": (
                    member.get("name")
                    or member.get("full_name")
                    or "Member"
                ),
                "email": member.get("email"),
                "is_active": member.get("is_active", True)
            })

        # Fallback: look up real user details when the team
        # document only stores member_ids.
        if not members:
            member_ids = [
                member_id
                for member_id in team.get("member_ids", [])
                if member_id
            ]

            # Handles IDs stored as ObjectId or as string
            object_ids = [
                ObjectId(member_id)
                for member_id in member_ids
                if ObjectId.is_valid(member_id)
            ]

            for user in get_users_collection().find({
                "_id": {"$in": object_ids}
            }):
                if user.get("is_active") is False:
                    continue

                members.append({
                    "id": str(user["_id"]),
                    "name": get_user_display_name(user),
                    "email": user.get("email"),
                    "is_active": True
                })

        formatted_teams.append({
            "id": str(team["_id"]),
            "name": team.get("name", "Team"),
            "manager_id": (
                str(team["manager_id"])
                if team.get("manager_id")
                else None
            ),
            "team_leader_id": str(team_leader_id),
            "members": members,
            "member_count": len(members)
        })

    return {
        "teams": formatted_teams,
        "projects": [],
        "tasks": []
    }


# =========================================
# TEAM LEADER: VALIDATE RECIPIENTS
# =========================================

def validate_team_leader_recipients(
    current_user: dict,
    recipient_ids: list[str]
) -> list[ObjectId]:

    team_leader_id = current_user["_id"]

    teams = list(
        get_teams_collection().find({
            "team_leader_id": team_leader_id,
            "is_active": True
        })
    )

    if not teams:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have any active assigned teams"
        )

    allowed_recipient_ids = set()

    for team in teams:
        # Team Leader may message their assigned Manager.
        manager_id = team.get("manager_id")

        if manager_id:
            allowed_recipient_ids.add(str(manager_id))

        # Team Leader may message members of their own team.
        for member_id in team.get("member_ids", []):
            if member_id:
                allowed_recipient_ids.add(str(member_id))

        # Support embedded member summaries as well.
        for member in team.get("members", []):
            if not isinstance(member, dict):
                continue

            if member.get("is_active") is False:
                continue

            member_id = member.get("id") or member.get("_id")

            if member_id:
                allowed_recipient_ids.add(str(member_id))

    validated_ids = []

    for recipient_id in recipient_ids:
        recipient_object_id = validate_object_id(
            recipient_id,
            "recipient ID"
        )

        if str(recipient_object_id) not in allowed_recipient_ids:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    f"You cannot send notifications to "
                    f"recipient {recipient_id}"
                )
            )

        validated_ids.append(recipient_object_id)

    return unique_object_ids(validated_ids)


# =========================================
# TEAM LEADER: SEND NOTIFICATION
# =========================================

def team_leader_send_notification(
    current_user: dict,
    recipient_ids: list[str],
    title: str,
    message: str,
    notification_type: str = "announcement",
    project_id: str | None = None,
    task_id: str | None = None
) -> dict:

    if current_user.get("role") != "team_leader":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Team Leaders can use this endpoint"
        )

    validate_notification_content(title, message)

    if not recipient_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Select at least one recipient"
        )

    validated_recipients = validate_team_leader_recipients(
        current_user=current_user,
        recipient_ids=recipient_ids
    )

    created_notifications = []

    for recipient_id in validated_recipients:
        notification = create_notification(
            recipient_id=str(recipient_id),
            title=title,
            message=message,
            notification_type=notification_type,
            actor_id=str(current_user["_id"]),
            project_id=project_id,
            task_id=task_id
        )

        created_notifications.append(notification)

    return {
        "message": "Notifications sent successfully",
        "recipient_count": len(created_notifications),
        "items": created_notifications
    }


# =========================================
# TEAM LEADER: SENT NOTIFICATIONS
# =========================================

def get_team_leader_sent_notifications(
    current_user: dict,
    skip: int = 0,
    limit: int = 20
) -> dict:

    return get_sent_notifications(
        current_user=current_user,
        required_role="team_leader",
        skip=skip,
        limit=limit
    )


# =========================================
# TEAM LEADER: DELETE SENT NOTIFICATION
# =========================================

def team_leader_delete_sent_notification(
    notification_id: str,
    current_user: dict
) -> dict:

    return delete_sent_notification(
        notification_id=notification_id,
        current_user=current_user,
        required_role="team_leader"
    )