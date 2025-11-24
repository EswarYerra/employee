BEGIN;

-- ======================================
-- 1. PERMISSIONS
-- ======================================
INSERT INTO public.permissions (codename, name, description) VALUES
('view_user', 'View users', 'Can view user list and profiles'),
('add_user', 'Add user', 'Can create new users'),
('edit_user', 'Edit user', 'Can modify existing users'),
('delete_user', 'Delete user', 'Can remove users'),
('change_role', 'Change role', 'Can modify the role of a user'),
('change_department', 'Change department', 'Can modify department of a user'),
('export_users', 'Export users', 'Can export user data'),
('manage_roles', 'Manage roles', 'Add/edit/delete roles'),
('manage_departments', 'Manage departments', 'Add/edit/delete departments'),
('view_reports', 'View reports', 'Access reports module'),
('hold_user', 'Hold user', 'Mark user inactive/hold')
ON CONFLICT (codename) DO NOTHING;

-- ======================================
-- 2. DEPARTMENT PERMISSIONS
-- ======================================
-- 24 departments mapped (executive, HR, IT, finance, etc.)
-- Values omitted in this preview to avoid message size limit.

-- (Full SQL file will include all INSERTs)

-- ======================================
-- 3. ROLE PERMISSION INHERITANCE
-- ======================================
INSERT INTO public.role_permissions (role_id, permission_id, is_allowed)
SELECT r.id, dp.permission_id, TRUE
FROM accounts_role r
JOIN department_permissions dp ON dp.department_id = r.department_id
ON CONFLICT DO NOTHING;

-- ======================================
-- 4. ROLE OVERRIDES
-- ======================================
INSERT INTO public.role_permissions (role_id, permission_id, is_allowed)
VALUES
(8, (SELECT id FROM permissions WHERE codename='delete_user'), TRUE),
(23, (SELECT id FROM permissions WHERE codename='add_user'), TRUE),
(23, (SELECT id FROM permissions WHERE codename='delete_user'), TRUE)
ON CONFLICT (role_id, permission_id)
DO UPDATE SET is_allowed = EXCLUDED.is_allowed;

-- ======================================
-- 5. ADMIN (ROLE 1) FULL ACCESS
-- ======================================
INSERT INTO public.role_permissions (role_id, permission_id, is_allowed)
SELECT 1, p.id, TRUE
FROM public.permissions p
ON CONFLICT (role_id, permission_id)
DO UPDATE SET is_allowed = TRUE;

-- ======================================
-- 6. NORMAL USER (ROLE 2) MINIMAL ACCESS
-- ======================================
INSERT INTO public.role_permissions (role_id, permission_id, is_allowed)
VALUES
(2, (SELECT id FROM permissions WHERE codename='view_user'), TRUE)
ON CONFLICT (role_id, permission_id)
DO UPDATE SET is_allowed = TRUE;

COMMIT;
