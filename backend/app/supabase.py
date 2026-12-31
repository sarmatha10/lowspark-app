from datetime import datetime, timezone
from typing import Any
from urllib.parse import quote

import httpx

from .config import get_settings


class SupabaseClient:
    def __init__(self) -> None:
        settings = get_settings()
        self.url = settings.supabase_url.rstrip("/")
        self.key = settings.supabase_key
        self.timeout = 15.0

    def live_enabled(self) -> bool:
        return bool(self.url and self.key)

    def _headers(self, access_token: str | None = None) -> dict[str, str]:
        headers = {
            "apikey": self.key,
            "Content-Type": "application/json",
        }
        if access_token:
            headers["Authorization"] = f"Bearer {access_token}"
        else:
            headers["Authorization"] = f"Bearer {self.key}"
        return headers

    async def get_user(self, access_token: str) -> dict[str, Any]:
        if not self.live_enabled():
            raise RuntimeError("SUPABASE_URL and SUPABASE_KEY must be set")

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.get(
                f"{self.url}/auth/v1/user",
                headers=self._headers(access_token),
            )
            response.raise_for_status()
            return response.json()

    async def select(
        self,
        table: str,
        access_token: str | None = None,
        filters: dict[str, str] | None = None,
    ) -> list[dict[str, Any]]:
        if not self.live_enabled():
            raise RuntimeError("SUPABASE_URL and SUPABASE_KEY must be set")

        params = {"select": "*"}
        if filters:
            params.update(filters)

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.get(
                f"{self.url}/rest/v1/{table}",
                headers=self._headers(access_token),
                params=params,
            )
            response.raise_for_status()
            return response.json()

    async def insert(
        self,
        table: str,
        row: dict[str, Any],
        access_token: str | None = None,
    ) -> list[dict[str, Any]]:
        if not self.live_enabled():
            raise RuntimeError("SUPABASE_URL and SUPABASE_KEY must be set")

        headers = self._headers(access_token)
        headers["Prefer"] = "return=representation,resolution=merge-duplicates"
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.post(
                f"{self.url}/rest/v1/{table}",
                headers=headers,
                json=row,
            )
            response.raise_for_status()
            return response.json()

    async def update(
        self,
        table: str,
        row_id: str,
        changes: dict[str, Any],
        access_token: str | None = None,
        filters: dict[str, str] | None = None,
    ) -> list[dict[str, Any]]:
        if not self.live_enabled():
            raise RuntimeError("SUPABASE_URL and SUPABASE_KEY must be set")

        params = {"id": f"eq.{row_id}"}
        if filters:
            params.update(filters)
        headers = self._headers(access_token)
        headers["Prefer"] = "return=representation"

        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.patch(
                f"{self.url}/rest/v1/{table}",
                headers=headers,
                params=params,
                json=changes,
            )
            response.raise_for_status()
            return response.json()

    async def delete(
        self,
        table: str,
        row_id: str,
        access_token: str | None = None,
        filters: dict[str, str] | None = None,
    ) -> list[dict[str, Any]]:
        if not self.live_enabled():
            raise RuntimeError("SUPABASE_URL and SUPABASE_KEY must be set")

        params = {"id": f"eq.{row_id}"}
        if filters:
            params.update(filters)
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.delete(
                f"{self.url}/rest/v1/{table}",
                headers=self._headers(access_token),
                params=params,
            )
            response.raise_for_status()
            return response.json()
