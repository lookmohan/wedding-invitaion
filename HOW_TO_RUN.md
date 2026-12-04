# How to Run — Wedding Invitation (Full Stack)

## Project structure

```
wedding-app/
├── backend/
│   ├── main.py           ← FastAPI server (Python)
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx       ← Wedding invitation page
│   │   ├── Admin.jsx     ← Admin dashboard
│   │   ├── main.jsx      ← Entry point (auto-routes /admin)
│   │   ├── data.js       ← Wedding details & venue data
│   │   ├── translations.js ← EN / Tamil strings
│   │   └── styles.css
│   ├── public/assets/    ← Place couple.jpg, groom.jpg, bride.jpg, wedding-music.mp3 here
│   ├── package.json
│   ├── vite.config.js
│   └── .env              ← API endpoints
└── HOW_TO_RUN.md         ← This file
```

---

## Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Python | 3.11+ | https://python.org |
| Node.js | 18+ | https://nodejs.org |
| npm | 9+ | Included with Node |

---

## 1 — Backend (Python / FastAPI)

### First-time setup

```bash
cd wedding-app/backend

# Create a virtual environment
python -m venv venv

# Activate it
# macOS / Linux:
source venv/bin/activate
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt
```

### Configure

```bash
# Copy the example env file
cp .env.example .env

# Open .env and set a strong admin key
# DB_PATH=wedding.db          (SQLite file — created automatically)
# ADMIN_API_KEY=your-secret   (use any long random string)
# FRONTEND_ORIGIN=http://localhost:5173
```

### Run the server

```bash
# Still in backend/ with venv active
uvicorn main:app --reload --port 8000
```

The API is now live at **http://localhost:8000**

- Interactive docs: http://localhost:8000/docs
- Health check:    http://localhost:8000/

---

## 2 — Frontend (React / Vite)

### First-time setup

```bash
cd wedding-app/frontend
npm install
```

### Configure

The `.env` file already points to the local backend:

```
VITE_RSVP_ENDPOINT=http://localhost:8000/api/rsvp
VITE_WISHES_ENDPOINT=http://localhost:8000/api/wishes
VITE_ADMIN_BASE=http://localhost:8000
```

No changes needed for local development.

### Add your media assets

Place these files in `frontend/public/assets/`:

| File | Description |
|------|-------------|
| `couple.jpg`         | Hero couple photo |
| `groom.jpg`          | Groom portrait |
| `bride.jpg`          | Bride portrait |
| `wedding-music.mp3`  | Background music |

They are optional — the site shows elegant fallbacks if missing.

### Run the dev server

```bash
# In frontend/
npm run dev
```

The wedding invitation is now at **http://localhost:5173**

---

## 3 — Running both together

Open **two terminals**:

**Terminal 1 — Backend**
```bash
cd wedding-app/backend
source venv/bin/activate    # (or .\venv\Scripts\Activate.ps1 on Windows)
uvicorn main:app --reload --port 8000
```

**Terminal 2 — Frontend**
```bash
cd wedding-app/frontend
npm run dev
```

Then open: **http://localhost:5173**

---

## 4 — Admin Dashboard

Go to **http://localhost:5173/admin** (or add `#admin` to the URL).

Sign in with the `ADMIN_API_KEY` from `backend/.env`.

The dashboard shows:
- Live stats (RSVPs, attendance count, event breakdown, wishes)
- Full RSVP table with guest counts
- Wishes table with one-click approve

---

## 5 — API Reference

All endpoints accept and return JSON.

### Public

| Method | URL | Body | Description |
|--------|-----|------|-------------|
| POST | `/api/rsvp` | `{name, phone?, attending, guests, events[]}` | Submit RSVP |
| POST | `/api/wishes` | `{name, message}` | Submit wish |

### Admin (require `X-Admin-Key: <key>` header)

| Method | URL | Description |
|--------|-----|-------------|
| GET | `/admin/stats` | Summary counts |
| GET | `/admin/rsvps?attending=yes&limit=100` | List RSVPs |
| GET | `/admin/wishes?status=pending` | List wishes |
| POST | `/admin/wishes/{id}/approve` | Approve a wish |

---

## 6 — Production Deployment

### Backend

```bash
# Install gunicorn alongside uvicorn
pip install gunicorn

# Run with multiple workers
gunicorn main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

Set environment variables on your server:
```
DB_PATH=/data/wedding.db
ADMIN_API_KEY=<very-long-random-string>
FRONTEND_ORIGIN=https://yourdomain.com
```

### Frontend

```bash
cd frontend

# Build for production
npm run build
# Output is in frontend/dist/

# Serve with any static host (nginx, Vercel, Netlify, etc.)
# Or preview locally:
npm run preview
```

Update `frontend/.env` before building for production:
```
VITE_RSVP_ENDPOINT=https://your-api-domain.com/api/rsvp
VITE_WISHES_ENDPOINT=https://your-api-domain.com/api/wishes
VITE_ADMIN_BASE=https://your-api-domain.com
```

---

## 7 — Customising Wedding Details

Edit `frontend/src/data.js` to change:
- Bride & groom names and parents
- Event dates, times, and venues
- Google Maps embed URLs and coordinates
- Music file path and photo paths

Edit `frontend/src/translations.js` to update any English or Tamil text.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| CORS error in browser | Make sure `FRONTEND_ORIGIN` in backend `.env` matches the URL you open |
| `uvicorn` not found | Activate the virtual environment first (`source venv/bin/activate`) |
| `npm: command not found` | Install Node.js from https://nodejs.org |
| DB locked error | Only one uvicorn process should run at a time in development |
| Images not showing | Check files are in `frontend/public/assets/` with correct filenames |
| Admin login fails | Check `ADMIN_API_KEY` in `backend/.env` matches what you type |
