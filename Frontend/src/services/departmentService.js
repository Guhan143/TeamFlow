
import api from "./api";

const BASE_URL = "/departments";

// GET: List departments
export const getDepartments = async ({
  search = "",
  is_active,
  skip = 0,
  limit = 20,
} = {}) => {
  const params = { skip, limit };

  if (search.trim()) {
    params.search = search.trim();
  }

  if (is_active !== undefined && is_active !== "") {
    params.is_active = is_active;
  }

  const response = await api.get(BASE_URL, { params });
  return response.data;
};

// GET: Department details
export const getDepartmentById = async (id) => {
  const response = await api.get(`${BASE_URL}/${id}`);
  return response.data;
};

// POST: Create department
export const createDepartment = async (data) => {
  const response = await api.post(BASE_URL, data);
  return response.data;
};

// PUT: Update department
export const updateDepartment = async (id, data) => {
  const response = await api.put(`${BASE_URL}/${id}`, data);
  return response.data;
};

// PATCH: Activate / Deactivate department
export const updateDepartmentStatus = async (id, is_active) => {
  const response = await api.patch(`${BASE_URL}/${id}/status`, {
    is_active,
  });

  return response.data;
};

// GET: Active users available for department assignments
export const getDepartmentAssignableUsers = async (role) => {
  const response = await api.get("/users", {
    params: {
      role,
      is_active: true,
      skip: 0,
      limit: 100,
    },
  });

  return response.data.items || [];
};

// Common API error message
export const getApiErrorMessage = (error) => {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg).join(", ");
  }

  return error?.message || "Something went wrong. Please try again.";
};
