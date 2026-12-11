# KRIS Community — Backend API

Node.js + Express + TypeScript + PostgreSQL backend for the KRIS Community discovery platform.

## Prerequisites

- Node.js >= 18
- PostgreSQL 15
- A `kris` database created in Postgres

## Setup

```bash
npm install

# Generate Prisma client and run migrations
npx prisma generate
npx prisma migrate dev

# (Optional) seed sample communities and tags
npm run db:seed

# Start dev server
npm run dev
```

Server runs on `http://localhost:4000` by default.

- Swagger UI: `http://localhost:4000/docs`
- OpenAPI JSON: `http://localhost:4000/openapi.json`

## Environment variables

Copy `.env.example` to `.env`:

```bash
DATABASE_URL="postgresql://user@localhost:5432/kris"
JWT_SECRET="change-me"
PORT=4000
```

## Core API endpoints

### Auth

- `POST /auth/register` — create profile + get token
- `POST /auth/login` — get token

### User

- `GET /users/me` — current profile
- `PATCH /users/me` — update profile, interests
- `GET /users/me/communities` — communities the user joined/owns

### Tags

- `GET /tags?search=photo` — search interests
- `POST /tags` — create a new interest

### Communities

- `GET /communities?search=&city=&tag=&purpose=&page=&limit=` — explore
- `GET /communities/:id` — community details + events
- `POST /communities` — create community (auth)
- `PATCH /communities/:id` — update community (owner/organizer)
- `POST /communities/:id/join` — join community (auth)
- `DELETE /communities/:id/membership` — leave community (auth)
- `GET /communities/:id/members` — list members

### Events

- `GET /events?communityId=&search=&city=&page=&limit=` — explore events
- `GET /events/:id` — event details
- `GET /events/communities/:communityId/events` — events inside a community
- `POST /events/communities/:communityId/events` — create event (owner/organizer)
- `POST /events/:id/register` — register for an event
- `DELETE /events/:id/register` — cancel registration

Auth-required endpoints expect the header:

```
Authorization: Bearer <token>
```

## Phase 1 core loop covered

1. Create profile (`POST /auth/register`)
2. Explore communities (`GET /communities`)
3. View community (`GET /communities/:id`)
4. Join community (`POST /communities/:id/join`)
5. View events (`GET /events/communities/:communityId/events`)
6. Create own community (`POST /communities`)
7. Create events inside own community (`POST /events/communities/:communityId/events`)

## Testing with Postman

Import the collection:

```bash
/Users/anubhutijadaun/kris-community/backend/postman/KRIS-Community.postman_collection.json
```

The collection includes variables `base_url`, `token`, `user_id`, `community_id`, and `event_id`. The Register/Login and Create Community/Event requests automatically set these variables from the response.

## Viewing the database

### Option 1: pgAdmin

Connect with these details:

- **Host:** `localhost`
- **Port:** `5432`
- **Database:** `kris`
- **Username:** `anubhutijadaun`
- **Password:** leave blank (local trust auth)

Main tables:

- `User`
- `Tag`
- `Community`
- `Membership`
- `Event`
- `EventRegistration`
- `UserInterest`
- `CommunityTag`

### Option 2: Prisma Studio

```bash
npx prisma studio
```

Opens at `http://localhost:5555` and lets you browse/edit all tables through Prisma.

## Scripts

- `npm run dev` — tsx watch
- `npm run build` — compile to `dist/`
- `npm run start` — run compiled app
- `npm run db:migrate` — run Prisma migrations
- `npm run db:generate` — generate Prisma client
- `npm run db:seed` — seed sample data
- `npm run db:studio` — open Prisma Studio
