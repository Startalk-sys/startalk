# StarTalk — Startup & Investor Matching Platform

StarTalk connects early-stage startups with the right investors through structured profiles, curated matching, and real-time messaging.

---

## Project Structure

```
StarTalk/
├── server/                       # Node.js + Express + PostgreSQL + Socket.io
│   ├── server.js                 # Entry point — wires Express & Socket.io
│   ├── .env.example              # Required environment variables
│   ├── package.json
│   └── src/
│       ├── db/
│       │   ├── index.js          # pg Pool singleton
│       │   └── schema.sql        # Full DB schema (run once to initialize)
│       ├── middleware/
│       │   └── auth.js           # JWT verification middleware
│       ├── routes/
│       │   ├── auth.js           # POST /register, POST /login, GET /me
│       │   ├── startups.js       # CRUD for startup profiles
│       │   ├── investors.js      # CRUD for investor profiles
│       │   ├── matches.js        # Match lifecycle (create / respond)
│       │   └── messages.js       # REST fallback for chat history
│       └── socket/
│           └── index.js          # Socket.io handlers (real-time messaging)
│
├── client/                       # Next.js 14 (App Router) + TailwindCSS
│   ├── next.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── .env.local.example        # Required env vars for the client
│   ├── package.json
│   └── src/
│       ├── app/
│       │   ├── layout.js         # Root layout (AuthProvider + Toaster)
│       │   ├── page.js           # Landing page
│       │   ├── globals.css       # Tailwind + custom component classes
│       │   ├── (auth)/
│       │   │   ├── login/page.js
│       │   │   └── register/page.js
│       │   ├── dashboard/page.js # Discover startups or investors
│       │   ├── matches/page.js   # View & respond to match requests
│       │   ├── messages/
│       │   │   ├── page.js       # Conversation list
│       │   │   └── [matchId]/page.js  # Real-time chat view
│       │   └── profile/page.js   # Create / edit own profile
│       ├── components/
│       │   ├── Navbar.js
│       │   └── MatchCard.js
│       ├── context/
│       │   └── AuthContext.js    # JWT auth state + helpers
│       └── lib/
│           ├── api.js            # Axios instance pointing at /api
│           └── socket.js         # Socket.io client singleton
│
└── README.md
```

---

## Tech Stack

| Layer      | Technology                              |
|------------|-----------------------------------------|
| Frontend   | Next.js 14, React 18, TailwindCSS 3    |
| Backend    | Node.js, Express 4                      |
| Database   | PostgreSQL (via `pg`)                   |
| Real-time  | Socket.io 4                             |
| Auth       | JWT (jsonwebtoken) + bcryptjs           |
| HTTP       | Axios                                   |

---

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+ running locally

### 1. Database

```bash
psql -U postgres -c "CREATE DATABASE startalk;"
psql -U postgres -d startalk -f server/src/db/schema.sql
```

### 2. Server

```bash
cd server
cp .env.example .env          # fill in DATABASE_URL and JWT_SECRET
npm install
npm run dev                   # starts on http://localhost:4000
```

### 3. Client

```bash
cd client
cp .env.local.example .env.local
npm install
npm run dev                   # starts on http://localhost:3000
```

---

## API Overview

| Method | Route                     | Description                          | Auth |
|--------|---------------------------|--------------------------------------|------|
| POST   | /api/auth/register        | Create account (startup or investor) | —    |
| POST   | /api/auth/login           | Login, receive JWT                   | —    |
| GET    | /api/auth/me              | Fetch current user                   | ✓    |
| GET    | /api/startups             | List all startup profiles            | ✓    |
| PUT    | /api/startups/profile     | Create/update own startup profile    | ✓    |
| GET    | /api/investors            | List all investor profiles           | ✓    |
| PUT    | /api/investors/profile    | Create/update own investor profile   | ✓    |
| POST   | /api/matches              | Investor expresses interest          | ✓    |
| GET    | /api/matches              | List own matches                     | ✓    |
| PATCH  | /api/matches/:id          | Startup accepts/rejects a match      | ✓    |
| GET    | /api/messages/:matchId    | Get chat history for a match         | ✓    |
| POST   | /api/messages/:matchId    | Send a message (REST fallback)       | ✓    |

### Socket.io Events

| Event          | Direction       | Payload                          |
|----------------|-----------------|----------------------------------|
| `join_match`   | client → server | `matchId`                        |
| `leave_match`  | client → server | `matchId`                        |
| `send_message` | client → server | `{ matchId, content }`           |
| `new_message`  | server → client | Full message object              |

---

## Match Flow

```
Investor browses startups → Express Interest (POST /matches)
         ↓
Startup sees pending match → Accept or Decline (PATCH /matches/:id)
         ↓
Both parties can now chat in real time via Socket.io
```

---

## Environment Variables

### Server (`server/.env`)

| Variable       | Description                              |
|----------------|------------------------------------------|
| `PORT`         | HTTP port (default 4000)                 |
| `DATABASE_URL` | PostgreSQL connection string             |
| `JWT_SECRET`   | Secret key for signing JWTs             |
| `CLIENT_URL`   | Frontend origin for CORS                 |

### Client (`client/.env.local`)

| Variable                  | Description                  |
|---------------------------|------------------------------|
| `NEXT_PUBLIC_API_URL`     | Backend API base URL         |
| `NEXT_PUBLIC_SOCKET_URL`  | Socket.io server URL         |
