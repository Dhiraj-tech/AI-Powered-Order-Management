# AI-Powered Order Management System

Full-stack manufacturing order management app with:
- FastAPI backend + SQLite database
- React frontend dashboard
- AI-assisted chat command processing (Gemini or offline fallback parser)

## Project Requirements Covered

- Web-based NLP chat interface for all business actions
- Create orders from natural language (part/material/qty/deadline extraction)
- Progress order statuses through `Received -> In Review -> Accepted`
- Log quality checkpoints through chat (allowed only after `Accepted`)
- Read-only order dashboard with latest quality note and note timestamp
- JWT-protected authentication (register/login required)
- Per-user order isolation (each user sees and updates only their own orders)
- Order lookup by ID in chat, with table filtered to that specific order row

## Tech Stack

- **Backend:** FastAPI, SQLAlchemy, SQLite, Passlib
- **Frontend:** React (Vite), Axios
- **AI/NLP:** Google Gemini (`google-generativeai`) with deterministic fallback parser

## Run Locally

### 1) Backend setup

```bash
cd backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app:app --reload
```

Backend runs at `http://127.0.0.1:8000`.

Optional for Gemini:
- Create `backend/.env`
- Add `GEMINI_API_KEY=your_key_here`

### 2) Frontend setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://127.0.0.1:5173`.

## API Endpoints

### Auth
- `POST /auth/register`
- `POST /auth/login`

### Orders (JWT-protected)
- `POST /create-order`
- `GET /orders`
- `PUT /update-status`
- `POST /add-quality-note`

### Chat (JWT-protected)
- `POST /chat`

All order and chat endpoints require `Authorization: Bearer <token>`.

## Required Status Flow

`Received -> In Review -> Accepted`

Backward/same-stage transitions are blocked.

## Chat-Only Actions (Examples)

- `create 50 steel valves before June 20`
- `update order 1 status to in review`
- `update order 1 status to accepted`
- `change order 1 quantity to 80`
- `add quality note for order 1: excellent`
- `delete order 1`

## Order Lookup in Chat

These show a specific order and filter the table to that row:
- `1`
- `order 1`
- `show details of order 1`
- `order 1 status`

## Notes

- Dashboard ID is user-friendly per-user numbering (`1, 2, 3...` for each account).
- Internal database IDs are global, but access is strictly user-scoped.
