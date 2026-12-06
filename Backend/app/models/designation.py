
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class DesignationModel(BaseModel):
    id: Optional[str] = Field(default=None, alias="_id")

    name: str
    name_key: str
    description: Optional[str] = None

    department_id: str

    is_active: bool = True

    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(
        populate_by_name=True,
        extra="ignore"
    )
