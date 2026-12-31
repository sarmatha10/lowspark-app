# Lowspark FastAPI Backend

The backend keeps Supabase credentials server-side.

Set `SUPABASE_KEY` in `backend/.env`. The Expo app must not include this key.

```powershell
cd backend
.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Interactive API documentation:

- http://127.0.0.1:8000/docs
- http://127.0.0.1:8000/openapi.json

Run tests:

```powershell
cd backend
.venv\Scripts\python.exe -m pytest -q
```
