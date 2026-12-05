
from bson import ObjectId
import pytest

from app.main import app
from app.core.dependencies import get_current_user


# --------------------------------------------------
# Authenticated test client
# --------------------------------------------------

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
            "_id": ObjectId(str(user_id)),
            "name": f"Test {role}",
            "full_name": f"Test {role}",
            "email": f"{role}-{user_id}@teamflow.test",
            "role": role,
            "is_active": True,
        }
        return AuthenticatedTestClient(client, user)

    return authenticate


# --------------------------------------------------
# Test data
# --------------------------------------------------

@pytest.fixture
def team_data(test_db):
    admin_id = ObjectId()
    manager_id = ObjectId()
    other_manager_id = ObjectId()

    leader_id = ObjectId()
    replacement_leader_id = ObjectId()
    other_leader_id = ObjectId()

    member_id = ObjectId()
    second_member_id = ObjectId()
    inactive_member_id = ObjectId()
    manager_as_member_id = ObjectId()

    team_id = ObjectId()
    other_team_id = ObjectId()
    inactive_team_id = ObjectId()

    users = [
        {
            "_id": admin_id,
            "name": "Admin User",
            "full_name": "Admin User",
            "email": "admin@teamflow.test",
            "role": "admin",
            "is_active": True,
        },
        {
            "_id": manager_id,
            "name": "Manager One",
            "full_name": "Manager One",
            "email": "manager1@teamflow.test",
            "role": "team_manager",
            "is_active": True,
        },
        {
            "_id": other_manager_id,
            "name": "Manager Two",
            "full_name": "Manager Two",
            "email": "manager2@teamflow.test",
            "role": "team_manager",
            "is_active": True,
        },
        {
            "_id": leader_id,
            "name": "Leader One",
            "full_name": "Leader One",
            "email": "leader1@teamflow.test",
            "role": "team_leader",
            "is_active": True,
        },
        {
            "_id": replacement_leader_id,
            "name": "Leader Two",
            "full_name": "Leader Two",
            "email": "leader2@teamflow.test",
            "role": "team_leader",
            "is_active": True,
        },
        {
            "_id": other_leader_id,
            "name": "Leader Three",
            "full_name": "Leader Three",
            "email": "leader3@teamflow.test",
            "role": "team_leader",
            "is_active": True,
        },
        {
            "_id": member_id,
            "name": "Member One",
            "full_name": "Member One",
            "email": "member1@teamflow.test",
            "role": "member",
            "is_active": True,
        },
        {
            "_id": second_member_id,
            "name": "Member Two",
            "full_name": "Member Two",
            "email": "member2@teamflow.test",
            "role": "member",
            "is_active": True,
        },
        {
            "_id": inactive_member_id,
            "name": "Inactive Member",
            "full_name": "Inactive Member",
            "email": "inactive@teamflow.test",
            "role": "member",
            "is_active": False,
        },
        {
            "_id": manager_as_member_id,
            "name": "Manager Not Member",
            "full_name": "Manager Not Member",
            "email": "manager-member@teamflow.test",
            "role": "team_manager",
            "is_active": True,
        },
    ]

    test_db["users"].insert_many(users)

    now = __import__("datetime").datetime.now(
        __import__("datetime").timezone.utc
    )

    teams = [
        {
            "_id": team_id,
            "name": "Alpha Team",
            "description": "Main test team",
            "manager_id": manager_id,
            "team_leader_id": leader_id,
            "member_ids": [member_id],
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "_id": other_team_id,
            "name": "Beta Team",
            "description": "Other manager team",
            "manager_id": other_manager_id,
            "team_leader_id": other_leader_id,
            "member_ids": [second_member_id],
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "_id": inactive_team_id,
            "name": "Inactive Team",
            "description": "Inactive test team",
            "manager_id": manager_id,
            "team_leader_id": replacement_leader_id,
            "member_ids": [],
            "is_active": False,
            "created_at": now,
            "updated_at": now,
        },
    ]

    test_db["teams"].insert_many(teams)

    return {
        "admin_id": admin_id,
        "manager_id": manager_id,
        "other_manager_id": other_manager_id,
        "leader_id": leader_id,
        "replacement_leader_id": replacement_leader_id,
        "other_leader_id": other_leader_id,
        "member_id": member_id,
        "second_member_id": second_member_id,
        "inactive_member_id": inactive_member_id,
        "manager_as_member_id": manager_as_member_id,
        "team_id": team_id,
        "other_team_id": other_team_id,
        "inactive_team_id": inactive_team_id,
    }


# --------------------------------------------------
# Helpers
# --------------------------------------------------

def team_payload(manager_id, leader_id, name="New Team"):
    return {
        "name": name,
        "description": "Team workflow integration test",
        "manager_id": str(manager_id),
        "team_leader_id": str(leader_id),
    }


def create_team(client, manager_id, leader_id, name="Created Team"):
    response = client.post(
        "/api/v1/teams",
        json=team_payload(manager_id, leader_id, name),
    )
    assert response.status_code == 201, response.text
    return response.json()


# --------------------------------------------------
# Team creation
# --------------------------------------------------

def test_admin_can_create_team(
    authenticated_client, team_data
):
    data = team_data
    admin = authenticated_client(data["admin_id"], "admin")

    response = admin.post(
        "/api/v1/teams",
        json=team_payload(data["manager_id"], data["leader_id"]),
    )

    assert response.status_code == 201, response.text

    result = response.json()
    assert result["name"] == "New Team"
    assert result["manager_id"] == str(data["manager_id"])
    assert result["team_leader_id"] == str(data["leader_id"])
    assert result["member_ids"] == []
    assert result["is_active"] is True


def test_manager_can_create_own_team(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.post(
        "/api/v1/teams",
        json=team_payload(data["manager_id"], data["replacement_leader_id"]),
    )

    assert response.status_code == 201, response.text
    assert response.json()["manager_id"] == str(data["manager_id"])


def test_manager_cannot_create_team_for_another_manager(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.post(
        "/api/v1/teams",
        json=team_payload(data["other_manager_id"], data["leader_id"]),
    )

    assert response.status_code == 403


@pytest.mark.parametrize("role", ["team_leader", "member"])
def test_team_leader_and_member_cannot_create_team(
    authenticated_client, team_data, role
):
    data = team_data
    user_id = (
        data["leader_id"] if role == "team_leader"
        else data["member_id"]
    )
    user = authenticated_client(user_id, role)

    response = user.post(
        "/api/v1/teams",
        json=team_payload(data["manager_id"], data["replacement_leader_id"]),
    )

    assert response.status_code == 403


def test_create_team_rejects_invalid_manager(
    authenticated_client, team_data
):
    data = team_data
    admin = authenticated_client(data["admin_id"], "admin")

    response = admin.post(
        "/api/v1/teams",
        json=team_payload(ObjectId(), data["leader_id"]),
    )

    assert response.status_code == 404


def test_create_team_rejects_invalid_team_leader(
    authenticated_client, team_data
):
    data = team_data
    admin = authenticated_client(data["admin_id"], "admin")

    response = admin.post(
        "/api/v1/teams",
        json=team_payload(data["manager_id"], data["member_id"]),
    )

    assert response.status_code == 404


# --------------------------------------------------
# Team listing and access
# --------------------------------------------------

def test_admin_can_list_all_teams(
    authenticated_client, team_data
):
    data = team_data
    admin = authenticated_client(data["admin_id"], "admin")

    response = admin.get("/api/v1/teams")

    assert response.status_code == 200
    assert response.json()["total"] == 3


def test_manager_sees_only_own_teams(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.get("/api/v1/teams")

    assert response.status_code == 200
    result = response.json()

    assert result["total"] == 2
    assert all(
        team["manager_id"] == str(data["manager_id"])
        for team in result["items"]
    )


def test_team_leader_sees_only_assigned_teams(
    authenticated_client, team_data
):
    data = team_data
    leader = authenticated_client(data["leader_id"], "team_leader")

    response = leader.get("/api/v1/teams")

    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["id"] == str(data["team_id"])


def test_member_sees_only_teams_they_belong_to(
    authenticated_client, team_data
):
    data = team_data
    member = authenticated_client(data["member_id"], "member")

    response = member.get("/api/v1/teams")

    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["id"] == str(data["team_id"])


def test_manager_cannot_access_another_managers_team(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.get(
        f"/api/v1/teams/{data['other_team_id']}"
    )

    assert response.status_code == 403


def test_team_leader_cannot_access_another_team(
    authenticated_client, team_data
):
    data = team_data
    leader = authenticated_client(data["leader_id"], "team_leader")

    response = leader.get(
        f"/api/v1/teams/{data['other_team_id']}"
    )

    assert response.status_code == 403


def test_member_cannot_access_team_they_do_not_belong_to(
    authenticated_client, team_data
):
    data = team_data
    member = authenticated_client(data["member_id"], "member")

    response = member.get(
        f"/api/v1/teams/{data['other_team_id']}"
    )

    assert response.status_code == 403


# --------------------------------------------------
# Team details update
# --------------------------------------------------

def test_manager_can_update_own_team(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.put(
        f"/api/v1/teams/{data['team_id']}",
        json={
            "name": "Updated Alpha Team",
            "description": "Updated description",
        },
    )

    assert response.status_code == 200, response.text
    assert response.json()["name"] == "Updated Alpha Team"
    assert response.json()["description"] == "Updated description"


def test_manager_cannot_update_another_managers_team(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.put(
        f"/api/v1/teams/{data['other_team_id']}",
        json={"name": "Unauthorized Update"},
    )

    assert response.status_code == 403


def test_team_leader_cannot_update_team_details(
    authenticated_client, team_data
):
    data = team_data
    leader = authenticated_client(data["leader_id"], "team_leader")

    response = leader.put(
        f"/api/v1/teams/{data['team_id']}",
        json={"name": "Leader Update"},
    )

    assert response.status_code == 403


def test_update_team_rejects_empty_payload(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.put(
        f"/api/v1/teams/{data['team_id']}",
        json={},
    )

    assert response.status_code == 400


# --------------------------------------------------
# Team Leader assignment
# --------------------------------------------------

def test_manager_can_replace_team_leader(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.patch(
        f"/api/v1/teams/{data['team_id']}/leader",
        json={"team_leader_id": str(data["replacement_leader_id"])},
    )

    assert response.status_code == 200, response.text
    assert response.json()["team_leader_id"] == str(
        data["replacement_leader_id"]
    )


def test_team_leader_cannot_assign_another_leader(
    authenticated_client, team_data
):
    data = team_data
    leader = authenticated_client(data["leader_id"], "team_leader")

    response = leader.patch(
        f"/api/v1/teams/{data['team_id']}/leader",
        json={"team_leader_id": str(data["replacement_leader_id"])},
    )

    assert response.status_code == 403


def test_team_leader_cannot_be_added_as_member(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.put(
        f"/api/v1/teams/{data['team_id']}/members",
        json={"member_ids": [str(data["leader_id"])]},
    )

    assert response.status_code == 400


# --------------------------------------------------
# Team member management
# --------------------------------------------------

def test_manager_can_replace_team_members(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.put(
        f"/api/v1/teams/{data['team_id']}/members",
        json={
            "member_ids": [
                str(data["member_id"]),
                str(data["second_member_id"]),
            ]
        },
    )

    assert response.status_code == 200, response.text
    assert set(response.json()["member_ids"]) == {
        str(data["member_id"]),
        str(data["second_member_id"]),
    }


def test_member_list_rejects_duplicate_ids(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.put(
        f"/api/v1/teams/{data['team_id']}/members",
        json={
            "member_ids": [
                str(data["member_id"]),
                str(data["member_id"]),
            ]
        },
    )

    assert response.status_code == 422


def test_member_list_rejects_inactive_user(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.put(
        f"/api/v1/teams/{data['team_id']}/members",
        json={"member_ids": [str(data["inactive_member_id"])]},
    )

    assert response.status_code == 400


def test_member_list_rejects_non_member_role(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.put(
        f"/api/v1/teams/{data['team_id']}/members",
        json={"member_ids": [str(data["manager_as_member_id"])]},
    )

    assert response.status_code == 400


def test_team_leader_cannot_manage_team_members(
    authenticated_client, team_data
):
    data = team_data
    leader = authenticated_client(data["leader_id"], "team_leader")

    response = leader.put(
        f"/api/v1/teams/{data['team_id']}/members",
        json={"member_ids": [str(data["second_member_id"])]},
    )

    assert response.status_code == 403


def test_manager_can_add_individual_member(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.post(
        f"/api/v1/teams/{data['team_id']}/members/{data['second_member_id']}"
    )

    assert response.status_code == 200, response.text
    assert str(data["second_member_id"]) in response.json()["member_ids"]


def test_adding_same_member_twice_does_not_duplicate(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    url = (
        f"/api/v1/teams/{data['team_id']}"
        f"/members/{data['second_member_id']}"
    )

    first = manager.post(url)
    second = manager.post(url)

    assert first.status_code == 200
    assert second.status_code == 200
    assert second.json()["member_ids"].count(
        str(data["second_member_id"])
    ) == 1


def test_manager_can_remove_team_member(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.delete(
        f"/api/v1/teams/{data['team_id']}/members/{data['member_id']}"
    )

    assert response.status_code == 200, response.text
    assert str(data["member_id"]) not in response.json()["member_ids"]


def test_removing_unassigned_member_returns_404(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.delete(
        f"/api/v1/teams/{data['team_id']}/members/{data['second_member_id']}"
    )

    assert response.status_code == 404


# --------------------------------------------------
# Team status
# --------------------------------------------------

def test_manager_can_deactivate_own_team(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.patch(
        f"/api/v1/teams/{data['team_id']}/status",
        json={"is_active": False},
    )

    assert response.status_code == 200, response.text
    assert response.json()["is_active"] is False


def test_manager_can_reactivate_own_team(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.patch(
        f"/api/v1/teams/{data['inactive_team_id']}/status",
        json={"is_active": True},
    )

    assert response.status_code == 200, response.text
    assert response.json()["is_active"] is True


def test_manager_cannot_change_another_managers_team_status(
    authenticated_client, team_data
):
    data = team_data
    manager = authenticated_client(data["manager_id"], "team_manager")

    response = manager.patch(
        f"/api/v1/teams/{data['other_team_id']}/status",
        json={"is_active": False},
    )

    assert response.status_code == 403


def test_team_leader_cannot_change_team_status(
    authenticated_client, team_data
):
    data = team_data
    leader = authenticated_client(data["leader_id"], "team_leader")

    response = leader.patch(
        f"/api/v1/teams/{data['team_id']}/status",
        json={"is_active": False},
    )

    assert response.status_code == 403
