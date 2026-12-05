
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class NotificationResponse(BaseModel):
    id: str

    recipient_id: str
    actor_id: Optional[str] = None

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
