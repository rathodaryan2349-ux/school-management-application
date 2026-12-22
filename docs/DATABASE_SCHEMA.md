# Database Schema Design (PostgreSQL + Flyway)

All tables use `UUID` primary keys (`gen_random_uuid()`), `TIMESTAMPTZ` `created_at`/`updated_at` audit timestamps, `school_id` multi-school isolation, and `deleted_at` soft-deletion where appropriate.

## Migration Files

1. `V1__core_schema.sql`
   - `schools`, `school_settings`, `branches`, `academic_sessions`
   - `roles`, `permissions`, `role_permissions`, `users`, `user_roles`
   - `login_sessions`, `audit_logs`

2. `V2__academic_and_student_schema.sql`
   - `departments`, `staff`, `teachers`
   - `classes`, `sections`, `subjects`, `class_subjects`
   - `students`, `guardians`, `student_guardians`, `student_documents`, `enrollments`
   - `admission_enquiries`, `admission_applications`
   - `timetable_slots`, `homework`, `homework_submissions`, `study_materials`, `syllabus_items`
   - `attendance_records`, `staff_attendance`, `leave_requests`
   - `examinations`, `grade_scales`, `exam_schedules`, `exam_marks`, `report_cards`

3. `V3__operations_and_finance_schema.sql`
   - `fee_categories`, `fee_structures`, `fee_invoices`, `fee_invoice_items`
   - `payments`, `refunds`, `expenses`
   - `salary_structures`, `payroll_runs`, `payroll_items`
   - `books`, `book_copies`, `book_issues`
   - `vehicles`, `transport_routes`, `transport_stops`, `student_transport_allocations`, `vehicle_logs`
   - `inventory_items`, `inventory_transactions`

4. `V4__cms_and_extended_modules_schema.sql`
   - `announcements`, `notifications`, `messages`
   - `school_events`, `event_registrations`
   - `visitors`, `pickup_authorizations`, `incident_reports`, `lost_and_found`
   - `certificates`
   - `cms_sections`, `cms_articles`, `cms_gallery_items`, `cms_testimonials`, `cms_faqs`, `cms_job_postings`

5. `V5__seed_reference_data.sql`
   - Default school & main branch (`Aurelia International Academy`, configurable via Admin CMS)
   - Current academic session (`2026-2027`)
   - 12 RBAC roles and granular permission matrix
   - Default grading scale
   - Initial CMS blocks, FAQs, and announcements (editable in Admin CMS; no fabricated statistics or fake financial transactions)
   - Demo/bootstrap accounts for testing each role (passwords BCrypt-hashed; clearly documented for changing in production)
