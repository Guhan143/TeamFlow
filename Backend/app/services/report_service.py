import csv
import io

from collections import defaultdict
from datetime import date, datetime, time, timedelta, timezone

from app.database.connection import database


TASK_STATUSES = [
    "todo",
    "in_progress",
    "review",
    "changes_requested",
    "completed",
    "cancelled"
]

PROJECT_STATUSES = [
    "planning",
    "in_progress",
    "on_hold",
    "completed",
    "cancelled"
]


# --------------------------------------------------
# COMMON HELPERS
# --------------------------------------------------

def get_db():
    if database.db is None:
        raise RuntimeError("Database is not connected")

    return database.db


def as_id(value):
    if value is None:
        return None

    return str(value)


def same_id(value1, value2):
    if value1 is None or value2 is None:
        return False

    return str(value1) == str(value2)


def id_list(values):
    return {
        str(value)
        for value in values
        if value is not None
    }


def get_user_id(user):
    user_id = user.get("_id") or user.get("id")

    if user_id is None:
        raise PermissionError("Unable to identify the current user")

    return str(user_id)


def normalize_datetime(value):
    """
    Normalize datetime values to timezone-aware UTC.

    PyMongo commonly returns naive datetime values representing UTC.
    """

    if value is None:
        return None

    if isinstance(value, str):
        try:
            value = datetime.fromisoformat(
                value.replace("Z", "+00:00")
            )
        except ValueError:
            return None

    if isinstance(value, date) and not isinstance(value, datetime):
        value = datetime.combine(
            value,
            time.min
        )

    if not isinstance(value, datetime):
        return None

    # Treat naive MongoDB datetimes as UTC.
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def get_date(value):
    """
    Return a normalized timezone-aware datetime.
    """

    return normalize_datetime(value)


def is_between(value, start_date=None, end_date=None):
    value = normalize_datetime(value)

    start_date = normalize_datetime(start_date)
    end_date = normalize_datetime(end_date)

    # A record without a date cannot match an active date filter.
    if value is None:
        return False

    if start_date and value < start_date:
        return False

    if end_date and value > end_date:
        return False

    return True


def is_task_overdue(task, now=None):

    if task.get("status") in ["completed", "cancelled"]:
        return False

    now = normalize_datetime(now)

    if now is None:
        now = datetime.now(timezone.utc)

    due_date = get_date(
        task.get("due_date")
    )

    return bool(
        due_date and due_date < now
    )


def is_project_overdue(project, now=None):

    if project.get("status") in ["completed", "cancelled"]:
        return False

    now = normalize_datetime(now)

    if now is None:
        now = datetime.now(timezone.utc)

    deadline = get_date(
        project.get("deadline")
    )

    return bool(
        deadline and deadline < now
    )


def percentage(completed, total):

    if not total:
        return 0.0

    return round(
        (completed / total) * 100,
        2
    )


def get_collection_documents(collection_name, query=None):

    return list(
        get_db()[collection_name].find(query or {})
    )


# --------------------------------------------------
# NAME LOOKUP HELPERS (ID -> NAME)
# --------------------------------------------------

def build_report_lookups(data):
    users_by_id = {
        str(user["_id"]): user
        for user in data["users"]
        if user.get("_id") is not None
    }

    teams_by_id = {
        str(team["_id"]): team
        for team in data["teams"]
        if team.get("_id") is not None
    }

    projects_by_id = {
        str(project["_id"]): project
        for project in data["projects"]
        if project.get("_id") is not None
    }

    return users_by_id, teams_by_id, projects_by_id


def get_user_name(users_by_id, user_id):
    if user_id is None:
        return "Unassigned"

    user = users_by_id.get(str(user_id))

    return user.get("name", "Unknown User") if user else "Unknown User"


def get_team_name(teams_by_id, team_id):
    if team_id is None:
        return "Unassigned"

    team = teams_by_id.get(str(team_id))

    return team.get("name", "Unknown Team") if team else "Unknown Team"


def get_project_name(projects_by_id, project_id):
    if project_id is None:
        return "Unassigned"

    project = projects_by_id.get(str(project_id))

    return (
        project.get("name", "Unknown Project")
        if project
        else "Unknown Project"
    )


# --------------------------------------------------
# LOAD REPORT DATA
# --------------------------------------------------

def load_report_data():

    db = get_db()

    users = list(
        db["users"].find(
            {},
            {
                "hashed_password": 0
            }
        )
    )

    teams = list(
        db["teams"].find({})
    )

    projects = list(
        db["projects"].find({})
    )

    tasks = list(
        db["tasks"].find(
            {
                "is_deleted": {
                    "$ne": True
                }
            }
        )
    )

    return {
        "users": users,
        "teams": teams,
        "projects": projects,
        "tasks": tasks
    }


# --------------------------------------------------
# ROLE-BASED DATA SCOPE
# --------------------------------------------------

def apply_report_access(data, current_user):

    role = current_user.get("role")
    user_id = get_user_id(current_user)

    users = data["users"]
    teams = data["teams"]
    projects = data["projects"]
    tasks = data["tasks"]

    # ADMIN: unrestricted report access
    if role == "admin":
        return data

    # TEAM MANAGER
    if role == "team_manager":

        manager_teams = [
            team for team in teams
            if same_id(
                team.get("manager_id"),
                user_id
            )
        ]

        manager_team_ids = id_list(
            team["_id"]
            for team in manager_teams
        )

        manager_projects = [
            project for project in projects
            if (
                same_id(
                    project.get("manager_id"),
                    user_id
                )
                or any(
                    str(team_id) in manager_team_ids
                    for team_id in project.get("team_ids", [])
                )
            )
        ]

        manager_project_ids = id_list(
            project["_id"]
            for project in manager_projects
        )

        # A manager can only see tasks belonging to:
        # 1. Their accessible projects
        # 2. Their managed teams
        manager_tasks = [
            task for task in tasks
            if (
                str(task.get("project_id")) in manager_project_ids
                and str(task.get("team_id")) in manager_team_ids
            )
        ]

        visible_user_ids = set()

        for team in manager_teams:

            team_leader_id = team.get("team_leader_id")

            if team_leader_id is not None:
                visible_user_ids.add(
                    str(team_leader_id)
                )

            visible_user_ids.update(
                id_list(
                    team.get("member_ids", [])
                )
            )

        # Include the current manager so their own name resolves
        # in project/team reports instead of "Unknown User".
        visible_user_ids.add(user_id)

        manager_users = [
            user for user in users
            if str(user.get("_id")) in visible_user_ids
        ]

        return {
            "users": manager_users,
            "teams": manager_teams,
            "projects": manager_projects,
            "tasks": manager_tasks
        }

    # TEAM LEADER
    if role == "team_leader":

        leader_teams = [
            team for team in teams
            if same_id(
                team.get("team_leader_id"),
                user_id
            )
        ]

        leader_team_ids = id_list(
            team["_id"]
            for team in leader_teams
        )

        leader_projects = [
            project for project in projects
            if any(
                str(team_id) in leader_team_ids
                for team_id in project.get("team_ids", [])
            )
        ]

        leader_project_ids = id_list(
            project["_id"]
            for project in leader_projects
        )

        leader_tasks = [
            task for task in tasks
            if (
                str(task.get("team_id")) in leader_team_ids
                and str(task.get("project_id")) in leader_project_ids
            )
        ]

        visible_user_ids = set()

        for team in leader_teams:

            visible_user_ids.update(
                id_list(
                    team.get("member_ids", [])
                )
            )

            team_leader_id = team.get("team_leader_id")

            if team_leader_id is not None:
                visible_user_ids.add(
                    str(team_leader_id)
                )

        leader_users = [
            user for user in users
            if str(user.get("_id")) in visible_user_ids
        ]

        return {
            "users": leader_users,
            "teams": leader_teams,
            "projects": leader_projects,
            "tasks": leader_tasks
        }

    # MEMBER
    if role == "member":

        member_tasks = [
            task for task in tasks
            if user_id in id_list(
                task.get("assigned_member_ids", [])
            )
        ]

        member_task_project_ids = id_list(
            task.get("project_id")
            for task in member_tasks
        )

        member_team_ids = id_list(
            task.get("team_id")
            for task in member_tasks
        )

        member_projects = [
            project for project in projects
            if str(project.get("_id")) in member_task_project_ids
        ]

        member_teams = [
            team for team in teams
            if str(team.get("_id")) in member_team_ids
        ]

        current_member = [
            user for user in users
            if same_id(
                user.get("_id"),
                user_id
            )
        ]

        return {
            "users": current_member,
            "teams": member_teams,
            "projects": member_projects,
            "tasks": member_tasks
        }

    raise PermissionError(
        "You are not authorized to access reports"
    )


# --------------------------------------------------
# APPLY FILTERS
# --------------------------------------------------

def apply_filters(data, filters):

    start_date = normalize_datetime(
        getattr(filters, "start_date", None)
    )
    end_date = normalize_datetime(
        getattr(filters, "end_date", None)
    )

    if start_date and end_date and start_date > end_date:
        raise ValueError("Start date cannot be after end date")

    project_id = getattr(filters, "project_id", None)
    team_id = getattr(filters, "team_id", None)
    member_id = getattr(filters, "member_id", None)
    task_status = getattr(filters, "status", None)
    project_status = getattr(filters, "project_status", None)
    priority = getattr(filters, "priority", None)

    projects = data["projects"]
    teams = data["teams"]
    tasks = data["tasks"]
    users = data["users"]

    # --------------------------------------------------
    # PROJECT FILTER
    # --------------------------------------------------

    if project_id:
        projects = [
            project for project in projects
            if same_id(project.get("_id"), project_id)
        ]

        project_ids = id_list(
            project["_id"] for project in projects
        )

        tasks = [
            task for task in tasks
            if str(task.get("project_id")) in project_ids
        ]

    # --------------------------------------------------
    # TEAM FILTER
    # --------------------------------------------------

    if team_id:
        teams = [
            team for team in teams
            if same_id(team.get("_id"), team_id)
        ]

        projects = [
            project for project in projects
            if str(team_id) in id_list(
                project.get("team_ids", [])
            )
        ]

        tasks = [
            task for task in tasks
            if same_id(task.get("team_id"), team_id)
        ]

    # --------------------------------------------------
    # PROJECT STATUS FILTER
    # Filters projects, then scopes tasks to those projects.
    # --------------------------------------------------

    if project_status:
        projects = [
            project for project in projects
            if project.get("status") == project_status
        ]

        project_ids = id_list(
            project["_id"] for project in projects
        )

        tasks = [
            task for task in tasks
            if str(task.get("project_id")) in project_ids
        ]

    # --------------------------------------------------
    # MEMBER FILTER
    # --------------------------------------------------

    if member_id:
        tasks = [
            task for task in tasks
            if str(member_id) in id_list(
                task.get("assigned_member_ids", [])
            )
        ]

        users = [
            user for user in users
            if same_id(user.get("_id"), member_id)
        ]

    # --------------------------------------------------
    # TASK STATUS FILTER
    # Only filters tasks; projects are left untouched.
    # --------------------------------------------------

    if task_status:
        tasks = [
            task for task in tasks
            if task.get("status") == task_status
        ]

    # --------------------------------------------------
    # PRIORITY FILTER
    # --------------------------------------------------

    if priority:
        tasks = [
            task for task in tasks
            if task.get("priority") == priority
        ]

        projects = [
            project for project in projects
            if project.get("priority") == priority
        ]

    # --------------------------------------------------
    # CREATED DATE FILTER
    # --------------------------------------------------

    if start_date or end_date:
        tasks = [
            task for task in tasks
            if is_between(
                task.get("created_at"),
                start_date,
                end_date
            )
        ]

        projects = [
            project for project in projects
            if is_between(
                project.get("created_at"),
                start_date,
                end_date
            )
        ]

    return {
        **data,
        "users": users,
        "projects": projects,
        "teams": teams,
        "tasks": tasks,
    }


# --------------------------------------------------
# PREPARE REPORT DATA
# --------------------------------------------------

def prepare_data(current_user, filters=None):

    data = load_report_data()

    data = apply_report_access(
        data,
        current_user
    )

    if filters:
        data = apply_filters(
            data,
            filters
        )

    return data


# --------------------------------------------------
# OVERVIEW REPORT
# --------------------------------------------------

def get_overview_report(current_user, filters=None):

    data = prepare_data(
        current_user,
        filters
    )

    projects = data["projects"]
    tasks = data["tasks"]

    now = datetime.now(timezone.utc)

    total_tasks = len(tasks)

    completed_tasks = sum(
        task.get("status") == "completed"
        for task in tasks
    )

    status_counts = {
        status: sum(
            task.get("status") == status
            for task in tasks
        )
        for status in TASK_STATUSES
    }

    return {
        "total_projects": len(projects),

        "active_projects": sum(
            project.get("status") == "in_progress"
            for project in projects
        ),

        "completed_projects": sum(
            project.get("status") == "completed"
            for project in projects
        ),

        "overdue_projects": sum(
            is_project_overdue(project, now)
            for project in projects
        ),

        "total_tasks": total_tasks,

        "todo_tasks": status_counts["todo"],
        "in_progress_tasks": status_counts["in_progress"],
        "review_tasks": status_counts["review"],
        "changes_requested_tasks": status_counts["changes_requested"],
        "completed_tasks": status_counts["completed"],
        "cancelled_tasks": status_counts["cancelled"],

        "overdue_tasks": sum(
            is_task_overdue(task, now)
            for task in tasks
        ),

        "completion_rate": percentage(
            completed_tasks,
            total_tasks
        )
    }


# --------------------------------------------------
# PROJECT REPORT
# --------------------------------------------------

def get_project_report(current_user, filters=None):

    data = prepare_data(
        current_user,
        filters
    )

    users_by_id, teams_by_id, _ = build_report_lookups(data)

    tasks = data["tasks"]

    reports = []

    for project in data["projects"]:

        project_id = str(project["_id"])

        project_tasks = [
            task for task in tasks
            if same_id(
                task.get("project_id"),
                project_id
            )
        ]

        completed = sum(
            task.get("status") == "completed"
            for task in project_tasks
        )

        team_ids = project.get("team_ids", [])

        reports.append({
            "project_id": project_id,
            "name": project.get("name", "Untitled Project"),

            "manager_id": as_id(
                project.get("manager_id")
            ),

            "manager_name": get_user_name(
                users_by_id,
                project.get("manager_id")
            ),

            "team_ids": [
                str(item)
                for item in team_ids
            ],

            "team_names": [
                get_team_name(teams_by_id, team_id)
                for team_id in team_ids
            ],

            "status": project.get("status", "planning"),
            "priority": project.get("priority", "medium"),
            "progress": project.get("progress", 0),

            "total_tasks": len(project_tasks),
            "completed_tasks": completed,

            "pending_tasks": sum(
                task.get("status") in [
                    "todo",
                    "in_progress",
                    "review",
                    "changes_requested"
                ]
                for task in project_tasks
            ),

            "overdue_tasks": sum(
                is_task_overdue(task)
                for task in project_tasks
            ),

            "start_date": get_date(
                project.get("start_date")
            ),

            "deadline": get_date(
                project.get("deadline")
            ),

            "is_overdue": is_project_overdue(project)
        })

    return reports


# --------------------------------------------------
# TASK REPORT
# --------------------------------------------------

def get_task_report(current_user, filters=None):

    data = prepare_data(
        current_user,
        filters
    )

    users_by_id, teams_by_id, projects_by_id = build_report_lookups(data)

    reports = []

    for task in data["tasks"]:

        assigned_member_ids = task.get("assigned_member_ids", [])

        completed_at = get_date(
            task.get("completed_at")
        )

        reports.append({
            "task_id": str(task["_id"]),
            "title": task.get("title", "Untitled Task"),

            "project_id": as_id(task.get("project_id")),

            "project_name": get_project_name(
                projects_by_id,
                task.get("project_id")
            ),

            "team_id": as_id(task.get("team_id")),

            "team_name": get_team_name(
                teams_by_id,
                task.get("team_id")
            ),

            "assigned_member_ids": [
                str(item)
                for item in assigned_member_ids
            ],

            "assigned_member_names": [
                get_user_name(users_by_id, member_id)
                for member_id in assigned_member_ids
            ],

            "status": task.get("status", "todo"),
            "priority": task.get("priority", "medium"),
            "progress": task.get("progress", 0),

            "due_date": get_date(
                task.get("due_date")
            ),

            "created_at": get_date(
                task.get("created_at")
            ),

            "completed_at": completed_at,

            "is_overdue": is_task_overdue(task)
        })

    return reports


# --------------------------------------------------
# TEAM REPORT
# --------------------------------------------------

def get_team_report(current_user, filters=None):

    data = prepare_data(
        current_user,
        filters
    )

    users_by_id, _, _ = build_report_lookups(data)

    reports = []

    for team in data["teams"]:

        team_id = str(team["_id"])

        team_tasks = [
            task for task in data["tasks"]
            if same_id(
                task.get("team_id"),
                team_id
            )
        ]

        team_projects = [
            project for project in data["projects"]
            if team_id in id_list(
                project.get("team_ids", [])
            )
        ]

        member_ids = team.get("member_ids", [])

        completed = sum(
            task.get("status") == "completed"
            for task in team_tasks
        )

        reports.append({
            "team_id": team_id,
            "name": team.get("name", "Unnamed Team"),

            "manager_id": as_id(
                team.get("manager_id")
            ),

            "manager_name": get_user_name(
                users_by_id,
                team.get("manager_id")
            ),

            "team_leader_id": as_id(
                team.get("team_leader_id")
            ),

            "team_leader_name": get_user_name(
                users_by_id,
                team.get("team_leader_id")
            ),

            "total_members": len(member_ids),

            "total_projects": len(team_projects),
            "total_tasks": len(team_tasks),

            "completed_tasks": completed,

            "pending_tasks": sum(
                task.get("status") in [
                    "todo",
                    "in_progress",
                    "review",
                    "changes_requested"
                ]
                for task in team_tasks
            ),

            "overdue_tasks": sum(
                is_task_overdue(task)
                for task in team_tasks
            ),

            "completion_rate": percentage(
                completed,
                len(team_tasks)
            )
        })

    return reports


# --------------------------------------------------
# MEMBER REPORT
# --------------------------------------------------

def get_member_report(current_user, filters=None):

    data = prepare_data(
        current_user,
        filters
    )

    reports = []

    for user in data["users"]:

        member_id = str(user["_id"])

        if user.get("role") not in [
            "member",
            "team_leader"
        ]:
            continue

        member_tasks = [
            task for task in data["tasks"]
            if member_id in id_list(
                task.get("assigned_member_ids", [])
            )
        ]

        completed = sum(
            task.get("status") == "completed"
            for task in member_tasks
        )

        reports.append({
            "member_id": member_id,
            "name": user.get("name", "Unknown Member"),

            "designation_id": as_id(
                user.get("designation_id")
            ),

            "total_tasks": len(member_tasks),

            "completed_tasks": completed,

            "todo_tasks": sum(
                task.get("status") == "todo"
                for task in member_tasks
            ),

            "in_progress_tasks": sum(
                task.get("status") == "in_progress"
                for task in member_tasks
            ),

            "review_tasks": sum(
                task.get("status") == "review"
                for task in member_tasks
            ),

            "changes_requested_tasks": sum(
                task.get("status") == "changes_requested"
                for task in member_tasks
            ),

            "overdue_tasks": sum(
                is_task_overdue(task)
                for task in member_tasks
            ),

            "completion_rate": percentage(
                completed,
                len(member_tasks)
            )
        })

    return reports


# --------------------------------------------------
# DEADLINE REPORT
# --------------------------------------------------

def get_deadline_report(current_user, filters=None):

    data = prepare_data(
        current_user,
        filters
    )

    users_by_id, teams_by_id, projects_by_id = build_report_lookups(data)

    now = datetime.now(timezone.utc)

    upcoming_limit = now + timedelta(days=30)

    overdue_tasks = []
    upcoming_tasks = []

    for task in data["tasks"]:

        due_date = get_date(
            task.get("due_date")
        )

        if not due_date:
            continue

        item = {
            "task_id": str(task["_id"]),
            "title": task.get("title"),

            "project_name": get_project_name(
                projects_by_id,
                task.get("project_id")
            ),

            "team_name": get_team_name(
                teams_by_id,
                task.get("team_id")
            ),

            "assigned_member_names": [
                get_user_name(users_by_id, member_id)
                for member_id in task.get("assigned_member_ids", [])
            ],

            "status": task.get("status"),
            "priority": task.get("priority"),
            "due_date": due_date
        }

        if is_task_overdue(task, now):

            overdue_tasks.append(item)

        elif (
            now <= due_date <= upcoming_limit
            and task.get("status") not in [
                "completed",
                "cancelled"
            ]
        ):

            upcoming_tasks.append(item)

    overdue_projects = []
    upcoming_projects = []

    for project in data["projects"]:

        deadline = get_date(
            project.get("deadline")
        )

        if not deadline:
            continue

        item = {
            "project_id": str(project["_id"]),
            "project_name": project.get("name"),

            "team_names": [
                get_team_name(teams_by_id, team_id)
                for team_id in project.get("team_ids", [])
            ],

            "status": project.get("status"),
            "deadline": deadline,
            "progress": project.get("progress", 0)
        }

        if is_project_overdue(project, now):

            overdue_projects.append(item)

        elif (
            now <= deadline <= upcoming_limit
            and project.get("status") not in [
                "completed",
                "cancelled"
            ]
        ):

            upcoming_projects.append(item)

    overdue_tasks.sort(
        key=lambda item: item["due_date"]
    )

    upcoming_tasks.sort(
        key=lambda item: item["due_date"]
    )

    overdue_projects.sort(
        key=lambda item: item["deadline"]
    )

    upcoming_projects.sort(
        key=lambda item: item["deadline"]
    )

    return {
        "overdue_tasks": overdue_tasks,
        "upcoming_tasks": upcoming_tasks,

        "overdue_projects": overdue_projects,
        "upcoming_projects": upcoming_projects,

        "overdue_count": (
            len(overdue_tasks) + len(overdue_projects)
        ),

        "upcoming_count": (
            len(upcoming_tasks) + len(upcoming_projects)
        )
    }


# --------------------------------------------------
# PRODUCTIVITY TRENDS
# --------------------------------------------------

def get_productivity_trends(current_user, filters=None):

    data = prepare_data(
        current_user,
        filters
    )

    period = getattr(filters, "period", None) if filters else None
    period = period or "daily"

    created_counts = defaultdict(int)
    completed_counts = defaultdict(int)

    def make_label(date_value):

        date_value = get_date(date_value)

        if not date_value:
            return None

        if period == "monthly":
            return date_value.strftime("%Y-%m")

        if period == "weekly":
            year, week, _ = date_value.isocalendar()

            return f"{year}-W{week:02d}"

        return date_value.strftime("%Y-%m-%d")

    for task in data["tasks"]:

        created_at = get_date(
            task.get("created_at")
        )

        if created_at:

            label = make_label(created_at)

            if label:
                created_counts[label] += 1

        completed_at = get_date(
            task.get("completed_at")
        )

        if completed_at and task.get("status") == "completed":

            label = make_label(completed_at)

            if label:
                completed_counts[label] += 1

    labels = sorted(
        set(created_counts) | set(completed_counts)
    )

    return {
        "period": period,

        "data": [
            {
                "label": label,
                "created_tasks": created_counts[label],
                "completed_tasks": completed_counts[label]
            }
            for label in labels
        ]
    }


# --------------------------------------------------
# CSV EXPORT
# --------------------------------------------------

def format_csv_value(value):

    if isinstance(value, datetime):
        return value.isoformat()

    if isinstance(value, list):
        return ", ".join(str(item) for item in value)

    if isinstance(value, dict):
        return str(value)

    return value


def export_report_csv(report_type, current_user, filters=None):

    report_functions = {
        "projects": get_project_report,
        "tasks": get_task_report,
        "teams": get_team_report,
        "members": get_member_report
    }

    if report_type == "deadlines":

        deadline_data = get_deadline_report(
            current_user,
            filters
        )

        rows = []

        # Task deadlines
        for item in deadline_data["overdue_tasks"]:
            rows.append({
                "record_type": "Task",
                "deadline_status": "Overdue",
                **item
            })

        for item in deadline_data["upcoming_tasks"]:
            rows.append({
                "record_type": "Task",
                "deadline_status": "Upcoming",
                **item
            })

        # Project deadlines
        for item in deadline_data["overdue_projects"]:
            rows.append({
                "record_type": "Project",
                "deadline_status": "Overdue",
                **item
            })

        for item in deadline_data["upcoming_projects"]:
            rows.append({
                "record_type": "Project",
                "deadline_status": "Upcoming",
                **item
            })

    else:

        report_function = report_functions.get(
            report_type
        )

        if not report_function:
            raise ValueError(
                "Unsupported report type"
            )

        rows = report_function(
            current_user,
            filters
        )

    output = io.StringIO()

    if not rows:
        output.write("No report records found\n")
        return output.getvalue()

    # Task and project deadline rows have different keys,
    # so build the header from the union of all row keys.
    fieldnames = []

    for row in rows:
        for key in row.keys():
            if key not in fieldnames:
                fieldnames.append(key)

    writer = csv.DictWriter(
        output,
        fieldnames=fieldnames,
        extrasaction="ignore",
        restval=""
    )

    writer.writeheader()

    for row in rows:

        writer.writerow({
            key: format_csv_value(value)
            for key, value in row.items()
        })

    return output.getvalue()