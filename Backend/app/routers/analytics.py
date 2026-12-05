
from fastapi import APIRouter, Depends, Query

from app.core.dependencies import get_current_user

from app.services.analytics_service import (
    get_analytics_scope,
    get_analytics_overview,
    build_task_analytics,
    build_project_analytics,
    get_team_analytics,
    get_member_analytics,
    get_workload_analytics,
    get_analytics_trends
)

from app.schemas.analytics import (
    TaskAnalytics,
    ProjectAnalytics,
    AnalyticsOverviewResponse,
    TeamAnalyticsResponse,
    MemberAnalyticsResponse,
    WorkloadAnalyticsResponse,
    AnalyticsTrends
)


router = APIRouter(
    prefix="/analytics",
    tags=["Analytics"]
)


# -----------------------------------------
# Analytics Overview
# -----------------------------------------

@router.get(
    "/overview",
    response_model=AnalyticsOverviewResponse
)
def analytics_overview(
    current_user: dict = Depends(get_current_user)
):
    return get_analytics_overview(current_user)


# -----------------------------------------
# Task Analytics
# -----------------------------------------

@router.get(
    "/tasks",
    response_model=TaskAnalytics
)
def task_analytics(
    current_user: dict = Depends(get_current_user)
):
    scope = get_analytics_scope(current_user)

    return build_task_analytics(
        scope["tasks"]
    )


# -----------------------------------------
# Project Analytics
# -----------------------------------------

@router.get(
    "/projects",
    response_model=ProjectAnalytics
)
def project_analytics(
    current_user: dict = Depends(get_current_user)
):
    scope = get_analytics_scope(current_user)

    return build_project_analytics(
        scope["projects"]
    )


# -----------------------------------------
# Team Performance Analytics
# -----------------------------------------

@router.get(
    "/teams",
    response_model=TeamAnalyticsResponse
)
def team_analytics(
    current_user: dict = Depends(get_current_user)
):
    return get_team_analytics(current_user)


# -----------------------------------------
# Member Performance Analytics
# -----------------------------------------

@router.get(
    "/members",
    response_model=MemberAnalyticsResponse
)
def member_analytics(
    current_user: dict = Depends(get_current_user)
):
    return get_member_analytics(current_user)


# -----------------------------------------
# Member Workload Analytics
# -----------------------------------------

@router.get(
    "/workload",
    response_model=WorkloadAnalyticsResponse
)
def workload_analytics(
    current_user: dict = Depends(get_current_user)
):
    return get_workload_analytics(current_user)


# -----------------------------------------
# Time-Based Analytics
# -----------------------------------------

@router.get(
    "/trends",
    response_model=AnalyticsTrends
)
def analytics_trends(
    period: str = Query(
        default="daily",
        description="daily, weekly or monthly"
    ),
    days: int = Query(
        default=7,
        ge=1,
        le=365
    ),
    current_user: dict = Depends(get_current_user)
):
    return get_analytics_trends(
        current_user=current_user,
        period=period,
        days=days
    )
