import { reportService } from "../../services/reportService";

const managerReportService = {
  async getDashboardData(filters = {}) {
    const [
      overview,
      projects,
      tasks,
      teams,
      members,
      deadlines,
      trends,
      allProjects,
      allTeams,
      allMembers,
    ] = await Promise.all([
      // Filtered report data
      reportService.getOverview(filters),
      reportService.getProjects(filters),
      reportService.getTasks(filters),
      reportService.getTeams(filters),
      reportService.getMembers(filters),
      reportService.getDeadlines(filters),
      reportService.getTrends(filters),

      // Unfiltered data for filter dropdowns
      reportService.getProjects(),
      reportService.getTeams(),
      reportService.getMembers(),
    ]);

    return {
      overview: overview || {},

      projects: projects || [],
      tasks: tasks || [],
      teams: teams || [],
      members: members || [],

      deadlines: deadlines || {
        overdue_tasks: [],
        upcoming_tasks: [],
        overdue_projects: [],
        upcoming_projects: [],
        overdue_count: 0,
        upcoming_count: 0,
      },

      trends: trends || {
        period: filters.period || "daily",
        data: [],
      },

      filterOptions: {
        projects: allProjects || [],
        teams: allTeams || [],
        members: allMembers || [],
      },
    };
  },

  async exportReport(reportType, filters = {}) {
    return reportService.exportReport(reportType, filters);
  },
};

export default managerReportService;