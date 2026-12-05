
from datetime import datetime, timedelta, timezone
from typing import Optional

from bson import ObjectId
from fastapi import HTTPException

from app.database.connection import database

from app.schemas.analytics import (
    TaskAnalytics,
    ProjectAnalytics,
    PriorityAnalytics,
    TeamPerformance,
    MemberPerformance,
    MemberWorkload,
    TrendData,
    AnalyticsTrends,
    AnalyticsOverviewResponse,
    TeamAnalyticsResponse,
    MemberAnalyticsResponse,
    WorkloadAnalyticsResponse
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


# -----------------------------------------
# Common Helpers
# -----------------------------------------

def get_id_values(value) -> list:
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
            result.extend(get_id_values(value))

    return result


def calculate_rate(completed: int, total: int) -> float:
    if total <= 0:
        return 0.0

    return round((completed / total) * 100, 2)


def is_overdue(task: dict, now: datetime) -> bool:
    due_date = task.get("due_date")

    if not isinstance(due_date, datetime):
        return False

    if due_date.tzinfo is None:
        due_date = due_date.replace(tzinfo=timezone.utc)

    return (
        due_date < now
        and task.get("status") not in ["completed", "cancelled"]
    )


def get_task_counts(tasks: list) -> dict:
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


def get_completion_rate(tasks: list) -> float:
    eligible_tasks = [
        task for task in tasks
        if task.get("status") != "cancelled"
    ]

    completed = sum(
        1 for task in eligible_tasks
        if task.get("status") == "completed"
    )

    return calculate_rate(completed, len(eligible_tasks))


# -----------------------------------------
# Role-Based Data Access
# -----------------------------------------

def get_analytics_scope(current_user: dict) -> dict:
    """
    Returns the teams, projects and tasks accessible
    to the authenticated user.

    Admin:
        All organization data.

    Team Manager:
        Assigned teams and managed projects.

    Team Leader:
        Led teams and their projects.

    Member:
        Own assigned tasks and related projects.
    """

    role = current_user.get("role")
    user_id = current_user.get("_id")

    if not user_id:
        raise HTTPException(
            status_code=401,
            detail="Invalid authenticated user"
        )

    teams_collection = get_collection("teams")
    projects_collection = get_collection("projects")
    tasks_collection = get_collection("tasks")

    user_ids = get_id_values(user_id)

    # -------------------------------------
    # Accessible Teams
    # -------------------------------------

    if role == "admin":
        team_filter = {}

    elif role == "team_manager":
        team_filter = {
            "manager_id": {"$in": user_ids}
        }

    elif role == "team_leader":
        team_filter = {
            "team_leader_id": {"$in": user_ids}
        }

    elif role == "member":
        team_filter = {
            "member_ids": {"$in": user_ids}
        }

    else:
        raise HTTPException(
            status_code=403,
            detail="Invalid analytics access"
        )

    team_filter["is_active"] = True

    teams = list(
        teams_collection.find(team_filter)
    )

    team_ids = get_unique_id_values([
        team["_id"] for team in teams
    ])

    # -------------------------------------
    # Accessible Projects
    # -------------------------------------

    if role == "admin":
        project_filter = {}

    elif role == "team_manager":
        conditions = [
            {"manager_id": {"$in": user_ids}}
        ]

        if team_ids:
            conditions.append({
                "team_ids": {"$in": team_ids}
            })

        project_filter = {"$or": conditions}

    else:
        if not team_ids:
            projects = []
            project_ids = []
        else:
            project_filter = {
                "team_ids": {"$in": team_ids}
            }

            projects = list(
                projects_collection.find(project_filter)
            )

            project_ids = get_unique_id_values([
                project["_id"] for project in projects
            ])

    if role in ["admin", "team_manager"]:
        projects = list(
            projects_collection.find(project_filter)
        )

        project_ids = get_unique_id_values([
            project["_id"] for project in projects
        ])

    # -------------------------------------
    # Accessible Tasks
    # -------------------------------------

    task_filter = {
        "is_deleted": {"$ne": True}
    }

    if role == "admin":
        pass

    elif role == "member":
        if not team_ids or not project_ids:
            tasks = []
        else:
            task_filter["$and"] = [
                {
                    "assigned_member_ids": {
                        "$in": user_ids
                    }
                },
                {
                    "team_id": {"$in": team_ids}
                },
                {
                    "project_id": {"$in": project_ids}
                }
            ]

            tasks = list(
                tasks_collection.find(task_filter)
            )

    else:
        if not team_ids or not project_ids:
            tasks = []
        else:
            task_filter["$and"] = [
                {
                    "team_id": {"$in": team_ids}
                },
                {
                    "project_id": {"$in": project_ids}
                }
            ]

            tasks = list(
                tasks_collection.find(task_filter)
            )

    if role == "admin":
        tasks = list(
            tasks_collection.find(task_filter)
        )

    return {
        "teams": teams,
        "projects": projects,
        "tasks": tasks,
        "team_ids": team_ids,
        "project_ids": project_ids
    }


# -----------------------------------------
# Task Analytics
# -----------------------------------------

def build_task_analytics(tasks: list) -> TaskAnalytics:
    counts = get_task_counts(tasks)

    now = datetime.now(timezone.utc)

    overdue = sum(
        1 for task in tasks
        if is_overdue(task, now)
    )

    return TaskAnalytics(
        total_tasks=len(tasks),
        todo_tasks=counts["todo"],
        in_progress_tasks=counts["in_progress"],
        review_tasks=counts["review"],
        changes_requested_tasks=counts["changes_requested"],
        completed_tasks=counts["completed"],
        cancelled_tasks=counts["cancelled"],
        overdue_tasks=overdue,
        completion_rate=get_completion_rate(tasks)
    )


# -----------------------------------------
# Project Analytics
# -----------------------------------------

def build_project_analytics(projects: list) -> ProjectAnalytics:
    counts = {
        "planning": 0,
        "in_progress": 0,
        "on_hold": 0,
        "completed": 0,
        "cancelled": 0
    }

    progress_values = []

    for project in projects:
        status = project.get("status", "planning")

        if status in counts:
            counts[status] += 1

        progress = project.get("progress", 0)

        if isinstance(progress, (int, float)):
            progress_values.append(progress)

    average_progress = (
        round(sum(progress_values) / len(progress_values), 2)
        if progress_values else 0.0
    )

    return ProjectAnalytics(
        total_projects=len(projects),
        planning_projects=counts["planning"],
        in_progress_projects=counts["in_progress"],
        on_hold_projects=counts["on_hold"],
        completed_projects=counts["completed"],
        cancelled_projects=counts["cancelled"],
        average_progress=average_progress
    )


# -----------------------------------------
# Priority Analytics
# -----------------------------------------

def build_priority_analytics(tasks: list) -> PriorityAnalytics:
    counts = {
        "low": 0,
        "medium": 0,
        "high": 0,
        "urgent": 0,
        "critical": 0
    }

    for task in tasks:
        priority = task.get("priority", "medium")

        if priority in counts:
            counts[priority] += 1

    return PriorityAnalytics(**counts)


# -----------------------------------------
# Analytics Overview
# -----------------------------------------

def get_analytics_overview(
    current_user: dict
) -> AnalyticsOverviewResponse:

    scope = get_analytics_scope(current_user)

    teams = scope["teams"]
    projects = scope["projects"]
    tasks = scope["tasks"]

    task_analytics = build_task_analytics(tasks)

    project_analytics = build_project_analytics(projects)

    priority_analytics = build_priority_analytics(tasks)

    if current_user.get("role") == "member":
        total_members = 1
    else:
        member_ids = set()

        for team in teams:
            for member_id in team.get("member_ids", []):
                member_ids.add(str(member_id))

        total_members = len(member_ids)

    return AnalyticsOverviewResponse(
        role=current_user.get("role"),
        task_analytics=task_analytics,
        project_analytics=project_analytics,
        priority_analytics=priority_analytics,
        total_teams=len(teams),
        total_members=total_members,
        average_task_completion_rate=task_analytics.completion_rate
    )


# -----------------------------------------
# Team Performance Analytics
# -----------------------------------------

def get_team_analytics(
    current_user: dict
) -> TeamAnalyticsResponse:

    scope = get_analytics_scope(current_user)

    teams = scope["teams"]
    projects = scope["projects"]
    tasks = scope["tasks"]

    results = []

    for team in teams:
        team_id = str(team["_id"])

        team_tasks = [
            task for task in tasks
            if str(task.get("team_id")) == team_id
        ]

        counts = get_task_counts(team_tasks)

        member_count = len({
            str(member_id)
            for member_id in team.get("member_ids", [])
        })

        results.append(
            TeamPerformance(
                team_id=team_id,
                team_name=team.get("name", ""),
                total_members=member_count,
                total_tasks=len(team_tasks),
                completed_tasks=counts["completed"],
                pending_tasks=(
                    counts["todo"] + counts["changes_requested"]
                ),
                in_progress_tasks=counts["in_progress"],
                completion_rate=get_completion_rate(team_tasks)
            )
        )

    return TeamAnalyticsResponse(
        role=current_user.get("role"),
        teams=results
    )


# -----------------------------------------
# Member Performance Analytics
# -----------------------------------------

def get_member_analytics(
    current_user: dict
) -> MemberAnalyticsResponse:

    scope = get_analytics_scope(current_user)

    role = current_user.get("role")

    users_collection = get_collection("users")
    teams = scope["teams"]
    tasks = scope["tasks"]

    if role == "member":
        member_ids = [current_user["_id"]]

    else:
        member_ids = []

        for team in teams:
            member_ids.extend(
                team.get("member_ids", [])
            )

        member_ids = list({
            str(member_id): member_id
            for member_id in member_ids
        }.values())

    if not member_ids:
        return MemberAnalyticsResponse(
            role=role,
            members=[]
        )

    users = list(
        users_collection.find({
            "_id": {"$in": get_unique_id_values(member_ids)},
            "role": "member",
            "is_active": True
        })
    )

    results = []

    now = datetime.now(timezone.utc)

    for user in users:
        member_id = str(user["_id"])

        member_tasks = [
            task for task in tasks
            if any(
                str(assigned_id) == member_id
                for assigned_id in task.get("assigned_member_ids", [])
            )
        ]

        counts = get_task_counts(member_tasks)

        designation = None

        designation_id = user.get("designation_id")

        if designation_id:
            designation_doc = get_collection(
                "designations"
            ).find_one({
                "_id": {
                    "$in": get_id_values(designation_id)
                }
            })

            if designation_doc:
                designation = (
                    designation_doc.get("name")
                    or designation_doc.get("title")
                )

        results.append(
            MemberPerformance(
                member_id=member_id,
                member_name=user.get("name", ""),
                designation=designation,
                total_tasks=len(member_tasks),
                completed_tasks=counts["completed"],
                pending_tasks=(
                    counts["todo"] + counts["changes_requested"]
                ),
                in_progress_tasks=counts["in_progress"],
                review_tasks=counts["review"],
                overdue_tasks=sum(
                    1 for task in member_tasks
                    if is_overdue(task, now)
                ),
                completion_rate=get_completion_rate(member_tasks)
            )
        )

    return MemberAnalyticsResponse(
        role=role,
        members=results
    )


# -----------------------------------------
# Workload Analytics
# -----------------------------------------

def get_workload_analytics(
    current_user: dict
) -> WorkloadAnalyticsResponse:

    scope = get_analytics_scope(current_user)

    role = current_user.get("role")

    users_collection = get_collection("users")

    if role == "member":
        users = [current_user]

    else:
        member_ids = []

        for team in scope["teams"]:
            member_ids.extend(
                team.get("member_ids", [])
            )

        member_ids = list({
            str(member_id): member_id
            for member_id in member_ids
        }.values())

        users = list(
            users_collection.find({
                "_id": {"$in": get_unique_id_values(member_ids)},
                "role": "member",
                "is_active": True
            })
        )

    results = []

    now = datetime.now(timezone.utc)

    for user in users:
        member_id = str(user["_id"])

        member_tasks = [
            task for task in scope["tasks"]
            if any(
                str(assigned_id) == member_id
                for assigned_id in task.get("assigned_member_ids", [])
            )
        ]

        counts = get_task_counts(member_tasks)

        results.append(
            MemberWorkload(
                member_id=member_id,
                member_name=user.get("name", ""),
                total_tasks=len(member_tasks),
                todo_tasks=counts["todo"],
                in_progress_tasks=counts["in_progress"],
                review_tasks=counts["review"],
                completed_tasks=counts["completed"],
                overdue_tasks=sum(
                    1 for task in member_tasks
                    if is_overdue(task, now)
                )
            )
        )

    return WorkloadAnalyticsResponse(
        role=role,
        members=results
    )


# -----------------------------------------
# Time-Based Analytics
# -----------------------------------------

def get_analytics_trends(
    current_user: dict,
    period: str = "daily",
    days: int = 7
) -> AnalyticsTrends:

    allowed_periods = ["daily", "weekly", "monthly"]

    if period not in allowed_periods:
        raise HTTPException(
            status_code=400,
            detail="Period must be daily, weekly or monthly"
        )

    if days < 1 or days > 365:
        raise HTTPException(
            status_code=400,
            detail="Days must be between 1 and 365"
        )

    scope = get_analytics_scope(current_user)

    tasks = scope["tasks"]

    now = datetime.now(timezone.utc)

    start_date = now - timedelta(days=days)

    buckets = {}

    if period == "daily":
        current = start_date.date()
        end = now.date()

        while current <= end:
            key = current.isoformat()

            buckets[key] = {
                "created_tasks": 0,
                "completed_tasks": 0
            }

            current += timedelta(days=1)

    elif period == "weekly":
        current = start_date.date()

        while current <= now.date():
            week_start = current - timedelta(
                days=current.weekday()
            )

            key = week_start.isoformat()

            buckets.setdefault(
                key,
                {
                    "created_tasks": 0,
                    "completed_tasks": 0
                }
            )

            current += timedelta(days=7)

    else:
        current = start_date.date().replace(day=1)
        end = now.date()

        while current <= end:
            key = current.strftime("%Y-%m")

            buckets[key] = {
                "created_tasks": 0,
                "completed_tasks": 0
            }

            if current.month == 12:
                current = current.replace(
                    year=current.year + 1,
                    month=1
                )
            else:
                current = current.replace(
                    month=current.month + 1
                )

    def get_bucket_key(value: datetime) -> str:
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)

        value = value.astimezone(timezone.utc)

        if period == "daily":
            return value.date().isoformat()

        if period == "weekly":
            week_start = value.date() - timedelta(
                days=value.weekday()
            )

            return week_start.isoformat()

        return value.strftime("%Y-%m")

    for task in tasks:
        created_at = task.get("created_at")

        if isinstance(created_at, datetime):
            if start_date <= (
                created_at.replace(tzinfo=timezone.utc)
                if created_at.tzinfo is None else created_at
            ) <= now:
                key = get_bucket_key(created_at)

                if key in buckets:
                    buckets[key]["created_tasks"] += 1

        if task.get("status") == "completed":
            updated_at = task.get("updated_at")

            if isinstance(updated_at, datetime):
                if updated_at.tzinfo is None:
                    updated_at = updated_at.replace(
                        tzinfo=timezone.utc
                    )

                if start_date <= updated_at <= now:
                    key = get_bucket_key(updated_at)

                    if key in buckets:
                        buckets[key]["completed_tasks"] += 1

    trend_data = []

    for key, values in sorted(buckets.items()):
        trend_data.append(
            TrendData(
                label=key,
                date=key,
                created_tasks=values["created_tasks"],
                completed_tasks=values["completed_tasks"]
            )
        )

    return AnalyticsTrends(
        period=period,
        start_date=start_date,
        end_date=now,
        data=trend_data
    )
