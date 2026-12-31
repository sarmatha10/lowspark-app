# Lowspark

**App ID:** LOWSPARK -001  
**Name:** Lowspark  
**Slug:** lowspark  
**Package:** com.lowspark.app  
**Version:** 1.0.0

## Purpose

Lowspark is a senior-friendly low-salt meal and grocery companion. It helps
users browse simple meals, view ingredients and cooking steps, save
favourites, prepare grocery lists, and share pending items with family or
caregivers. It remains useful without network access because the primary
meal, favourite, and grocery data is stored locally in SQLite.

## Features

- Senior-friendly extra-large text and high-contrast interface
- Home greeting, low-salt tip, meal types, suggestions, and medical disclaimer
- 16 low-salt meals:
  - 4 breakfast
  - 4 lunch
  - 4 dinner
  - 4 snack
- Meal names, types, times, salt levels, diet types, ingredients, tips, and steps
- Meal search and combined All, Breakfast, Lunch, Dinner, Snack, and Veg-only filters
- Favourites with immediate heart updates
- Meal-to-grocery conversion
- Manual grocery item entry with quantity and empty-name validation
- Purchased checkbox, strike style, delete, and clear-purchased confirmation
- Pending-only grocery sharing through the native or browser share sheet
- Supabase registration, login, logout, and guest mode
- Guest SQLite data remapping to an authenticated Supabase user
- Pending favourites and grocery rows marked for offline sync
- UUID-based favourites and grocery records
- `sync_status` values of `pending` or `synced`

## Setup

### Expo app

Requirements:

- Node.js
- npm
- Expo Go or a compatible Expo web browser

```powershell
cd lowspark
npm install
npx expo start
```

For Expo Go, scan the QR code from the terminal. For web preview:

```powershell
npm run web
```

Create or update `lowspark/.env`:

```dotenv
EXPO_PUBLIC_API_URL=http://127.0.0.1:8000
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-public-anon-key
```

Do not place the Supabase service-role key in the Expo app or `.env`.

### FastAPI backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Configure `backend/.env`:

```dotenv
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-service-role-key
CORS_ORIGIN=http://localhost:8081
```

The backend never belongs in the Expo source bundle. Use the service-role key
only in the backend environment.

## Validation

```powershell
cd lowspark
npx @expo/agent-cli typecheck
npx @expo/agent-cli lint

cd ..\backend
.venv\Scripts\python.exe -m pytest -q
```

## AI use

GitHub Copilot and Expo agent tooling were used to inspect project structure,
implement the Expo application, create SQLite and FastAPI integration code,
run static checks, and perform browser workflow validation.

## Team log

| Date | Work |
|---|---|
| 2026-12-31 | Created Expo TypeScript app |
| 2026-12-31 | Added senior-friendly theme and bottom tabs |
| 2026-12-31 | Added SQLite meals, favourites, and grocery data |
| 2026-12-31 | Added FastAPI and Supabase integration |
| 2026-12-31 | Added search, filters, detail, share, auth, and sync |
| 2026-12-31 | Completed full browser and offline workflow test |

Team member names were not supplied, so no names are assigned in this log.
