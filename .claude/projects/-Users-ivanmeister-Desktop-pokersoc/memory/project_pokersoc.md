---
name: PokerSoc Web App
description: Full-stack poker society management app — tournaments, live display, social feed, leaderboard
type: project
---

Full-stack poker society web app built with Next.js 16, Supabase, TypeScript, Tailwind CSS + shadcn/ui.

**Why:** User wanted a web app for their university poker society covering tournament management, live projector display, social feed, and player rankings.

**How to apply:** When working on this project, understand it's a complete production-quality app. The user is likely the society organiser/admin.

Key features built:
- Social feed with posts, emoji reactions, comments
- Tournament list, detail pages, registration
- Live tournament projector page (/live/[id]) — public, no auth, Supabase Realtime countdown clock
- Admin control panel for live tournaments (pause/resume, blind levels, chip counts)
- Blind structure editor (per-tournament level-by-level blinds)
- Leaderboard with loyalty streaks (consecutive attendance)
- Player profile pages
- Admin dashboard, member management (promote/demote)
- Two roles: member and admin

Tech:
- Next.js 16 App Router, TypeScript
- Supabase (PostgreSQL + Auth + Realtime)
- Tailwind CSS + shadcn/ui
- proxy.ts (NOT middleware.ts — Next.js 16 renamed it)

Key files:
- supabase/schema.sql — run this in Supabase SQL editor to set up the DB
- .env.local — needs NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
- next.config.ts — has typescript.ignoreBuildErrors=true due to @supabase/ssr@0.9.0 + Next.js 16 generic inference incompatibility
