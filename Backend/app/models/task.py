
from datetime import datetime, timezone
from typing import Any


# -----------------------------------------
# Task Status
# -----------------------------------------

TASK_STATUSES = [
    "todo",
    "in_progress",
    "review",
    "changes_requested",
    "completed",
    "cancelled"
]


# -----------------------------------------
# Task Priority
# -----------------------------------------

TASK_PRIORITIES = [
    "low",
    "medium",
    "high",
    "urgent"
]


# -----------------------------------------
# Task Document Factory
# -----------------------------------------

def build_task_document(
    *,
    project_id,
    team_id,
    title: str,
    description: str | None,
    assigned_member_ids: list,
    created_by,
    priority: str,
    due_date: datetime
) -> dict[str, Any]:

    now = datetime.now(timezone.utc)

    return {
        "project_id": project_id,
        "team_id": team_id,

        "title": title,
        "description": description,

        "assigned_member_ids": assigned_member_ids,

        "created_by": created_by,

        "priority": priority,
        "status": "todo",
        "progress": 0,

        "due_date": due_date,

        "submission": None,
        "reviewed_by": None,
        "review_note": None,
        "reviewed_at": None,

        "is_deleted": False,

        "created_at": now,
        "updated_at": now
    }
