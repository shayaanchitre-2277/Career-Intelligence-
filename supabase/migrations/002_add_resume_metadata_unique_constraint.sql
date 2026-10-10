-- Migration to add idempotency unique constraint for resume uploads
-- This ensures that a single student cannot have duplicate metadata records for the exact same file content (storage_path)

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'uq_resume_metadata_student_path'
    ) THEN
        ALTER TABLE public.resume_metadata
        ADD CONSTRAINT uq_resume_metadata_student_path UNIQUE (student_id, storage_path);
    END IF;
END $$;
