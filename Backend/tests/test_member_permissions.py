
import pytest


@pytest.mark.parametrize(
    "role, expected_status",
    [
        ("admin", 403),
        ("team_manager", 403),
        ("team_leader", 403),
        ("member", 200),
    ]
)
def test_member_endpoint(client, override_user, role, expected_status):

    override_user(role)

    response = client.get("/api/v1/permissions/member")

    assert response.status_code == expected_status
