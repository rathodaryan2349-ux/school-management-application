-- V3: Fees, Invoices, Payments, Refunds, Expenses, Payroll, Library, Transport, Inventory

CREATE TABLE fee_categories (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    code VARCHAR(40) NOT NULL,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(255),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, code)
);

CREATE TABLE fee_structures (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    session_id UUID NOT NULL REFERENCES academic_sessions(id),
    class_id UUID REFERENCES classes(id),
    category_id UUID NOT NULL REFERENCES fee_categories(id),
    name VARCHAR(160) NOT NULL,
    amount NUMERIC(12,2) NOT NULL,
    frequency VARCHAR(30) NOT NULL DEFAULT 'MONTHLY',
    due_day INTEGER DEFAULT 10,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE fee_invoices (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    session_id UUID NOT NULL REFERENCES academic_sessions(id),
    student_id UUID NOT NULL REFERENCES students(id),
    invoice_number VARCHAR(50) NOT NULL,
    billing_period VARCHAR(60) NOT NULL,
    issue_date DATE NOT NULL,
    due_date DATE NOT NULL,
    subtotal_amount NUMERIC(12,2) NOT NULL,
    discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    scholarship_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(12,2) NOT NULL,
    paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'UNPAID',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, invoice_number)
);

CREATE TABLE fee_invoice_items (
    id UUID PRIMARY KEY,
    invoice_id UUID NOT NULL REFERENCES fee_invoices(id) ON DELETE CASCADE,
    category_id UUID REFERENCES fee_categories(id),
    description VARCHAR(200) NOT NULL,
    amount NUMERIC(12,2) NOT NULL
);

CREATE TABLE payments (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    invoice_id UUID NOT NULL REFERENCES fee_invoices(id),
    student_id UUID NOT NULL REFERENCES students(id),
    receipt_number VARCHAR(50) NOT NULL,
    amount NUMERIC(12,2) NOT NULL,
    payment_method VARCHAR(40) NOT NULL,
    gateway_provider VARCHAR(40),
    gateway_order_id VARCHAR(120),
    gateway_payment_id VARCHAR(120),
    gateway_signature VARCHAR(255),
    transaction_reference VARCHAR(120),
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    verified_via_webhook BOOLEAN NOT NULL DEFAULT FALSE,
    paid_at TIMESTAMP WITH TIME ZONE,
    recorded_by UUID REFERENCES users(id),
    remarks TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, receipt_number)
);

CREATE TABLE refunds (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    payment_id UUID NOT NULL REFERENCES payments(id),
    amount NUMERIC(12,2) NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'REQUESTED',
    gateway_refund_id VARCHAR(120),
    processed_by UUID REFERENCES users(id),
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE expenses (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    expense_number VARCHAR(50) NOT NULL,
    category VARCHAR(80) NOT NULL,
    vendor_name VARCHAR(160),
    description TEXT NOT NULL,
    amount NUMERIC(12,2) NOT NULL,
    expense_date DATE NOT NULL,
    payment_mode VARCHAR(40) NOT NULL DEFAULT 'BANK_TRANSFER',
    receipt_url VARCHAR(500),
    approved_by UUID REFERENCES users(id),
    created_by UUID REFERENCES users(id),
    status VARCHAR(30) NOT NULL DEFAULT 'APPROVED',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, expense_number)
);

CREATE TABLE salary_structures (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    staff_id UUID NOT NULL UNIQUE REFERENCES staff(id),
    basic_salary NUMERIC(12,2) NOT NULL,
    hra_allowance NUMERIC(12,2) NOT NULL DEFAULT 0,
    transport_allowance NUMERIC(12,2) NOT NULL DEFAULT 0,
    other_allowances NUMERIC(12,2) NOT NULL DEFAULT 0,
    pf_deduction NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_deduction NUMERIC(12,2) NOT NULL DEFAULT 0,
    other_deductions NUMERIC(12,2) NOT NULL DEFAULT 0,
    bank_account_masked VARCHAR(40),
    effective_from DATE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE payroll_runs (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    pay_month INTEGER NOT NULL,
    pay_year INTEGER NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    total_gross NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_deductions NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_net NUMERIC(14,2) NOT NULL DEFAULT 0,
    processed_by UUID REFERENCES users(id),
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, pay_month, pay_year)
);

CREATE TABLE payroll_items (
    id UUID PRIMARY KEY,
    payroll_run_id UUID NOT NULL REFERENCES payroll_runs(id) ON DELETE CASCADE,
    staff_id UUID NOT NULL REFERENCES staff(id),
    gross_salary NUMERIC(12,2) NOT NULL,
    total_allowances NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_deductions NUMERIC(12,2) NOT NULL DEFAULT 0,
    net_salary NUMERIC(12,2) NOT NULL,
    working_days INTEGER NOT NULL DEFAULT 26,
    present_days INTEGER NOT NULL DEFAULT 26,
    status VARCHAR(30) NOT NULL DEFAULT 'PAID',
    payslip_number VARCHAR(50) NOT NULL
);

-- Library
CREATE TABLE books (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    isbn VARCHAR(32),
    title VARCHAR(220) NOT NULL,
    author VARCHAR(160) NOT NULL,
    publisher VARCHAR(160),
    category VARCHAR(80) NOT NULL,
    shelf_location VARCHAR(60),
    total_copies INTEGER NOT NULL DEFAULT 1,
    available_copies INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE TABLE book_copies (
    id UUID PRIMARY KEY,
    book_id UUID NOT NULL REFERENCES books(id) ON DELETE CASCADE,
    barcode VARCHAR(60) NOT NULL UNIQUE,
    condition_status VARCHAR(30) NOT NULL DEFAULT 'GOOD',
    status VARCHAR(30) NOT NULL DEFAULT 'AVAILABLE'
);

CREATE TABLE book_issues (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    book_id UUID NOT NULL REFERENCES books(id),
    copy_id UUID REFERENCES book_copies(id),
    borrower_user_id UUID NOT NULL REFERENCES users(id),
    issued_by UUID REFERENCES users(id),
    issue_date DATE NOT NULL,
    due_date DATE NOT NULL,
    return_date DATE,
    fine_amount NUMERIC(8,2) NOT NULL DEFAULT 0,
    fine_paid BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(30) NOT NULL DEFAULT 'ISSUED',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Transport
CREATE TABLE vehicles (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    registration_number VARCHAR(40) NOT NULL,
    vehicle_type VARCHAR(40) NOT NULL DEFAULT 'BUS',
    capacity INTEGER NOT NULL DEFAULT 40,
    driver_name VARCHAR(140) NOT NULL,
    driver_phone VARCHAR(40) NOT NULL,
    driver_license VARCHAR(60),
    conductor_name VARCHAR(140),
    conductor_phone VARCHAR(40),
    insurance_expiry DATE,
    fitness_expiry DATE,
    gps_device_id VARCHAR(80),
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, registration_number)
);

CREATE TABLE transport_routes (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    vehicle_id UUID REFERENCES vehicles(id),
    route_code VARCHAR(32) NOT NULL,
    route_name VARCHAR(160) NOT NULL,
    monthly_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, route_code)
);

CREATE TABLE transport_stops (
    id UUID PRIMARY KEY,
    route_id UUID NOT NULL REFERENCES transport_routes(id) ON DELETE CASCADE,
    stop_name VARCHAR(160) NOT NULL,
    stop_order INTEGER NOT NULL,
    pickup_time TIME,
    drop_time TIME,
    latitude NUMERIC(9,6),
    longitude NUMERIC(9,6)
);

CREATE TABLE student_transport_allocations (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    student_id UUID NOT NULL REFERENCES students(id),
    route_id UUID NOT NULL REFERENCES transport_routes(id),
    stop_id UUID REFERENCES transport_stops(id),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (student_id, active)
);

-- Inventory & Assets
CREATE TABLE inventory_items (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    item_code VARCHAR(40) NOT NULL,
    name VARCHAR(180) NOT NULL,
    category VARCHAR(80) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    reorder_level INTEGER NOT NULL DEFAULT 5,
    unit VARCHAR(30) NOT NULL DEFAULT 'PCS',
    unit_cost NUMERIC(10,2) DEFAULT 0,
    supplier_name VARCHAR(160),
    location VARCHAR(120),
    condition_status VARCHAR(30) NOT NULL DEFAULT 'GOOD',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    UNIQUE (school_id, item_code)
);

CREATE TABLE inventory_transactions (
    id UUID PRIMARY KEY,
    school_id UUID NOT NULL REFERENCES schools(id),
    item_id UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    transaction_type VARCHAR(30) NOT NULL,
    quantity INTEGER NOT NULL,
    assigned_to VARCHAR(160),
    remarks TEXT,
    recorded_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_invoices_student_status ON fee_invoices(student_id, status);
CREATE INDEX idx_payments_invoice ON payments(invoice_id, status);
CREATE INDEX idx_book_issues_borrower ON book_issues(borrower_user_id, status);
