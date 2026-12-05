
import api from "./api";

const TEAM_URL = "/teams";

// Get teams with optional filters and pagination
export const getTeams = async ({
  is_active,
  skip = 0,
  limit = 20,
} = {}) => {
  const response = await api.get(TEAM_URL, {
    params: {
      ...(is_active !== undefined ? { is_active } : {}),
      skip,
      limit,
    },
  });

  return response.data;
};

// Get one team
export const getTeamById = async (teamId) => {
  const response = await api.get(`${TEAM_URL}/${teamId}`);
  return response.data;
};

// Create a team
export const createTeam = async (teamData) => {
  const response = await api.post(TEAM_URL, teamData);
  return response.data;
};

// Update team name and description
export const updateTeam = async (teamId, teamData) => {
  const response = await api.put(
    `${TEAM_URL}/${teamId}`,
    teamData
  );

  return response.data;
};

// Assign or replace team leader
export const updateTeamLeader = async (
  teamId,
  teamLeaderId
) => {
  const response = await api.patch(
    `${TEAM_URL}/${teamId}/leader`,
    {
      team_leader_id: teamLeaderId,
    }
  );

  return response.data;
};

// Replace team members
export const updateTeamMembers = async (
  teamId,
  memberIds
) => {
  const response = await api.put(
    `${TEAM_URL}/${teamId}/members`,
    {
      member_ids: memberIds,
    }
  );

  return response.data;
};

// Activate or deactivate team
export const updateTeamStatus = async (
  teamId,
  isActive
) => {
  const response = await api.patch(
    `${TEAM_URL}/${teamId}/status`,
    {
      is_active: isActive,
    }
  );

  return response.data;
};

// Add one member
export const addTeamMember = async (
  teamId,
  memberId
) => {
  const response = await api.post(
    `${TEAM_URL}/${teamId}/members/${memberId}`
  );

  return response.data;
};

// Remove one member
export const removeTeamMember = async (
  teamId,
  memberId
) => {
  const response = await api.delete(
    `${TEAM_URL}/${teamId}/members/${memberId}`
  );

  return response.data;
};
