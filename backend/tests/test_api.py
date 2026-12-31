from copy import deepcopy

import pytest
from fastapi.testclient import TestClient

from app.dependencies import get_supabase
from app.main import app


class FakeSupabaseClient:
    def __init__(self) -> None:
        self.meals = [
            {
                "id": "meal-1",
                "name": "Banana Cinnamon Oats",
                "description": "Creamy oats",
                "meal_type": "breakfast",
                "ingredients": [],
                "deleted_at": None,
            }
        ]
        self.favourites = []
        self.grocery_items = []

    async def get_user(self, access_token: str) -> dict[str, str]:
        if access_token != "valid-token":
            raise Exception("Invalid token")
        return {"id": "user-1"}

    async def select(
        self,
        table: str,
        access_token: str | None = None,
        filters: dict[str, str] | None = None,
    ) -> list[dict]:
        rows = deepcopy(getattr(self, table))
        user_id = (filters or {}).get("user_id")
        if user_id:
            expected = user_id.removeprefix("eq.")
            rows = [row for row in rows if row.get("user_id") == expected]
        meal_type = (filters or {}).get("meal_type")
        if meal_type:
            expected = meal_type.removeprefix("eq.")
            rows = [row for row in rows if row.get("meal_type") == expected]
        meal_id = (filters or {}).get("id")
        if meal_id:
            expected = meal_id.removeprefix("eq.")
            rows = [row for row in rows if row.get("id") == expected]
        return [row for row in rows if row.get("deleted_at") is None]

    async def insert(
        self,
        table: str,
        row: dict,
        access_token: str | None = None,
    ) -> list[dict]:
        new_row = deepcopy(row)
        new_row["id"] = f"{table[:-1]}-{len(getattr(self, table)) + 1}"
        new_row["deleted_at"] = None
        getattr(self, table).append(new_row)
        return [deepcopy(new_row)]

    async def update(
        self,
        table: str,
        row_id: str,
        changes: dict,
        access_token: str | None = None,
        filters: dict[str, str] | None = None,
    ) -> list[dict]:
        rows = getattr(self, table)
        for index, row in enumerate(rows):
            if row["id"] != row_id:
                continue
            if filters:
                user_filter = filters.get("user_id")
                if user_filter and row.get("user_id") != user_filter.removeprefix("eq."):
                    continue
            rows[index].update(deepcopy(changes))
            return [deepcopy(rows[index])]
        return []

    async def delete(
        self,
        table: str,
        row_id: str,
        access_token: str | None = None,
        filters: dict[str, str] | None = None,
    ) -> list[dict]:
        return []


@pytest.fixture
def client() -> TestClient:
    fake = FakeSupabaseClient()
    app.dependency_overrides[get_supabase] = lambda: fake
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def auth_headers() -> dict[str, str]:
    return {"Authorization": "Bearer valid-token"}


def test_health(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "lowspark-api"}


def test_meals_api(client: TestClient) -> None:
    public = client.get("/api/meals")
    assert public.status_code == 200
    assert len(public.json()) == 1

    meal = client.post(
        "/api/meals",
        headers=auth_headers(),
        json={
            "name": "Tomato Chickpea Salad",
            "meal_time": "lunch",
            "ingredients": ["tomato", "chickpeas"],
        },
    )
    assert meal.status_code == 201
    meal_id = meal.json()["id"]

    detail = client.get(f"/api/meals/{meal_id}")
    assert detail.status_code == 200

    updated = client.patch(
        f"/api/meals/{meal_id}",
        headers=auth_headers(),
        json={"description": "Low-salt salad"},
    )
    assert updated.status_code == 200
    assert updated.json()["description"] == "Low-salt salad"

    deleted = client.delete(f"/api/meals/{meal_id}", headers=auth_headers())
    assert deleted.status_code == 204


def test_favourites_api(client: TestClient) -> None:
    empty = client.get("/api/favourites", headers=auth_headers())
    assert empty.status_code == 200
    assert empty.json() == []

    created = client.post(
        "/api/favourites",
        headers=auth_headers(),
        json={"meal_id": "meal-1"},
    )
    assert created.status_code == 201

    listed = client.get("/api/favourites", headers=auth_headers())
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    deleted = client.delete(
        f"/api/favourites/{created.json()['id']}",
        headers=auth_headers(),
    )
    assert deleted.status_code == 204


def test_grocery_items_api(client: TestClient) -> None:
    empty = client.get("/api/grocery-items", headers=auth_headers())
    assert empty.status_code == 200
    assert empty.json() == []

    created = client.post(
        "/api/grocery-items",
        headers=auth_headers(),
        json={"name": "Rolled oats", "category": "Pantry", "quantity": 1, "unit": "bag"},
    )
    assert created.status_code == 201
    item_id = created.json()["id"]

    updated = client.patch(
        f"/api/grocery-items/{item_id}",
        headers=auth_headers(),
        json={"is_checked": True},
    )
    assert updated.status_code == 200
    assert updated.json()["is_checked"] is True

    listed = client.get("/api/grocery-items", headers=auth_headers())
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    deleted = client.delete(
        f"/api/grocery-items/{item_id}",
        headers=auth_headers(),
    )
    assert deleted.status_code == 204


def test_owner_endpoints_require_auth(client: TestClient) -> None:
    assert client.get("/api/favourites").status_code == 401
    assert client.get("/api/grocery-items").status_code == 401
    assert client.post("/api/meals", json={"name": "No", "meal_time": "snack"}).status_code == 401
