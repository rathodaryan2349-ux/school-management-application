-- V5: Reference Data (Default School, Main Branch, Session, 12 Roles, Permissions, Grade Scales, Fee Categories, CMS Defaults)

INSERT INTO schools (id, code, name, tagline, affiliation_board, affiliation_number, email, phone, website, address, city, state, country, postal_code)
VALUES (
    '11111111-1111-1111-1111-111111111111',
    'AIA-MAIN',
    'Aurelia International Academy',
    'Inspiring Academic Excellence, Character & Global Citizenship',
    'CBSE / International Curriculum (Configurable)',
    'CONFIG-AFF-001',
    'admissions@aurelia.example.edu',
    '+91-000-000-0000',
    'https://aurelia.example.edu',
    '100 Academic Avenue, Knowledge Park (Configurable Address)',
    'Bengaluru',
    'Karnataka',
    'India',
    '560001'
);

INSERT INTO branches (id, school_id, code, name, address, phone, email, is_main)
VALUES (
    '22222222-2222-2222-2222-222222222222',
    '11111111-1111-1111-1111-111111111111',
    'MAIN',
    'Main Campus',
    '100 Academic Avenue, Knowledge Park',
    '+91-000-000-0000',
    'campus@aurelia.example.edu',
    TRUE
);

INSERT INTO academic_sessions (id, school_id, name, start_date, end_date, is_current)
VALUES (
    '33333333-3333-3333-3333-333333333333',
    '11111111-1111-1111-1111-111111111111',
    '2026-2027',
    '2026-04-01',
    '2027-03-31',
    TRUE
);

-- 12 Standard RBAC Roles
INSERT INTO roles (id, school_id, code, name, description, is_system) VALUES
('40000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'SUPER_ADMIN', 'Super Administrator', 'Full platform and multi-branch governance', TRUE),
('40000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'SCHOOL_ADMIN', 'School Administrator', 'School-wide administration, admissions, and CMS', TRUE),
('40000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'PRINCIPAL', 'Principal', 'Executive oversight, reports, approvals, and academics', TRUE),
('40000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'TEACHER', 'Teacher', 'Assigned classes, attendance, homework, and marks entry', TRUE),
('40000000-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'STUDENT', 'Student', 'Student learning portal, timetable, assignments, and results', TRUE),
('40000000-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'PARENT', 'Parent / Guardian', 'Linked children progress, attendance, fees, and notices', TRUE),
('40000000-0000-0000-0000-000000000007', '11111111-1111-1111-1111-111111111111', 'ACCOUNTANT', 'Accountant', 'Fee structures, invoices, payments, expenses, and payroll', TRUE),
('40000000-0000-0000-0000-000000000008', '11111111-1111-1111-1111-111111111111', 'LIBRARIAN', 'Librarian', 'Book catalog, issues, returns, and library fines', TRUE),
('40000000-0000-0000-0000-000000000009', '11111111-1111-1111-1111-111111111111', 'TRANSPORT_MANAGER', 'Transport Manager', 'Fleet, routes, stops, and student transport allocations', TRUE),
('40000000-0000-0000-0000-000000000010', '11111111-1111-1111-1111-111111111111', 'HR_MANAGER', 'HR Manager', 'Staff records, attendance, leave, recruitment, and payroll', TRUE),
('40000000-0000-0000-0000-000000000011', '11111111-1111-1111-1111-111111111111', 'RECEPTIONIST', 'Receptionist', 'Enquiries, visitor gate passes, and front-office support', TRUE),
('40000000-0000-0000-0000-000000000012', '11111111-1111-1111-1111-111111111111', 'STAFF', 'General Staff', 'Self-service attendance, leave, and announcements', TRUE);

-- Granular Permissions
INSERT INTO permissions (id, code, module, description) VALUES
('50000000-0000-0000-0000-000000000001', 'SYSTEM_SETTINGS_MANAGE', 'SYSTEM', 'Manage school settings, branches, sessions, and backups'),
('50000000-0000-0000-0000-000000000002', 'USER_MANAGE', 'USERS', 'Create, edit, and assign roles to users'),
('50000000-0000-0000-0000-000000000003', 'STUDENT_READ', 'STUDENTS', 'View student profiles and records'),
('50000000-0000-0000-0000-000000000004', 'STUDENT_WRITE', 'STUDENTS', 'Register, update, promote, or transfer students'),
('50000000-0000-0000-0000-000000000005', 'ADMISSION_MANAGE', 'ADMISSIONS', 'Review, verify, approve, or reject admission applications'),
('50000000-0000-0000-0000-000000000006', 'STAFF_MANAGE', 'STAFF', 'Manage staff profiles, departments, and allocations'),
('50000000-0000-0000-0000-000000000007', 'ACADEMIC_MANAGE', 'ACADEMICS', 'Manage classes, sections, subjects, syllabus, and timetable'),
('50000000-0000-0000-0000-000000000008', 'ATTENDANCE_MARK', 'ATTENDANCE', 'Mark and correct student/staff attendance'),
('50000000-0000-0000-0000-000000000009', 'HOMEWORK_MANAGE', 'HOMEWORK', 'Create homework and evaluate student submissions'),
('50000000-0000-0000-0000-000000000010', 'EXAM_MANAGE', 'EXAMS', 'Schedule exams and publish verified results'),
('50000000-0000-0000-0000-000000000011', 'MARKS_ENTRY', 'EXAMS', 'Enter subject marks for assigned classes'),
('50000000-0000-0000-0000-000000000012', 'FINANCE_MANAGE', 'FINANCE', 'Manage fee structures, invoices, payments, refunds, and expenses'),
('50000000-0000-0000-0000-000000000013', 'PAYROLL_MANAGE', 'PAYROLL', 'Configure salary structures and run monthly payroll'),
('50000000-0000-0000-0000-000000000014', 'LIBRARY_MANAGE', 'LIBRARY', 'Manage books, copies, issues, returns, and fines'),
('50000000-0000-0000-0000-000000000015', 'TRANSPORT_MANAGE', 'TRANSPORT', 'Manage vehicles, routes, stops, and student allocations'),
('50000000-0000-0000-0000-000000000016', 'INVENTORY_MANAGE', 'INVENTORY', 'Manage school inventory and asset transactions'),
('50000000-0000-0000-0000-000000000017', 'CMS_MANAGE', 'CMS', 'Edit and publish public website CMS content'),
('50000000-0000-0000-0000-000000000018', 'COMMUNICATION_SEND', 'COMMUNICATION', 'Publish notices and send notifications'),
('50000000-0000-0000-0000-000000000019', 'VISITOR_MANAGE', 'VISITOR', 'Manage visitor passes and safety logs'),
('50000000-0000-0000-0000-000000000020', 'CERTIFICATE_ISSUE', 'CERTIFICATES', 'Generate and verify student certificates'),
('50000000-0000-0000-0000-000000000021', 'REPORTS_VIEW', 'REPORTS', 'View and export management reports');

-- Assign all permissions to SUPER_ADMIN
INSERT INTO role_permissions (role_id, permission_id)
SELECT '40000000-0000-0000-0000-000000000001', id FROM permissions;

-- Departments
INSERT INTO departments (id, school_id, code, name, description) VALUES
('60000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'SCI', 'Sciences & Technology', 'Physics, Chemistry, Biology, and Computer Science'),
('60000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'MATH', 'Mathematics', 'Foundational, Secondary, and Applied Mathematics'),
('60000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'HUM', 'Humanities & Languages', 'English, Languages, History, Geography, and Economics'),
('60000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'ARTS', 'Arts & Athletics', 'Visual Arts, Performing Arts, and Physical Education');

-- Classes & Sections
INSERT INTO classes (id, school_id, branch_id, code, name, grade_order, description) VALUES
('70000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'G1', 'Grade 1', 1, 'Primary Wing'),
('70000000-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'G5', 'Grade 5', 5, 'Primary Wing'),
('70000000-0000-0000-0000-000000000008', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'G8', 'Grade 8', 8, 'Middle School'),
('70000000-0000-0000-0000-000000000010', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'G10', 'Grade 10', 10, 'Secondary Board Wing'),
('70000000-0000-0000-0000-000000000012', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'G12', 'Grade 12', 12, 'Senior Secondary Wing');

INSERT INTO sections (id, school_id, class_id, name, room_number, capacity) VALUES
('71000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '70000000-0000-0000-0000-000000000001', 'A', '101', 35),
('71000000-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', '70000000-0000-0000-0000-000000000005', 'A', '201', 35),
('71000000-0000-0000-0000-000000000008', '11111111-1111-1111-1111-111111111111', '70000000-0000-0000-0000-000000000008', 'A', '301', 40),
('71000000-0000-0000-0000-000000000010', '11111111-1111-1111-1111-111111111111', '70000000-0000-0000-0000-000000000010', 'A', '401', 40),
('71000000-0000-0000-0000-000000000012', '11111111-1111-1111-1111-111111111111', '70000000-0000-0000-0000-000000000012', 'A', '501', 40);

-- Subjects
INSERT INTO subjects (id, school_id, department_id, code, name, subject_type, max_marks, passing_marks) VALUES
('72000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '60000000-0000-0000-0000-000000000003', 'ENG', 'English Literature & Language', 'CORE', 100, 35),
('72000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', '60000000-0000-0000-0000-000000000002', 'MTH', 'Mathematics', 'CORE', 100, 35),
('72000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', '60000000-0000-0000-0000-000000000001', 'SCI', 'Integrated Sciences', 'CORE', 100, 35),
('72000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', '60000000-0000-0000-0000-000000000001', 'CS', 'Computer Science & AI', 'ELECTIVE', 100, 35),
('72000000-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', '60000000-0000-0000-0000-000000000003', 'SST', 'Social Studies', 'CORE', 100, 35);

-- Standard Grade Scale
INSERT INTO grade_scales (id, school_id, grade, min_percentage, max_percentage, grade_point, remarks) VALUES
('73000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'A1', 91.00, 100.00, 10.0, 'Outstanding'),
('73000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'A2', 81.00, 90.99, 9.0, 'Excellent'),
('73000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'B1', 71.00, 80.99, 8.0, 'Very Good'),
('73000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'B2', 61.00, 70.99, 7.0, 'Good'),
('73000000-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'C1', 51.00, 60.99, 6.0, 'Above Average'),
('73000000-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'C2', 41.00, 50.99, 5.0, 'Average'),
('73000000-0000-0000-0000-000000000007', '11111111-1111-1111-1111-111111111111', 'D', 35.00, 40.99, 4.0, 'Pass'),
('73000000-0000-0000-0000-000000000008', '11111111-1111-1111-1111-111111111111', 'E', 0.00, 34.99, 0.0, 'Needs Improvement');

-- Fee Categories
INSERT INTO fee_categories (id, school_id, code, name, description) VALUES
('74000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'TUITION', 'Tuition Fee', 'Monthly or term academic tuition fee'),
('74000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'ADMISSION', 'Admission Fee', 'One-time enrollment registration fee'),
('74000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'EXAM', 'Examination Fee', 'Term and board examination fee'),
('74000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'TRANSPORT', 'Transport Fee', 'School bus route service fee'),
('74000000-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'LAB', 'Laboratory & Tech Fee', 'Science and computer laboratory usage');

-- Configurable CMS Sections (No fabricated metrics; admins configure live values)
INSERT INTO cms_sections (id, school_id, section_key, title, subtitle, body, cta_label, cta_url, status, display_order) VALUES
('80000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'ANNOUNCEMENT_BAR', 'Admissions Open for Academic Session 2026-2027 — Apply Online or Schedule a Campus Tour', 'Admissions Office', NULL, 'Apply Now', '/admissions/apply', 'PUBLISHED', 1),
('80000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'HERO', 'Shaping Curious Minds for a Global Tomorrow', 'A unified K-12 learning community combining rigorous academics, ethical leadership, modern laboratories, and holistic student growth.', 'Welcome to our digital campus. Explore academic pathways, meet our educators, or submit an online admission application.', 'Start Online Application', '/admissions/apply', 'PUBLISHED', 2),
('80000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'ABOUT_INTRO', 'An Institution Built on Purpose and Integrity', 'Configurable School Overview', 'Our campus fosters inquiry-driven learning across Primary, Middle, and Senior Secondary wings. This section is fully editable from the School Admin CMS.', 'Read Our Story', '/about', 'PUBLISHED', 3),
('80000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'PRINCIPAL_MESSAGE', 'Message from the Principal', 'Leadership & Vision', 'Education is a partnership between students, educators, and families. We strive to create a safe, intellectually stimulating environment where every learner discovers their voice and potential. (Editable via Admin CMS)', 'Full Principal Message', '/about/principal-message', 'PUBLISHED', 4),
('80000000-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'VISION_MISSION', 'Vision & Mission', 'Guiding Principles', 'Vision: To nurture compassionate, resilient, and analytical lifelong learners. Mission: To deliver accessible, future-ready education backed by strong foundational literacy, STEM innovation, and arts.', 'Explore Academics', '/academics', 'PUBLISHED', 5);

INSERT INTO cms_faqs (id, school_id, category, question, answer, display_order, status) VALUES
('81000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'ADMISSIONS', 'How can parents submit an online admission application?', 'Parents can complete the Online Admission Application form on our Admissions page, receive an application tracking number immediately, and follow verification updates online.', 1, 'PUBLISHED'),
('81000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'FEES', 'Which fee payment modes are supported?', 'Fee invoices can be paid via the Parent Portal using integrated online payment gateways (when configured by the school) or recorded at the school accounts desk via bank transfer, UPI, or cash with instant digital receipts.', 2, 'PUBLISHED'),
('81000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'PORTAL', 'Can parents with multiple children switch profiles in one account?', 'Yes. The Parent Management Portal links multiple children to a single parent account with a unified child switcher for attendance, results, homework, timetable, and fees.', 3, 'PUBLISHED');
