import api from "./api";

// -----------------------------
// DESIGNATIONS
// -----------------------------

export const getDesignations = async (params = {}) => {
  const response = await api.get("/designations/", {
    params: {
      skip: params.skip ?? 0,
      limit: params.limit ?? 20,
      ...(params.department_id && {
        department_id: params.department_id,
      }),
      ...(params.is_active !== undefined &&
        params.is_active !== "" && {
          is_active: params.is_active,
        }),
      ...(params.search?.trim() && {
        search: params.search.trim(),
      }),
    },
  });

  return response.data;
};

export const getDesignation = async (id) => {
  const response = await api.get(`/designations/${id}`);
  return response.data;
};

export const createDesignation = async (payload) => {
  const response = await api.post("/designations/", payload);
  return response.data;
};

export const updateDesignation = async (id, payload) => {
  const response = await api.put(`/designations/${id}`, payload);
  return response.data;
};

// -----------------------------
// DEPARTMENTS
// -----------------------------

export const getDepartments = async (params = {}) => {
  const response = await api.get("/departments/", {
    params: {
      skip: params.skip ?? 0,
      limit: params.limit ?? 100,
      ...(params.is_active !== undefined && {
        is_active: params.is_active,
      }),
    },
  });

  return response.data;
};