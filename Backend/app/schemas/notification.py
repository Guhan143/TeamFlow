
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class NotificationCreateRequest(BaseModel):
    recipient_ids: list[str] = Field(min_length=1)
    title: str = Field(min_length=1, max_length=150)
    message: str = Field(min_length=1, max_length=2000)
    notification_type: str = Field(
        default="announcement",
        max_length=50
    )

    project_id: Optional[str] = None
    task_id: Optional[str] = None


class NotificationResponse(BaseModel):
    id: str

    recipient_id: str
    recipient_name: Optional[str] = "Unknown User"
    recipient_role: Optional[str] = None

    actor_id: Optional[str] = None
    actor_name: Optional[str] = "Unknown User"
    actor_role: Optional[str] = None

    project_id: Optional[str] = None
    task_id: Optional[str] = None

    title: str
    message: str
    notification_type: str

    is_read: bool
    read_at: Optional[datetime] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NotificationListResponse(BaseModel):
    items: list[NotificationResponse]
    total: int
    unread_count: int
    skip: int
    limit: int


class UnreadCountResponse(BaseModel):
    unread_count: int


class SentNotificationListResponse(BaseModel):
    items: list[NotificationResponse]
    total: int
    skip: int
    limit: int


class ManagerNotificationSendResponse(BaseModel):
    message: str
    recipient_count: int
    items: list[NotificationResponse]
