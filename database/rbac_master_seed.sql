BEGIN;

-- ======================================
-- RBAC TABLE CREATION
-- ======================================

CREATE TABLE IF NOT EXISTS public.permissions (
    id SERIAL PRIMARY KEY,
    codename VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS public.department_permissions (
    id SERIAL PRIMARY KEY,
    department_id INTEGER NOT NULL REFERENCES public.accounts_department(id) ON DELETE CASCADE,
    permission_id INTEGER NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
    UNIQUE(department_id, permission_id)
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
    id SERIAL PRIMARY KEY,
    role_id INTEGER NOT NULL REFERENCES public.accounts_role(id) ON DELETE CASCADE,
    permission_id INTEGER NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
    is_allowed BOOLEAN NOT NULL,
    UNIQUE(role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS public.user_permission_override (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES public.accounts_user(id) ON DELETE CASCADE,
    permission_id INTEGER NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
    is_allowed BOOLEAN NOT NULL,
    UNIQUE(user_id, permission_id)
);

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
-- 2. DEPARTMENT PERMISSIONS (24 departments)
-- ======================================

-- 1 Executive
INSERT INTO public.department_permissions VALUES
(1, (SELECT id FROM permissions WHERE codename='view_user')),
(1, (SELECT id FROM permissions WHERE codename='view_reports'))
ON CONFLICT DO NOTHING;

-- 2 HR
INSERT INTO public.department_permissions VALUES
(2,(SELECT id FROM permissions WHERE codename='view_user')),
(2,(SELECT id FROM permissions WHERE codename='add_user')),
(2,(SELECT id FROM permissions WHERE codename='edit_user')),
(2,(SELECT id FROM permissions WHERE codename='delete_user')),
(2,(SELECT id FROM permissions WHERE codename='change_role')),
(2,(SELECT id FROM permissions WHERE codename='change_department')),
(2,(SELECT id FROM permissions WHERE codename='hold_user')),
(2,(SELECT id FROM permissions WHERE codename='export_users'))
ON CONFLICT DO NOTHING;

-- 3 Finance
INSERT INTO public.department_permissions VALUES
(3,(SELECT id FROM permissions WHERE codename='view_user')),
(3,(SELECT id FROM permissions WHERE codename='export_users')),
(3,(SELECT id FROM permissions WHERE codename='view_reports'))
ON CONFLICT DO NOTHING;

-- 4 Administration
INSERT INTO public.department_permissions VALUES
(4,(SELECT id FROM permissions WHERE codename='view_user'))
ON CONFLICT DO NOTHING;

-- 5 IT
INSERT INTO public.department_permissions VALUES
(5,(SELECT id FROM permissions WHERE codename='view_user')),
(5,(SELECT id FROM permissions WHERE codename='manage_roles')),
(5,(SELECT id FROM permissions WHERE codename='manage_departments')),
(5,(SELECT id FROM permissions WHERE codename='edit_user')),
(5,(SELECT id FROM permissions WHERE codename='export_users'))
ON CONFLICT DO NOTHING;

-- 6 Software / Engineering
INSERT INTO public.department_permissions VALUES
(6,(SELECT id FROM permissions WHERE codename='view_user'))
ON CONFLICT DO NOTHING;

-- 7 Operations
INSERT INTO public.department_permissions VALUES
(7,(SELECT id FROM permissions WHERE codename='view_user')),
(7,(SELECT id FROM permissions WHERE codename='view_reports'))
ON CONFLICT DO NOTHING;

-- 8 Sales
INSERT INTO public.department_permissions VALUES
(8,(SELECT id FROM permissions WHERE codename='view_user')),
(8,(SELECT id FROM permissions WHERE codename='export_users'))
ON CONFLICT DO NOTHING;

-- 9 Marketing
INSERT INTO public.department_permissions VALUES
(9,(SELECT id FROM permissions WHERE codename='view_user'))
ON CONFLICT DO NOTHING;

-- 10 Customer Support
INSERT INTO public.department_permissions VALUES
(10,(SELECT id FROM permissions WHERE codename='view_user')),
(10,(SELECT id FROM permissions WHERE codename='edit_user')),
(10,(SELECT id FROM permissions WHERE codename='hold_user'))
ON CONFLICT DO NOTHING;

-- 11 Procurement
INSERT INTO public.department_permissions VALUES
(11,(SELECT id FROM permissions WHERE codename='view_user'))
ON CONFLICT DO NOTHING;

-- 12 Legal
INSERT INTO public.department_permissions VALUES
(12,(SELECT id FROM permissions WHERE codename='view_reports')),
(12,(SELECT id FROM permissions WHERE codename='view_user'))
ON CONFLICT DO NOTHING;

-- 13 Logistics
INSERT INTO public.department_permissions VALUES
(13,(SELECT id FROM permissions WHERE codename='view_user'))
ON CONFLICT DO NOTHING;

-- 14 R&D
INSERT INTO public.department_permissions VALUES
(14,(SELECT id FROM permissions WHERE codename='view_user'))
ON CONFLICT DO NOTHING;

-- 15 QA/ QC
INSERT INTO public.department_permissions VALUES
(15,(SELECT id FROM permissions WHERE codename='view_user'))
ON CONFLICT DO NOTHING;

-- 16 Production
INSERT INTO public.department_permissions VALUES
(16,(SELECT id FROM permissions WHERE codename='view_user'))
ON CONFLICT DO NOTHING;

-- 17 Security
INSERT INTO public.department_permissions VALUES
(17,(SELECT id FROM permissions WHERE codename='view_user')),
(17,(SELECT id FROM permissions WHERE codename='hold_user'))
ON CONFLICT DO NOTHING;

-- 18 Facilities
INSERT INTO public.department_permissions VALUES
(18,(SELECT id FROM permissions WHERE codename='view_user'))
ON CONFLICT DO NOTHING;

-- 19 Training
INSERT INTO public.department_permissions VALUES
(19,(SELECT id FROM permissions WHERE codename='view_user'))
ON CONFLICT DO NOTHING;

-- 20 Creative
INSERT INTO public.department_permissions VALUES
(20,(SELECT id FROM permissions WHERE codename='view_user'))
ON CONFLICT DO NOTHING;

-- 21 Data & Analytics
INSERT INTO public.department_permissions VALUES
(21,(SELECT id FROM permissions WHERE codename='view_user')),
(21,(SELECT id FROM permissions WHERE codename='view_reports')),
(21,(SELECT id FROM permissions WHERE codename='export_users'))
ON CONFLICT DO NOTHING;

-- 22 Strategy & Planning
INSERT INTO public.department_permissions VALUES
(22,(SELECT id FROM permissions WHERE codename='view_reports')),
(22,(SELECT id FROM permissions WHERE codename='view_user'))
ON CONFLICT DO NOTHING;

-- 23 PR
INSERT INTO public.department_permissions VALUES
(23,(SELECT id FROM permissions WHERE codename='view_user'))
ON CONFLICT DO NOTHING;

-- 24 CSR
INSERT INTO public.department_permissions VALUES
(24,(SELECT id FROM permissions WHERE codename='view_user')),
(24,(SELECT id FROM permissions WHERE codename='view_reports'))
ON CONFLICT DO NOTHING;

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
INSERT INTO public.role_permissions (role_id, permission_id, is_allowed) VALUES
(8,(SELECT id FROM permissions WHERE codename='delete_user'), TRUE),
(23,(SELECT id FROM permissions WHERE codename='add_user'), TRUE),
(23,(SELECT id FROM permissions WHERE codename='delete_user'), TRUE)
ON CONFLICT (role_id, permission_id)
DO UPDATE SET is_allowed = EXCLUDED.is_allowed;

-- ======================================
-- 5. ADMIN FULL PERMISSIONS (ROLE 1)
-- ======================================
INSERT INTO public.role_permissions (role_id, permission_id, is_allowed)
SELECT 1, p.id, TRUE FROM permissions p
ON CONFLICT (role_id, permission_id)
DO UPDATE SET is_allowed = TRUE;

-- ======================================
-- 6. BASIC USER MINIMAL PERMISSIONS (ROLE 2)
-- ======================================
INSERT INTO public.role_permissions (role_id, permission_id, is_allowed)
VALUES (2, (SELECT id FROM permissions WHERE codename='view_user'), TRUE)
ON CONFLICT (role_id, permission_id)
DO UPDATE SET is_allowed = TRUE;

COMMIT;
