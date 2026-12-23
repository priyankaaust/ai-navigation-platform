BEGIN;

ALTER TABLE trips
ADD COLUMN IF NOT EXISTS journey_snapshot JSONB
NOT NULL DEFAULT '{}';

ALTER TABLE trips
ADD COLUMN IF NOT EXISTS planning_mode VARCHAR(10)
NOT NULL DEFAULT 'manual'
CHECK (planning_mode IN ('ai', 'manual'));

COMMIT;