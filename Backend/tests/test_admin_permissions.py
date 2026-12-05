
import pytest


@pytest.mark.parametrize(
    "role, expected_status",
    [
        ("admin", 200),
        ("team_manager", 403),
        ("team_leader", 403),
        ("member", 403),
    ]
)
def test_admin_endpoint(client, override_user, role, expected_status):

    override_user(role)

    response = client.get("/api/v1/permissions/admin")

    assert response.status_code == expected_status

    if expected_status == 200:
        assert response.json()["role"] == "admin"
