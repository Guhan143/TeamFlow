
import pytest

from bson import ObjectId
from fastapi import HTTPException

from app.services.task_service import (
    list_tasks,
    validate_task_view_access,
    validate_task_management_access
)


@pytest.fixture
def task_data(test_db):

    # Users
    admin_id = ObjectId()
    manager_one_id = ObjectId()
    manager_two_id = ObjectId()
    leader_one_id = ObjectId()
    leader_two_id = ObjectId()
    member_one_id = ObjectId()
    member_two_id = ObjectId()
    outsider_id = ObjectId()

    # Teams
    team_one_id = ObjectId()
    team_two_id = ObjectId()

    test_db.teams.insert_many([
        {
            "_id": team_one_id,
            "name": "Frontend Team",
            "manager_id": manager_one_id,
            "team_leader_id": leader_one_id,
            "member_ids": [member_one_id],
            "is_active": True
        },
        {
            "_id": team_two_id,
            "name": "Backend Team",
            "manager_id": manager_two_id,
            "team_leader_id": leader_two_id,
            "member_ids": [member_two_id],
            "is_active": True
        }
    ])

    # Projects
    project_one_id = ObjectId()
    project_two_id = ObjectId()

    test_db.projects.insert_many([
        {
            "_id": project_one_id,
            "name": "Frontend Project",
            "manager_id": manager_one_id,
            "team_ids": [team_one_id]
        },
        {
            "_id": project_two_id,
            "name": "Backend Project",
            "manager_id": manager_two_id,
            "team_ids": [team_two_id]
        }
    ])

    # Tasks
    task_one_id = ObjectId()
    task_two_id = ObjectId()
    task_three_id = ObjectId()
    task_four_id = ObjectId()

    test_db.tasks.insert_many([
        {
            "_id": task_one_id,
            "title": "Build Login Page",
            "project_id": project_one_id,
            "team_id": team_one_id,
            "assigned_member_ids": [member_one_id],
            "created_by": leader_one_id,
            "status": "in_progress",
            "is_deleted": False
        },
        {
            "_id": task_two_id,
            "title": "Build Dashboard",
            "project_id": project_one_id,
            "team_id": team_one_id,
            "assigned_member_ids": [],
            "created_by": leader_one_id,
            "status": "todo",
            "is_deleted": False
        },
        {
            "_id": task_three_id,
            "title": "Build API",
            "project_id": project_two_id,
            "team_id": team_two_id,
            "assigned_member_ids": [member_two_id],
            "created_by": leader_two_id,
            "status": "in_progress",
            "is_deleted": False
        },
        {
            "_id": task_four_id,
            "title": "Deleted Task",
            "project_id": project_one_id,
            "team_id": team_one_id,
            "assigned_member_ids": [member_one_id],
            "created_by": leader_one_id,
            "status": "todo",
            "is_deleted": True
        }
    ])

    return {
        "admin_id": admin_id,
        "manager_one_id": manager_one_id,
        "manager_two_id": manager_two_id,
        "leader_one_id": leader_one_id,
        "leader_two_id": leader_two_id,
        "member_one_id": member_one_id,
        "member_two_id": member_two_id,
        "outsider_id": outsider_id,
        "project_one_id": project_one_id,
        "project_two_id": project_two_id,
        "team_one_id": team_one_id,
        "team_two_id": team_two_id,
        "task_one_id": task_one_id,
        "task_two_id": task_two_id,
        "task_three_id": task_three_id
    }


def make_user(user_id, role):
    return {
        "_id": user_id,
        "name": f"Test {role}",
        "role": role,
        "is_active": True
    }


# =========================================
# TASK VIEW PERMISSIONS
# =========================================

def test_admin_can_view_any_task(task_data):
    task = {
        "project_id": task_data["project_two_id"],
        "team_id": task_data["team_two_id"],
        "assigned_member_ids": []
    }

    user = make_user(task_data["admin_id"], "admin")

    validate_task_view_access(task, user)


def test_manager_can_view_task_in_own_project(task_data):
    task = {
        "project_id": task_data["project_one_id"],
        "team_id": task_data["team_one_id"],
        "assigned_member_ids": []
    }

    user = make_user(
        task_data["manager_one_id"],
        "team_manager"
    )

    validate_task_view_access(task, user)


def test_manager_cannot_view_another_managers_task(task_data):
    task = {
        "project_id": task_data["project_two_id"],
        "team_id": task_data["team_two_id"],
        "assigned_member_ids": []
    }

    user = make_user(
        task_data["manager_one_id"],
        "team_manager"
    )

    with pytest.raises(HTTPException) as exc:
        validate_task_view_access(task, user)

    assert exc.value.status_code == 403


def test_team_leader_can_view_task_in_own_team(task_data):
    task = {
        "project_id": task_data["project_one_id"],
        "team_id": task_data["team_one_id"],
        "assigned_member_ids": []
    }

    user = make_user(
        task_data["leader_one_id"],
        "team_leader"
    )

    validate_task_view_access(task, user)


def test_team_leader_cannot_view_another_team_task(task_data):
    task = {
        "project_id": task_data["project_two_id"],
        "team_id": task_data["team_two_id"],
        "assigned_member_ids": []
    }

    user = make_user(
        task_data["leader_one_id"],
        "team_leader"
    )

    with pytest.raises(HTTPException) as exc:
        validate_task_view_access(task, user)

    assert exc.value.status_code == 403


def test_member_can_view_assigned_task(task_data):
    task = {
        "project_id": task_data["project_one_id"],
        "team_id": task_data["team_one_id"],
        "assigned_member_ids": [
            task_data["member_one_id"]
        ]
    }

    user = make_user(
        task_data["member_one_id"],
        "member"
    )

    validate_task_view_access(task, user)


def test_member_cannot_view_unassigned_task(task_data):
    task = {
        "project_id": task_data["project_one_id"],
        "team_id": task_data["team_one_id"],
        "assigned_member_ids": []
    }

    user = make_user(
        task_data["member_one_id"],
        "member"
    )

    with pytest.raises(HTTPException) as exc:
        validate_task_view_access(task, user)

    assert exc.value.status_code == 403


# =========================================
# TASK MANAGEMENT PERMISSIONS
# =========================================

def test_admin_can_manage_any_task(task_data):
    task = {
        "team_id": task_data["team_two_id"]
    }

    user = make_user(task_data["admin_id"], "admin")

    validate_task_management_access(task, user)


def test_team_leader_can_manage_own_team_task(task_data):
    task = {
        "team_id": task_data["team_one_id"]
    }

    user = make_user(
        task_data["leader_one_id"],
        "team_leader"
    )

    validate_task_management_access(task, user)


def test_team_leader_cannot_manage_another_team_task(task_data):
    task = {
        "team_id": task_data["team_two_id"]
    }

    user = make_user(
        task_data["leader_one_id"],
        "team_leader"
    )

    with pytest.raises(HTTPException) as exc:
        validate_task_management_access(task, user)

    assert exc.value.status_code == 403


@pytest.mark.parametrize(
    "role",
    ["team_manager", "member"]
)
def test_manager_and_member_cannot_manage_tasks(task_data, role):
    task = {
        "team_id": task_data["team_one_id"]
    }

    user_id = (
        task_data["manager_one_id"]
        if role == "team_manager"
        else task_data["member_one_id"]
    )

    user = make_user(user_id, role)

    with pytest.raises(HTTPException) as exc:
        validate_task_management_access(task, user)

    assert exc.value.status_code == 403


# =========================================
# TASK LIST FILTERING
# =========================================

def test_admin_can_list_all_active_tasks(task_data):
    user = make_user(task_data["admin_id"], "admin")

    result = list_tasks(user)

    assert result["total"] == 3


def test_manager_sees_only_own_project_tasks(task_data):
    user = make_user(
        task_data["manager_one_id"],
        "team_manager"
    )

    result = list_tasks(user)

    assert result["total"] == 2

    assert {
        item["title"] for item in result["items"]
    } == {
        "Build Login Page",
        "Build Dashboard"
    }


def test_team_leader_sees_only_own_team_tasks(task_data):
    user = make_user(
        task_data["leader_one_id"],
        "team_leader"
    )

    result = list_tasks(user)

    assert result["total"] == 2

    assert {
        item["title"] for item in result["items"]
    } == {
        "Build Login Page",
        "Build Dashboard"
    }


def test_member_sees_only_assigned_tasks(task_data):
    user = make_user(
        task_data["member_one_id"],
        "member"
    )

    result = list_tasks(user)

    assert result["total"] == 1
    assert result["items"][0]["title"] == "Build Login Page"


def test_member_cannot_bypass_scope_using_project_filter(task_data):
    user = make_user(
        task_data["member_one_id"],
        "member"
    )

    result = list_tasks(
        user,
        project_id=str(task_data["project_two_id"])
    )

    assert result["total"] == 0
    assert result["items"] == []


def test_manager_cannot_bypass_scope_using_team_filter(task_data):
    user = make_user(
        task_data["manager_one_id"],
        "team_manager"
    )

    result = list_tasks(
        user,
        team_id=str(task_data["team_two_id"])
    )

    assert result["total"] == 0
    assert result["items"] == []


def test_unknown_role_cannot_list_tasks(task_data):
    user = make_user(
        task_data["outsider_id"],
        "unknown"
    )

    with pytest.raises(HTTPException) as exc:
        list_tasks(user)

    assert exc.value.status_code == 403
