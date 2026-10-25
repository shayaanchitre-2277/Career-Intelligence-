-- ===========================================================================
-- Migration 003: Add posted_at to internships table
-- Description: Adds a nullable TIMESTAMPTZ column to record the original,
-- verified job posting timestamp from ATS providers (e.g. Lever).
-- Safe and repeatable: uses ADD COLUMN IF NOT EXISTS and CREATE INDEX IF NOT EXISTS.
-- ===========================================================================

ALTER TABLE public.internships
ADD COLUMN IF NOT EXISTS posted_at TIMESTAMPTZ;

-- Index to optimize chronological filtering, range queries, and velocity heatmap grouping
CREATE INDEX IF NOT EXISTS idx_internships_posted_at ON public.internships(posted_at);
