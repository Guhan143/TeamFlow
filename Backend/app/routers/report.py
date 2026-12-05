
from io import BytesIO

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status
)

from fastapi.responses import StreamingResponse

from app.core.dependencies import get_current_user

from app.schemas.report import (
    ReportFilter,
    ReportOverviewResponse,
    ProjectReportResponse,
    TaskReportResponse,
    TeamReportResponse,
    MemberReportResponse,
    DeadlineReportResponse,
    ProductivityTrendResponse,
    ReportExportRequest
)

from app.services.report_service import (
    get_overview_report,
    get_project_report,
    get_task_report,
    get_team_report,
    get_member_report,
    get_deadline_report,
    get_productivity_trends,
    export_report_csv
)


router = APIRouter(
    prefix="/reports",
    tags=["Reports"]
)


def handle_report_error(error):

    if isinstance(error, PermissionError):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=str(error)
        )

    if isinstance(error, ValueError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error)
        )

    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Unable to generate report"
    )


# --------------------------------------------------
# OVERVIEW
# --------------------------------------------------

@router.get(
    "/overview",
    response_model=ReportOverviewResponse
)
def overview_report(
    filters: ReportFilter = Depends(),
    current_user: dict = Depends(get_current_user)
):

    try:
        return get_overview_report(
            current_user,
            filters
        )

    except (PermissionError, ValueError) as error:
        handle_report_error(error)


# --------------------------------------------------
# PROJECT REPORTS
# --------------------------------------------------

@router.get(
    "/projects",
    response_model=list[ProjectReportResponse]
)
def project_reports(
    filters: ReportFilter = Depends(),
    current_user: dict = Depends(get_current_user)
):

    try:
        return get_project_report(
            current_user,
            filters
        )

    except (PermissionError, ValueError) as error:
        handle_report_error(error)


# --------------------------------------------------
# TASK REPORTS
# --------------------------------------------------

@router.get(
    "/tasks",
    response_model=list[TaskReportResponse]
)
def task_reports(
    filters: ReportFilter = Depends(),
    current_user: dict = Depends(get_current_user)
):

    try:
        return get_task_report(
            current_user,
            filters
        )

    except (PermissionError, ValueError) as error:
        handle_report_error(error)


# --------------------------------------------------
# TEAM REPORTS
# --------------------------------------------------

@router.get(
    "/teams",
    response_model=list[TeamReportResponse]
)
def team_reports(
    filters: ReportFilter = Depends(),
    current_user: dict = Depends(get_current_user)
):

    try:
        return get_team_report(
            current_user,
            filters
        )

    except (PermissionError, ValueError) as error:
        handle_report_error(error)


# --------------------------------------------------
# MEMBER REPORTS
# --------------------------------------------------

@router.get(
    "/members",
    response_model=list[MemberReportResponse]
)
def member_reports(
    filters: ReportFilter = Depends(),
    current_user: dict = Depends(get_current_user)
):

    try:
        return get_member_report(
            current_user,
            filters
        )

    except (PermissionError, ValueError) as error:
        handle_report_error(error)


# --------------------------------------------------
# DEADLINE REPORTS
# --------------------------------------------------

@router.get(
    "/deadlines",
    response_model=DeadlineReportResponse
)
def deadline_reports(
    filters: ReportFilter = Depends(),
    current_user: dict = Depends(get_current_user)
):

    try:
        return get_deadline_report(
            current_user,
            filters
        )

    except (PermissionError, ValueError) as error:
        handle_report_error(error)


# --------------------------------------------------
# PRODUCTIVITY TRENDS
# --------------------------------------------------

@router.get(
    "/trends",
    response_model=ProductivityTrendResponse
)
def productivity_trends(
    filters: ReportFilter = Depends(),
    current_user: dict = Depends(get_current_user)
):

    try:
        return get_productivity_trends(
            current_user,
            filters
        )

    except (PermissionError, ValueError) as error:
        handle_report_error(error)


# --------------------------------------------------
# CSV EXPORT
# --------------------------------------------------

@router.post("/export")
def export_report(
    payload: ReportExportRequest,
    current_user: dict = Depends(get_current_user)
):

    try:
        csv_content = export_report_csv(
            payload.report_type,
            current_user,
            payload.filters
        )

        filename = (
            f"teamflow_{payload.report_type}_report.csv"
        )

        return StreamingResponse(
            BytesIO(csv_content.encode("utf-8-sig")),
            media_type="text/csv",
            headers={
                "Content-Disposition": (
                    f'attachment; filename="{filename}"'
                )
            }
        )

    except (PermissionError, ValueError) as error:
        handle_report_error(error)
