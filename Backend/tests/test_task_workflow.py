
from datetime import datetime, timedelta, timezone

import pytest
from bson import ObjectId

from app.main import app
from app.core.dependencies import get_current_user


BASE_URL = "/api/v1/tasks"

def create_task(client, data):
    """Create a valid task for workflow tests."""

    payload = {
        "project_id": str(data["project_id"]),
        "team_id": str(data["team_id"]),
        "title": "Implement Authentication",
        "description": "Build and test authentication functionality.",
        "assigned_member_ids": [
            str(data["member1_id"])
        ],
        "priority": "high",
        "due_date": (
            datetime.now(timezone.utc) + timedelta(days=10)
        ).isoformat()
    }

    return client.post(BASE_URL, json=payload)


@pytest.fixture
def workflow_data(test_db):
    """Create isolated users, team and project for workflow tests."""

    admin_id = ObjectId()
    manager_id = ObjectId()
    leader_id = ObjectId()

    member1_id = ObjectId()
    member2_id = ObjectId()
    outsider_id = ObjectId()

    team_id = ObjectId()
    project_id = ObjectId()

    test_db.users.insert_many([
        {
            "_id": admin_id,
            "name": "Admin User",
            "email": "admin@test.com",
            "role": "admin",
            "is_active": True
        },
        {
            "_id": manager_id,
            "name": "Manager User",
            "email": "manager@test.com",
            "role": "team_manager",
            "is_active": True
        },
        {
            "_id": leader_id,
            "name": "Leader User",
            "email": "leader@test.com",
            "role": "team_leader",
            "is_active": True
        },
        {
            "_id": member1_id,
            "name": "Member One",
            "email": "member1@test.com",
            "role": "member",
            "is_active": True
        },
        {
            "_id": member2_id,
            "name": "Member Two",
            "email": "member2@test.com",
            "role": "member",
            "is_active": True
        },
        {
            "_id": outsider_id,
            "name": "Outsider",
            "email": "outsider@test.com",
            "role": "member",
            "is_active": True
        }
    ])

    test_db.teams.insert_one({
        "_id": team_id,
        "name": "Development Team",
        "manager_id": manager_id,
        "team_leader_id": leader_id,
        "member_ids": [member1_id, member2_id],
        "is_active": True
    })

    test_db.projects.insert_one({
        "_id": project_id,
        "name": "TeamFlow Development",
        "description": "Workflow integration testing",
        "manager_id": manager_id,
        "team_ids": [team_id],
        "status": "in_progress"
    })

    return {
        "admin_id": admin_id,
        "manager_id": manager_id,
        "leader_id": leader_id,
        "member1_id": member1_id,
        "member2_id": member2_id,
        "outsider_id": outsider_id,
        "team_id": team_id,
        "project_id": project_id
    }


class AuthenticatedTestClient:
    def __init__(self, client, user):
        self.client = client
        self.user = user

    def request(self, method, url, **kwargs):
        app.dependency_overrides[get_current_user] = (
            lambda user=self.user: user
        )

        return self.client.request(
            method,
            url,
            **kwargs
        )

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
    """Return a role-specific client that sets identity per request."""

    def authenticate(user_id, role):
        user = {
            "_id": user_id,
            "name": f"Test {role}",
            "email": f"{role}@test.com",
            "role": role,
            "is_active": True
        }

        return AuthenticatedTestClient(client, user)

    return authenticate

# =========================================
# CREATE TASK TESTS
# =========================================

def test_team_leader_can_create_task(
    workflow_data,
    authenticated_client
):
    data = workflow_data

    client = authenticated_client(
        data["leader_id"],
        "team_leader"
    )

    response = create_task(client, data)

    assert response.status_code == 201

    result = response.json()

    assert result["title"] == "Implement Authentication"
    assert result["status"] == "todo"
    assert result["progress"] == 0
    assert result["priority"] == "high"
    assert result["is_deleted"] is False

    assert result["created_by"] == str(data["leader_id"])
    assert result["assigned_member_ids"] == [
        str(data["member1_id"])
    ]


def test_member_cannot_create_task(
    workflow_data,
    authenticated_client
):
    data = workflow_data

    client = authenticated_client(
        data["member1_id"],
        "member"
    )

    response = create_task(client, data)

    assert response.status_code == 403


def test_manager_cannot_create_task(
    workflow_data,
    authenticated_client
):
    data = workflow_data

    client = authenticated_client(
        data["manager_id"],
        "team_manager"
    )

    response = create_task(client, data)

    assert response.status_code == 403


def test_cannot_assign_outside_team_member(
    workflow_data,
    authenticated_client
):
    data = workflow_data

    client = authenticated_client(
        data["leader_id"],
        "team_leader"
    )

    payload = {
        "project_id": str(data["project_id"]),
        "team_id": str(data["team_id"]),
        "title": "Invalid Assignment Test",
        "assigned_member_ids": [
            str(data["outsider_id"])
        ],
        "priority": "medium",
        "due_date": (
            datetime.now(timezone.utc) + timedelta(days=5)
        ).isoformat()
    }

    response = client.post(BASE_URL, json=payload)

    assert response.status_code == 400


# =========================================
# COMPLETE TASK LIFECYCLE
# =========================================

def test_complete_task_workflow(
    workflow_data,
    authenticated_client,
    test_db
):
    data = workflow_data

    # 1. Team Leader creates a task.
    leader_client = authenticated_client(
        data["leader_id"],
        "team_leader"
    )

    create_response = create_task(
        leader_client,
        data
    )

    assert create_response.status_code == 201

    task = create_response.json()
    task_id = task["id"]

    # 2. Member updates progress to 50%.
    member_client = authenticated_client(
        data["member1_id"],
        "member"
    )

    progress_response = member_client.patch(
        f"{BASE_URL}/{task_id}/progress",
        json={"progress": 50}
    )

    assert progress_response.status_code == 200

    progress_task = progress_response.json()

    assert progress_task["progress"] == 50
    assert progress_task["status"] == "in_progress"

    # 3. Member submits task for review.
    submission_response = member_client.post(
        f"{BASE_URL}/{task_id}/submit",
        json={
            "submission_note": "Authentication module completed successfully",
            "attachment_urls": []
        }
    )

    assert submission_response.status_code == 200

    submitted_task = submission_response.json()

    assert submitted_task["status"] == "review"
    assert submitted_task["progress"] == 100

    assert submitted_task["submission"]["submitted_by"] == str(
        data["member1_id"]
    )

    # 4. Team Leader approves submission.
    review_response = leader_client.patch(
        f"{BASE_URL}/{task_id}/review",
        json={
            "decision": "approved",
            "review_note": "Work verified and approved"
        }
    )

    assert review_response.status_code == 200

    reviewed_task = review_response.json()

    assert reviewed_task["status"] == "completed"
    assert reviewed_task["reviewed_by"] == str(
        data["leader_id"]
    )

    assert reviewed_task["review_note"] == (
        "Work verified and approved"
    )

    assert reviewed_task["reviewed_at"] is not None

    # 5. Verify final MongoDB document.
    stored_task = test_db.tasks.find_one({
        "_id": ObjectId(task_id)
    })

    assert stored_task is not None
    assert stored_task["status"] == "completed"
    assert stored_task["progress"] == 100
    assert stored_task["reviewed_by"] == data["leader_id"]


# =========================================
# CHANGES REQUESTED WORKFLOW
# =========================================

def test_team_leader_can_request_changes(
    workflow_data,
    authenticated_client
):
    data = workflow_data

    leader_client = authenticated_client(
        data["leader_id"],
        "team_leader"
    )

    member_client = authenticated_client(
        data["member1_id"],
        "member"
    )

    task_response = create_task(leader_client, data)

    assert task_response.status_code == 201

    task_id = task_response.json()["id"]

    # Member submits.
    submit_response = member_client.post(
        f"{BASE_URL}/{task_id}/submit",
        json={
            "submission_note": "Initial implementation completed"
        }
    )

    assert submit_response.status_code == 200

    # Leader requests changes.
    review_response = leader_client.patch(
        f"{BASE_URL}/{task_id}/review",
        json={
            "decision": "changes_requested",
            "review_note": "Please fix the validation issues"
        }
    )

    assert review_response.status_code == 200

    assert review_response.json()["status"] == "changes_requested"


def test_changes_requested_task_can_be_resubmitted(
    workflow_data,
    authenticated_client
):
    data = workflow_data

    leader_client = authenticated_client(
        data["leader_id"],
        "team_leader"
    )

    member_client = authenticated_client(
        data["member1_id"],
        "member"
    )

    task_response = create_task(leader_client, data)

    task_id = task_response.json()["id"]

    member_client.post(
        f"{BASE_URL}/{task_id}/submit",
        json={
            "submission_note": "Initial submission for review"
        }
    )

    leader_client.patch(
        f"{BASE_URL}/{task_id}/review",
        json={
            "decision": "changes_requested",
            "review_note": "Fix the reported issue"
        }
    )

    # Member updates progress after changes requested.
    progress_response = member_client.patch(
        f"{BASE_URL}/{task_id}/progress",
        json={"progress": 60}
    )

    assert progress_response.status_code == 200

    assert progress_response.json()["status"] == "in_progress"

    # Member submits the corrected task.
    resubmit_response = member_client.post(
        f"{BASE_URL}/{task_id}/submit",
        json={
            "submission_note": "Issues fixed and task resubmitted"
        }
    )

    assert resubmit_response.status_code == 200
    assert resubmit_response.json()["status"] == "review"


# =========================================
# ACCESS AND VALIDATION TESTS
# =========================================

def test_unassigned_member_cannot_update_progress(
    workflow_data,
    authenticated_client
):
    data = workflow_data

    leader_client = authenticated_client(
        data["leader_id"],
        "team_leader"
    )

    outsider_client = authenticated_client(
        data["outsider_id"],
        "member"
    )

    task_response = create_task(leader_client, data)

    task_id = task_response.json()["id"]

    response = outsider_client.patch(
        f"{BASE_URL}/{task_id}/progress",
        json={"progress": 50}
    )

    assert response.status_code == 403


def test_member_cannot_set_progress_to_100(
    workflow_data,
    authenticated_client
):
    data = workflow_data

    leader_client = authenticated_client(
        data["leader_id"],
        "team_leader"
    )

    member_client = authenticated_client(
        data["member1_id"],
        "member"
    )

    task_response = create_task(leader_client, data)

    task_id = task_response.json()["id"]

    response = member_client.patch(
        f"{BASE_URL}/{task_id}/progress",
        json={"progress": 100}
    )

    assert response.status_code == 400


def test_manager_cannot_review_task(
    workflow_data,
    authenticated_client
):
    data = workflow_data

    leader_client = authenticated_client(
        data["leader_id"],
        "team_leader"
    )

    manager_client = authenticated_client(
        data["manager_id"],
        "team_manager"
    )

    task_response = create_task(leader_client, data)

    task_id = task_response.json()["id"]

    member_client = authenticated_client(
        data["member1_id"],
        "member"
    )

    member_client.post(
        f"{BASE_URL}/{task_id}/submit",
        json={
            "submission_note": "Task completed and submitted"
        }
    )

    response = manager_client.patch(
        f"{BASE_URL}/{task_id}/review",
        json={
            "decision": "approved"
        }
    )

    assert response.status_code == 403


def test_changes_requested_requires_review_note(
    workflow_data,
    authenticated_client
):
    data = workflow_data

    leader_client = authenticated_client(
        data["leader_id"],
        "team_leader"
    )

    member_client = authenticated_client(
        data["member1_id"],
        "member"
    )

    task_response = create_task(leader_client, data)

    task_id = task_response.json()["id"]

    member_client.post(
        f"{BASE_URL}/{task_id}/submit",
        json={
            "submission_note": "Task ready for review"
        }
    )

    response = leader_client.patch(
        f"{BASE_URL}/{task_id}/review",
        json={
            "decision": "changes_requested"
        }
    )

    assert response.status_code == 400


def test_cannot_delete_task_awaiting_review(
    workflow_data,
    authenticated_client
):
    data = workflow_data

    leader_client = authenticated_client(
        data["leader_id"],
        "team_leader"
    )

    member_client = authenticated_client(
        data["member1_id"],
        "member"
    )

    task_response = create_task(leader_client, data)

    task_id = task_response.json()["id"]

    member_client.post(
        f"{BASE_URL}/{task_id}/submit",
        json={
            "submission_note": "Task ready for review"
        }
    )

    response = leader_client.delete(
        f"{BASE_URL}/{task_id}"
    )

    assert response.status_code == 409
