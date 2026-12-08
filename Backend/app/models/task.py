
from datetime import datetime, timezone
from typing import Any


# =========================================
# TASK STATUS
# =========================================

TASK_STATUSES = [
    "todo",
    "in_progress",
    "review",
    "changes_requested",
    "completed",
    "cancelled",
]


# =========================================
# TASK PRIORITY
# =========================================

TASK_PRIORITIES = [
    "low",
    "medium",
    "high",
    "urgent",
]


# =========================================
# TASK DOCUMENT FACTORY
# =========================================

def build_task_document(
    *,
    project_id,
    team_id,
    title: str,
    description: str | None,
    assigned_member_ids: list,
    created_by,
    priority: str,
    due_date: datetime,
) -> dict[str, Any]:

    now = datetime.now(timezone.utc)

    return {
        # ---------------------------------
        # REFERENCES
        # ---------------------------------

        "project_id": project_id,
        "team_id": team_id,

        # ---------------------------------
        # TASK INFORMATION
        # ---------------------------------

        "title": title,
        "description": description,

        "assigned_member_ids": assigned_member_ids,

        "created_by": created_by,

        # ---------------------------------
        # STATUS AND PRIORITY
        # ---------------------------------

        "priority": priority,
        "status": "todo",
        "progress": 0,

        "due_date": due_date,

        # ---------------------------------
        # SUBMISSION INFORMATION
        # ---------------------------------

        "submission": None,

        "submission_history": [],

        # ---------------------------------
        # REVIEW INFORMATION
        # ---------------------------------

        "reviewed_by": None,
        "review_note": None,
        "reviewed_at": None,

        # ---------------------------------
        # ADMIN OVERRIDE
        # ---------------------------------

        "admin_review_override": None,

        # ---------------------------------
        # COMMENTS
        # ---------------------------------

        "comments": [],

        # ---------------------------------
        # SOFT DELETE
        # ---------------------------------

        "is_deleted": False,

        # ---------------------------------
        # TIMESTAMPS
        # ---------------------------------

        "created_at": now,
        "updated_at": now,
    }
