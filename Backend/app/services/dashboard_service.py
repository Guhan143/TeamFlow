
from datetime import datetime, timedelta, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException

from app.database.connection import database

from app.schemas.dashboard import (
    DashboardOverviewResponse,
    DashboardStats,
    TaskStatusSummary,
    ProjectSummary,
    RecentActivity,
    UpcomingDeadline
)


# -----------------------------------------
# Database Collections
# -----------------------------------------

def get_collection(name: str):

    if database.db is None:
        raise HTTPException(
            status_code=503,
            detail="Database connection is unavailable"
        )

    return database.db[name]


def get_users_collection():
    return get_collection("users")


def get_teams_collection():
    return get_collection("teams")


def get_projects_collection():
    return get_collection("projects")


def get_tasks_collection():
    return get_collection("tasks")


def get_activities_collection():
    return get_collection("activities")


# -----------------------------------------
# Common Helpers
# -----------------------------------------

def get_id_values(value) -> list:
    """
    Supports MongoDB ObjectId and string IDs.
    """

    if value is None:
        return []

    values = [str(value)]

    if ObjectId.is_valid(str(value)):
        values.append(ObjectId(str(value)))

    return values


def get_unique_id_values(values: list) -> list:

    result = []

    seen = set()

    for value in values:

        if value is None:
            continue

        key = str(value)

        if key not in seen:
            seen.add(key)

            result.extend(
                get_id_values(value)
            )

    return result


def serialize_id(value):

    if value is None:
        return None

    return str(value)


def get_task_status_counts(tasks: list) -> dict:

    counts = {
        "todo": 0,
        "in_progress": 0,
        "review": 0,
        "changes_requested": 0,
        "completed": 0,
        "cancelled": 0
    }

    for task in tasks:

        status = task.get("status", "todo")

        if status in counts:
            counts[status] += 1

    return counts


# -----------------------------------------
# Get Role-Based Teams
# -----------------------------------------

def get_accessible_teams(current_user: dict) -> list:

    teams = get_teams_collection()

    role = current_user.get("role")

    user_id = current_user["_id"]

    user_ids = get_id_values(user_id)

    filters = {}

    if role == "admin":

        filters = {}

    elif role == "team_manager":

        filters = {
            "manager_id": {
                "$in": user_ids
            }
        }

    elif role == "team_leader":

        filters = {
            "team_leader_id": {
                "$in": user_ids
            }
        }

    elif role == "member":

        filters = {
            "member_ids": {
                "$in": user_ids
            }
        }

    else:

        raise HTTPException(
            status_code=403,
            detail="Invalid dashboard access"
        )

    filters["is_active"] = True

    return list(teams.find(filters))


# -----------------------------------------
# Get Role-Based Projects
# -----------------------------------------

def get_accessible_projects(
    current_user: dict,
    teams: list
) -> list:

    projects = get_projects_collection()

    role = current_user.get("role")

    team_ids = get_unique_id_values([
        team["_id"]
        for team in teams
    ])

    filters = {}

    if role == "admin":

        filters = {}

    elif role == "team_manager":

        manager_ids = get_id_values(
            current_user["_id"]
        )

        conditions = [
            {
                "manager_id": {
                    "$in": manager_ids
                }
            }
        ]

        if team_ids:
            conditions.append({
                "team_ids": {
                    "$in": team_ids
                }
            })

        filters = {
            "$or": conditions
        }

    else:

        if not team_ids:
            return []

        filters = {
            "team_ids": {
                "$in": team_ids
            }
        }

    return list(projects.find(filters))


# -----------------------------------------
# Get Role-Based Tasks
# -----------------------------------------

def get_accessible_tasks(
    current_user: dict,
    teams: list,
    projects: list
) -> list:

    tasks_collection = get_tasks_collection()

    role = current_user.get("role")

    project_ids = get_unique_id_values([
        project["_id"]
        for project in projects
    ])

    team_ids = get_unique_id_values([
        team["_id"]
        for team in teams
    ])

    base_filter = {
        "is_deleted": {
            "$ne": True
        }
    }

    if role == "admin":

        return list(
            tasks_collection.find(base_filter)
        )

    if role == "member":

        member_ids = get_id_values(
            current_user["_id"]
        )

        base_filter["assigned_member_ids"] = {
            "$in": member_ids
        }

        return list(
            tasks_collection.find(base_filter)
        )

    conditions = []

    if project_ids:

        conditions.append({
            "project_id": {
                "$in": project_ids
            }
        })

    if team_ids:

        conditions.append({
            "team_id": {
                "$in": team_ids
            }
        })

    if not conditions:
        return []

    base_filter["$or"] = conditions

    return list(
        tasks_collection.find(base_filter)
    )


# -----------------------------------------
# Recent Activities
# -----------------------------------------

def get_recent_activities(
    current_user: dict,
    projects: list,
    limit: int = 10
) -> list[dict[str, Any]]:

    activities = get_activities_collection()

    role = current_user.get("role")

    if role == "admin":

        filters = {}

    else:

        project_ids = get_unique_id_values([
            project["_id"]
            for project in projects
        ])

        if not project_ids:
            return []

        filters = {
            "project_id": {
                "$in": project_ids
            }
        }

    activity_documents = list(
        activities.find(filters)
        .sort("created_at", -1)
        .limit(limit)
    )

    results = []

    for activity in activity_documents:

        results.append({
            "id": str(activity["_id"]),

            "project_id": serialize_id(
                activity.get("project_id")
            ),

            "task_id": serialize_id(
                activity.get("task_id")
            ),

            "user_id": serialize_id(
                activity.get("user_id")
            ),

            "action": activity.get("action", ""),

            "message": activity.get("message", ""),

            "created_at": activity["created_at"]
        })

    return results


# -----------------------------------------
# Upcoming Deadlines
# -----------------------------------------

def get_upcoming_deadlines(
    tasks: list,
    limit: int = 10
) -> list[dict[str, Any]]:

    now = datetime.now(timezone.utc)

    upcoming_limit = now + timedelta(days=7)

    upcoming_tasks = []

    for task in tasks:

        due_date = task.get("due_date")

        if not due_date:
            continue

        if due_date.tzinfo is None:
            due_date = due_date.replace(
                tzinfo=timezone.utc
            )

        if (
            now <= due_date <= upcoming_limit
            and task.get("status") not in [
                "completed",
                "cancelled"
            ]
        ):

            upcoming_tasks.append(task)

    upcoming_tasks.sort(
        key=lambda task: task["due_date"]
    )

    results = []

    for task in upcoming_tasks[:limit]:

        results.append({
            "task_id": str(task["_id"]),

            "project_id": str(task["project_id"]),

            "title": task.get("title", ""),

            "due_date": task["due_date"],

            "status": task.get("status", "todo"),

            "priority": task.get("priority", "medium")
        })

    return results


# -----------------------------------------
# Dashboard Overview
# -----------------------------------------

def get_dashboard_overview(
    current_user: dict
) -> DashboardOverviewResponse:

    role = current_user.get("role")

    # Get role-based data
    teams = get_accessible_teams(current_user)

    projects = get_accessible_projects(
        current_user,
        teams
    )

    tasks = get_accessible_tasks(
        current_user,
        teams,
        projects
    )

    users_collection = get_users_collection()

    # -------------------------------------
    # Task Statistics
    # -------------------------------------

    task_counts = get_task_status_counts(tasks)

    total_tasks = len(tasks)

    now = datetime.now(timezone.utc)

    overdue_tasks = 0

    for task in tasks:

        due_date = task.get("due_date")

        if not due_date:
            continue

        if due_date.tzinfo is None:
            due_date = due_date.replace(
                tzinfo=timezone.utc
            )

        if (
            due_date < now
            and task.get("status") not in [
                "completed",
                "cancelled"
            ]
        ):
            overdue_tasks += 1

    # -------------------------------------
    # Project Statistics
    # -------------------------------------

    project_counts = {
        "planning": 0,
        "in_progress": 0,
        "on_hold": 0,
        "completed": 0,
        "cancelled": 0
    }

    for project in projects:

        status = project.get("status", "planning")

        if status in project_counts:
            project_counts[status] += 1

    # -------------------------------------
    # User Statistics
    # -------------------------------------

    total_users = 0
    total_managers = 0
    total_team_leaders = 0
    total_members = 0

    if role == "admin":

        total_users = users_collection.count_documents({
            "is_active": True
        })

        total_managers = users_collection.count_documents({
            "role": "team_manager",
            "is_active": True
        })

        total_team_leaders = users_collection.count_documents({
            "role": "team_leader",
            "is_active": True
        })

        total_members = users_collection.count_documents({
            "role": "member",
            "is_active": True
        })

    else:

        relevant_user_ids = []

        for team in teams:

            relevant_user_ids.extend(
                get_id_values(team.get("manager_id"))
            )

            relevant_user_ids.extend(
                get_id_values(team.get("team_leader_id"))
            )

            for member_id in team.get("member_ids", []):
                relevant_user_ids.extend(
                    get_id_values(member_id)
                )

        relevant_user_ids = list({
            str(user_id): user_id
            for user_id in relevant_user_ids
        }.values())

        if relevant_user_ids:

            relevant_users = list(
                users_collection.find({
                    "_id": {
                        "$in": relevant_user_ids
                    },
                    "is_active": True
                })
            )

            total_users = len(relevant_users)

            total_managers = sum(
                1 for user in relevant_users
                if user.get("role") == "team_manager"
            )

            total_team_leaders = sum(
                1 for user in relevant_users
                if user.get("role") == "team_leader"
            )

            total_members = sum(
                1 for user in relevant_users
                if user.get("role") == "member"
            )

    # -------------------------------------
    # Build Dashboard Statistics
    # -------------------------------------

    stats = DashboardStats(

        total_users=total_users,

        total_managers=total_managers,

        total_team_leaders=total_team_leaders,

        total_members=total_members,

        total_teams=len(teams),

        total_projects=len(projects),

        total_tasks=total_tasks,

        pending_tasks=(
            task_counts["todo"]
            + task_counts["changes_requested"]
        ),

        in_progress_tasks=task_counts["in_progress"],

        review_tasks=task_counts["review"],

        completed_tasks=task_counts["completed"],

        overdue_tasks=overdue_tasks
    )

    # -------------------------------------
    # Task Summary
    # -------------------------------------

    task_summary = TaskStatusSummary(
        **task_counts
    )

    # -------------------------------------
    # Project Summary
    # -------------------------------------

    project_summary = ProjectSummary(

        total_projects=len(projects),

        active_projects=project_counts["in_progress"],

        completed_projects=project_counts["completed"],

        on_hold_projects=project_counts["on_hold"],

        cancelled_projects=project_counts["cancelled"]
    )

    # -------------------------------------
    # Recent Activities
    # -------------------------------------

    recent_activities = get_recent_activities(
        current_user,
        projects,
        limit=10
    )

    # -------------------------------------
    # Upcoming Deadlines
    # -------------------------------------

    upcoming_deadlines = get_upcoming_deadlines(
        tasks,
        limit=10
    )

    # -------------------------------------
    # Final Dashboard Response
    # -------------------------------------

    return DashboardOverviewResponse(

        role=role,

        stats=stats,

        task_summary=task_summary,

        project_summary=project_summary,

        recent_activities=[
            RecentActivity(**activity)
            for activity in recent_activities
        ],

        upcoming_deadlines=[
            UpcomingDeadline(**deadline)
            for deadline in upcoming_deadlines
        ]
    )
