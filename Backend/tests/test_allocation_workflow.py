
from datetime import datetime, timezone

import pytest
from bson import ObjectId

from app.main import app
from app.core.dependencies import get_current_user


BASE_URL = "/api/v1/allocations"


# =========================================
# TEST DATA
# =========================================

@pytest.fixture
def allocation_data(test_db):
    """Create isolated users, skills, teams, projects and requests."""

    admin_id = ObjectId()
    manager_id = ObjectId()
    other_manager_id = ObjectId()

    leader_id = ObjectId()
    other_leader_id = ObjectId()

    member_id = ObjectId()
    second_member_id = ObjectId()
    third_member_id = ObjectId()

    skill_id = ObjectId()
    another_skill_id = ObjectId()

    team_id = ObjectId()
    other_team_id = ObjectId()
    inactive_team_id = ObjectId()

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
            "email": "member1@test.com",
            "role": "member",
            "is_active": True,
            "skills": [skill_id],
        },
        {
            "_id": second_member_id,
            "name": "Member Two",
            "email": "member2@test.com",
            "role": "member",
            "is_active": True,
            "skills": [skill_id],
        },
        {
            "_id": third_member_id,
            "name": "Member Three",
            "email": "member3@test.com",
            "role": "member",
            "is_active": True,
            "skills": [],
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
            "_id": another_skill_id,
            "name": "Python",
            "is_active": True,
        },
    ])

    test_db["teams"].insert_many([
        {
            "_id": team_id,
            "name": "Frontend Team",
            "manager_id": manager_id,
            "team_leader_id": leader_id,
            "member_ids": [],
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
        {
            "_id": inactive_team_id,
            "name": "Inactive Team",
            "manager_id": manager_id,
            "team_leader_id": leader_id,
            "member_ids": [],
            "is_active": False,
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
        "second_member_id": second_member_id,
        "third_member_id": third_member_id,
        "skill_id": skill_id,
        "another_skill_id": another_skill_id,
        "team_id": team_id,
        "other_team_id": other_team_id,
        "inactive_team_id": inactive_team_id,
        "project_id": project_id,
        "other_project_id": other_project_id,
    }


# =========================================
# HELPERS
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


def create_approved_request(test_db, data, requested_members=2):
    """Insert an approved resource request."""

    request_id = ObjectId()
    now = datetime.now(timezone.utc)

    test_db["resource_requests"].insert_one({
        "_id": request_id,
        "project_id": data["project_id"],
        "requested_by": data["leader_id"],
        "manager_id": data["manager_id"],
        "skill_ids": [data["skill_id"]],
        "requested_members": requested_members,
        "reason": "Need frontend developers",
        "status": "approved",
        "reviewed_by": data["manager_id"],
        "review_note": "Approved",
        "reviewed_at": now,
        "created_at": now,
        "updated_at": now,
    })

    return request_id


def allocation_payload(data, **overrides):
    payload = {
        "resource_request_id": str(data["request_id"]),
        "project_id": str(data["project_id"]),
        "team_id": str(data["team_id"]),
        "member_ids": [str(data["member_id"])],
        "notes": "Frontend resource allocation",
    }

    payload.update(overrides)

    return payload


def create_allocation(
    client,
    data,
    role="team_manager",
    user_id=None,
    payload=None
):
    if user_id is None:
        user_id = data["manager_id"]

    if payload is None:
        payload = allocation_payload(data)

    return authenticated_request(
        client,
        role,
        user_id,
        "post",
        BASE_URL,
        json=payload,
    )


def insert_allocation(
    test_db,
    data,
    member_ids=None,
    project_id=None,
    team_id=None,
    request_id=None,
    status_value="active",
):
    """Insert an allocation directly for list/detail/update tests."""

    now = datetime.now(timezone.utc)

    if member_ids is None:
        member_ids = [data["member_id"]]

    if project_id is None:
        project_id = data["project_id"]

    if team_id is None:
        team_id = data["team_id"]

    if request_id is None:
        request_id = data["request_id"]

    allocation_id = ObjectId()

    test_db["allocations"].insert_one({
        "_id": allocation_id,
        "allocation_number": f"ALC-TEST-{str(allocation_id)[-6:]}",
        "resource_request_id": request_id,
        "project_id": project_id,
        "team_id": team_id,
        "member_ids": member_ids,
        "allocated_by": data["manager_id"],
        "status": status_value,
        "notes": "Test allocation",
        "created_at": now,
        "updated_at": now,
    })

    return allocation_id


@pytest.fixture
def ready_allocation_data(test_db, allocation_data):
    data = allocation_data

    data["request_id"] = create_approved_request(
        test_db,
        data
    )

    return data


# =========================================
# CREATE ALLOCATION
# =========================================

def test_manager_can_create_allocation(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data

    response = create_allocation(
        client,
        data,
        role="team_manager",
    )

    assert response.status_code == 201

    result = response.json()

    assert result["resource_request_id"] == str(data["request_id"])
    assert result["project_id"] == str(data["project_id"])
    assert result["team_id"] == str(data["team_id"])
    assert result["member_ids"] == [str(data["member_id"])]
    assert result["allocated_by"] == str(data["manager_id"])
    assert result["status"] == "active"
    assert result["allocation_number"] == "ALC-000001"
    assert result["created_at"] is not None
    assert result["updated_at"] is not None

    team = test_db["teams"].find_one({"_id": data["team_id"]})

    assert data["member_id"] in team["member_ids"]


def test_admin_can_create_allocation(
    client, ready_allocation_data
):
    data = ready_allocation_data

    response = create_allocation(
        client,
        data,
        role="admin",
        user_id=data["admin_id"],
    )

    assert response.status_code == 201
    assert response.json()["status"] == "active"
    assert response.json()["allocated_by"] == str(data["admin_id"])


@pytest.mark.parametrize(
    "role",
    ["team_leader", "member"]
)
def test_unauthorized_roles_cannot_create_allocation(
    client, ready_allocation_data, role
):
    data = ready_allocation_data

    user_id = (
        data["leader_id"]
        if role == "team_leader"
        else data["member_id"]
    )

    response = create_allocation(
        client,
        data,
        role=role,
        user_id=user_id,
    )

    assert response.status_code == 403


def test_invalid_resource_request_id_rejected(
    client, ready_allocation_data
):
    data = ready_allocation_data

    payload = allocation_payload(data)
    payload["resource_request_id"] = "invalid-id"

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 400


def test_invalid_project_id_rejected(
    client, ready_allocation_data
):
    data = ready_allocation_data

    payload = allocation_payload(data)
    payload["project_id"] = "invalid-id"

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 400


def test_invalid_team_id_rejected(
    client, ready_allocation_data
):
    data = ready_allocation_data

    payload = allocation_payload(data)
    payload["team_id"] = "invalid-id"

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 400


def test_invalid_member_id_rejected(
    client, ready_allocation_data
):
    data = ready_allocation_data

    payload = allocation_payload(
        data,
        member_ids=["invalid-id"],
    )

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 400


def test_nonexistent_resource_request_returns_404(
    client, ready_allocation_data
):
    data = ready_allocation_data

    payload = allocation_payload(data)
    payload["resource_request_id"] = str(ObjectId())

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 404


def test_pending_resource_request_cannot_be_allocated(
    client, allocation_data, test_db
):
    data = allocation_data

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
        "created_at": now,
        "updated_at": now,
    })

    data["request_id"] = request_id

    response = create_allocation(client, data)

    assert response.status_code == 400


def test_rejected_resource_request_cannot_be_allocated(
    client, allocation_data, test_db
):
    data = allocation_data

    request_id = create_approved_request(test_db, data)

    test_db["resource_requests"].update_one(
        {"_id": request_id},
        {"$set": {"status": "rejected"}}
    )

    data["request_id"] = request_id

    response = create_allocation(client, data)

    assert response.status_code == 400


def test_project_must_match_resource_request(
    client, ready_allocation_data
):
    data = ready_allocation_data

    payload = allocation_payload(data)
    payload["project_id"] = str(data["other_project_id"])

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 400


def test_nonexistent_project_returns_404(
    client, allocation_data, test_db
):
    data = allocation_data

    nonexistent_project_id = ObjectId()
    request_id = ObjectId()
    now = datetime.now(timezone.utc)

    # The resource request itself references the nonexistent project.
    test_db["resource_requests"].insert_one({
        "_id": request_id,
        "project_id": nonexistent_project_id,
        "requested_by": data["leader_id"],
        "manager_id": data["manager_id"],
        "skill_ids": [data["skill_id"]],
        "requested_members": 2,
        "reason": "Need frontend developers",
        "status": "approved",
        "reviewed_by": data["manager_id"],
        "review_note": "Approved",
        "reviewed_at": now,
        "created_at": now,
        "updated_at": now,
    })

    data["request_id"] = request_id

    payload = allocation_payload(
        data,
        project_id=str(nonexistent_project_id),
    )

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Project not found"


def test_nonexistent_team_returns_404(
    client, ready_allocation_data
):
    data = ready_allocation_data

    payload = allocation_payload(data)
    payload["team_id"] = str(ObjectId())

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 404


def test_team_must_be_assigned_to_project(
    client, ready_allocation_data
):
    data = ready_allocation_data

    payload = allocation_payload(data)
    payload["team_id"] = str(data["other_team_id"])

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 400


def test_inactive_team_cannot_receive_allocation(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data

    # Add the inactive team to the project to isolate
    # the inactive-team validation.
    test_db["projects"].update_one(
        {"_id": data["project_id"]},
        {"$addToSet": {"team_ids": data["inactive_team_id"]}}
    )

    payload = allocation_payload(data)
    payload["team_id"] = str(data["inactive_team_id"])

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 400


def test_manager_cannot_allocate_to_another_managers_project(
    client, allocation_data, test_db
):
    data = allocation_data

    # Create an approved request belonging to the other manager.
    request_id = create_approved_request(
        test_db,
        {
            **data,
            "project_id": data["other_project_id"],
            "manager_id": data["other_manager_id"],
            "leader_id": data["other_leader_id"],
            "skill_id": data["skill_id"],
        }
    )

    data["request_id"] = request_id

    payload = allocation_payload(
        data,
        project_id=str(data["other_project_id"]),
        team_id=str(data["other_team_id"]),
    )

    # Manager One attempts to allocate Manager Two's project.
    response = create_allocation(
        client,
        data,
        role="team_manager",
        user_id=data["manager_id"],
        payload=payload,
    )

    assert response.status_code == 403


def test_manager_cannot_allocate_another_managers_request(
    client, allocation_data, test_db
):
    data = allocation_data

    other_request_id = ObjectId()
    now = datetime.now(timezone.utc)

    test_db["resource_requests"].insert_one({
        "_id": other_request_id,
        "project_id": data["project_id"],
        "requested_by": data["leader_id"],
        "manager_id": data["other_manager_id"],
        "skill_ids": [data["skill_id"]],
        "requested_members": 2,
        "reason": "Need frontend developers",
        "status": "approved",
        "created_at": now,
        "updated_at": now,
    })

    data["request_id"] = other_request_id

    response = create_allocation(client, data)

    assert response.status_code == 403


def test_admin_can_allocate_another_managers_request(
    client, allocation_data, test_db
):
    data = allocation_data

    other_request_id = ObjectId()
    now = datetime.now(timezone.utc)

    test_db["resource_requests"].insert_one({
        "_id": other_request_id,
        "project_id": data["project_id"],
        "requested_by": data["leader_id"],
        "manager_id": data["other_manager_id"],
        "skill_ids": [data["skill_id"]],
        "requested_members": 2,
        "reason": "Need frontend developers",
        "status": "approved",
        "created_at": now,
        "updated_at": now,
    })

    data["request_id"] = other_request_id

    response = create_allocation(
        client,
        data,
        role="admin",
        user_id=data["admin_id"],
    )

    assert response.status_code == 201


# =========================================
# MEMBER AND SKILL VALIDATION
# =========================================

def test_inactive_member_cannot_be_allocated(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data

    test_db["users"].update_one(
        {"_id": data["member_id"]},
        {"$set": {"is_active": False}}
    )

    response = create_allocation(client, data)

    assert response.status_code == 400


def test_non_member_role_cannot_be_allocated(
    client, ready_allocation_data
):
    data = ready_allocation_data

    payload = allocation_payload(
        data,
        member_ids=[str(data["leader_id"])],
    )

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 400


def test_member_without_required_skill_cannot_be_allocated(
    client, ready_allocation_data
):
    data = ready_allocation_data

    payload = allocation_payload(
        data,
        member_ids=[str(data["third_member_id"])],
    )

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 400
    assert "missing_skill_ids" in response.json()["detail"]


def test_duplicate_member_ids_rejected_by_schema(
    client, ready_allocation_data
):
    data = ready_allocation_data

    payload = allocation_payload(
        data,
        member_ids=[
            str(data["member_id"]),
            str(data["member_id"]),
        ],
    )

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 422


def test_empty_member_list_rejected(
    client, ready_allocation_data
):
    data = ready_allocation_data

    payload = allocation_payload(
        data,
        member_ids=[],
    )

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 422


def test_allocation_requires_skill_coverage_across_members(
    client, ready_allocation_data
):
    data = ready_allocation_data

    # Member one has React. Member three has no skills.
    # Member one covers the required React skill.
    payload = allocation_payload(
        data,
        member_ids=[
            str(data["member_id"]),
            str(data["third_member_id"]),
        ],
    )

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 201


# =========================================
# DUPLICATE ALLOCATION AND MEMBER LIMIT
# =========================================

def test_member_cannot_be_allocated_twice_to_same_project(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data

    insert_allocation(
        test_db,
        data,
        member_ids=[data["member_id"]],
    )

    response = create_allocation(client, data)

    assert response.status_code == 409


def test_allocation_cannot_exceed_approved_member_limit(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data

    # Give the third member the required skill.
    # This ensures the final request fails because of the
    # approved member limit, not because of skill validation.
    test_db["users"].update_one(
        {"_id": data["third_member_id"]},
        {"$set": {"skills": [data["skill_id"]]}}
    )

    # First allocation consumes one approved member slot.
    insert_allocation(
        test_db,
        data,
        member_ids=[data["member_id"]],
    )

    # Second member is different and has the required skill.
    payload = allocation_payload(
        data,
        member_ids=[str(data["second_member_id"])],
    )

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 201

    # Third member has the required skill, but allocating
    # this member would exceed the approved limit of two.
    payload = allocation_payload(
        data,
        member_ids=[str(data["third_member_id"])],
    )

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 400


def test_allocation_reference_increments(
    client, ready_allocation_data
):
    data = ready_allocation_data

    first_response = create_allocation(client, data)

    assert first_response.status_code == 201
    assert first_response.json()["allocation_number"] == "ALC-000001"

    second_payload = allocation_payload(
        data,
        member_ids=[str(data["second_member_id"])],
    )

    second_response = create_allocation(
        client,
        data,
        payload=second_payload,
    )

    assert second_response.status_code == 201
    assert second_response.json()["allocation_number"] == "ALC-000002"


def test_allocation_notes_are_trimmed(
    client, ready_allocation_data
):
    data = ready_allocation_data

    payload = allocation_payload(
        data,
        notes="  Important frontend allocation  ",
    )

    response = create_allocation(
        client,
        data,
        payload=payload,
    )

    assert response.status_code == 201
    assert response.json()["notes"] == "Important frontend allocation"


# =========================================
# LIST ALLOCATIONS
# =========================================

def test_admin_can_list_all_allocations(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data

    insert_allocation(test_db, data)

    other_data = {
        **data,
        "request_id": create_approved_request(
            test_db,
            {
                **data,
                "project_id": data["other_project_id"],
                "manager_id": data["other_manager_id"],
            }
        ),
    }

    insert_allocation(
        test_db,
        other_data,
        project_id=data["other_project_id"],
        team_id=data["other_team_id"],
        request_id=other_data["request_id"],
        member_ids=[data["second_member_id"]],
    )

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "get",
        BASE_URL,
    )

    assert response.status_code == 200
    assert response.json()["total"] == 2
    assert len(response.json()["items"]) == 2


def test_manager_can_only_list_own_project_allocations(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data

    insert_allocation(test_db, data)

    other_request_id = create_approved_request(
        test_db,
        {
            **data,
            "project_id": data["other_project_id"],
            "manager_id": data["other_manager_id"],
        }
    )

    insert_allocation(
        test_db,
        data,
        project_id=data["other_project_id"],
        team_id=data["other_team_id"],
        request_id=other_request_id,
        member_ids=[data["second_member_id"]],
    )

    response = authenticated_request(
        client,
        "team_manager",
        data["manager_id"],
        "get",
        BASE_URL,
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["project_id"] == str(
        data["project_id"]
    )


def test_team_leader_can_only_list_own_team_allocations(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data

    insert_allocation(test_db, data)

    other_request_id = create_approved_request(
        test_db,
        {
            **data,
            "project_id": data["other_project_id"],
            "manager_id": data["other_manager_id"],
        }
    )

    insert_allocation(
        test_db,
        data,
        project_id=data["other_project_id"],
        team_id=data["other_team_id"],
        request_id=other_request_id,
        member_ids=[data["second_member_id"]],
    )

    response = authenticated_request(
        client,
        "team_leader",
        data["leader_id"],
        "get",
        BASE_URL,
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["team_id"] == str(
        data["team_id"]
    )


def test_member_can_only_list_own_allocations(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data

    insert_allocation(
        test_db,
        data,
        member_ids=[data["member_id"]],
    )

    insert_allocation(
        test_db,
        data,
        member_ids=[data["second_member_id"]],
    )

    response = authenticated_request(
        client,
        "member",
        data["member_id"],
        "get",
        BASE_URL,
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["items"][0]["member_ids"] == [
        str(data["member_id"])
    ]


def test_unauthorized_role_cannot_list_allocations(
    client, ready_allocation_data
):
    data = ready_allocation_data

    response = authenticated_request(
        client,
        "guest",
        ObjectId(),
        "get",
        BASE_URL,
    )

    assert response.status_code == 403


def test_allocation_list_pagination(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data

    for _ in range(5):
        insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "get",
        BASE_URL,
        params={"skip": 2, "limit": 2},
    )

    assert response.status_code == 200
    assert response.json()["total"] == 5
    assert len(response.json()["items"]) == 2
    assert response.json()["skip"] == 2
    assert response.json()["limit"] == 2


def test_invalid_allocation_pagination_rejected(
    client, ready_allocation_data
):
    data = ready_allocation_data

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "get",
        BASE_URL,
        params={"skip": -1},
    )

    assert response.status_code == 422


# =========================================
# GET ALLOCATION BY ID
# =========================================

def test_admin_can_get_allocation(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "get",
        f"{BASE_URL}/{allocation_id}",
    )

    assert response.status_code == 200
    assert response.json()["id"] == str(allocation_id)


def test_manager_can_get_own_allocation(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "team_manager",
        data["manager_id"],
        "get",
        f"{BASE_URL}/{allocation_id}",
    )

    assert response.status_code == 200


def test_manager_cannot_get_another_managers_allocation(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data

    other_request_id = create_approved_request(
        test_db,
        {
            **data,
            "project_id": data["other_project_id"],
            "manager_id": data["other_manager_id"],
        }
    )

    allocation_id = insert_allocation(
        test_db,
        data,
        project_id=data["other_project_id"],
        team_id=data["other_team_id"],
        request_id=other_request_id,
    )

    response = authenticated_request(
        client,
        "team_manager",
        data["manager_id"],
        "get",
        f"{BASE_URL}/{allocation_id}",
    )

    assert response.status_code == 403


def test_team_leader_can_get_own_team_allocation(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "team_leader",
        data["leader_id"],
        "get",
        f"{BASE_URL}/{allocation_id}",
    )

    assert response.status_code == 200


def test_member_can_get_own_allocation(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "member",
        data["member_id"],
        "get",
        f"{BASE_URL}/{allocation_id}",
    )

    assert response.status_code == 200


def test_member_cannot_get_another_members_allocation(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data

    allocation_id = insert_allocation(
        test_db,
        data,
        member_ids=[data["second_member_id"]],
    )

    response = authenticated_request(
        client,
        "member",
        data["member_id"],
        "get",
        f"{BASE_URL}/{allocation_id}",
    )

    assert response.status_code == 403


def test_nonexistent_allocation_returns_404(
    client, ready_allocation_data
):
    data = ready_allocation_data
    allocation_id = ObjectId()

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "get",
        f"{BASE_URL}/{allocation_id}",
    )

    assert response.status_code == 404


def test_invalid_allocation_id_returns_400(
    client, ready_allocation_data
):
    data = ready_allocation_data

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "get",
        f"{BASE_URL}/invalid-id",
    )

    assert response.status_code == 400


# =========================================
# UPDATE AND RELEASE ALLOCATION
# =========================================

def test_manager_can_update_allocation_notes(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "team_manager",
        data["manager_id"],
        "patch",
        f"{BASE_URL}/{allocation_id}",
        json={"notes": "Updated allocation notes"},
    )

    assert response.status_code == 200
    assert response.json()["notes"] == "Updated allocation notes"


def test_admin_can_update_allocation_notes(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/{allocation_id}",
        json={"notes": "Admin updated notes"},
    )

    assert response.status_code == 200
    assert response.json()["notes"] == "Admin updated notes"


def test_manager_can_release_allocation(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "team_manager",
        data["manager_id"],
        "patch",
        f"{BASE_URL}/{allocation_id}",
        json={"status": "released"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "released"


def test_admin_can_release_allocation(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/{allocation_id}",
        json={"status": "released"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "released"


def test_team_leader_cannot_update_allocation(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "team_leader",
        data["leader_id"],
        "patch",
        f"{BASE_URL}/{allocation_id}",
        json={"notes": "Unauthorized update"},
    )

    assert response.status_code == 403


def test_member_cannot_update_allocation(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "member",
        data["member_id"],
        "patch",
        f"{BASE_URL}/{allocation_id}",
        json={"notes": "Unauthorized update"},
    )

    assert response.status_code == 403


def test_manager_cannot_update_another_managers_allocation(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data

    other_request_id = create_approved_request(
        test_db,
        {
            **data,
            "project_id": data["other_project_id"],
            "manager_id": data["other_manager_id"],
        }
    )

    allocation_id = insert_allocation(
        test_db,
        data,
        project_id=data["other_project_id"],
        team_id=data["other_team_id"],
        request_id=other_request_id,
    )

    response = authenticated_request(
        client,
        "team_manager",
        data["manager_id"],
        "patch",
        f"{BASE_URL}/{allocation_id}",
        json={"notes": "Unauthorized update"},
    )

    assert response.status_code == 403


def test_nonexistent_allocation_cannot_be_updated(
    client, ready_allocation_data
):
    data = ready_allocation_data
    allocation_id = ObjectId()

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/{allocation_id}",
        json={"notes": "Update"},
    )

    assert response.status_code == 404


def test_invalid_allocation_id_cannot_be_updated(
    client, ready_allocation_data
):
    data = ready_allocation_data

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/invalid-id",
        json={"notes": "Update"},
    )

    assert response.status_code == 400


def test_empty_update_rejected(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/{allocation_id}",
        json={},
    )

    assert response.status_code == 400


def test_active_allocation_cannot_be_reactivated(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/{allocation_id}",
        json={"status": "active"},
    )

    assert response.status_code == 400


def test_released_allocation_cannot_be_updated(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data

    allocation_id = insert_allocation(
        test_db,
        data,
        status_value="released",
    )

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/{allocation_id}",
        json={"notes": "Trying to update released allocation"},
    )

    assert response.status_code == 409


def test_invalid_allocation_status_rejected(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/{allocation_id}",
        json={"status": "completed"},
    )

    assert response.status_code == 422


def test_update_notes_are_trimmed(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/{allocation_id}",
        json={"notes": "  Updated notes  "},
    )

    assert response.status_code == 200
    assert response.json()["notes"] == "Updated notes"


def test_blank_notes_become_none(
    client, ready_allocation_data, test_db
):
    data = ready_allocation_data
    allocation_id = insert_allocation(test_db, data)

    response = authenticated_request(
        client,
        "admin",
        data["admin_id"],
        "patch",
        f"{BASE_URL}/{allocation_id}",
        json={"notes": "   "},
    )

    assert response.status_code == 200
    assert response.json()["notes"] is None
