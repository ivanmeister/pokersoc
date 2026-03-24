---
name: PokerSoc App Status
description: Current status of the pokersoc app — what's built, what remains
type: project
---

App is fully scaffolded and builds cleanly (npm run build succeeds).

**Next steps for user:**
1. Create Supabase project at supabase.com
2. Run supabase/schema.sql in Supabase SQL editor
3. Enable Realtime on live_tournament_state table
4. Fill in .env.local with Supabase credentials
5. Run npm run dev
6. Sign up, then manually set role='admin' in Supabase profiles table

**Why:** The app needs a Supabase backend to function — all data, auth, and realtime go through Supabase.

**How to apply:** If user asks why the app doesn't work or shows errors, the most likely cause is missing Supabase credentials or unrun schema.
