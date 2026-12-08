# SwiftParcel — Courier Booking & Tracking System (Frontend)

React + Vite frontend for the SwiftParcel Courier Booking & Tracking System (ITUE301 Practical Examination — Tasks 1 & 2).

## Setup & Startup

1. Create `frontend/.env` from `frontend/.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000
   ```
2. Install dependencies and start the development server:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
3. Build for production:
   ```powershell
   cd frontend
   npm run build
   ```

## Lazy-Loading Bundle Size Comparison

**Measurement method:** Production builds were run in `frontend/` using `npm run build` (Vite v6.4.6) with `AgentPanel` imported eagerly as the baseline, then restored to `React.lazy(() => import('./pages/AgentPanel'))` with `<Suspense fallback={...}>Loading agent tools…</Suspense>`.

| Build Configuration | Main JS Bundle Size (Raw / Gzip) | Separate `AgentPanel` Chunk |
| --- | --- | --- |
| Before lazy loading (eager import) | `280.90 kB` / `88.66 kB` (`index-CH8S6UCk.js`) | None (bundled into main chunk) |
| After lazy loading (`React.lazy` + `Suspense`) | `281.48 kB` / `88.94 kB` (`index-B7EYvjeK.js`) | `0.82 kB` / `0.45 kB` (`AgentPanel-C93yznRm.js`) |

**Observation:** `npm run build` confirms that `AgentPanel` is split into its own separate chunk (`AgentPanel-C93yznRm.js`, `0.82 kB`). Because `AgentPanel` is currently a lightweight placeholder and Vite includes its dynamic-import preload helper in the entry chunk, the main bundle measured `0.58 kB` (`0.28 kB` gzip) larger in this Task 2 state rather than smaller. As agent-specific tools are added to `AgentPanel`, they will stay isolated in the lazy chunk.

**Network tab verification (local step):** Open Chrome DevTools → **Network**, set throttling to **Slow 3G**, navigate to `/`, and confirm `AgentPanel-*.js` is not requested on initial load and is only requested when navigating to `/agent` as an authenticated agent. Capture screenshots of the `npm run build` terminal output and Network tab for your submission report.

## Integrated REST API Endpoints (Backend Dependencies for Task 3 / Task 4)

All requests use `import.meta.env.VITE_API_URL` and send `Authorization: Bearer <token>` from `AuthContext` on authenticated routes:

- `POST /api/v1/auth/login` — Authenticates user and returns `{ token, customer, role }` (`LoginPage.jsx`)
- `GET /api/v1/hubs` — Returns available origin hubs (`_id`, `name`, `city`) for `BookParcelPage.jsx`
- `POST /api/v1/parcels` — Creates a parcel with `{ originHubId, destinationCity, weightKg, serviceType }`; backend computes final `charge` and returns `trackingId` (`BookParcelPage.jsx`)
- `GET /api/v1/parcels/my` — Returns the logged-in customer's parcels (`MyParcelsPage.jsx`)
- `PATCH /api/v1/parcels/:id/cancel` — Cancels a `booked` parcel by MongoDB `_id` and returns the updated parcel (`MyParcelsPage.jsx`)

## Testing Checklist

- [ ] Start Express backend on `http://localhost:5000` and verify `frontend/.env` has `VITE_API_URL=http://localhost:5000`.
- [ ] Unauthenticated access to `/book`, `/my-parcels`, or `/agent` redirects to `/`.
- [ ] Customer login stores `{ customer, token, role }` in `AuthContext` and `localStorage` and survives page refresh.
- [ ] Non-agent user visiting `/agent` is redirected to `/my-parcels`.
- [ ] `MyParcelsPage` shows loading state, fetches `GET /api/v1/parcels/my`, handles `401` by calling `logout()` and redirecting to `/`, and shows `"Unable to load your parcels. Please try again."` on failure.
- [ ] Status filter dropdown (`All`, `booked`, `in-transit`, `out-for-delivery`, `delivered`, `cancelled`) filters parcels client-side without issuing new network requests.
- [ ] Clicking **Cancel** on a `booked` parcel calls `PATCH /api/v1/parcels/:id/cancel` using the MongoDB `_id`, prevents duplicate requests while pending, and updates only that parcel in state.
- [ ] `BookParcelPage` prevents submitting an unselected/invalid `originHubId`, sends `{ originHubId, destinationCity, weightKg, serviceType }` without trusting client-side charge, and displays the server-returned `trackingId`.
- [ ] Chrome DevTools Network (Slow 3G) confirms `AgentPanel-*.js` is only fetched when visiting `/agent`.

---

## Backend Setup & Startup (Task 3)

1. Ensure MongoDB is running locally on `mongodb://127.0.0.1:27017` (database name: `swiftparcel`).
2. Create `backend/.env` from `backend/.env.example`:
   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
   JWT_SECRET=replace_with_a_long_random_secret
   PORT=5000
   CORS_ORIGIN=http://localhost:5173
   ```
3. Install dependencies and start the server:
   ```powershell
   cd backend
   npm install
   npm start
   ```
   (Or run `node server.js` directly.)

### Creating an Agent Account in MongoDB
Registration via `POST /api/v1/auth/register` always assigns `role: "customer"`. To promote an account to `agent` for testing agent-only routes, update the user document directly in `mongosh`:
```javascript
use swiftparcel
db.Customer.updateOne(
  { email: "agent@example.com" },
  { $set: { role: "agent" } }
)
```

## Richardson Maturity Model (RMM) Level

This API reaches **Richardson Maturity Model Level 2**. It models domain entities using distinct resource-oriented URIs (`/api/v1/auth`, `/api/v1/hubs`, `/api/v1/parcels`) and uses standard HTTP verbs (`GET`, `POST`, `PATCH`) with semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), but does not include HATEOAS hypermedia links in JSON responses (which would be required for Level 3).

## Postman / Thunder Client API Test Cases

| # | Scenario | Method & URL | Expected Status |
| --- | --- | --- | --- |
| 1 | Successful registration & login | `POST /api/v1/auth/register` then `POST /api/v1/auth/login` | `201`, then `200` with JWT |
| 2 | Invalid login | `POST /api/v1/auth/login` (wrong password) | `401` |
| 3 | Missing or expired token | `GET /api/v1/parcels/my` (no/expired `Authorization` header) | `401` |
| 4 | Customer attempting agent-only operation | `PATCH /api/v1/hubs/:id` with customer JWT | `403` |
| 5 | Successful parcel creation | `POST /api/v1/parcels` with valid body & customer JWT | `201` with `trackingId` & server `charge` |
| 6 | Listing only logged-in customer's parcels | `GET /api/v1/parcels/my` with customer JWT | `200` with only caller's parcels |
| 7 | Cancelling another customer's parcel | `PATCH /api/v1/parcels/:id/cancel` with different customer JWT | `403` |
| 8 | Invalid parcel body | `POST /api/v1/parcels` with empty `destinationCity` or negative `weightKg` | `400` (rejected by `validateParcel`) |
| 9 | Invalid resource ID | `PATCH /api/v1/parcels/not-an-id/cancel` or non-existent ObjectId | `400` / `404` |
| 10 | Valid & invalid parcel status transitions | `PATCH /api/v1/parcels/:id/status` (`booked` → `in-transit` vs `booked` → `delivered`) | `200` for valid, `400` for skipped/backward |

---

## MongoDB & Mongoose Setup (Task 4)

### Seeding Hubs
Run the idempotent seed script from `backend/` (creates 3 hubs in collection `Hub`, including one with `isOperational: false` and six-digit string pincodes):
```powershell
cd backend
npm run seed
```
Running `npm run seed` multiple times uses `$setOnInsert` with `upsert: true`, so duplicate hub records are never created.

### Example API Responses

**Successful Parcel Creation (`201 Created`):**
```json
{
  "success": true,
  "trackingId": "SP17651854001234",
  "parcel": {
    "_id": "67554abc1234567890abcdef",
    "trackingId": "SP17651854001234",
    "customerId": "67554aaa1234567890abcdef",
    "originHubId": "675549991234567890abcdef",
    "destinationCity": "Mumbai",
    "weightKg": 2,
    "serviceType": "express",
    "charge": 135,
    "status": "booked",
    "createdAt": "2026-12-08T09:16:40.000Z",
    "updatedAt": "2026-12-08T09:16:40.000Z"
  }
}
```

**Validation Error (`400 Bad Request`):**
```json
{
  "success": false,
  "message": "weightKg must be a number between 0.1 and 30."
}
```

**Duplicate Key Error (`409 Conflict`):**
```json
{
  "success": false,
  "message": "A record with this email already exists."
}
```

### Capturing Evidence in MongoDB Compass / Atlas for Your Report
1. **Error Response Evidence:** In Postman or Thunder Client, send a `POST /api/v1/parcels` request with `weightKg: 35` (or an invalid `originHubId`), or send a duplicate `POST /api/v1/auth/register` request, and screenshot the formatted `400` / `409` JSON response.
2. **Saved Parcel Document Evidence:** Open **MongoDB Compass** (connected to `mongodb://127.0.0.1:27017`), expand the `swiftparcel` database, open the **`Parcel`** collection, and screenshot a saved parcel document showing `trackingId`, `customerId` (`ObjectId`), `originHubId` (`ObjectId`), server-computed `charge`, `status`, `createdAt`, and `updatedAt`, plus the **Indexes** tab showing `{ customerId: 1, createdAt: -1 }`.
