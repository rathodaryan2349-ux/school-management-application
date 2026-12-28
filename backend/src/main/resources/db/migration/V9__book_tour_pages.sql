-- V9: 15-Page Hardcover School Book Virtual Tour Schema & Content

CREATE TABLE tour_book_config (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL UNIQUE REFERENCES schools(id),
    book_title VARCHAR(180) NOT NULL DEFAULT 'DISCOVER OUR SCHOOL',
    book_subtitle VARCHAR(300) NOT NULL DEFAULT 'A Journey Through Learning, Innovation & Excellence',
    cover_image_url VARCHAR(500),
    published BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

INSERT INTO tour_book_config (id, school_id, book_title, book_subtitle, cover_image_url, published)
VALUES (
    'dddddddd-0001-0001-0001-000000000001',
    '11111111-1111-1111-1111-111111111111',
    'DISCOVER OUR SCHOOL',
    'A Journey Through Learning, Innovation & Excellence',
    '/images/school-entrance.jpg',
    TRUE
);

-- Update existing walkthrough locations to align cleanly as Book Pages 2..15
-- Page 1 is the Hardcover Cover spread; Page 2 begins with Entrance!
UPDATE tour_locations SET sort_order = 2, name = 'Welcome to Our School', subtitle = 'Main Campus Entrance' WHERE slug = 'school-entrance';
UPDATE tour_locations SET sort_order = 4, name = 'Reception' WHERE slug = 'reception';
UPDATE tour_locations SET sort_order = 6, name = 'Science Laboratory' WHERE slug = 'science-lab';
UPDATE tour_locations SET sort_order = 7, name = 'Computer Laboratory' WHERE slug = 'computer-lab';
UPDATE tour_locations SET sort_order = 8, name = 'School Library' WHERE slug = 'library';
UPDATE tour_locations SET sort_order = 9, name = 'Auditorium' WHERE slug = 'auditorium';
UPDATE tour_locations SET sort_order = 10, name = 'Sports Ground' WHERE slug = 'sports-ground';
UPDATE tour_locations SET sort_order = 11, name = 'School Canteen' WHERE slug = 'canteen';
UPDATE tour_locations SET sort_order = 5, name = 'Smart Classrooms' WHERE slug = 'smart-classroom';

-- Move Main Academic Corridor & Principal Office out of main 2..15 numbers or repurpose slots cleanly:
-- Keep Principal Office at 16 (accessible & editable) or deactivate duplicate corridor so 2..15 match exact 15-page book!
UPDATE tour_locations SET published = FALSE, sort_order = 98 WHERE slug = 'main-corridor';
UPDATE tour_locations SET published = FALSE, sort_order = 99 WHERE slug = 'principal-office';

-- Insert missing exact Book Pages: Page 3 (School Campus), Page 12 (Transport), Page 13 (Student Life), Page 14 (Our Achievements), Page 15 (Admissions)
INSERT INTO tour_locations (id, school_id, slug, name, subtitle, short_description, facilities_json, media_mode, primary_image_url, is_demo_asset, published, sort_order) VALUES
('aaaaaaaa-0001-0001-0001-000000000012', '11111111-1111-1111-1111-111111111111', 'school-campus', 'School Campus', 'Architectural Courtyard & Academic Wings', 'A sunlit K-12 architectural campus featuring spacious academic wings, landscaped courtyards, and thoughtfully planned outdoor walkways.', '["Landscaped Courtyard","Main Academic Block","Accessible Pathways","Natural Daylight Wings"]', 'PHOTO', '/images/campus-exterior.jpg', TRUE, TRUE, 3),
('aaaaaaaa-0001-0001-0001-000000000013', '11111111-1111-1111-1111-111111111111', 'school-transport', 'School Transport', 'Safe & GPS-Managed Bus Fleet', 'Dedicated school transport buses operating supervised neighborhood routes with trained attendants and verified pickup points. Upload actual fleet photos in Admin.', '["Route-Managed Buses","Trained Attendants","Verified Stop Schedules","Parent Commute Alerts"]', 'PHOTO', NULL, TRUE, TRUE, 12),
('aaaaaaaa-0001-0001-0001-000000000014', '11111111-1111-1111-1111-111111111111', 'student-life', 'Student Life', 'Clubs, Arts & Experiential Learning', 'Vibrant campus culture encouraging robotics clubs, visual arts, debate societies, music ensembles, and community leadership. Upload authentic activity photos in Admin.', '["Robotics & Coding Clubs","Fine Arts & Music","Student Councils","Cultural Festivals"]', 'PHOTO', NULL, TRUE, TRUE, 13),
('aaaaaaaa-0001-0001-0001-000000000015', '11111111-1111-1111-1111-111111111111', 'our-achievements', 'Our Achievements', 'Academic Honours, STEM & Sports Recognition', 'Celebrating board merit scholars, national science Olympiad finalists, and inter-school championship trophies. Upload actual award photos in Admin.', '["Academic Merit Honours","Science & Olympiad Awards","Inter-School Athletics","Performing Arts Citations"]', 'PHOTO', NULL, TRUE, TRUE, 14),
('aaaaaaaa-0001-0001-0001-000000000016', '11111111-1111-1111-1111-111111111111', 'admissions-page', 'Admissions', 'Begin Your Child''s Academic Journey', 'Transparent online applications, campus interaction scheduling, and dedicated parent concierge support for Nursery through Senior Secondary.', '["Online Application Form","Real-Time Status Tracking","Campus Visit Concierge","Scholarship Review"]', 'PHOTO', '/images/reception-hall.jpg', TRUE, TRUE, 15);
