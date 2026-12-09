# Group3F26-Frontend (DriverPulse)

Expo / React Native app for the Driver Analytics System. Runs on a phone (Expo Go), in the iOS/Android simulators, and in the browser. The API is in the [Group3F26-Backend](https://github.com/weimingw24-creator/Group3F26-Backend) repo.

## Screens

| Tab | Board item | Backend |
|---|---|---|
| **Trip**: pick one of your vehicles, start a trip, see the live score (polled once a second), then stop it | PBI #16, #17; #15 AC7 | `POST /api/analytics/start`, `GET /api/analytics/advance/{id}`, `POST /api/analytics/end/{id}` |
| **My vehicles**: list, add, edit | PBI #15 / Task #57 | `GET/POST /api/vehicles`, `PUT /api/vehicles/{id}` |
| **History**: past trips; tap a trip to see its last score snapshot | PBI #26 | `GET /api/analytics/history`, `GET /api/analytics/latest/{id}` |

## Run it

```bash
# 1. backend (in Group3F26-Backend)
uvicorn app.main:app --reload --port 8000

# 2. frontend (here)
npm install
cp .env.example .env      # set EXPO_PUBLIC_API_URL if the backend isn't on localhost:8000
npx expo start            # then press w (web), i (iOS sim), a (Android) or scan the QR in Expo Go
```

On a real phone, `localhost` means the phone itself. Set `EXPO_PUBLIC_API_URL` to your computer's LAN IP (for example `http://192.168.1.20:8000`) and restart `npx expo start`.

## Sign-in

Sign-in posts `email` and `password` to `POST /api/auth/login`, stores the session token and the returned `user` profile (`driverId`, `fullName`, `email`, `role`). Trips are recorded under the signed-in user's name and History filters to that user. Sign-out calls `POST /api/auth/logout`, then clears local storage.

Seeded demo Employee: `employee@conestoga.ca` / `DemoPass1!` (created by the backend on startup).

## Layout

```
src/
  app/                  # Expo Router: every file here is a route
    _layout.tsx         # auth gate (sign-in vs tabs)
    sign-in.tsx
    (tabs)/
      _layout.tsx       # bottom tabs
      index.tsx         # Trip
      vehicles.tsx      # My vehicles
      history.tsx       # History
  components/           # shared UI (ui.tsx, SnapshotView.tsx)
  lib/
    api.ts              # typed client for the backend contract
    auth.tsx            # session token + user profile (AsyncStorage)
```

## Checks

```bash
npm run typecheck
```
