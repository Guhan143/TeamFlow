
from datetime import datetime, timezone
from bson import ObjectId


def build_notification_document(
    recipient_id: ObjectId,
    title: str,
    message: str,
    notification_type: str,
    actor_id: ObjectId | None = None,
    project_id: ObjectId | None = None,
    task_id: ObjectId | None = None
) -> dict:

    now = datetime.now(timezone.utc)

    return {
        "recipient_id": recipient_id,
        "actor_id": actor_id,
        "project_id": project_id,
        "task_id": task_id,

        "title": title,
        "message": message,
        "notification_type": notification_type,

        "is_read": False,
        "read_at": None,

        "created_at": now
    }
