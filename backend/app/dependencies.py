from typing import Annotated

from fastapi import Depends, Header, HTTPException

from .supabase import SupabaseClient


def get_supabase() -> SupabaseClient:
    return SupabaseClient()


async def get_current_user_id(
    supabase: Annotated[SupabaseClient, Depends(get_supabase)],
    authorization: str | None = Header(default=None),
) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing bearer token")

    access_token = authorization.removeprefix("Bearer ").strip()
    client = supabase or get_supabase()
    try:
        user = await client.get_user(access_token)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired token") from exc

    user_id = user.get("id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid user")
    return str(user_id)
