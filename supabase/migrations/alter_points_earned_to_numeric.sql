-- Change points_earned from INTEGER to NUMERIC to support 0.25 streak bonuses
ALTER TABLE tournament_results
  ALTER COLUMN points_earned TYPE NUMERIC USING points_earned::NUMERIC;

-- Also update leaderboard_snapshots total_points to NUMERIC
ALTER TABLE leaderboard_snapshots
  ALTER COLUMN total_points TYPE NUMERIC USING total_points::NUMERIC;
