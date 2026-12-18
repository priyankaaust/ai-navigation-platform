BEGIN;

-- NavPilot AI
-- PostgreSQL database schema
-- Version: 1.0

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    display_name VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL
        DEFAULT (NOW() + INTERVAL '24 hours')
);

CREATE TABLE IF NOT EXISTS trips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL
        REFERENCES sessions(id) ON DELETE CASCADE,

    destination_name VARCHAR(255) NOT NULL,
    destination_place_id TEXT,

    arrival_deadline TIMESTAMPTZ,

    constraints JSONB NOT NULL DEFAULT '{}',

    distance_meters INTEGER
        CHECK (distance_meters >= 0),

    duration_seconds INTEGER
        CHECK (duration_seconds >= 0),

    estimated_arrival TIMESTAMPTZ,

    status VARCHAR(20) NOT NULL DEFAULT 'draft'
        CHECK (status IN (
            'draft',
            'confirmed',
            'active',
            'completed',
            'cancelled'
        )),

    idempotency_key VARCHAR(100),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (session_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS stops (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    trip_id UUID NOT NULL
        REFERENCES trips(id) ON DELETE CASCADE,

    stop_order INTEGER NOT NULL
        CHECK (stop_order >= 1),

    place_id TEXT,

    place_name VARCHAR(255) NOT NULL,

    stop_type VARCHAR(30) NOT NULL
        CHECK (stop_type IN (
            'fuel',
            'coffee',
            'pharmacy',
            'charging',
            'restaurant',
            'destination',
            'other'
        )),

    visit_duration_minutes INTEGER NOT NULL DEFAULT 0
        CHECK (visit_duration_minutes >= 0),

    is_required BOOLEAN NOT NULL DEFAULT TRUE,

    UNIQUE (trip_id, stop_order)
);

CREATE TABLE IF NOT EXISTS preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    preference_key VARCHAR(100) NOT NULL,
    preference_value JSONB NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (user_id, preference_key)
);

CREATE TABLE IF NOT EXISTS evaluation_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    session_id UUID
        REFERENCES sessions(id) ON DELETE SET NULL,

    scenario_name VARCHAR(100) NOT NULL,
    model_name VARCHAR(100),
    prompt_version VARCHAR(30),

    task_success BOOLEAN,
    tool_call_correct BOOLEAN,

    latency_ms INTEGER
        CHECK (latency_ms >= 0),

    estimated_cost_usd NUMERIC(12, 8)
        CHECK (estimated_cost_usd >= 0),

    outcome VARCHAR(20) NOT NULL
        CHECK (outcome IN (
            'success',
            'failure',
            'timeout',
            'fallback'
        )),

    error_code VARCHAR(100),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for common queries

CREATE INDEX IF NOT EXISTS idx_sessions_user
    ON sessions(user_id);

CREATE INDEX IF NOT EXISTS idx_sessions_expiry
    ON sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_trips_session
    ON trips(session_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_evaluation_created
    ON evaluation_events(created_at);

COMMIT;
