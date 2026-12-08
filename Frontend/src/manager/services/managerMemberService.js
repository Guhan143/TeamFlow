
import api from "../../services/api";

const BASE_URL = "/users/manager/members";

const managerMemberService = {
  getMembers: async (params = {}) => {
    const response = await api.get(BASE_URL, {
      params: {
        search: params.search || undefined,
        team_id: params.team_id || undefined,
        designation_id: params.designation_id || undefined,
        is_active:
          params.is_active === "" || params.is_active === undefined
            ? undefined
            : params.is_active,
        skip: params.skip ?? 0,
        limit: params.limit ?? 10,
      },
    });

    return response.data;
  },

  getMemberById: async (memberId) => {
    const response = await api.get(`${BASE_URL}/${memberId}`);
    return response.data;
  },
};

export default managerMemberService;
