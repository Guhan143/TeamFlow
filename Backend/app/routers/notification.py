from fastapi import APIRouter, Depends, Query, status

from app.core.dependencies import (
    get_current_user,
    require_admin
)

from app.schemas.notification import (
    NotificationResponse,
    NotificationListResponse,
    UnreadCountResponse
)

from app.services.notification_service import (
    create_notification,
    get_user_notifications,
    get_unread_notification_count,
    mark_notification_as_read,
    mark_all_notifications_as_read,
    delete_notification
)

router = APIRouter(
    prefix="/notifications",
    tags=["Notifications"]
)


# =========================================
# CREATE NOTIFICATION (ADMIN ONLY)
# =========================================

@router.post(
    "/",
    response_model=NotificationResponse,
    status_code=status.HTTP_201_CREATED
)
def create_notification_route(
    recipient_id: str,
    title: str,
    message: str,
    notification_type: str,
    project_id: str | None = None,
    task_id: str | None = None,
    current_user=Depends(require_admin)
):
    return create_notification(
        recipient_id=recipient_id,
        title=title,
        message=message,
        notification_type=notification_type,
        actor_id=str(current_user["_id"]),
        project_id=project_id,
        task_id=task_id
    )


# =========================================
# GET USER NOTIFICATIONS
# =========================================

@router.get(
    "/",
    response_model=NotificationListResponse
)
def list_notifications(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    unread_only: bool = Query(default=False),
    current_user=Depends(get_current_user)
):
    return get_user_notifications(
        current_user=current_user,
        skip=skip,
        limit=limit,
        unread_only=unread_only
    )


# =========================================
# GET UNREAD COUNT
# =========================================

@router.get(
    "/unread-count",
    response_model=UnreadCountResponse
)
def unread_count(
    current_user=Depends(get_current_user)
):
    return get_unread_notification_count(
        current_user
    )


# =========================================
# MARK ALL AS READ
# =========================================

@router.patch("/read-all")
def mark_all_as_read(
    current_user=Depends(get_current_user)
):
    return mark_all_notifications_as_read(
        current_user
    )


# =========================================
# MARK ONE AS READ
# =========================================

@router.patch(
    "/{notification_id}/read",
    response_model=NotificationResponse
)
def mark_as_read(
    notification_id: str,
    current_user=Depends(get_current_user)
):
    return mark_notification_as_read(
        notification_id=notification_id,
        current_user=current_user
    )


# =========================================
# DELETE NOTIFICATION
# =========================================

@router.delete("/{notification_id}")
def remove_notification(
    notification_id: str,
    current_user=Depends(get_current_user)
):
    return delete_notification(
        notification_id=notification_id,
        current_user=current_user
    )