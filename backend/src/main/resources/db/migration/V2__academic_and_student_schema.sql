-- V2: Departments, Staff, Teachers, Classes, Subjects, Students, Guardians, Admissions, Attendance, Timetable, Homework, Exams

CREATE TABLE departments (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    code VARCHAR(32) NOT NULL,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    head_user_id UUID REFERENCES users(id),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, code)
);

CREATE TABLE staff (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    branch_id UUID REFERENCES branches(id),
    user_id UUID UNIQUE REFERENCES users(id),
    department_id UUID REFERENCES departments(id),
    employee_code VARCHAR(40) NOT NULL,
    designation VARCHAR(120) NOT NULL,
    employment_type VARCHAR(40) NOT NULL DEFAULT 'FULL_TIME',
    joining_date DATE NOT NULL,
    qualification VARCHAR(200),
    experience_years NUMERIC(4,1) DEFAULT 0,
    date_of_birth DATE,
    gender VARCHAR(20),
    address TEXT,
    emergency_contact VARCHAR(120),
    bio TEXT,
    is_teacher BOOLEAN NOT NULL DEFAULT FALSE,
    subjects_summary VARCHAR(255),
    show_on_website BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    resignation_date DATE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    UNIQUE (school_id, employee_code)
);

CREATE TABLE classes (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    branch_id UUID REFERENCES branches(id),
    code VARCHAR(32) NOT NULL,
    name VARCHAR(80) NOT NULL,
    grade_order INTEGER NOT NULL DEFAULT 1,
    description VARCHAR(255),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, code)
);

CREATE TABLE sections (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    class_id UUID NOT NULL REFERENCES classes(id),
    name VARCHAR(32) NOT NULL,
    room_number VARCHAR(32),
    capacity INTEGER NOT NULL DEFAULT 40,
    class_teacher_id UUID REFERENCES staff(id),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (class_id, name)
);

CREATE TABLE subjects (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    department_id UUID REFERENCES departments(id),
    code VARCHAR(32) NOT NULL,
    name VARCHAR(120) NOT NULL,
    subject_type VARCHAR(30) NOT NULL DEFAULT 'CORE',
    max_marks NUMERIC(6,2) NOT NULL DEFAULT 100,
    passing_marks NUMERIC(6,2) NOT NULL DEFAULT 35,
    description TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, code)
);

CREATE TABLE class_subjects (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    session_id UUID NOT NULL REFERENCES academic_sessions(id),
    class_id UUID NOT NULL REFERENCES classes(id),
    section_id UUID REFERENCES sections(id),
    subject_id UUID NOT NULL REFERENCES subjects(id),
    teacher_id UUID REFERENCES staff(id),
    periods_per_week INTEGER NOT NULL DEFAULT 5,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE students (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    branch_id UUID REFERENCES branches(id),
    user_id UUID UNIQUE REFERENCES users(id),
    admission_number VARCHAR(40) NOT NULL,
    roll_number VARCHAR(30),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100),
    date_of_birth DATE NOT NULL,
    gender VARCHAR(20) NOT NULL,
    blood_group VARCHAR(10),
    nationality VARCHAR(60) DEFAULT 'Indian',
    category VARCHAR(40),
    email VARCHAR(160),
    phone VARCHAR(40),
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    postal_code VARCHAR(20),
    current_class_id UUID REFERENCES classes(id),
    current_section_id UUID REFERENCES sections(id),
    current_session_id UUID REFERENCES academic_sessions(id),
    admission_date DATE NOT NULL,
    previous_school VARCHAR(200),
    medical_notes TEXT,
    photo_url VARCHAR(500),
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    UNIQUE (school_id, admission_number)
);

CREATE TABLE guardians (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    user_id UUID UNIQUE REFERENCES users(id),
    full_name VARCHAR(160) NOT NULL,
    relation_type VARCHAR(40) NOT NULL DEFAULT 'PARENT',
    email VARCHAR(160),
    phone VARCHAR(40) NOT NULL,
    alternate_phone VARCHAR(40),
    occupation VARCHAR(120),
    annual_income VARCHAR(60),
    address TEXT,
    is_emergency_contact BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE TABLE student_guardians (
    id UUID PRIMARY KEY,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    guardian_id UUID NOT NULL REFERENCES guardians(id) ON DELETE CASCADE,
    relationship VARCHAR(40) NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    can_pickup BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (student_id, guardian_id)
);

CREATE TABLE student_documents (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    document_type VARCHAR(60) NOT NULL,
    title VARCHAR(160) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    content_type VARCHAR(120),
    file_size BIGINT,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    uploaded_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE enrollments (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    student_id UUID NOT NULL REFERENCES students(id),
    session_id UUID NOT NULL REFERENCES academic_sessions(id),
    class_id UUID NOT NULL REFERENCES classes(id),
    section_id UUID REFERENCES sections(id),
    roll_number VARCHAR(30),
    status VARCHAR(30) NOT NULL DEFAULT 'ENROLLED',
    promoted_from_id UUID REFERENCES enrollments(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (student_id, session_id)
);

CREATE TABLE admission_enquiries (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    enquiry_number VARCHAR(40) NOT NULL,
    student_name VARCHAR(160) NOT NULL,
    parent_name VARCHAR(160) NOT NULL,
    email VARCHAR(160),
    phone VARCHAR(40) NOT NULL,
    target_class_id UUID REFERENCES classes(id),
    target_class_name VARCHAR(80),
    academic_year VARCHAR(40),
    source VARCHAR(60) DEFAULT 'WEBSITE',
    notes TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'NEW',
    follow_up_date DATE,
    assigned_to UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, enquiry_number)
);

CREATE TABLE admission_applications (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    branch_id UUID REFERENCES branches(id),
    session_id UUID REFERENCES academic_sessions(id),
    application_number VARCHAR(40) NOT NULL,
    student_first_name VARCHAR(100) NOT NULL,
    student_last_name VARCHAR(100),
    date_of_birth DATE NOT NULL,
    gender VARCHAR(20) NOT NULL,
    applying_class_id UUID REFERENCES classes(id),
    applying_class_name VARCHAR(80),
    previous_school VARCHAR(200),
    guardian_name VARCHAR(160) NOT NULL,
    guardian_relation VARCHAR(40) NOT NULL DEFAULT 'PARENT',
    guardian_email VARCHAR(160) NOT NULL,
    guardian_phone VARCHAR(40) NOT NULL,
    address TEXT,
    documents_verified BOOLEAN NOT NULL DEFAULT FALSE,
    entrance_exam_date DATE,
    entrance_score NUMERIC(6,2),
    status VARCHAR(30) NOT NULL DEFAULT 'SUBMITTED',
    review_remarks TEXT,
    reviewed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    admitted_student_id UUID REFERENCES students(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, application_number)
);

CREATE TABLE timetable_slots (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    session_id UUID NOT NULL REFERENCES academic_sessions(id),
    class_id UUID NOT NULL REFERENCES classes(id),
    section_id UUID REFERENCES sections(id),
    subject_id UUID NOT NULL REFERENCES subjects(id),
    teacher_id UUID REFERENCES staff(id),
    day_of_week VARCHAR(15) NOT NULL,
    period_number INTEGER NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    room_number VARCHAR(40),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE syllabus_items (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    session_id UUID NOT NULL REFERENCES academic_sessions(id),
    class_id UUID NOT NULL REFERENCES classes(id),
    subject_id UUID NOT NULL REFERENCES subjects(id),
    unit_number INTEGER NOT NULL DEFAULT 1,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    target_date DATE,
    completion_percent INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'PLANNED',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE homework (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    session_id UUID NOT NULL REFERENCES academic_sessions(id),
    class_id UUID NOT NULL REFERENCES classes(id),
    section_id UUID REFERENCES sections(id),
    subject_id UUID NOT NULL REFERENCES subjects(id),
    teacher_id UUID NOT NULL REFERENCES staff(id),
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    assigned_date DATE NOT NULL,
    due_date DATE NOT NULL,
    max_score NUMERIC(6,2) DEFAULT 10,
    attachment_url VARCHAR(500),
    status VARCHAR(30) NOT NULL DEFAULT 'PUBLISHED',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE homework_submissions (
    id UUID PRIMARY KEY,
    homework_id UUID NOT NULL REFERENCES homework(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    submission_text TEXT,
    attachment_url VARCHAR(500),
    submitted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    score NUMERIC(6,2),
    teacher_feedback TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'SUBMITTED',
    checked_by UUID REFERENCES staff(id),
    checked_at TIMESTAMP WITH TIME ZONE,
    UNIQUE (homework_id, student_id)
);

CREATE TABLE study_materials (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    class_id UUID NOT NULL REFERENCES classes(id),
    subject_id UUID NOT NULL REFERENCES subjects(id),
    uploaded_by UUID REFERENCES staff(id),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    resource_type VARCHAR(40) NOT NULL DEFAULT 'DOCUMENT',
    file_url VARCHAR(500) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE attendance_records (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    session_id UUID NOT NULL REFERENCES academic_sessions(id),
    student_id UUID NOT NULL REFERENCES students(id),
    class_id UUID NOT NULL REFERENCES classes(id),
    section_id UUID REFERENCES sections(id),
    subject_id UUID REFERENCES subjects(id),
    attendance_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL,
    remarks VARCHAR(255),
    source VARCHAR(30) NOT NULL DEFAULT 'MANUAL',
    marked_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE staff_attendance (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    staff_id UUID NOT NULL REFERENCES staff(id),
    attendance_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL,
    check_in_time TIME,
    check_out_time TIME,
    remarks VARCHAR(255),
    marked_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (staff_id, attendance_date)
);

CREATE TABLE leave_requests (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    requester_user_id UUID NOT NULL REFERENCES users(id),
    student_id UUID REFERENCES students(id),
    staff_id UUID REFERENCES staff(id),
    leave_type VARCHAR(40) NOT NULL DEFAULT 'SICK',
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    reviewed_by UUID REFERENCES users(id),
    review_remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE examinations (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    session_id UUID NOT NULL REFERENCES academic_sessions(id),
    name VARCHAR(160) NOT NULL,
    exam_type VARCHAR(40) NOT NULL DEFAULT 'TERM',
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    description TEXT,
    published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE grade_scales (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    grade VARCHAR(10) NOT NULL,
    min_percentage NUMERIC(5,2) NOT NULL,
    max_percentage NUMERIC(5,2) NOT NULL,
    grade_point NUMERIC(4,2),
    remarks VARCHAR(100),
    UNIQUE (school_id, grade)
);

CREATE TABLE exam_schedules (
    id UUID PRIMARY KEY,
    examination_id UUID NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
    class_id UUID NOT NULL REFERENCES classes(id),
    subject_id UUID NOT NULL REFERENCES subjects(id),
    exam_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    max_marks NUMERIC(6,2) NOT NULL DEFAULT 100,
    passing_marks NUMERIC(6,2) NOT NULL DEFAULT 35,
    room_number VARCHAR(40)
);

CREATE TABLE exam_marks (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    examination_id UUID NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id),
    subject_id UUID NOT NULL REFERENCES subjects(id),
    theory_marks NUMERIC(6,2) DEFAULT 0,
    practical_marks NUMERIC(6,2) DEFAULT 0,
    internal_marks NUMERIC(6,2) DEFAULT 0,
    total_marks NUMERIC(6,2) NOT NULL,
    max_marks NUMERIC(6,2) NOT NULL DEFAULT 100,
    grade VARCHAR(10),
    is_absent BOOLEAN NOT NULL DEFAULT FALSE,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    remarks VARCHAR(255),
    entered_by UUID REFERENCES users(id),
    verified_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (examination_id, student_id, subject_id)
);

CREATE INDEX idx_students_school_class ON students(school_id, current_class_id, current_section_id);
CREATE INDEX idx_attendance_student_date ON attendance_records(student_id, attendance_date);
CREATE INDEX idx_attendance_class_date ON attendance_records(class_id, attendance_date);
CREATE INDEX idx_exam_marks_exam_student ON exam_marks(examination_id, student_id);
CREATE INDEX idx_homework_class_due ON homework(class_id, due_date);
