
import analyticsService from "../../services/analyticsService";

const managerAnalyticsService = {
  async getDashboardData({ period = "daily", days = 7 } = {}) {
    const [
      overview,
      teamsResponse,
      membersResponse,
      workloadResponse,
      trendsResponse,
    ] = await Promise.all([
      analyticsService.getOverview(),
      analyticsService.getTeams(),
      analyticsService.getMembers(),
      analyticsService.getWorkload(),
      analyticsService.getTrends({ period, days }),
    ]);

    return {
      overview,
      teams: teamsResponse?.teams || [],
      members: membersResponse?.members || [],
      workload: workloadResponse?.members || [],
      trends: trendsResponse?.data || [],
      trendPeriod: trendsResponse?.period || period,
    };
  },
};

export default managerAnalyticsService;
