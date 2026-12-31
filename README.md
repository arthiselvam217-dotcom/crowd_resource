# Crowd Resource Allocator

> A full-stack civic-tech web application designed to allocate scarce, limited resources fairly, democratically, and transparently when demand exceeds supply.

---

## Project Objective

In disaster response, emergency medical triage, community aid, and shared public operations, critical resources (laptops, generators, trauma kits, water filtration units) are strictly limited. **Crowd Resource Allocator** unites **multi-factor urgency weighting**, **community peer voting**, and **real-time inventory availability** into a transparent and explainable ranking engine. Every user and administrator can inspect exact point breakdowns and plain-language explanations for every ranking position.

---

## Architecture & Technology Stack

| Layer | Technology | Key Capabilities |
| :--- | :--- | :--- |
| **Frontend** | React 18 + Vite | Civic-tech SPA, role-based routes, responsive tables & forms |
| **Styling** | Tailwind CSS + Lucide Icons | Warm-white, forest-green & charcoal design system (`Public Sans` + `IBM Plex Mono`) |
| **Routing** | React Router v6 | Protected routes (`/dashboard`, `/admin`, `/ranking`, `/voting`, `/resources`, `/history`) |
| **Backend** | Python 3 + FastAPI + Uvicorn | Type-validated REST API (`Pydantic v2`), atomic transactions, unified error responses |
| **Database** | SQLite 3 (`sqlite3` stdlib) | Relational tables (`users`, `resources`, `requests`, `votes`, `allocations`) with `PRAGMA foreign_keys = ON` |
| **Security** | `PyJWT` + `bcrypt` | Stateless JWT bearer authentication & salted bcrypt password verification |
| **Testing** | `pytest` + `httpx` | Automated API, validation, ranking math, and database compatibility test suite |

---

## User Roles & Features

### 1. Administrator (`role = 'admin'`)
- **Resource Inventory Management**: Create, edit, adjust quantities, and delete unreferenced resources.
- **Ranked Allocation Queue**: Review live ranked demands with stock checks and execute atomic allocations.
- **Complete Request Registry**: Filter all historical and active requests by resource, urgency, status, or search text.
- **Allocation History Ledger**: Inspect permanent dispatch logs with timestamps, recipients, notes, and authorizing officer.

### 2. Community Member (`role = 'user'`)
- **Browse Resource Pool**: View real-time available stock, total stock, and allocation counts.
- **Submit Resource Requests**: Request specific quantities with defined urgency levels (`Critical`, `High`, `Medium`, `Low`), purpose, and justification.
- **My Submitted Requests**: Track request status (`Pending Review`, `Allocated`, `Rejected`), queue rank, and priority score.
- **Explainable Ranking Audit ("Why this rank?")**: Inspect exact factor scores and plain-language explanations.
- **Community Voting**: Upvote or withdraw votes on peer requests (1 vote per request per user; self-voting is strictly blocked).

---

## Explainable Ranking Algorithm

Pending requests are scored dynamically on a **0–100 scale**:

$$\text{Priority Score} = \text{Urgency (50\%)} + \text{Community Votes (30\%)} + \text{Resource Availability (20\%)}$$

1. **Urgency Severity (Max 50.0 pts)**:
   - `Critical`: `+50.0 pts`
   - `High`: `+37.5 pts`
   - `Medium`: `+25.0 pts`
   - `Low`: `+12.5 pts`
2. **Community Votes (Max 30.0 pts)**:
   - Normalized against `max(5, max_votes_in_pending_queue)`:
     `min(30.0, (votes / benchmark) * 30.0)` rounded half-up to 1 decimal place.
3. **Resource Availability (Max 20.0 pts)**:
   - `Available <= 0` or `Available < Requested`: `0.0 pts` (`Out of Stock` / `Insufficient Stock`)
   - `Requested <= 0.5 * Available`: `+20.0 pts` (`Sufficient`)
   - `Requested > 0.5 * Available`: `10.0 + 10.0 * ((Available - Requested) / Available)` (`Limited`)
4. **Deterministic Tie-Breaking**:
   - Equal composite scores are ordered by earliest `created_at` timestamp, then lowest `id`.

---

## Python Backend API Reference

All protected endpoints expect `Authorization: Bearer <JWT_TOKEN>`. Errors return JSON `{ "error": "..." }`.

### Health & Authentication
- `GET /api/health` — API health check
- `POST /api/auth/register` — Register user (`name`, `email`, `password` >= 6 chars, `role`)
- `POST /api/auth/login` — Authenticate and receive JWT token
- `GET /api/auth/me` — Fetch current authenticated user profile
- `GET /api/auth/demo-accounts` — List demo accounts

### Resources
- `GET /api/resources` — List all resources with pending/fulfilled request counts
- `GET /api/resources/{resource_id}` — Get a single resource
- `POST /api/resources` *(Admin)* — Create resource (`total_quantity >= 0`, `0 <= available_quantity <= total_quantity`)
- `PUT /api/resources/{resource_id}` *(Admin)* — Update resource details/stock and recalculate rankings
- `DELETE /api/resources/{resource_id}` *(Admin)* — Delete resource (blocked if referenced by requests or allocations)

### Resource Requests
- `POST /api/requests` — Submit request (`resource_id`, integer `requested_quantity > 0`, `urgency`, non-empty `reason`, optional `description`)
- `GET /api/requests/my-requests` — List requests submitted by the current user with ranking explanations
- `GET /api/requests` — List/filter requests (`resource_id`, `urgency`, `status`, `search`)
- `GET /api/requests/{request_id}` — Get single request with explanation breakdown

### Community Voting
- `GET /api/votes/my-votes` — List request IDs voted on by current user
- `POST /api/votes/{request_id}` — Cast vote (blocks self-voting, duplicate votes, and non-pending requests)
- `DELETE /api/votes/{request_id}` — Withdraw vote on a pending request and recalculate rankings

### Ranking, Allocations & Stats
- `GET /api/ranking` — Recalculate and return ordered pending requests (optional `?resource_id=`)
- `GET /api/ranking/explain/{request_id}` — Return factor breakdown and natural-language explanation
- `POST /api/allocations/{request_id}` *(Admin)* — Atomically allocate stock, mark request `allocated`, log audit record, and recalculate rankings
- `GET /api/allocations/history` — Fetch permanent allocation history ledger
- `GET /api/stats/overview` — Fetch aggregate inventory, request, and voting metrics

---

## Setup & Execution Instructions

### Prerequisites
- Python 3.11+ (tested on Python 3.14.6)
- Node.js 18+ and npm (for building or developing the React frontend)

### 1. Backend Setup (FastAPI)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt
```

Optional environment variables (defaults are provided for local development; never commit secrets):
- `PORT` (default: `5000`)
- `JWT_SECRET` (set a strong random string in production)
- `DB_PATH` (default: `backend/data/allocator.sqlite`)

### 2. Frontend Setup & Build
```powershell
cd frontend
npm install
npm run build
```
The compiled static bundle (`frontend/dist`) is served directly by FastAPI on port `5000`.

### 3. Run Automated Backend Tests
```powershell
cd backend
.\venv\Scripts\python.exe -m pytest -v
```

### 4. Start the Application
From the project root (`C:\Users\arthi\OneDrive\Desktop\cra`):
```powershell
cd backend
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 5000
```
Open **`http://localhost:5000`** in your browser.

*(Optional for frontend hot-reload development: run FastAPI on port `5000` and `npm run dev --prefix frontend` on port `3000`, which proxies `/api` to `http://localhost:5000`.)*

---

## Demo Evaluation Accounts

| Persona | Email | Password | Role |
| :--- | :--- | :--- | :--- |
| **Admin Officer** | `admin@allocator.com` | `admin123` | `admin` |
| **Alice Green** | `alice@example.com` | `user123` | `user` |
| **Bob Vance** | `bob@example.com` | `user123` | `user` |
| **Dr. Charlie Kelly** | `charlie@example.com` | `user123` | `user` |
