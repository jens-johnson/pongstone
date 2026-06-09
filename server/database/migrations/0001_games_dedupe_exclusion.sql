-- Game atomicity / dedup (kickoff §2.5): "same player-set + mode within 5
-- minutes = the same game." Enforced declaratively (no advisory locks needed,
-- so it works with the stateless Neon HTTP driver).
--
-- btree_gist lets a GiST index mix the scalar `=` on dedupe_key with the range
-- `&&` overlap on a forward 5-minute window. Two games share a key only if
-- their [started_at, started_at + 5min) windows overlap — i.e. they were
-- started < 5 minutes apart. Abandoned games are exempt.
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
-- `timestamptz + interval` is only STABLE (the general interval case interacts
-- with the session time zone), so Postgres won't allow it directly in an index
-- expression. A fixed minutes-scale interval IS deterministic, so we wrap it in
-- an IMMUTABLE helper — the standard pattern for "no two rows within N minutes".
CREATE OR REPLACE FUNCTION pongstone_dedupe_window(ts timestamptz)
  RETURNS tstzrange
  LANGUAGE sql IMMUTABLE PARALLEL SAFE
  AS $$ SELECT tstzrange(ts, ts + interval '5 minutes') $$;
--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_dedupe_window_excl" EXCLUDE USING gist (
  "dedupe_key" WITH =,
  pongstone_dedupe_window("started_at") WITH &&
) WHERE ("status" <> 'abandoned');
