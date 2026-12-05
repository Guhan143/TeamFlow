
import api from "./api";

// GET /api/v1/allocations
export const getAllocations = async (params = {}) => {
  const response = await api.get("/allocations", {
    params: {
      skip: params.skip ?? 0,
      limit: params.limit ?? 100,
    },
  });

  return response.data;
};

// GET /api/v1/allocations/{allocation_id}
export const getAllocationById = async (allocationId) => {
  const response = await api.get(
    `/allocations/${allocationId}`
  );

  return response.data;
};

// POST /api/v1/allocations
export const createAllocation = async (payload) => {
  const response = await api.post(
    "/allocations",
    {
      resource_request_id: payload.resource_request_id,
      project_id: payload.project_id,
      team_id: payload.team_id,
      member_ids: payload.member_ids,
      notes: payload.notes || null,
    }
  );

  return response.data;
};

// PATCH /api/v1/allocations/{allocation_id}
export const releaseAllocation = async (allocationId) => {
  const response = await api.patch(
    `/allocations/${allocationId}`,
    {
      status: "released",
    }
  );

  return response.data;
};

// Update allocation notes
export const updateAllocation = async (
  allocationId,
  payload
) => {
  const response = await api.patch(
    `/allocations/${allocationId}`,
    payload
  );

  return response.data;
};
