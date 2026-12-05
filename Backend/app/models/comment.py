from datetime import datetime, timezone
from bson import ObjectId


def comment_model(
    project_id: str,
    task_id: str,
    user_id: str,
    content: str
):
    return {
        "_id": ObjectId(),
        "project_id": ObjectId(project_id),
        "task_id": ObjectId(task_id) if task_id else None,
        "user_id": ObjectId(user_id),
        "content": content,
        "created_at": datetime.now(timezone.utc),
        "updated_at": None,
        "is_deleted": False
    }