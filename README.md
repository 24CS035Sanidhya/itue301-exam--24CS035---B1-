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
