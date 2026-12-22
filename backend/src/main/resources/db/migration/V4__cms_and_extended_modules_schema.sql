-- V4: Communication, Events, Security/Visitors, Certificates, Public Website CMS

CREATE TABLE announcements (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    audience_role VARCHAR(40) NOT NULL DEFAULT 'ALL',
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    target_class_id UUID REFERENCES classes(id),
    published_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    created_by UUID REFERENCES users(id),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    channel VARCHAR(30) NOT NULL DEFAULT 'IN_APP',
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    link_url VARCHAR(300),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    delivery_status VARCHAR(30) NOT NULL DEFAULT 'SENT',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE messages (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    sender_id UUID NOT NULL REFERENCES users(id),
    recipient_id UUID NOT NULL REFERENCES users(id),
    subject VARCHAR(200) NOT NULL,
    body TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE school_events (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    title VARCHAR(200) NOT NULL,
    event_type VARCHAR(40) NOT NULL DEFAULT 'ACADEMIC',
    description TEXT,
    start_datetime TIMESTAMP WITH TIME ZONE NOT NULL,
    end_datetime TIMESTAMP WITH TIME ZONE,
    venue VARCHAR(160),
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    registration_required BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE event_registrations (
    id UUID PRIMARY KEY,
    event_id UUID NOT NULL REFERENCES school_events(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    attended BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (event_id, user_id)
);

CREATE TABLE visitors (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    pass_number VARCHAR(40) NOT NULL,
    visitor_name VARCHAR(160) NOT NULL,
    phone VARCHAR(40) NOT NULL,
    purpose VARCHAR(200) NOT NULL,
    person_to_meet VARCHAR(160),
    id_proof_type VARCHAR(60),
    id_proof_number VARCHAR(60),
    entry_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    exit_time TIMESTAMP WITH TIME ZONE,
    status VARCHAR(30) NOT NULL DEFAULT 'CHECKED_IN',
    recorded_by UUID REFERENCES users(id),
    UNIQUE (school_id, pass_number)
);

CREATE TABLE incident_reports (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    title VARCHAR(200) NOT NULL,
    category VARCHAR(60) NOT NULL DEFAULT 'SAFETY',
    description TEXT NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'LOW',
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    reported_by UUID REFERENCES users(id),
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE certificates (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    student_id UUID NOT NULL REFERENCES students(id),
    certificate_number VARCHAR(60) NOT NULL,
    certificate_type VARCHAR(50) NOT NULL,
    verification_code VARCHAR(80) NOT NULL UNIQUE,
    issue_date DATE NOT NULL,
    purpose VARCHAR(255),
    remarks TEXT,
    issued_by UUID REFERENCES users(id),
    status VARCHAR(30) NOT NULL DEFAULT 'ISSUED',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, certificate_number)
);

-- Public Website CMS
CREATE TABLE cms_sections (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    section_key VARCHAR(80) NOT NULL,
    title VARCHAR(255) NOT NULL,
    subtitle VARCHAR(400),
    body TEXT,
    media_url VARCHAR(500),
    cta_label VARCHAR(80),
    cta_url VARCHAR(255),
    metadata_json TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'PUBLISHED',
    display_order INTEGER NOT NULL DEFAULT 0,
    updated_by UUID REFERENCES users(id),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, section_key)
);

CREATE TABLE cms_articles (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    slug VARCHAR(160) NOT NULL,
    category VARCHAR(40) NOT NULL DEFAULT 'NEWS',
    title VARCHAR(220) NOT NULL,
    summary VARCHAR(500),
    content TEXT NOT NULL,
    cover_image_url VARCHAR(500),
    status VARCHAR(20) NOT NULL DEFAULT 'PUBLISHED',
    published_at TIMESTAMP WITH TIME ZONE,
    author_id UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, slug)
);

CREATE TABLE cms_gallery_items (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    title VARCHAR(180) NOT NULL,
    category VARCHAR(60) NOT NULL DEFAULT 'CAMPUS',
    image_url VARCHAR(500) NOT NULL,
    caption TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'PUBLISHED',
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE cms_testimonials (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    author_name VARCHAR(140) NOT NULL,
    author_role VARCHAR(100) NOT NULL,
    quote TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PUBLISHED',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE cms_faqs (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    category VARCHAR(60) NOT NULL DEFAULT 'ADMISSIONS',
    question VARCHAR(350) NOT NULL,
    answer TEXT NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'PUBLISHED'
);

CREATE TABLE cms_job_postings (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    title VARCHAR(180) NOT NULL,
    department VARCHAR(100) NOT NULL,
    employment_type VARCHAR(40) NOT NULL DEFAULT 'FULL_TIME',
    location VARCHAR(120),
    description TEXT NOT NULL,
    requirements TEXT,
    closing_date DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'PUBLISHED',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read);
CREATE INDEX idx_cms_articles_status ON cms_articles(school_id, category, status);
CREATE INDEX idx_events_start ON school_events(school_id, start_datetime);
