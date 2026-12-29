-- V11: Teacher Portal Lesson Planning, Teacher Photo, Study Material Lifecycle & Indexes

ALTER TABLE staff ADD COLUMN IF NOT EXISTS photo_url VARCHAR(500);
ALTER TABLE study_materials ADD COLUMN IF NOT EXISTS status VARCHAR(30) NOT NULL DEFAULT 'PUBLISHED';

CREATE TABLE IF NOT EXISTS lesson_plans (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    session_id UUID NOT NULL REFERENCES academic_sessions(id),
    class_id UUID NOT NULL REFERENCES classes(id),
    subject_id UUID NOT NULL REFERENCES subjects(id),
    teacher_id UUID NOT NULL REFERENCES staff(id),
    chapter_name VARCHAR(180) NOT NULL,
    topic VARCHAR(220) NOT NULL,
    learning_objectives TEXT NOT NULL,
    teaching_methodology TEXT,
    required_resources TEXT,
    planned_date DATE NOT NULL,
    plan_scope VARCHAR(30) NOT NULL DEFAULT 'DAILY',
    status VARCHAR(30) NOT NULL DEFAULT 'PLANNED',
    teacher_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lesson_plans_teacher ON lesson_plans(teacher_id, planned_date);
CREATE INDEX IF NOT EXISTS idx_lesson_plans_class ON lesson_plans(class_id, subject_id);
