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
ALTER TABLE "games" ADD CONSTRAINT "games_dedupe_window_excl" EXCLUDE USING gist (
  "dedupe_key" WITH =,
  tstzrange("started_at", "started_at" + interval '5 minutes') WITH &&
) WHERE ("status" <> 'abandoned');
