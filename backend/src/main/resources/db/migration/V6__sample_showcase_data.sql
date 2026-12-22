-- V6: Rich Campus Showcase & Sample Operational Catalog Data

INSERT INTO cms_sections (id, school_id, section_key, title, subtitle, body, cta_label, cta_url, status, display_order) VALUES
('80000000-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'SCHOOL_HISTORY', 'A Legacy of Academic Rigor & Character', 'Institutional Heritage', 'Founded as a forward-looking K-12 learning institution, Aurelia International Academy integrates foundational scholarship, scientific curiosity, and ethical leadership across Primary, Middle, and Senior Secondary wings.', NULL, NULL, 'PUBLISHED', 6),
('80000000-0000-0000-0000-000000000007', '11111111-1111-1111-1111-111111111111', 'MANAGEMENT_BOARD', 'Board of Governors & Academic Council', 'Governance & Stewardship', 'Guided by an independent Board of Governors and an Academic Advisory Council comprising senior educators, curriculum researchers, and child safety specialists committed to transparent institutional governance.', NULL, NULL, 'PUBLISHED', 7),
('80000000-0000-0000-0000-000000000008', '11111111-1111-1111-1111-111111111111', 'CAMPUS_LABS', 'Physics, Chemistry, Biology & AI Innovation Labs', 'STEM Infrastructure', 'Dedicated subject laboratories equipped for guided experimentation, robotics prototyping, computational thinking, and senior secondary board practicums under trained lab faculty.', NULL, NULL, 'PUBLISHED', 8),
('80000000-0000-0000-0000-000000000009', '11111111-1111-1111-1111-111111111111', 'CAMPUS_LIBRARY', 'Central Library & Digital Reading Commons', 'Knowledge Center', 'A quiet, curated reading commons housing reference encyclopedias, STEM texts, world literature, and cataloged circulation managed seamlessly via the Aurelia ERP Library module.', NULL, NULL, 'PUBLISHED', 9),
('80000000-0000-0000-0000-000000000010', '11111111-1111-1111-1111-111111111111', 'CAMPUS_SPORTS', 'Athletics, Aquatics & Indoor Sports Complex', 'Physical Education', 'Structured physical education, inter-house tournaments, track and field coaching, basketball courts, and indoor chess and table-tennis arenas supporting balanced student well-being.', NULL, NULL, 'PUBLISHED', 10),
('80000000-0000-0000-0000-000000000011', '11111111-1111-1111-1111-111111111111', 'CAMPUS_TRANSPORT', 'Managed Campus Bus Routes & Safety Compliance', 'Student Commute', 'Scheduled campus routes with verified drivers, attendants, stop-level pickup/drop timings, and real-time route visibility inside the Parent & Student ERP portals.', NULL, NULL, 'PUBLISHED', 11),
('80000000-0000-0000-0000-000000000012', '11111111-1111-1111-1111-111111111111', 'STUDENT_LIFE', 'Clubs, Houses, Performing Arts & Civic Leadership', 'Beyond the Classroom', 'Student-led robotics clubs, Model United Nations, literary societies, classical & contemporary music ensembles, and community outreach programs cultivate collaboration and confidence.', NULL, NULL, 'PUBLISHED', 12);

INSERT INTO cms_articles (id, school_id, slug, category, title, summary, content, status, published_at) VALUES
('82000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'admissions-2026-2027-open', 'NEWS', 'Admissions Open for Academic Session 2026-2027', 'Online applications and campus tour bookings are now active for Grades 1 through 12.', 'Families can submit admission applications directly online, upload required birth and academic records, and monitor verification milestones through the Application Tracker.', 'PUBLISHED', NOW()),
('82000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'ai-robotics-lab-launch', 'CIRCULAR', 'New AI & Robotics Innovation Wing Operational for Middle & Senior School', 'Hands-on computational design modules integrated into the weekly academic timetable.', 'Students across Grades 6 to 12 now have scheduled weekly laboratory sessions in applied electronics, Python simulations, and interdisciplinary STEM projects.', 'PUBLISHED', NOW()),
('82000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'regional-science-olympiad-honors', 'ACHIEVEMENT', 'Senior Secondary Team Secures Gold at Regional STEM & Mathematics Olympiad', 'Three Grade 10 and Grade 12 scholars recognized for applied environmental modeling.', 'Our student research team earned top honors at the inter-school STEM symposium for designing a low-cost rainwater filtration telemetry prototype.', 'PUBLISHED', NOW());

INSERT INTO cms_gallery_items (id, school_id, title, category, image_url, caption, status, display_order) VALUES
('83000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Main Academic Quadrangle', 'CAMPUS', '/images/campus-quad.svg', 'Central academic block and landscaped student courtyard', 'PUBLISHED', 1),
('83000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'STEM & Robotics Laboratory', 'LABS', '/images/science-lab.svg', 'Interactive science and computing practicum stations', 'PUBLISHED', 2),
('83000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'Digital & Print Library Commons', 'LIBRARY', '/images/library-commons.svg', 'Cataloged academic reading hall and study commons', 'PUBLISHED', 3),
('83000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'Athletics & Sports Arena', 'SPORTS', '/images/sports-arena.svg', 'Multi-sport outdoor turf and athletics track', 'PUBLISHED', 4);

INSERT INTO cms_testimonials (id, school_id, author_name, author_role, quote, status) VALUES
('84000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Vikram Rao', 'Parent, Grade 10', 'Having attendance, homework, exam report cards, and fee receipts in one clean parent portal makes staying involved in our son''s progress effortless.', 'PUBLISHED'),
('84000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Dr. Nandini Iyer', 'Parent & Curriculum Advisor', 'The teachers combine genuine warmth with strong conceptual depth in Mathematics and Sciences.', 'PUBLISHED'),
('84000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'Siddharth Menon', 'Alumni Scholar', 'The research mentorship and debate society at Aurelia prepared me thoroughly for university engineering.', 'PUBLISHED');

INSERT INTO cms_job_postings (id, school_id, title, department, employment_type, location, description, requirements, closing_date, status) VALUES
('85000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Senior Physics Educator (Grades 9-12)', 'Sciences & Technology', 'FULL_TIME', 'Main Campus, Bengaluru', 'Lead conceptual and laboratory Physics instruction for Secondary and Senior Secondary classes.', 'M.Sc. Physics with B.Ed. and minimum 4 years of board-level teaching experience.', '2027-02-28', 'PUBLISHED'),
('85000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Student Wellness & Academic Counselor', 'Student Support', 'FULL_TIME', 'Main Campus, Bengaluru', 'Support student socio-emotional well-being, study skills workshops, and university guidance.', 'Master''s in Counseling Psychology with K-12 school counseling experience.', '2027-03-15', 'PUBLISHED');

INSERT INTO school_events (id, school_id, title, event_type, description, start_datetime, end_datetime, venue, is_public, registration_required) VALUES
('86000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Annual STEM & Robotics Expo', 'ACADEMIC', 'Student science exhibitions, robotics demonstrations, and live faculty lab tours for families.', '2027-01-24 09:30:00+05:30', '2027-01-24 14:30:00+05:30', 'Innovation Wing & Main Quad', TRUE, FALSE),
('86000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Inter-House Athletics & Sports Meet', 'SPORTS', 'Annual track, relay, and team athletics championship across all four school houses.', '2027-02-06 08:30:00+05:30', '2027-02-06 16:00:00+05:30', 'Aurelia Athletics Complex', TRUE, FALSE),
('86000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'Parent-Teacher Academic Conclave', 'CULTURAL', 'Mid-term academic progress dialogue and subject mentor consultations.', '2027-02-20 10:00:00+05:30', '2027-02-20 13:30:00+05:30', 'Academic Block Classrooms', TRUE, TRUE);

INSERT INTO announcements (id, school_id, title, content, audience_role, priority, active) VALUES
('87000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Academic Session 2026-2027 Portal Active', 'Students, parents, and educators can now view timetables, attendance registers, digital homework, and fee receipts directly inside the Aurelia ERP portal.', 'ALL', 'HIGH', TRUE),
('87000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Library Catalog & Digital Borrowing', 'Students may check live copy availability across Mathematics, Sciences, Literature, and Computer Science in the Library module.', 'STUDENT', 'NORMAL', TRUE);

INSERT INTO books (id, school_id, isbn, title, author, publisher, category, shelf_location, total_copies, available_copies) VALUES
('88000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '978-0134685991', 'Effective Java (3rd Edition)', 'Joshua Bloch', 'Addison-Wesley', 'COMPUTER_SCIENCE', 'CS-A1', 6, 6),
('88000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', '978-0321982384', 'Linear Algebra and Its Applications', 'David C. Lay', 'Pearson', 'MATHEMATICS', 'MTH-B2', 10, 10),
('88000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', '978-1118230718', 'Fundamentals of Physics', 'Halliday & Resnick', 'Wiley', 'SCIENCE', 'SCI-C1', 12, 12),
('88000000-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', '978-0141439518', 'Classic World Literature Anthology', 'Various Authors', 'Penguin Classics', 'LITERATURE', 'LIT-D4', 8, 8);

INSERT INTO vehicles (id, school_id, registration_number, vehicle_type, capacity, driver_name, driver_phone, driver_license, status) VALUES
('89000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'KA-01-AE-4012', 'BUS', 42, 'Ramesh Gowda', '+91-9000001001', 'KA01-DL-88210', 'ACTIVE'),
('89000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'KA-01-AE-4018', 'BUS', 40, 'Manjunath Hegde', '+91-9000001002', 'KA01-DL-77412', 'ACTIVE');

INSERT INTO transport_routes (id, school_id, vehicle_id, route_code, route_name, monthly_fee, active) VALUES
('8a000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '89000000-0000-0000-0000-000000000001', 'R-NORTH', 'North Corridor — Hebbal to Main Campus', 2200.00, TRUE),
('8a000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', '89000000-0000-0000-0000-000000000002', 'R-EAST', 'East Corridor — Indiranagar to Main Campus', 2400.00, TRUE);

INSERT INTO transport_stops (id, route_id, stop_name, stop_order, pickup_time, drop_time) VALUES
('8b000000-0000-0000-0000-000000000001', '8a000000-0000-0000-0000-000000000001', 'Hebbal Ring Road Junction', 1, '07:20:00', '16:15:00'),
('8b000000-0000-0000-0000-000000000002', '8a000000-0000-0000-0000-000000000001', 'Sadashivanagar Gate', 2, '07:40:00', '15:55:00'),
('8b000000-0000-0000-0000-000000000003', '8a000000-0000-0000-0000-000000000002', 'Indiranagar 100ft Road', 1, '07:25:00', '16:10:00');

INSERT INTO fee_structures (id, school_id, session_id, class_id, category_id, name, amount, frequency, due_day, active) VALUES
('8c000000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', '70000000-0000-0000-0000-000000000010', '74000000-0000-0000-0000-000000000001', 'Grade 10 Quarterly Tuition Fee', 18000.00, 'QUARTERLY', 10, TRUE),
('8c000000-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', '70000000-0000-0000-0000-000000000010', '74000000-0000-0000-0000-000000000005', 'Grade 10 Science & AI Lab Fee', 3500.00, 'TERM', 15, TRUE),
('8c000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', '70000000-0000-0000-0000-000000000001', '74000000-0000-0000-0000-000000000001', 'Primary Wing Quarterly Tuition Fee', 14000.00, 'QUARTERLY', 10, TRUE);
