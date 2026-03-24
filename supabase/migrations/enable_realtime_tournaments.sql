-- Enable Supabase Realtime for the tournaments table so the projector
-- live-updates when the admin changes prize pool / places paid.
ALTER PUBLICATION supabase_realtime ADD TABLE tournaments;

-- Full replica identity ensures the complete row is included in the WAL
-- event so payload.new contains all columns (needed for prize_places JSONB).
ALTER TABLE tournaments REPLICA IDENTITY FULL;
