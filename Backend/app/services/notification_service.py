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


def serialize_notification(notification: dict) -> dict:
    notification = notification.copy()

    notification["id"] = str(notification.pop("_id"))

    for field in [
        "recipient_id",
        "actor_id",
        "project_id",
        "task_id"
    ]:
        if notification.get(field) is not None:
            notification[field] = str(notification[field])

    return notification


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

    # Total matching the current filter, so pagination is correct.
    filtered_total = collection.count_documents(query)

    # Unread count is always for all of the user's notifications.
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

    notification = get_notifications_collection().find_one({
        "_id": notification_object_id,
        "recipient_id": current_user["_id"]
    })

    if not notification:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found"
        )

    if not notification.get("is_read", False):
        get_notifications_collection().update_one(
            {"_id": notification_object_id},
            {
                "$set": {
                    "is_read": True,
                    "read_at": now_utc()
                }
            }
        )

    updated_notification = get_notifications_collection().find_one({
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
# DELETE NOTIFICATION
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