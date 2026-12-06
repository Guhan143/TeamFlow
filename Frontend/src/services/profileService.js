
import api from "./api";

export const profileService = {
  getMyProfile: async () => {
    const response = await api.get("/users/me/profile");
    return response.data;
  },

  updateMyProfile: async (payload) => {
    const response = await api.patch("/users/me/profile", payload);
    return response.data;
  },
};
