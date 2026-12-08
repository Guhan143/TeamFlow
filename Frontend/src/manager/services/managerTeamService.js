
import {
  getTeams,
  getTeamById,
  updateTeam,
  updateTeamStatus,
  updateTeamLeader,
  updateTeamMembers,
  addTeamMember,
  removeTeamMember,
} from "../../services/teamService";

const managerTeamService = {
  getTeams,
  getTeamById,
  updateTeam,
  updateTeamStatus,
  updateTeamLeader,
  updateTeamMembers,
  addTeamMember,
  removeTeamMember,
};

export default managerTeamService;
