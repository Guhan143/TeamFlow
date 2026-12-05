from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime


class CommentCreate(BaseModel):
    project_id: str
    task_id: Optional[str] = None
    content: str = Field(..., min_length=1, max_length=2000)


class CommentUpdate(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)


class CommentResponse(BaseModel):
    id: str
    project_id: str
    task_id: Optional[str] = None
    user_id: str
    content: str
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)