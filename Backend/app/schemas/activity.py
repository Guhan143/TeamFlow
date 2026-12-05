from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Any
from datetime import datetime


class ActivityResponse(BaseModel):
    id: str
    project_id: str
    task_id: Optional[str] = None
    user_id: str
    action: str
    message: str
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)