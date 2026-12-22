-- V7: Automated Parent Mobile Alerts (Fee Due Date Reminders & Personal Holiday Messages)

CREATE TABLE parent_mobile_messages (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    guardian_id UUID REFERENCES guardians(id),
    student_id UUID REFERENCES students(id),
    parent_name VARCHAR(160) NOT NULL,
    mobile_number VARCHAR(40) NOT NULL,
    message_type VARCHAR(40) NOT NULL,
    reference_key VARCHAR(180) NOT NULL UNIQUE,
    channel VARCHAR(30) NOT NULL DEFAULT 'SMS',
    message_body TEXT NOT NULL,
    delivery_status VARCHAR(30) NOT NULL DEFAULT 'LOGGED_LOCAL',
    provider_detail VARCHAR(300),
    sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_parent_mobile_msg_school_sent ON parent_mobile_messages(school_id, sent_at DESC);
CREATE INDEX idx_parent_mobile_msg_guardian ON parent_mobile_messages(guardian_id, sent_at DESC);
