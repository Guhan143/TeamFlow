
from datetime import datetime, timedelta, timezone

import pytest
from bson import ObjectId

from app.main import app
from app.core.dependencies import get_current_user


BASE_URL = "/api/v1/projects/"


# =========================================
# AUTHENTICATED TEST CLIENT
# =========================================

class AuthenticatedTestClient:
    def __init__(self, client, user):
        self.client = client
        self.user = user

    def request(self, method, url, **kwargs):
        app.dependency_overrides[get_current_user] = (
            lambda user=self.user: user
        )
        return self.client.request(method, url, **kwargs)

    def get(self, url, **kwargs):
        return self.request("GET", url, **kwargs)

    def post(self, url, **kwargs):
        return self.request("POST", url, **kwargs)

    def put(self, url, **kwargs):
        return self.request("PUT", url, **kwargs)

    def patch(self, url, **kwargs):
        return self.request("PATCH", url, **kwargs)

    def delete(self, url, **kwargs):
        return self.request("DELETE", url, **kwargs)


@pytest.fixture
def authenticated_client(client):
    def authenticate(user_id, role):
        user = {
            "_id": user_id,
            "name": f"Test {role}",
            "email": f"{role}@project.test",
            "role": role,
            "is_active": True
        }

        return AuthenticatedTestClient(client, user)

    return authenticate


# =========================================
# TEST DATABASE DATA
# =========================================

@pytest.fixture
def project_data(test_db):
    admin_id = ObjectId()

    manager1_id = ObjectId()
    manager2_id = ObjectId()

    leader1_id = ObjectId()
    member1_id = ObjectId()

    team1_id = ObjectId()
    team2_id = ObjectId()
    team3_id = ObjectId()

    test_db.users.insert_many([
        {
            "_id": admin_id,
            "name": "Admin User",
            "email": "admin@project.test",
            "role": "admin",
            "is_active": True
        },
        {
            "_id": manager1_id,
            "name": "Manager One",
            "email": "manager1@project.test",
            "role": "team_manager",
            "is_active": True
        },
        {
            "_id": manager2_id,
            "name": "Manager Two",
            "email": "manager2@project.test",
            "role": "team_manager",
            "is_active": True
        },
        {
            "_id": leader1_id,
            "name": "Team Leader",
            "email": "leader@project.test",
            "role": "team_leader",
            "is_active": True
        },
        {
            "_id": member1_id,
            "name": "Team Member",
            "email": "member@project.test",
            "role": "member",
            "is_active": True
        }
    ])

    test_db.teams.insert_many([
        {
            "_id": team1_id,
            "name": "Development Team",
            "manager_id": manager1_id,
            "team_leader_id": leader1_id,
            "member_ids": [member1_id],
            "is_active": True
        },
        {
            "_id": team2_id,
            "name": "Testing Team",
            "manager_id": manager1_id,
            "team_leader_id": leader1_id,
            "member_ids": [member1_id],
            "is_active": True
        },
        {
            "_id": team3_id,
            "name": "Other Manager Team",
            "manager_id": manager2_id,
            "team_leader_id": None,
            "member_ids": [],
            "is_active": True
        }
    ])

    return {
        "admin_id": admin_id,
        "manager1_id": manager1_id,
        "manager2_id": manager2_id,
        "leader1_id": leader1_id,
        "member1_id": member1_id,
        "team1_id": team1_id,
        "team2_id": team2_id,
        "team3_id": team3_id
    }


# =========================================
# PROJECT REQUEST HELPER
# =========================================

def create_project(client, data, **overrides):
    payload = {
        "name": "TeamFlow Integration Project",
        "description": "Project workflow integration testing",
        "team_ids": [str(data["team1_id"])],
        "required_skills": [],
        "start_date": (
            datetime.now(timezone.utc) - timedelta(days=1)
        ).isoformat(),
        "deadline": (
            datetime.now(timezone.utc) + timedelta(days=30)
        ).isoformat(),
        "priority": "high"
    }

    payload.update(overrides)

    return client.post(BASE_URL, json=payload)


def create_manager_project(client, data, **overrides):
    return create_project(
        client,
        data,
        **overrides
    )


# =========================================
# PROJECT CREATION TESTS
# =========================================

def test_team_manager_can_create_own_project(
    project_data,
    authenticated_client
):
    data = project_data

    manager_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    response = create_manager_project(
        manager_client,
        data
    )

    assert response.status_code == 201

    result = response.json()

    assert result["name"] == "TeamFlow Integration Project"
    assert result["manager_id"] == str(data["manager1_id"])
    assert result["created_by"] == str(data["manager1_id"])
    assert result["team_ids"] == [str(data["team1_id"])]
    assert result["status"] == "planning"
    assert result["progress"] == 0


def test_admin_can_create_project_for_manager(
    project_data,
    authenticated_client
):
    data = project_data

    admin_client = authenticated_client(
        data["admin_id"],
        "admin"
    )

    response = create_project(
        admin_client,
        data,
        manager_id=str(data["manager1_id"])
    )

    assert response.status_code == 201

    result = response.json()

    assert result["manager_id"] == str(data["manager1_id"])
    assert result["created_by"] == str(data["admin_id"])


def test_admin_cannot_create_project_without_manager(
    project_data,
    authenticated_client
):
    data = project_data

    admin_client = authenticated_client(
        data["admin_id"],
        "admin"
    )

    response = create_project(
        admin_client,
        data
    )

    assert response.status_code == 400


@pytest.mark.parametrize(
    "role",
    ["team_leader", "member"]
)
def test_team_leader_and_member_cannot_create_project(
    project_data,
    authenticated_client,
    role
):
    data = project_data

    user_id = (
        data["leader1_id"]
        if role == "team_leader"
        else data["member1_id"]
    )

    user_client = authenticated_client(user_id, role)

    response = create_project(user_client, data)

    assert response.status_code == 403


def test_manager_cannot_assign_project_to_another_manager(
    project_data,
    authenticated_client
):
    data = project_data

    manager_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    response = create_project(
        manager_client,
        data,
        manager_id=str(data["manager2_id"])
    )

    assert response.status_code == 403


def test_manager_cannot_assign_another_managers_team(
    project_data,
    authenticated_client
):
    data = project_data

    manager_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    response = create_project(
        manager_client,
        data,
        team_ids=[str(data["team3_id"])]
    )

    assert response.status_code == 403


def test_project_cannot_be_created_with_duplicate_teams(
    project_data,
    authenticated_client
):
    data = project_data

    manager_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    response = create_project(
        manager_client,
        data,
        team_ids=[
            str(data["team1_id"]),
            str(data["team1_id"])
        ]
    )

    assert response.status_code == 422


# =========================================
# PROJECT UPDATE TESTS
# =========================================

def test_manager_can_update_own_project(
    project_data,
    authenticated_client
):
    data = project_data

    manager_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    create_response = create_project(manager_client, data)

    assert create_response.status_code == 201

    project_id = create_response.json()["id"]

    response = manager_client.put(
        f"{BASE_URL}{project_id}",
        json={
            "name": "Updated TeamFlow Project",
            "description": "Updated project description"
        }
    )

    assert response.status_code == 200

    result = response.json()

    assert result["name"] == "Updated TeamFlow Project"
    assert result["description"] == "Updated project description"


def test_manager_cannot_update_another_managers_project(
    project_data,
    authenticated_client
):
    data = project_data

    manager1_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    manager2_client = authenticated_client(
        data["manager2_id"],
        "team_manager"
    )

    create_response = create_project(manager1_client, data)

    project_id = create_response.json()["id"]

    response = manager2_client.put(
        f"{BASE_URL}{project_id}",
        json={"name": "Unauthorized Update"}
    )

    assert response.status_code == 403


def test_manager_cannot_update_project_without_fields(
    project_data,
    authenticated_client
):
    data = project_data

    manager_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    create_response = create_project(manager_client, data)

    project_id = create_response.json()["id"]

    response = manager_client.put(
        f"{BASE_URL}{project_id}",
        json={}
    )

    assert response.status_code == 400


# =========================================
# PROJECT STATUS AND PROGRESS TESTS
# =========================================

def test_manager_can_update_project_status(
    project_data,
    authenticated_client
):
    data = project_data

    manager_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    create_response = create_project(manager_client, data)

    project_id = create_response.json()["id"]

    response = manager_client.patch(
        f"{BASE_URL}{project_id}/status",
        json={"status": "completed"}
    )

    assert response.status_code == 200

    result = response.json()

    assert result["status"] == "completed"
    assert result["progress"] == 100


def test_manager_can_update_project_progress(
    project_data,
    authenticated_client
):
    data = project_data

    manager_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    create_response = create_project(manager_client, data)

    project_id = create_response.json()["id"]

    response = manager_client.patch(
        f"{BASE_URL}{project_id}/progress",
        json={"progress": 60}
    )

    assert response.status_code == 200

    result = response.json()

    assert result["progress"] == 60
    assert result["status"] == "planning"


def test_project_progress_cannot_exceed_100(
    project_data,
    authenticated_client
):
    data = project_data

    manager_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    create_response = create_project(manager_client, data)

    project_id = create_response.json()["id"]

    response = manager_client.patch(
        f"{BASE_URL}{project_id}/progress",
        json={"progress": 110}
    )

    assert response.status_code == 422


def test_team_leader_cannot_update_project_progress(
    project_data,
    authenticated_client
):
    data = project_data

    manager_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    leader_client = authenticated_client(
        data["leader1_id"],
        "team_leader"
    )

    create_response = create_project(manager_client, data)

    project_id = create_response.json()["id"]

    response = leader_client.patch(
        f"{BASE_URL}{project_id}/progress",
        json={"progress": 50}
    )

    assert response.status_code == 403


# =========================================
# PROJECT TEAM ASSIGNMENT TESTS
# =========================================

def test_manager_can_update_project_teams(
    project_data,
    authenticated_client
):
    data = project_data

    manager_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    create_response = create_project(manager_client, data)

    project_id = create_response.json()["id"]

    response = manager_client.put(
        f"{BASE_URL}{project_id}/teams",
        json={
            "team_ids": [str(data["team2_id"])]
        }
    )

    assert response.status_code == 200

    assert response.json()["team_ids"] == [
        str(data["team2_id"])
    ]


def test_manager_cannot_assign_another_managers_team_to_project(
    project_data,
    authenticated_client
):
    data = project_data

    manager_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    create_response = create_project(manager_client, data)

    project_id = create_response.json()["id"]

    response = manager_client.put(
        f"{BASE_URL}{project_id}/teams",
        json={
            "team_ids": [str(data["team3_id"])]
        }
    )

    assert response.status_code == 403


# =========================================
# PROJECT LISTING TESTS
# =========================================

def test_manager_sees_only_own_projects(
    project_data,
    authenticated_client
):
    data = project_data

    manager1_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    manager2_client = authenticated_client(
        data["manager2_id"],
        "team_manager"
    )

    first_project = create_project(
        manager1_client,
        data
    )

    second_project = create_project(
        manager2_client,
        data,
        team_ids=[str(data["team3_id"])]
    )

    assert first_project.status_code == 201
    assert second_project.status_code == 201

    response = manager1_client.get(BASE_URL)

    assert response.status_code == 200

    result = response.json()

    assert result["total"] == 1

    assert result["items"][0]["manager_id"] == str(
        data["manager1_id"]
    )


def test_admin_can_see_all_projects(
    project_data,
    authenticated_client
):
    data = project_data

    admin_client = authenticated_client(
        data["admin_id"],
        "admin"
    )

    manager1_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    manager2_client = authenticated_client(
        data["manager2_id"],
        "team_manager"
    )

    create_project(manager1_client, data)

    create_project(
        manager2_client,
        data,
        team_ids=[str(data["team3_id"])]
    )

    response = admin_client.get(BASE_URL)

    assert response.status_code == 200
    assert response.json()["total"] == 2


# =========================================
# PROJECT DELETE TEST
# =========================================

def test_manager_can_delete_own_project(
    project_data,
    authenticated_client
):
    data = project_data

    manager_client = authenticated_client(
        data["manager1_id"],
        "team_manager"
    )

    create_response = create_project(manager_client, data)

    project_id = create_response.json()["id"]

    delete_response = manager_client.delete(
        f"{BASE_URL}{project_id}"
    )

    assert delete_response.status_code == 200

    assert delete_response.json()["message"] == (
        "Project deleted successfully"
    )

    get_response = manager_client.get(
        f"{BASE_URL}{project_id}"
    )

    assert get_response.status_code == 404
