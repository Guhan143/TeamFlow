
from datetime import datetime, timezone
from bson import ObjectId


def activity_model(
    project_id,
    task_id,
    user_id,
    action,
    message,
    metadata=None
):
    return {
        "_id": ObjectId(),
        "project_id": ObjectId(project_id),
        "task_id": ObjectId(task_id) if task_id else None,
        "user_id": ObjectId(user_id),
        "action": action,
        "message": message,
        "metadata": metadata or {},
        "created_at": datetime.now(timezone.utc)
    }
