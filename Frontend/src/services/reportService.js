

import api from "./api";

export const reportService = {
  getOverview: (filters = {}) =>
    api.get("/reports/overview", { params: filters }).then((res) => res.data),

  getProjects: (filters = {}) =>
    api.get("/reports/projects", { params: filters }).then((res) => res.data),

  getTasks: (filters = {}) =>
    api.get("/reports/tasks", { params: filters }).then((res) => res.data),

  getTeams: (filters = {}) =>
    api.get("/reports/teams", { params: filters }).then((res) => res.data),

  getMembers: (filters = {}) =>
    api.get("/reports/members", { params: filters }).then((res) => res.data),

  getDeadlines: (filters = {}) =>
    api.get("/reports/deadlines", { params: filters }).then((res) => res.data),

  getTrends: (filters = {}) =>
    api.get("/reports/trends", { params: filters }).then((res) => res.data),

  exportReport: (reportType, filters = {}) =>
    api.post(
      "/reports/export",
      {
        report_type: reportType,
        format: "csv",
        filters,
      },
      { responseType: "blob" }
    ),
};
