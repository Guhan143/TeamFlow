
import api from "./api";

// GET ALL SKILLS
export const getSkills = async (params = {}) => {
  const response = await api.get("/skills/", {
    params: {
      skip: params.skip ?? 0,
      limit: params.limit ?? 20,
      ...(params.search && { search: params.search }),
      ...(params.category && { category: params.category }),
      ...(params.is_active !== undefined && {
        is_active: params.is_active,
      }),
    },
  });

  return response.data;
};

// GET SINGLE SKILL
export const getSkill = async (skillId) => {
  const response = await api.get(`/skills/${skillId}`);
  return response.data;
};

// GET MEMBERS ASSIGNED TO A SKILL
export const getSkillMembers = async (skillId, params = {}) => {
  const response = await api.get(`/skills/${skillId}/members`, {
    params,
  });

  return response.data;
};

// CREATE SKILL
export const createSkill = async (payload) => {
  const response = await api.post("/skills/", payload);
  return response.data;
};

// UPDATE SKILL
export const updateSkill = async (skillId, payload) => {
  const response = await api.put(`/skills/${skillId}`, payload);
  return response.data;
};
