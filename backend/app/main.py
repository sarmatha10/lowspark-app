from datetime import datetime, timezone
from typing import Annotated, Any

import httpx

from fastapi import Depends, FastAPI, HTTPException, Query, Request, status
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic_settings import BaseSettings, SettingsConfigDict

from .dependencies import get_current_user_id, get_supabase
from .models import (
    FavouriteCreate,
    GroceryItemCreate,
    GroceryItemUpdate,
    MealCreate,
    MealUpdate,
)
from .supabase import SupabaseClient


app = FastAPI(
    title="Lowspark API",
    version="1.0.0",
)


class CorsSettings(BaseSettings):
    cors_origin: str = "http://localhost:8081"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


cors_settings = CorsSettings()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[cors_settings.cors_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(httpx.HTTPStatusError)
async def supabase_http_error(request: Request, exc: httpx.HTTPStatusError) -> JSONResponse:
    detail = exc.response.text or "Supabase request failed"
    return JSONResponse(status_code=502, content={"detail": detail})


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "lowspark-api"}


@app.get("/api/meals")
async def list_meals(
    meal_type: str | None = Query(default=None, alias="meal_type"),
    supabase: Annotated[SupabaseClient, Depends(get_supabase)] = None,
) -> list[dict[str, Any]]:
    filters = {}
    if meal_type:
        filters["meal_type"] = f"eq.{meal_type}"
    filters["deleted_at"] = "is.null"
    try:
        return await supabase.select("meals", filters=filters)
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@app.get("/api/meals/{meal_id}")
async def get_meal(
    meal_id: str,
    supabase: Annotated[SupabaseClient, Depends(get_supabase)],
) -> dict[str, Any]:
    rows = await supabase.select("meals", filters={"id": f"eq.{meal_id}"})
    if not rows:
        raise HTTPException(status_code=404, detail="Meal not found")
    return rows[0]


@app.post("/api/meals", status_code=status.HTTP_201_CREATED)
async def create_meal(
    payload: MealCreate,
    user_id: Annotated[str, Depends(get_current_user_id)],
    supabase: Annotated[SupabaseClient, Depends(get_supabase)],
) -> dict[str, Any]:
    rows = await supabase.insert("meals", payload.model_dump(exclude_none=True))
    if not rows:
        raise HTTPException(status_code=502, detail="Meal was not created")
    return rows[0]


@app.patch("/api/meals/{meal_id}")
async def update_meal(
    meal_id: str,
    payload: MealUpdate,
    user_id: Annotated[str, Depends(get_current_user_id)],
    supabase: Annotated[SupabaseClient, Depends(get_supabase)],
) -> dict[str, Any]:
    rows = await supabase.update(
        "meals",
        meal_id,
        payload.model_dump(exclude_none=True),
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Meal not found")
    return rows[0]


@app.delete("/api/meals/{meal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_meal(
    meal_id: str,
    user_id: Annotated[str, Depends(get_current_user_id)],
    supabase: Annotated[SupabaseClient, Depends(get_supabase)],
) -> None:
    rows = await supabase.update(
        "meals",
        meal_id,
        {"deleted_at": datetime.now(timezone.utc).isoformat()},
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Meal not found")


@app.get("/api/favourites")
async def list_favourites(
    user_id: Annotated[str, Depends(get_current_user_id)],
    supabase: Annotated[SupabaseClient, Depends(get_supabase)],
) -> list[dict[str, Any]]:
    return await supabase.select(
        "favourites",
        filters={"user_id": f"eq.{user_id}", "deleted_at": "is.null"},
    )


@app.post("/api/favourites", status_code=status.HTTP_201_CREATED)
async def create_favourite(
    payload: FavouriteCreate,
    user_id: Annotated[str, Depends(get_current_user_id)],
    supabase: Annotated[SupabaseClient, Depends(get_supabase)],
) -> dict[str, Any]:
    row = {"user_id": user_id, "meal_id": payload.meal_id}
    if payload.id:
        row["id"] = payload.id
    rows = await supabase.insert(
        "favourites",
        row,
    )
    if not rows:
        raise HTTPException(status_code=502, detail="Favourite was not created")
    return rows[0]


@app.delete("/api/favourites/{favourite_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_favourite(
    favourite_id: str,
    user_id: Annotated[str, Depends(get_current_user_id)],
    supabase: Annotated[SupabaseClient, Depends(get_supabase)],
) -> None:
    rows = await supabase.update(
        "favourites",
        favourite_id,
        {"deleted_at": datetime.now(timezone.utc).isoformat()},
        filters={"user_id": f"eq.{user_id}"},
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Favourite not found")


@app.get("/api/grocery-items")
async def list_grocery_items(
    user_id: Annotated[str, Depends(get_current_user_id)],
    supabase: Annotated[SupabaseClient, Depends(get_supabase)],
) -> list[dict[str, Any]]:
    return await supabase.select(
        "grocery_items",
        filters={"user_id": f"eq.{user_id}", "deleted_at": "is.null"},
    )


@app.post("/api/grocery-items", status_code=status.HTTP_201_CREATED)
async def create_grocery_item(
    payload: GroceryItemCreate,
    user_id: Annotated[str, Depends(get_current_user_id)],
    supabase: Annotated[SupabaseClient, Depends(get_supabase)],
) -> dict[str, Any]:
    row = payload.model_dump(exclude_none=True)
    if payload.id:
        row["id"] = payload.id
    row["user_id"] = user_id
    rows = await supabase.insert("grocery_items", row)
    if not rows:
        raise HTTPException(status_code=502, detail="Grocery item was not created")
    return rows[0]


@app.patch("/api/grocery-items/{item_id}")
async def update_grocery_item(
    item_id: str,
    payload: GroceryItemUpdate,
    user_id: Annotated[str, Depends(get_current_user_id)],
    supabase: Annotated[SupabaseClient, Depends(get_supabase)],
) -> dict[str, Any]:
    rows = await supabase.update(
        "grocery_items",
        item_id,
        payload.model_dump(exclude_none=True),
        filters={"user_id": f"eq.{user_id}"},
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Grocery item not found")
    return rows[0]


@app.delete("/api/grocery-items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_grocery_item(
    item_id: str,
    user_id: Annotated[str, Depends(get_current_user_id)],
    supabase: Annotated[SupabaseClient, Depends(get_supabase)],
) -> None:
    rows = await supabase.update(
        "grocery_items",
        item_id,
        {"deleted_at": datetime.now(timezone.utc).isoformat()},
        filters={"user_id": f"eq.{user_id}"},
    )
    if not rows:
        raise HTTPException(status_code=404, detail="Grocery item not found")
