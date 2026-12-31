# Lowspark Full Test Report

**App ID:** LOWSPARK -001  
**Test date:** 2026-12-31  
**Platform:** Expo web preview on `http://localhost:8081`

## Static validation

| Check | Result | Evidence |
|---|---|---|
| Expo TypeScript | PASS | No type errors |
| Expo lint | PASS | No lint errors |
| Backend Python compile | PASS | All app and test files compiled |
| Backend API tests | PASS | 5 tests passed |
| Expo Go compatibility | PASS | App reported compatible |

## Offline workflow

| Step | Result | Evidence |
|---|---|---|
| Open Banana Cinnamon Oats detail | PASS | Meal name, ingredients, salt level, time, tip, and steps rendered |
| Favourite meal | PASS | Heart changed to Saved immediately |
| Favourite list | PASS | Banana Cinnamon Oats appeared in Favourites |
| Add meal ingredients | PASS | 4 ingredients added to grocery SQLite |
| Tick purchased | PASS | Banana moved below unpurchased items and showed a check |
| Share grocery list | PASS | Browser fallback copied a list for WhatsApp |
| Share excludes purchased items | PASS | Share message code filters `is_checked = 0` rows |
| Restart/reload app | PASS | App reopened and returned to Home |
| Favourite remains after restart | PASS | Banana Cinnamon Oats remained in Favourites |
| Purchased state remains after restart | PASS | Banana remained checked and at the bottom |
| Pending grocery items remain after restart | PASS | Cinnamon, milk, and oats remained with quantity 1 |
| Offline SQLite remains usable | PASS | Local meal, favourite, and grocery views remained visible |

## Authentication and sync

| Check | Result | Evidence |
|---|---|---|
| Guest mode | PASS | SQLite-only guest mode rendered and worked |
| Register form | PASS | Form rendered and validated missing configuration safely |
| Login form | PASS | Form rendered and validated missing configuration safely |
| Logout entry | PASS | State changed to logged out in the UI |
| Pending guest remapping | IMPLEMENTED | Guest `local-user` rows are remapped on authenticated session |
| UUID favourite/grocery storage | PASS | UUID rows exist in SQLite |
| `sync_status` | PASS | Writes use `pending`; synced marks use `synced` |
| Online Supabase sync | BLOCKED | Public anon key and backend service-role key are not configured |
| FastAPI live Supabase calls | BLOCKED | Live calls return missing-key configuration until secrets are supplied |

## Known environment limits

- No Android device or emulator is currently bound.
- Supabase public and backend secret values are not supplied.
- Web share uses the browser clipboard/share API because native WhatsApp is
  not available in the web preview.
- The live backend is running on `127.0.0.1:8000`; a physical Expo device
  needs a reachable LAN API URL.
