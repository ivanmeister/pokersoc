-- Track late entries (first-time players arriving after 6:30pm) separately
-- so we can auto-calculate total chips: on-time × 26500 + late × 25000 + rebuys × 25000
ALTER TABLE live_tournament_state
  ADD COLUMN IF NOT EXISTS late_entries integer NOT NULL DEFAULT 0;

-- Enable Supabase Realtime for live_tournament_state so the projector
-- and admin control panel update instantly without page refresh
ALTER PUBLICATION supabase_realtime ADD TABLE live_tournament_state;
ALTER TABLE live_tournament_state REPLICA IDENTITY FULL;
