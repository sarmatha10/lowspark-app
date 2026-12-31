from typing import Literal

from pydantic import BaseModel, Field


class MealCreate(BaseModel):
    id: str | None = None
    name: str = Field(min_length=1)
    description: str | None = None
    meal_time: Literal["breakfast", "lunch", "dinner", "snack"]
    ingredients: list[object] = Field(default_factory=list)
    preparation_notes: str | None = None
    image_url: str | None = None


class MealUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1)
    description: str | None = None
    meal_time: Literal["breakfast", "lunch", "dinner", "snack"] | None = None
    ingredients: list[object] | None = None
    preparation_notes: str | None = None
    image_url: str | None = None


class FavouriteCreate(BaseModel):
    id: str | None = None
    meal_id: str


class GroceryItemCreate(BaseModel):
    id: str | None = None
    name: str = Field(min_length=1)
    meal_id: str | None = None
    quantity: float | None = None
    unit: str | None = None
    category: str | None = None
    is_checked: bool = False


class GroceryItemUpdate(BaseModel):
    meal_id: str | None = None
    name: str | None = Field(default=None, min_length=1)
    quantity: float | None = None
    unit: str | None = None
    category: str | None = None
    is_checked: bool | None = None
