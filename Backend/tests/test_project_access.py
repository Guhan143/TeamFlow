
import pytest

from bson import ObjectId
from fastapi import HTTPException

from app.services.project_service import get_accessible_project


@pytest.fixture
def project_data(test_db):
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
    inactive_team_id = ObjectId()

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
        },
        {
            "_id": inactive_team_id,
            "name": "Inactive Team",
            "manager_id": manager_one_id,
            "team_leader_id": leader_one_id,
            "member_ids": [member_one_id],
            "is_active": False
        }
    ])

    # Projects
    project_one_id = ObjectId()
    project_two_id = ObjectId()
    inactive_project_id = ObjectId()

    test_db.projects.insert_many([
        {
            "_id": project_one_id,
            "name": "Frontend Project",
            "manager_id": manager_one_id,
            "team_ids": [team_one_id],
            "status": "in_progress"
        },
        {
            "_id": project_two_id,
            "name": "Backend Project",
            "manager_id": manager_two_id,
            "team_ids": [team_two_id],
            "status": "in_progress"
        },
        {
            "_id": inactive_project_id,
            "name": "Inactive Team Project",
            "manager_id": manager_one_id,
            "team_ids": [inactive_team_id],
            "status": "planning"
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
        "inactive_project_id": inactive_project_id
    }


def make_user(user_id, role):
    return {
        "_id": user_id,
        "name": f"Test {role}",
        "role": role,
        "is_active": True
    }


# -----------------------------------------
# Admin
# -----------------------------------------

def test_admin_can_access_any_project(project_data):
    user = make_user(project_data["admin_id"], "admin")

    project = get_accessible_project(
        str(project_data["project_two_id"]),
        user
    )

    assert project["name"] == "Backend Project"


# -----------------------------------------
# Team Manager
# -----------------------------------------

def test_manager_can_access_own_project(project_data):
    user = make_user(
        project_data["manager_one_id"],
        "team_manager"
    )

    project = get_accessible_project(
        str(project_data["project_one_id"]),
        user
    )

    assert project["name"] == "Frontend Project"


def test_manager_cannot_access_another_managers_project(project_data):
    user = make_user(
        project_data["manager_one_id"],
        "team_manager"
    )

    with pytest.raises(HTTPException) as exc:
        get_accessible_project(
            str(project_data["project_two_id"]),
            user
        )

    assert exc.value.status_code == 403


# -----------------------------------------
# Team Leader
# -----------------------------------------

def test_team_leader_can_access_project_of_their_team(project_data):
    user = make_user(
        project_data["leader_one_id"],
        "team_leader"
    )

    project = get_accessible_project(
        str(project_data["project_one_id"]),
        user
    )

    assert project["name"] == "Frontend Project"


def test_team_leader_cannot_access_another_team_project(project_data):
    user = make_user(
        project_data["leader_one_id"],
        "team_leader"
    )

    with pytest.raises(HTTPException) as exc:
        get_accessible_project(
            str(project_data["project_two_id"]),
            user
        )

    assert exc.value.status_code == 403


def test_team_leader_cannot_access_project_through_inactive_team(project_data):
    user = make_user(
        project_data["leader_one_id"],
        "team_leader"
    )

    with pytest.raises(HTTPException) as exc:
        get_accessible_project(
            str(project_data["inactive_project_id"]),
            user
        )

    assert exc.value.status_code == 403


# -----------------------------------------
# Member
# -----------------------------------------

def test_member_can_access_project_of_their_team(project_data):
    user = make_user(
        project_data["member_one_id"],
        "member"
    )

    project = get_accessible_project(
        str(project_data["project_one_id"]),
        user
    )

    assert project["name"] == "Frontend Project"


def test_member_cannot_access_another_team_project(project_data):
    user = make_user(
        project_data["member_one_id"],
        "member"
    )

    with pytest.raises(HTTPException) as exc:
        get_accessible_project(
            str(project_data["project_two_id"]),
            user
        )

    assert exc.value.status_code == 403


def test_member_cannot_access_project_through_inactive_team(project_data):
    user = make_user(
        project_data["member_one_id"],
        "member"
    )

    with pytest.raises(HTTPException) as exc:
        get_accessible_project(
            str(project_data["inactive_project_id"]),
            user
        )

    assert exc.value.status_code == 403


# -----------------------------------------
# Invalid Access
# -----------------------------------------

def test_unknown_role_cannot_access_project(project_data):
    user = make_user(
        project_data["outsider_id"],
        "unknown"
    )

    with pytest.raises(HTTPException) as exc:
        get_accessible_project(
            str(project_data["project_one_id"]),
            user
        )

    assert exc.value.status_code == 403


def test_nonexistent_project_returns_404(project_data):
    user = make_user(
        project_data["admin_id"],
        "admin"
    )

    with pytest.raises(HTTPException) as exc:
        get_accessible_project(
            str(ObjectId()),
            user
        )

    assert exc.value.status_code == 404
