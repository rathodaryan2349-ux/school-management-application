-- V8: Real-World Virtual Tour Locations, Multi-Photo Galleries & Interactive Hotspots

CREATE TABLE tour_locations (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    slug VARCHAR(80) NOT NULL,
    name VARCHAR(140) NOT NULL,
    subtitle VARCHAR(220),
    short_description TEXT NOT NULL,
    facilities_json TEXT NOT NULL DEFAULT '[]',
    media_mode VARCHAR(30) NOT NULL DEFAULT 'PHOTO',
    primary_image_url VARCHAR(500),
    panorama_url VARCHAR(500),
    model_url VARCHAR(500),
    is_demo_asset BOOLEAN NOT NULL DEFAULT TRUE,
    published BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, slug)
);

CREATE TABLE tour_location_photos (
    id UUID PRIMARY KEY,
    location_id UUID NOT NULL REFERENCES tour_locations(id) ON DELETE CASCADE,
    image_url VARCHAR(500) NOT NULL,
    caption VARCHAR(220),
    aspect_type VARCHAR(30) NOT NULL DEFAULT 'WIDE_ANGLE',
    is_demo_asset BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE tour_hotspots (
    id UUID PRIMARY KEY,
    location_id UUID NOT NULL REFERENCES tour_locations(id) ON DELETE CASCADE,
    target_location_id UUID REFERENCES tour_locations(id) ON DELETE SET NULL,
    title VARCHAR(140) NOT NULL,
    description TEXT,
    hotspot_type VARCHAR(30) NOT NULL DEFAULT 'NAVIGATE',
    pos_x DOUBLE PRECISION NOT NULL DEFAULT 50.0,
    pos_y DOUBLE PRECISION NOT NULL DEFAULT 50.0,
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX idx_tour_locations_school_order ON tour_locations(school_id, sort_order);
CREATE INDEX idx_tour_photos_location_order ON tour_location_photos(location_id, sort_order);
CREATE INDEX idx_tour_hotspots_location ON tour_hotspots(location_id, sort_order);

-- Seed 11 sequential campus walkthrough stops (clearly flagged is_demo_asset = TRUE until authentic photos/panoramas are uploaded)
INSERT INTO tour_locations (id, school_id, slug, name, subtitle, short_description, facilities_json, media_mode, primary_image_url, is_demo_asset, published, sort_order) VALUES
('aaaaaaaa-0001-0001-0001-000000000001', '11111111-1111-1111-1111-111111111111', 'school-entrance', 'School Main Entrance', 'Campus Gate & Arrival Plaza', 'Gated main architectural portico welcoming students, families, and campus visitors with shaded drop-off bays and reception access.', '["24x7 Security Gate Desk","Covered Parent Drop-Off","Accessible Ramp & Walkway","Visitor Pass Verification"]', 'PHOTO', '/images/school-entrance.jpg', TRUE, TRUE, 1),
('aaaaaaaa-0001-0001-0001-000000000002', '11111111-1111-1111-1111-111111111111', 'reception', 'Reception Area', 'Front Office & Family Concierge', 'Natural daylight hospitality lobby housing the admissions helpdesk, visitor check-in counter, and parent waiting lounge.', '["Admissions Enquiry Desk","Digital Visitor Management","Parent Waiting Lounge","Campus Wayfinding"]', 'PHOTO', '/images/reception-hall.jpg', TRUE, TRUE, 2),
('aaaaaaaa-0001-0001-0001-000000000003', '11111111-1111-1111-1111-111111111111', 'main-corridor', 'Main Academic Corridor', 'Central Wing Promenade & Stairwells', 'Primary sunlit circulation corridor connecting the reception foyer to instructional wings, laboratories, and reading commons. Upload an authentic corridor photo or 360 panorama in Admin Tour Manager.', '["Daylit Clerestory Wing","Accessible Corridors","CCTV Monitored Passage","Departmental Wing Directory"]', 'PHOTO', NULL, TRUE, TRUE, 3),
('aaaaaaaa-0001-0001-0001-000000000004', '11111111-1111-1111-1111-111111111111', 'smart-classroom', 'Smart Classroom', 'Interactive K-12 Learning Studio', 'Acoustically balanced classroom furnished with natural daylight windows, modular seating, and an interactive smartboard.', '["Interactive Smartboard","Natural Cross-Ventilation","Ergonomic Student Desks","Acoustic Ceiling Panels"]', 'PHOTO', '/images/smart-classroom.jpg', TRUE, TRUE, 4),
('aaaaaaaa-0001-0001-0001-000000000005', '11111111-1111-1111-1111-111111111111', 'science-lab', 'Science Laboratory', 'Physics, Chemistry & Biology Practicum', 'Dedicated laboratory benches equipped with sink stations, fume-safe prep surfaces, microscopes, and experiment apparatus.', '["Wet Lab Island Benches","Microscopy & Titration Gear","Fume & Safety Stations","Emergency Eyewash & Kit"]', 'PHOTO', '/images/science-lab.jpg', TRUE, TRUE, 5),
('aaaaaaaa-0001-0001-0001-000000000006', '11111111-1111-1111-1111-111111111111', 'computer-lab', 'Computer Laboratory', 'Computing, Robotics & AI Suite', 'High-speed workstation bay supporting programming, STEM simulations, robotics prototyping, and digital literacy.', '["Individual Dual-OS Workstations","High-Speed Fiber LAN","Interactive Teaching Display","Robotics & Coding Kits"]', 'PHOTO', '/images/computer-lab.jpg', TRUE, TRUE, 6),
('aaaaaaaa-0001-0001-0001-000000000007', '11111111-1111-1111-1111-111111111111', 'library', 'Central Library', 'Reading Commons & Archive', 'Two-level quiet study commons housing fiction, academic reference volumes, study tables, and catalog search terminals.', '["Cataloged Print Archive","Quiet Study Tables","Periodicals & Reference Bay","Digital Research Terminals"]', 'PHOTO', '/images/library-commons.jpg', TRUE, TRUE, 7),
('aaaaaaaa-0001-0001-0001-000000000008', '11111111-1111-1111-1111-111111111111', 'auditorium', 'Grand Auditorium', 'Performing Arts & Assembly Theater', 'Timber-lined acoustic theater designed for school assemblies, debates, guest lectures, and annual cultural showcases.', '["Tiered Acoustic Seating","Concert Stage Lighting","Balanced PA Audio System","Backstage Green Rooms"]', 'PHOTO', '/images/auditorium-hall.jpg', TRUE, TRUE, 8),
('aaaaaaaa-0001-0001-0001-000000000009', '11111111-1111-1111-1111-111111111111', 'sports-ground', 'Sports Ground', 'Athletics Track & Outdoor Courts', 'Full-scale outdoor campus turf, multi-lane athletics running track, and hard courts for coached team sports.', '["400m Athletics Track","Regulation Turf Field","Basketball & Multi-Courts","Shaded Spectator Pavilion"]', 'PHOTO', '/images/playground-arena.jpg', TRUE, TRUE, 9),
('aaaaaaaa-0001-0001-0001-000000000010', '11111111-1111-1111-1111-111111111111', 'canteen', 'Campus Canteen', 'Hygienic Dining & Refreshment Commons', 'Bright ventilated dining pavilion serving freshly prepared nutritious meals with hygienic seating zones. Upload an authentic canteen photo or 360 panorama in Admin Tour Manager.', '["Hygienic Kitchen Standards","Filtered Drinking Water","Allergen-Aware Meal Plan","Supervised Dining Hall"]', 'PHOTO', NULL, TRUE, TRUE, 10),
('aaaaaaaa-0001-0001-0001-000000000011', '11111111-1111-1111-1111-111111111111', 'principal-office', 'Principal Office', 'Academic Leadership Suite', 'Executive office for school leadership, parent consultations, faculty reviews, and institutional governance.', '["Parent Consultation Seating","Leadership Conference Desk","Academic Planning Archive","Reception Interconnect"]', 'PHOTO', '/images/principal-office.jpg', TRUE, TRUE, 11);

-- Additional gallery photo on School Entrance showing the wider exterior perspective
INSERT INTO tour_location_photos (id, location_id, image_url, caption, aspect_type, is_demo_asset, sort_order) VALUES
('bbbbbbbb-0001-0001-0001-000000000001', 'aaaaaaaa-0001-0001-0001-000000000001', '/images/campus-exterior.jpg', 'Campus Exterior Architectural View (Demo)', 'EXTERIOR_LANDSCAPE', TRUE, 1);

-- Connected Walkthrough Hotspots
INSERT INTO tour_hotspots (id, location_id, target_location_id, title, description, hotspot_type, pos_x, pos_y, sort_order) VALUES
('cccccccc-0001-0001-0001-000000000001', 'aaaaaaaa-0001-0001-0001-000000000001', 'aaaaaaaa-0001-0001-0001-000000000002', 'Step Inside to Reception', 'Enter the main atrium doors into the Reception & Concierge lobby.', 'NAVIGATE', 52.0, 58.0, 1),
('cccccccc-0001-0001-0001-000000000002', 'aaaaaaaa-0001-0001-0001-000000000002', 'aaaaaaaa-0001-0001-0001-000000000003', 'Continue to Main Corridor', 'Proceed down the central academic wing corridor.', 'NAVIGATE', 72.0, 52.0, 1),
('cccccccc-0001-0001-0001-000000000003', 'aaaaaaaa-0001-0001-0001-000000000002', 'aaaaaaaa-0001-0001-0001-000000000011', 'Visit Principal Office', 'Meet school leadership across from the front office.', 'NAVIGATE', 24.0, 48.0, 2),
('cccccccc-0001-0001-0001-000000000004', 'aaaaaaaa-0001-0001-0001-000000000003', 'aaaaaaaa-0001-0001-0001-000000000004', 'Enter Smart Classroom', 'Step inside an active K-12 smart classroom.', 'NAVIGATE', 34.0, 52.0, 1),
('cccccccc-0001-0001-0001-000000000005', 'aaaaaaaa-0001-0001-0001-000000000004', 'aaaaaaaa-0001-0001-0001-000000000005', 'Next: Science Laboratory', 'Head down the STEM wing to the Science Laboratory.', 'NAVIGATE', 78.0, 46.0, 1),
('cccccccc-0001-0001-0001-000000000006', 'aaaaaaaa-0001-0001-0001-000000000004', NULL, 'Interactive Smartboard', '4K touch-enabled display supporting live simulations and collaborative annotation.', 'INFO', 50.0, 42.0, 2),
('cccccccc-0001-0001-0001-000000000007', 'aaaaaaaa-0001-0001-0001-000000000005', 'aaaaaaaa-0001-0001-0001-000000000006', 'Next: Computer Laboratory', 'Continue to the adjacent Computer & AI Lab.', 'NAVIGATE', 78.0, 54.0, 1),
('cccccccc-0001-0001-0001-000000000008', 'aaaaaaaa-0001-0001-0001-000000000006', 'aaaaaaaa-0001-0001-0001-000000000007', 'Next: Central Library', 'Proceed to the two-story library and study commons.', 'NAVIGATE', 74.0, 52.0, 1),
('cccccccc-0001-0001-0001-000000000009', 'aaaaaaaa-0001-0001-0001-000000000007', 'aaaaaaaa-0001-0001-0001-000000000008', 'Next: Grand Auditorium', 'Walk through to the acoustic performing arts hall.', 'NAVIGATE', 76.0, 54.0, 1),
('cccccccc-0001-0001-0001-000000000010', 'aaaaaaaa-0001-0001-0001-000000000008', 'aaaaaaaa-0001-0001-0001-000000000009', 'Head Outdoors: Sports Ground', 'Step outside onto the athletics field and sports track.', 'NAVIGATE', 76.0, 56.0, 1),
('cccccccc-0001-0001-0001-000000000011', 'aaaaaaaa-0001-0001-0001-000000000009', 'aaaaaaaa-0001-0001-0001-000000000010', 'Visit Campus Canteen', 'Walk from the sports complex into the dining pavilion.', 'NAVIGATE', 68.0, 58.0, 1),
('cccccccc-0001-0001-0001-000000000012', 'aaaaaaaa-0001-0001-0001-000000000010', 'aaaaaaaa-0001-0001-0001-000000000011', 'Continue to Principal Office', 'Conclude the campus tour at the Principal Office.', 'NAVIGATE', 70.0, 52.0, 1),
('cccccccc-0001-0001-0001-000000000013', 'aaaaaaaa-0001-0001-0001-000000000011', 'aaaaaaaa-0001-0001-0001-000000000001', 'Return to Main Entrance', 'Restart the campus walkthrough from the main entrance.', 'NAVIGATE', 22.0, 62.0, 1);
