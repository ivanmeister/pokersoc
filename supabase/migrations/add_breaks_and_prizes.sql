-- Migration: add is_break to blind_structures, prize_pool + places_paid to tournaments

ALTER TABLE blind_structures
  ADD COLUMN IF NOT EXISTS is_break BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE tournaments
  ADD COLUMN IF NOT EXISTS prize_pool NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS places_paid INTEGER;
