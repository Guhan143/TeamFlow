
import pytest


@pytest.mark.parametrize(
    "role, expected_status",
    [
        ("admin", 200),
        ("team_manager", 200),
        ("team_leader", 403),
        ("member", 403),
    ]
)
def test_management_endpoint(client, override_user, role, expected_status):

    override_user(role)

    response = client.get("/api/v1/permissions/management")

    assert response.status_code == expected_status
