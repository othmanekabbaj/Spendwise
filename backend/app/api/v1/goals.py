from fastapi import APIRouter, Depends, status
from app.models.schemas import GoalCreate, GoalUpdate, GoalOut, GoalContribution
from app.services import goal_service
from app.middleware.auth import get_current_user

router = APIRouter(prefix="/goals", tags=["goals"])


@router.get("", response_model=list[GoalOut])
async def list_goals(current_user: dict = Depends(get_current_user)):
    return await goal_service.list_goals(user_id=current_user["id"])


@router.post("", response_model=GoalOut, status_code=status.HTTP_201_CREATED)
async def create_goal(
    payload: GoalCreate,
    current_user: dict = Depends(get_current_user),
):
    return await goal_service.create_goal(user_id=current_user["id"], payload=payload)


@router.get("/{goal_id}", response_model=GoalOut)
async def get_goal(
    goal_id: str,
    current_user: dict = Depends(get_current_user),
):
    return await goal_service.get_goal(user_id=current_user["id"], goal_id=goal_id)


@router.put("/{goal_id}", response_model=GoalOut)
async def update_goal(
    goal_id: str,
    payload: GoalUpdate,
    current_user: dict = Depends(get_current_user),
):
    return await goal_service.update_goal(
        user_id=current_user["id"], goal_id=goal_id, payload=payload
    )


@router.delete("/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_goal(
    goal_id: str,
    current_user: dict = Depends(get_current_user),
):
    await goal_service.delete_goal(user_id=current_user["id"], goal_id=goal_id)


@router.post("/{goal_id}/contribute", response_model=GoalOut)
async def contribute_to_goal(
    goal_id: str,
    payload: GoalContribution,
    current_user: dict = Depends(get_current_user),
):
    return await goal_service.contribute_to_goal(
        user_id=current_user["id"], goal_id=goal_id, payload=payload
    )