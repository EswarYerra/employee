-- Employee field validations
-- Generated: 2026-02-08

ALTER TABLE IF EXISTS employees
ADD COLUMN IF NOT EXISTS profile_photo TEXT;

ALTER TABLE IF EXISTS employee_field_validations
ADD COLUMN IF NOT EXISTS is_required BOOLEAN DEFAULT FALSE;
ALTER TABLE IF EXISTS employee_field_validations
ADD COLUMN IF NOT EXISTS min_length INTEGER;
ALTER TABLE IF EXISTS employee_field_validations
ADD COLUMN IF NOT EXISTS max_length INTEGER;
ALTER TABLE IF EXISTS employee_field_validations
ADD COLUMN IF NOT EXISTS regex_pattern TEXT;
ALTER TABLE IF EXISTS employee_field_validations
ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE IF EXISTS employee_field_validations
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE TABLE IF NOT EXISTS employee_field_validations (
    id BIGSERIAL PRIMARY KEY,
    field_key VARCHAR(100) NOT NULL,
    section VARCHAR(100) NOT NULL,
    input_type VARCHAR(50) NOT NULL,
    is_required BOOLEAN DEFAULT FALSE,
    min_length INTEGER,
    max_length INTEGER,
    regex_pattern TEXT,
    max_size_mb INTEGER,
    allowed_types TEXT,
    placeholder_text TEXT,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_employee_field_validations
ON employee_field_validations (field_key, section);

INSERT INTO employee_field_validations (
    field_key,
    section,
    input_type,
    is_required,
    min_length,
    max_length,
    regex_pattern,
    max_size_mb,
    allowed_types,
    placeholder_text,
    error_message
) VALUES (
    'profile_photo',
    'personal',
    'file',
    FALSE,
    NULL,
    NULL,
    NULL,
    3,
    'image/jpeg,image/png',
    'Upload profile photo',
    'Only JPG or PNG under 3MB allowed'
) ON CONFLICT DO NOTHING;

UPDATE employee_field_validations
SET max_size_mb = 3,
    error_message = 'Only JPG or PNG under 3MB allowed'
WHERE field_key = 'profile_photo' AND section = 'personal';

