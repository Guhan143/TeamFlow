
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.dependencies import get_current_user, require_admin

from app.schemas.skill import (
    SkillCreate,
    SkillUpdate,
    SkillResponse,
    SkillListResponse,
    SkillMemberListResponse,
)

from app.services.skill_service import (
    create_skill,
    list_skills,
    get_skill,
    update_skill,
    get_skill_members,
)


router = APIRouter(
    prefix="/skills",
    tags=["Skill Management"],
)


@router.post(
    "/",
    response_model=SkillResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_skill_route(skill_data: SkillCreate):
    return create_skill(skill_data)


@router.get(
    "/",
    response_model=SkillListResponse,
)
def list_skills_route(
    is_active: Optional[bool] = Query(default=None),
    category: Optional[str] = Query(default=None, min_length=1),
    search: Optional[str] = Query(default=None, min_length=1),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
):
    if current_user.get("role") != "admin":
        is_active = True

    return list_skills(
        is_active=is_active,
        category=category,
        search=search,
        skip=skip,
        limit=limit,
    )


@router.get(
    "/{skill_id}/members",
    response_model=SkillMemberListResponse,
    dependencies=[Depends(require_admin)],
)
def get_skill_members_route(
    skill_id: str,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
):
    return get_skill_members(
        skill_id=skill_id,
        skip=skip,
        limit=limit,
    )


@router.get(
    "/{skill_id}",
    response_model=SkillResponse,
)
def get_skill_route(
    skill_id: str,
    current_user: dict = Depends(get_current_user),
):
    skill = get_skill(skill_id)

    if (
        current_user.get("role") != "admin"
        and not skill.get("is_active", False)
    ):
        raise HTTPException(
            status_code=404,
            detail="Skill not found",
        )

    return skill


@router.put(
    "/{skill_id}",
    response_model=SkillResponse,
    dependencies=[Depends(require_admin)],
)
def update_skill_route(
    skill_id: str,
    skill_data: SkillUpdate,
):
    return update_skill(skill_id, skill_data)
