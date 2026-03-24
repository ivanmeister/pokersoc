-- ============================================================
-- Poker Society Management App — Database Schema
-- Run this in your Supabase SQL editor
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username        TEXT NOT NULL UNIQUE,
  display_name    TEXT,
  avatar_url      TEXT,
  bio             TEXT,
  role            TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles: anyone authenticated can read"
  ON profiles FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "profiles: users can update own"
  ON profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id);

-- ============================================================
-- TOURNAMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS tournaments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by      UUID REFERENCES profiles(id) ON DELETE SET NULL,
  title           TEXT NOT NULL,
  description     TEXT,
  scheduled_at    TIMESTAMPTZ NOT NULL,
  location        TEXT,
  max_players     INTEGER,
  buy_in          NUMERIC(10,2) NOT NULL DEFAULT 0,
  status          TEXT NOT NULL DEFAULT 'upcoming'
                    CHECK (status IN ('upcoming', 'live', 'completed', 'cancelled')),
  cover_image_url TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE tournaments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tournaments: anyone authenticated can read"
  ON tournaments FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "tournaments: admins can insert"
  ON tournaments FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "tournaments: admins can update"
  ON tournaments FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "tournaments: admins can delete"
  ON tournaments FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- ============================================================
-- TOURNAMENT REGISTRATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS tournament_registrations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id   UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status          TEXT NOT NULL DEFAULT 'registered'
                    CHECK (status IN ('registered', 'waitlisted', 'cancelled')),
  registered_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(tournament_id, user_id)
);

ALTER TABLE tournament_registrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "registrations: anyone authenticated can read"
  ON tournament_registrations FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "registrations: users can register themselves"
  ON tournament_registrations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "registrations: users can cancel own or admin can delete"
  ON tournament_registrations FOR DELETE TO authenticated
  USING (
    auth.uid() = user_id OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ============================================================
-- TOURNAMENT RESULTS
-- ============================================================
CREATE TABLE IF NOT EXISTS tournament_results (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id   UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  final_position  INTEGER,
  chips_at_bust   INTEGER,
  prize           NUMERIC(10,2) NOT NULL DEFAULT 0,
  points_earned   INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(tournament_id, user_id)
);

ALTER TABLE tournament_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "results: anyone authenticated can read"
  ON tournament_results FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "results: admins can insert"
  ON tournament_results FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "results: admins can update"
  ON tournament_results FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "results: admins can delete"
  ON tournament_results FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- ============================================================
-- BLIND STRUCTURES
-- ============================================================
CREATE TABLE IF NOT EXISTS blind_structures (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id    UUID NOT NULL REFERENCES tournaments(id) ON DELETE CASCADE,
  level_number     INTEGER NOT NULL,
  small_blind      INTEGER NOT NULL,
  big_blind        INTEGER NOT NULL,
  ante             INTEGER NOT NULL DEFAULT 0,
  duration_minutes INTEGER NOT NULL DEFAULT 20,
  UNIQUE(tournament_id, level_number)
);

ALTER TABLE blind_structures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "blinds: anyone authenticated can read"
  ON blind_structures FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "blinds: admins can insert"
  ON blind_structures FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "blinds: admins can update"
  ON blind_structures FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "blinds: admins can delete"
  ON blind_structures FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Also allow anonymous reads for the projector page
CREATE POLICY "blinds: anon can read"
  ON blind_structures FOR SELECT TO anon USING (TRUE);

-- ============================================================
-- LIVE TOURNAMENT STATE
-- ============================================================
CREATE TABLE IF NOT EXISTS live_tournament_state (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id       UUID NOT NULL UNIQUE REFERENCES tournaments(id) ON DELETE CASCADE,
  current_level       INTEGER NOT NULL DEFAULT 1,
  level_started_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_paused           BOOLEAN NOT NULL DEFAULT FALSE,
  paused_at           TIMESTAMPTZ,
  remaining_seconds   INTEGER,
  players_remaining   INTEGER NOT NULL DEFAULT 0,
  total_entries       INTEGER NOT NULL DEFAULT 0,
  total_chips         BIGINT NOT NULL DEFAULT 0,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE live_tournament_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "live_state: anyone can read (including anon for projector)"
  ON live_tournament_state FOR SELECT USING (TRUE);

CREATE POLICY "live_state: admins can update"
  ON live_tournament_state FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "live_state: admins can insert"
  ON live_tournament_state FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- ============================================================
-- POSTS
-- ============================================================
CREATE TABLE IF NOT EXISTS posts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  tournament_id UUID REFERENCES tournaments(id) ON DELETE SET NULL,
  content       TEXT NOT NULL,
  image_url     TEXT,
  post_type     TEXT NOT NULL DEFAULT 'community'
                  CHECK (post_type IN ('community', 'society')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "posts: anyone authenticated can read"
  ON posts FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "posts: authenticated users can post"
  ON posts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "posts: author or admin can update"
  ON posts FOR UPDATE TO authenticated
  USING (
    auth.uid() = author_id OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "posts: author or admin can delete"
  ON posts FOR DELETE TO authenticated
  USING (
    auth.uid() = author_id OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ============================================================
-- COMMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS comments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  parent_type TEXT NOT NULL CHECK (parent_type IN ('post', 'tournament')),
  parent_id   UUID NOT NULL,
  content     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_parent ON comments(parent_type, parent_id);

ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "comments: anyone authenticated can read"
  ON comments FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "comments: authenticated users can comment"
  ON comments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = author_id);

CREATE POLICY "comments: author or admin can update"
  ON comments FOR UPDATE TO authenticated
  USING (
    auth.uid() = author_id OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "comments: author or admin can delete"
  ON comments FOR DELETE TO authenticated
  USING (
    auth.uid() = author_id OR
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- ============================================================
-- REACTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS reactions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  parent_type TEXT NOT NULL CHECK (parent_type IN ('post', 'tournament', 'comment')),
  parent_id   UUID NOT NULL,
  emoji       TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, parent_type, parent_id, emoji)
);

CREATE INDEX IF NOT EXISTS idx_reactions_parent ON reactions(parent_type, parent_id);

ALTER TABLE reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "reactions: anyone authenticated can read"
  ON reactions FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "reactions: authenticated users can react"
  ON reactions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "reactions: users can remove own reaction"
  ON reactions FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================
-- LOYALTY STREAKS
-- ============================================================
CREATE TABLE IF NOT EXISTS loyalty_streaks (
  id                           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                      UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  current_streak               INTEGER NOT NULL DEFAULT 0,
  longest_streak               INTEGER NOT NULL DEFAULT 0,
  last_attended_tournament_id  UUID REFERENCES tournaments(id) ON DELETE SET NULL,
  updated_at                   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE loyalty_streaks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "streaks: anyone authenticated can read"
  ON loyalty_streaks FOR SELECT TO authenticated USING (TRUE);

-- ============================================================
-- LEADERBOARD SNAPSHOTS
-- ============================================================
CREATE TABLE IF NOT EXISTS leaderboard_snapshots (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  total_points        INTEGER NOT NULL DEFAULT 0,
  tournaments_played  INTEGER NOT NULL DEFAULT 0,
  wins                INTEGER NOT NULL DEFAULT 0,
  top3_finishes       INTEGER NOT NULL DEFAULT 0,
  avg_position        NUMERIC(5,2),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE leaderboard_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "leaderboard: anyone authenticated can read"
  ON leaderboard_snapshots FOR SELECT TO authenticated USING (TRUE);

-- ============================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================

-- Auto-create profile on sign-up
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  base_username TEXT;
  final_username TEXT;
  counter INTEGER := 0;
BEGIN
  -- Derive a username from email prefix
  base_username := split_part(NEW.email, '@', 1);
  -- Sanitise: keep only alphanumeric + underscore
  base_username := regexp_replace(base_username, '[^a-zA-Z0-9_]', '_', 'g');
  final_username := base_username;

  -- Ensure uniqueness
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = final_username) LOOP
    counter := counter + 1;
    final_username := base_username || counter::TEXT;
  END LOOP;

  INSERT INTO public.profiles (id, username, display_name)
  VALUES (
    NEW.id,
    final_username,
    COALESCE(NEW.raw_user_meta_data->>'display_name', final_username)
  );

  INSERT INTO public.loyalty_streaks (user_id)
  VALUES (NEW.id);

  INSERT INTO public.leaderboard_snapshots (user_id)
  VALUES (NEW.id);

  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tournaments_updated_at BEFORE UPDATE ON tournaments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON posts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_live_state_updated_at BEFORE UPDATE ON live_tournament_state
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Refresh leaderboard after results are entered
CREATE OR REPLACE FUNCTION refresh_leaderboard_for_tournament(p_tournament_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Update leaderboard for each player in this tournament
  WITH stats AS (
    SELECT
      tr.user_id,
      COUNT(*)::INTEGER AS tournaments_played,
      SUM(tr.points_earned)::INTEGER AS total_points,
      SUM(CASE WHEN tr.final_position = 1 THEN 1 ELSE 0 END)::INTEGER AS wins,
      SUM(CASE WHEN tr.final_position <= 3 THEN 1 ELSE 0 END)::INTEGER AS top3_finishes,
      ROUND(AVG(tr.final_position), 2) AS avg_position
    FROM tournament_results tr
    WHERE tr.user_id IN (
      SELECT user_id FROM tournament_results WHERE tournament_id = p_tournament_id
    )
    GROUP BY tr.user_id
  )
  INSERT INTO leaderboard_snapshots (user_id, total_points, tournaments_played, wins, top3_finishes, avg_position)
  SELECT user_id, total_points, tournaments_played, wins, top3_finishes, avg_position FROM stats
  ON CONFLICT (user_id) DO UPDATE SET
    total_points = EXCLUDED.total_points,
    tournaments_played = EXCLUDED.tournaments_played,
    wins = EXCLUDED.wins,
    top3_finishes = EXCLUDED.top3_finishes,
    avg_position = EXCLUDED.avg_position,
    updated_at = NOW();

  -- Update loyalty streaks
  PERFORM update_loyalty_streaks_for_tournament(p_tournament_id);
END;
$$;

-- Update loyalty streaks after a tournament
CREATE OR REPLACE FUNCTION update_loyalty_streaks_for_tournament(p_tournament_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  r RECORD;
  prev_tournament_id UUID;
  attended_prev BOOLEAN;
BEGIN
  -- Get the tournament just before this one by scheduled_at
  SELECT id INTO prev_tournament_id
  FROM tournaments
  WHERE scheduled_at < (SELECT scheduled_at FROM tournaments WHERE id = p_tournament_id)
    AND status = 'completed'
  ORDER BY scheduled_at DESC
  LIMIT 1;

  FOR r IN (SELECT user_id FROM tournament_results WHERE tournament_id = p_tournament_id) LOOP
    -- Did this player attend the previous tournament?
    attended_prev := FALSE;
    IF prev_tournament_id IS NOT NULL THEN
      attended_prev := EXISTS (
        SELECT 1 FROM tournament_results
        WHERE tournament_id = prev_tournament_id AND user_id = r.user_id
      );
    END IF;

    UPDATE loyalty_streaks
    SET
      current_streak = CASE WHEN attended_prev THEN current_streak + 1 ELSE 1 END,
      longest_streak = GREATEST(longest_streak, CASE WHEN attended_prev THEN current_streak + 1 ELSE 1 END),
      last_attended_tournament_id = p_tournament_id,
      updated_at = NOW()
    WHERE user_id = r.user_id;
  END LOOP;

  -- Reset streaks for players who did NOT attend this tournament but had a streak going
  UPDATE loyalty_streaks
  SET current_streak = 0, updated_at = NOW()
  WHERE current_streak > 0
    AND last_attended_tournament_id != p_tournament_id
    AND user_id NOT IN (SELECT user_id FROM tournament_results WHERE tournament_id = p_tournament_id);
END;
$$;

-- ============================================================
-- ENABLE REALTIME
-- Run these in Supabase dashboard: Database → Replication → Tables
-- Or uncomment and run:
-- ALTER PUBLICATION supabase_realtime ADD TABLE live_tournament_state;
-- ============================================================
