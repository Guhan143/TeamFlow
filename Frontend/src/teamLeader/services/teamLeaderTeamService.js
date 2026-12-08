
import api from "../../services/api";

import {
  getTeams,
  getTeamById,
} from "../../services/teamService";

const getMemberDetails = async (memberId) => {
  const response = await api.get(
    `/users/team-leader/members/${memberId}`
  );

  return response.data;
};

const teamLeaderTeamService = {
  getTeams,
  getTeamById,
  getMemberDetails,
};

export default teamLeaderTeamService;
