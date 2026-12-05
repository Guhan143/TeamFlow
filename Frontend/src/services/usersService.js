import api from "./api";

export const usersService = {
  // Get users with filters, search and pagination
  async getUsers({ role, is_active, search, skip = 0, limit = 10 } = {}) {
    const params = { skip, limit };

    if (role) params.role = role;
    if (search) params.search = search;

    if (is_active !== undefined && is_active !== "") {
      params.is_active = is_active;
    }

    const response = await api.get("/users", { params });

    return response.data;
  },

  // Get a single user
  async getUserById(userId) {
    const response = await api.get(`/users/${userId}`);
    return response.data;
  },

  // Create user
  async createUser(userData) {
    const response = await api.post("/users", userData);
    return response.data;
  },

  // Update user
  async updateUser(userId, userData) {
    const response = await api.put(`/users/${userId}`, userData);
    return response.data;
  },

  // Activate / Deactivate user
  async updateUserStatus(userId, isActive) {
    const response = await api.patch(`/users/${userId}/status`, {
      is_active: isActive,
    });
    return response.data;
  },
};
