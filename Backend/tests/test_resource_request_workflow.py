
from datetime import datetime, timezone

import pytest
from bson import ObjectId

from app.main import app
from app.core.dependencies import get_current_user


BASE_URL = "/api/v1/resource-requests"


# =========================================
# TEST DATA
# =========================================

@pytest.fixture
def resource_data(test_db):
    """Create isolated users, teams, projects and skills."""

    admin_id = ObjectId()
    manager_id = ObjectId()
    other_manager_id = ObjectId()

    leader_id = ObjectId()
    other_leader_id = ObjectId()

    member_id = ObjectId()

    skill_id = ObjectId()
    inactive_skill_id = ObjectId()

    team_id = ObjectId()
    other_team_id = ObjectId()

    project_id = ObjectId()
    other_project_id = ObjectId()

    users = [
        {
            "_id": admin_id,
            "name": "Admin User",
            "email": "admin@test.com",
            "role": "admin",
            "is_active": True,
        },
        {
            "_id": manager_id,
            "name": "Manager One",
            "email": "manager1@test.com",
            "role": "team_manager",
            "is_active": True,
        },
        {
            "_id": other_manager_id,
            "name": "Manager Two",
            "email": "manager2@test.com",
            "role": "team_manager",
            "is_active": True,
        },
        {
            "_id": leader_id,
            "name": "Leader One",
            "email": "leader1@test.com",
            "role": "team_leader",
            "is_active": True,
        },
        {
            "_id": other_leader_id,
            "name": "Leader Two",
            "email": "leader2@test.com",
            "role": "team_leader",
            "is_active": True,
        },
        {
            "_id": member_id,
            "name": "Member One",
            "email": "member@test.com",
            "role": "member",
            "is_active": True,
        },
    ]

    test_db["users"].insert_many(users)

    test_db["skills"].insert_many([
        {
            "_id": skill_id,
            "name": "React",
            "is_active": True,
        },
        {
            "_id": inactive_skill_id,
            "name": "Inactive Skill",
            "is_active": False,
        },
    ])

    test_db["teams"].insert_many([
        {
            "_id": team_id,
            "name": "Frontend Team",
            "manager_id": manager_id,
            "team_leader_id": leader_id,
            "member_ids": [member_id],
            "is_active": True,
        },
        {
            "_id": other_team_id,
            "name": "Backend Team",
            "manager_id": other_manager_id,
            "team_leader_id": other_leader_id,
            "member_ids": [],
            "is_active": True,
        },
    ])

    test_db["projects"].insert_many([
        {
            "_id": project_id,
            "name": "Frontend Project",
            "manager_id": manager_id,
            "team_ids": [team_id],
        },
        {
            "_id": other_project_id,
            "name": "Backend Project",
            "manager_id": other_manager_id,
            "team_ids": [other_team_id],
        },
    ])

    return {
        "admin_id": admin_id,
        "manager_id": manager_id,
        "other_manager_id": other_manager_id,
        "leader_id": leader_id,
        "other_leader_id": other_leader_id,
        "member_id": member_id,
        "skill_id": skill_id,
        "inactive_skill_id": inactive_skill_id,
        "team_id": team_id,
        "other_team_id": other_team_id,
        "project_id": project_id,
        "other_project_id": other_project_id,
    }


# =========================================
# AUTHENTICATED REQUEST HELPER
# =========================================

def authenticated_request(
    client,
    role,
    user_id,
    method,
    url,
    **kwargs
):
    """Send a request using the specified authenticated user."""

    user = {
        "_id": user_id,
        "name": f"Test {role}",
        "email": f"{role}@test.com",
        "role": role,
        "is_active": True,
    }

    app.dependency_overrides[get_current_user] = lambda: user

    return getattr(client, method)(url, **kwargs)


def request_payload(data):
    return {
        "project_id": str(data["project_id"]),
        "skill_ids": [str(data["skill_id"])],
        "requested_members": 2,
        "reason": "Need additional developers for this project",
    }


def create_request(client, data):
    return authenticated_request(
        client,
        "team_leader",
        data["leader_id"],
        "post",
        BASE_URL,
        json=request_payload(data),
    )


# =========================================
# CREATE RESOURCE REQUEST
# =========================================

def test_team_leader_can_create_resource_request(
    client, resource_data
):
    data = resource_data

    response = create_request(client, data)

    assert response.status_code == 201

    result = response.json()

    assert result["project_id"] == str(data["project_id"])
    assert result["requested_by"] == str(data["leader_id"])
    assert result["manager_id"] == str(data["manager_id"])
    assert result["skill_ids"] == [str(data["skill_id"])]
    assert result["requested_members"] == 2
    assert result["status"] == "pending"
    assert result["created_at"] is not None
    assert result["updated_at"] is not None


def test_member_cannot_create_resource_request(
    client, resource_data
):
    data = resource_data

    response = authenticated_request(
        client,
        "member",
        data["member_id"],
        "post",
        BASE_URL,
        json=request_payload(data),
    )

    assert response.status_code == 403


def test_manager_cannot_create_resource_request(
    client, resource_data
):
    data = resource_data

    response = authenticated_request(
        client,
        "team_manager",
        data["manager_id"],
        "post",
        BASE_URL,
        json=request_payload(data),
    )

    assert response.status_code == 403


def test_admin_cannot_create_resource_request(
    client, resource_data
):
    data = resource_data

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "post",
        BASE_URL,
        json=request_payload(data),
    )

    assert response.status_code == 403


def test_invalid_project_id_rejected(
    client, resource_data
):
    data = resource_data
    payload = request_payload(data)
    payload["project_id"] = "invalid-id"

    response = authenticated_request(
        client,
        "team_leader",
        data["leader_id"],
        "post",
        BASE_URL,
        json=payload,
    )

    assert response.status_code == 400


def test_nonexistent_project_rejected(
    client, resource_data
):
    data = resource_data
    payload = request_payload(data)
    payload["project_id"] = str(ObjectId())

    response = authenticated_request(
        client,
        "team_leader",
        data["leader_id"],
        "post",
        BASE_URL,
        json=payload,
    )

    assert response.status_code == 404


def test_team_leader_cannot_request_for_another_team_project(
    client, resource_data
):
    data = resource_data
    payload = request_payload(data)
    payload["project_id"] = str(data["other_project_id"])

    response = authenticated_request(
        client,
        "team_leader",
        data["leader_id"],
        "post",
        BASE_URL,
        json=payload,
    )

    assert response.status_code == 403


def test_inactive_skill_rejected(
    client, resource_data
):
    data = resource_data
    payload = request_payload(data)
    payload["skill_ids"] = [str(data["inactive_skill_id"])]

    response = authenticated_request(
        client,
        "team_leader",
        data["leader_id"],
        "post",
        BASE_URL,
        json=payload,
    )

    assert response.status_code == 400


def test_nonexistent_skill_rejected(
    client, resource_data
):
    data = resource_data
    payload = request_payload(data)
    payload["skill_ids"] = [str(ObjectId())]

    response = authenticated_request(
        client,
        "team_leader",
        data["leader_id"],
        "post",
        BASE_URL,
        json=payload,
    )

    assert response.status_code == 400


def test_duplicate_skill_ids_rejected(
    client, resource_data
):
    data = resource_data
    payload = request_payload(data)

    payload["skill_ids"] = [
        str(data["skill_id"]),
        str(data["skill_id"]),
    ]

    response = authenticated_request(
        client,
        "team_leader",
        data["leader_id"],
        "post",
        BASE_URL,
        json=payload,
    )

    assert response.status_code == 422


def test_invalid_requested_members_rejected(
    client, resource_data
):
    data = resource_data
    payload = request_payload(data)
    payload["requested_members"] = 0

    response = authenticated_request(
        client,
        "team_leader",
        data["leader_id"],
        "post",
        BASE_URL,
        json=payload,
    )

    assert response.status_code == 422


def test_short_reason_rejected(
    client, resource_data
):
    data = resource_data
    payload = request_payload(data)

    # Less than the required 10 characters
    payload["reason"] = "Short"

    response = authenticated_request(
        client,
        "team_leader",
        data["leader_id"],
        "post",
        BASE_URL,
        json=payload,
    )

    assert response.status_code == 422


# =========================================
# LIST RESOURCE REQUESTS
# =========================================

def test_admin_can_list_all_resource_requests(
    client, resource_data, test_db
):
    data = resource_data

    now = datetime.now(timezone.utc)

    test_db["resource_requests"].insert_many([
        {
            "_id": ObjectId(),
            "project_id": data["project_id"],
            "requested_by": data["leader_id"],
            "manager_id": data["manager_id"],
            "skill_ids": [data["skill_id"]],
            "requested_members": 2,
            "reason": "Need frontend developers",
            "status": "pending",
            "created_at": now,
            "updated_at": now,
        },
        {
            "_id": ObjectId(),
            "project_id": data["other_project_id"],
            "requested_by": data["other_leader_id"],
            "manager_id": data["other_manager_id"],
            "skill_ids": [data["skill_id"]],
            "requested_members": 3,
            "reason": "Need backend developers",
            "status": "pending",
            "created_at": now,
            "updated_at": now,
        },
    ])

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "get",
        BASE_URL,
    )

    assert response.status_code == 200
    assert response.json()["total"] == 2


def test_manager_can_only_list_own_requests(
    client, resource_data, test_db
):
    data = resource_data

    now = datetime.now(timezone.utc)

    test_db["resource_requests"].insert_many([
        {
            "_id": ObjectId(),
            "project_id": data["project_id"],
            "requested_by": data["leader_id"],
            "manager_id": data["manager_id"],
            "skill_ids": [data["skill_id"]],
            "requested_members": 2,
            "reason": "Need frontend developers",
            "status": "pending",
            "created_at": now,
            "updated_at": now,
        },
        {
            "_id": ObjectId(),
            "project_id": data["other_project_id"],
            "requested_by": data["other_leader_id"],
            "manager_id": data["other_manager_id"],
            "skill_ids": [data["skill_id"]],
            "requested_members": 3,
            "reason": "Need backend developers",
            "status": "pending",
            "created_at": now,
            "updated_at": now,
        },
    ])

    response = authenticated_request(
        client,
        "team_manager",
        data["manager_id"],
        "get",
        BASE_URL,
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["manager_id"] == str(
        data["manager_id"]
    )


def test_team_leader_can_only_list_own_requests(
    client, resource_data, test_db
):
    data = resource_data

    now = datetime.now(timezone.utc)

    test_db["resource_requests"].insert_many([
        {
            "_id": ObjectId(),
            "project_id": data["project_id"],
            "requested_by": data["leader_id"],
            "manager_id": data["manager_id"],
            "skill_ids": [data["skill_id"]],
            "requested_members": 2,
            "reason": "Need frontend developers",
            "status": "pending",
            "created_at": now,
            "updated_at": now,
        },
        {
            "_id": ObjectId(),
            "project_id": data["other_project_id"],
            "requested_by": data["other_leader_id"],
            "manager_id": data["other_manager_id"],
            "skill_ids": [data["skill_id"]],
            "requested_members": 3,
            "reason": "Need backend developers",
            "status": "pending",
            "created_at": now,
            "updated_at": now,
        },
    ])

    response = authenticated_request(
        client,
        "team_leader",
        data["leader_id"],
        "get",
        BASE_URL,
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["requested_by"] == str(
        data["leader_id"]
    )


def test_member_cannot_list_resource_requests(
    client, resource_data
):
    data = resource_data

    response = authenticated_request(
        client,
        "member",
        data["member_id"],
        "get",
        BASE_URL,
    )

    assert response.status_code == 403


def test_resource_request_list_pagination(
    client, resource_data, test_db
):
    data = resource_data

    now = datetime.now(timezone.utc)

    documents = []

    for _ in range(5):
        documents.append({
            "_id": ObjectId(),
            "project_id": data["project_id"],
            "requested_by": data["leader_id"],
            "manager_id": data["manager_id"],
            "skill_ids": [data["skill_id"]],
            "requested_members": 2,
            "reason": "Need frontend developers",
            "status": "pending",
            "created_at": now,
            "updated_at": now,
        })

    test_db["resource_requests"].insert_many(documents)

    response = authenticated_request(
        client,
        "team_manager",
        data["manager_id"],
        "get",
        BASE_URL,
        params={"skip": 2, "limit": 2},
    )

    assert response.status_code == 200
    assert response.json()["total"] == 5
    assert len(response.json()["items"]) == 2
    assert response.json()["skip"] == 2
    assert response.json()["limit"] == 2


# =========================================
# REVIEW RESOURCE REQUEST
# =========================================

def insert_pending_request(test_db, data):
    """Insert a pending request with all required response fields."""

    request_id = ObjectId()
    now = datetime.now(timezone.utc)

    test_db["resource_requests"].insert_one({
        "_id": request_id,
        "project_id": data["project_id"],
        "requested_by": data["leader_id"],
        "manager_id": data["manager_id"],
        "skill_ids": [data["skill_id"]],
        "requested_members": 2,
        "reason": "Need frontend developers",
        "status": "pending",
        "reviewed_by": None,
        "review_note": None,
        "reviewed_at": None,
        "created_at": now,
        "updated_at": now,
    })

    return request_id


def test_assigned_manager_can_approve_request(
    client, resource_data, test_db
):
    data = resource_data
    request_id = insert_pending_request(test_db, data)

    response = authenticated_request(
        client,
        "team_manager",
        data["manager_id"],
        "patch",
        f"{BASE_URL}/{request_id}/review",
        json={
            "status": "approved",
            "review_note": "Approved for this project",
        },
    )

    assert response.status_code == 200

    result = response.json()

    assert result["status"] == "approved"
    assert result["reviewed_by"] == str(data["manager_id"])
    assert result["review_note"] == "Approved for this project"
    assert result["reviewed_at"] is not None
    assert result["created_at"] is not None
    assert result["updated_at"] is not None


def test_assigned_manager_can_reject_request(
    client, resource_data, test_db
):
    data = resource_data
    request_id = insert_pending_request(test_db, data)

    response = authenticated_request(
        client,
        "team_manager",
        data["manager_id"],
        "patch",
        f"{BASE_URL}/{request_id}/review",
        json={
            "status": "rejected",
            "review_note": "Request not approved",
        },
    )

    assert response.status_code == 200

    result = response.json()

    assert result["status"] == "rejected"
    assert result["reviewed_by"] == str(data["manager_id"])
    assert result["created_at"] is not None
    assert result["updated_at"] is not None


def test_admin_can_approve_request(
    client, resource_data, test_db
):
    data = resource_data
    request_id = insert_pending_request(test_db, data)

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/{request_id}/review",
        json={"status": "approved"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "approved"
    assert response.json()["reviewed_by"] == str(data["admin_id"])


def test_manager_cannot_review_another_managers_request(
    client, resource_data, test_db
):
    data = resource_data
    request_id = insert_pending_request(test_db, data)

    response = authenticated_request(
        client,
        "team_manager",
        data["other_manager_id"],
        "patch",
        f"{BASE_URL}/{request_id}/review",
        json={"status": "approved"},
    )

    assert response.status_code == 403


@pytest.mark.parametrize(
    "role",
    ["team_leader", "member"]
)
def test_unauthorized_roles_cannot_review_request(
    client, resource_data, test_db, role
):
    data = resource_data
    request_id = insert_pending_request(test_db, data)

    user_id = (
        data["leader_id"]
        if role == "team_leader"
        else data["member_id"]
    )

    response = authenticated_request(
        client,
        role,
        user_id,
        "patch",
        f"{BASE_URL}/{request_id}/review",
        json={"status": "approved"},
    )

    assert response.status_code == 403


def test_review_nonexistent_request_returns_404(
    client, resource_data
):
    data = resource_data
    request_id = ObjectId()

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/{request_id}/review",
        json={"status": "approved"},
    )

    assert response.status_code == 404


def test_invalid_request_id_returns_400(
    client, resource_data
):
    data = resource_data

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/invalid-id/review",
        json={"status": "approved"},
    )

    assert response.status_code == 400


def test_already_approved_request_cannot_be_reviewed_again(
    client, resource_data, test_db
):
    data = resource_data
    request_id = insert_pending_request(test_db, data)

    first_response = authenticated_request(
        client,
        "team_manager",
        data["manager_id"],
        "patch",
        f"{BASE_URL}/{request_id}/review",
        json={"status": "approved"},
    )

    assert first_response.status_code == 200

    second_response = authenticated_request(
        client,
        "team_manager",
        data["manager_id"],
        "patch",
        f"{BASE_URL}/{request_id}/review",
        json={"status": "rejected"},
    )

    assert second_response.status_code == 409


def test_already_rejected_request_cannot_be_reviewed_again(
    client, resource_data, test_db
):
    data = resource_data
    request_id = insert_pending_request(test_db, data)

    first_response = authenticated_request(
        client,
        "team_manager",
        data["manager_id"],
        "patch",
        f"{BASE_URL}/{request_id}/review",
        json={"status": "rejected"},
    )

    assert first_response.status_code == 200

    second_response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/{request_id}/review",
        json={"status": "approved"},
    )

    assert second_response.status_code == 409


def test_invalid_review_status_rejected(
    client, resource_data, test_db
):
    data = resource_data
    request_id = insert_pending_request(test_db, data)

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/{request_id}/review",
        json={"status": "pending"},
    )

    assert response.status_code == 422
