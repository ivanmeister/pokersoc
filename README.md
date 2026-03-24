# PokerSoc — University Poker Society Management App

A full-stack web application for managing a university poker society. Built with Next.js 16, Supabase, and Tailwind CSS.

## Features

- **Social Feed** — Post updates, react with emojis, comment on posts
- **Tournament Management** — Create, schedule, and manage poker tournaments
- **Live Tournament Display** — Projector-ready clock with blind levels, player count, average stack
- **Admin Control Panel** — Real-time blind level control, pause/resume clock
- **Leaderboard** — Live player rankings with points, wins, and streaks
- **Player Profiles** — Loyalty streaks for consecutive event attendance
- **Two User Roles** — Admins and Society Members

## Tech Stack

- **Next.js 16** (App Router, Server Components)
- **TypeScript**
- **Tailwind CSS** + shadcn/ui
- **Supabase** — PostgreSQL, Auth, Row Level Security, Realtime

## Getting Started

### 1. Create a Supabase project

Go to [supabase.com](https://supabase.com) and create a new project.

### 2. Set up the database

In your Supabase project dashboard, go to **SQL Editor** and run the contents of `supabase/schema.sql`. This creates all tables, RLS policies, triggers, and functions.

### 3. Enable Realtime

In Supabase dashboard → **Database** → **Replication** → enable the `live_tournament_state` table for Realtime.

### 4. Configure environment variables

Edit `.env.local` and fill in your Supabase credentials:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Find these in Supabase → **Project Settings** → **API**.

### 5. Install and run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 6. Create your first admin

1. Sign up via `/signup`
2. In Supabase dashboard → **Table Editor** → `profiles` → find your row → set `role` to `admin`

## Project Structure

```
app/
  (app)/              # Authenticated routes
    feed/             # Social feed
    tournaments/      # Tournament list + detail pages
    leaderboard/      # Player rankings
    profile/          # Player profiles + settings
    admin/            # Admin dashboard + management
  live/[id]/          # Projector display (no auth required)
  login/ signup/      # Auth pages
  api/                # API routes

components/
  feed/               # PostCard, PostComposer, FeedList
  tournaments/        # TournamentCard, BlindStructureTable, etc.
  live/               # TournamentClock, BlindDisplay, StatsBar
  admin/              # AdminControlPanel, BlindLevelEditor, TournamentForm
  leaderboard/        # LeaderboardTable
  profile/            # ProfileHeader, StatsGrid, TournamentHistory
  layout/             # Sidebar, MobileNav
  auth/               # AuthProvider

lib/
  supabase/           # Browser + server Supabase clients
  database.types.ts   # TypeScript types for all tables

supabase/
  schema.sql          # Complete database schema
```

## All Pages

| Path | Description | Auth |
|------|-------------|------|
| `/feed` | Social feed | Member |
| `/tournaments` | Upcoming / Live / Completed | Member |
| `/tournaments/[id]` | Tournament detail, registration, results | Member |
| `/live/[id]` | **Projector view** — live clock + blinds | Public |
| `/leaderboard` | Player rankings | Member |
| `/profile/[username]` | Player profile + loyalty streak | Member |
| `/admin` | Admin dashboard | Admin |
| `/admin/tournaments/new` | Create tournament | Admin |
| `/admin/tournaments/[id]/edit` | Edit tournament | Admin |
| `/admin/tournaments/[id]/blind-structure` | Manage blind levels | Admin |
| `/admin/tournaments/[id]/control` | **Live control panel** | Admin |
| `/admin/tournaments/[id]/results` | Enter final results | Admin |
| `/admin/members` | Manage member roles | Admin |

## Deployment

1. Push to GitHub
2. Import at [vercel.com](https://vercel.com)
3. Add the three environment variables in Vercel dashboard
4. Deploy

## Live Tournament Workflow

1. Admin creates a tournament and sets up the blind structure
2. On tournament day → `/admin/tournaments/[id]/control` → **Start Tournament**
3. Open `/live/[id]` on the projector (no login needed)
4. Admin uses the control panel to pause/resume, advance levels, update chip counts
5. All changes reflect on the projector in real time via Supabase Realtime
6. After the tournament → `/admin/tournaments/[id]/results` to enter final positions
7. Leaderboard and loyalty streaks update automatically
