-- Run this in Supabase SQL editor (Database > SQL Editor)
ALTER TABLE live_tournament_state
  ADD COLUMN IF NOT EXISTS rebuys INTEGER NOT NULL DEFAULT 0;
