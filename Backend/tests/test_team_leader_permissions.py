
import pytest


@pytest.mark.parametrize(
    "role, expected_status",
    [
        ("admin", 403),
        ("team_manager", 403),
        ("team_leader", 200),
        ("member", 403),
    ]
)
def test_team_leader_endpoint(client, override_user, role, expected_status):

    override_user(role)

    response = client.get("/api/v1/permissions/team-leader")

    assert response.status_code == expected_status
