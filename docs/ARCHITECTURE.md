# System Architecture — School Digital Ecosystem

## 1. High-Level Topology

```
                  ┌──────────────────────────────────────────┐
                  │       React.js 18 SPA + PWA (Vite)       │
                  │  - Product A: Public School Website      │
                  │  - Product B: Role-Based School ERP      │
                  │  - Product C: Responsive Mobile & PWA    │
                  └────────────────────┬─────────────────────┘
                                       │ HTTPS / REST JSON (/api/v1/*)
                                       │ Bearer JWT + CSRF / CORS
                                       ▼
                  ┌──────────────────────────────────────────┐
                  │       Nginx Reverse Proxy (Prod)         │
                  └────────────────────┬─────────────────────┘
                                       │
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    Java 21 + Spring Boot 3.4 REST Backend                   │
│                                                                             │
│  Security Layer: Spring Security 6, JWT Filter, BCrypt, @PreAuthorize       │
│                  Record-level SecurityGuard (Parent/Teacher/Student scope)  │
│                                                                             │
│  Layered Modules: Controller -> Service -> Repository -> JPA/Hibernate      │
│  Cross-Cutting:   GlobalExceptionHandler, ApiResponse<T>, AuditLog, Cache,  │
│                   Validation, Pagination, OpenAPI/Swagger, Actuator         │
│                                                                             │
│  Adapters:        Email (Spring Mail), Payment (Razorpay HMAC Webhook),     │
│                   SMS/WhatsApp, FCM Push, File Storage (Local/S3-ready)     │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ JDBC / HikariCP / Flyway
                                       ▼
                  ┌──────────────────────────────────────────┐
                  │           PostgreSQL 16+ Database        │
                  │  UUID PKs, FKs, Indexes, Soft Deletes    │
                  └──────────────────────────────────────────┘
```

## 2. Backend Package Structure (`com.school.erp`)

- `config/` — OpenAPI, Jackson, Cache, Async, Scheduling, WebMvc, Storage config
- `security/` — `SecurityConfig`, `JwtTokenProvider`, `JwtAuthenticationFilter`, `CustomUserDetailsService`, `SecurityGuard` (record-level authorization)
- `auth/` — Login, Refresh Token, Logout, Me, Password Reset, 2FA verification endpoints
- `school/` — School profile, settings, branches, academic sessions
- `user/` — Users, roles, permissions, role assignments, activity logs
- `student/` — Students, guardians, student-guardian links, documents, promotions, transfers, alumni
- `admission/` — Public enquiries, online applications, verification, entrance scores, approval/rejection workflow
- `staff/` — Staff, teachers, departments, attendance, leave requests, appraisals, recruitment
- `academic/` — Classes, sections, subjects, teacher-subject allocations, syllabus, lesson plans, timetable, homework & submissions, study materials
- `attendance/` — Student/staff daily & subject-wise attendance, corrections, monthly reports, low-attendance alerts
- `examination/` — Exam schedules, subject marks, grade scales, verification, report cards, analytics
- `fees/` — Fee categories, structures, invoices, invoice items, discounts/scholarships, payments, Razorpay webhook verification, refunds, expenses, receipts
- `payroll/` — Salary structures, monthly payroll runs, allowances/deductions, payslips
- `library/` — Books, copies, issue/return/renewal, fines, members
- `transport/` — Vehicles, drivers/conductors, routes, stops, student transport allocations, maintenance/fuel logs
- `inventory/` — Categories, assets/stock, suppliers, purchase orders, allocations, maintenance/damage logs
- `communication/` — Notices, announcements, direct messages, notification logs (Email/SMS/Push dispatch)
- `events/` — School calendar, events, registrations, attendance
- `visitor/` — Visitor entry/exit, gate passes, pickup authorizations, incidents, lost & found
- `certificates/` — Bonafide, Transfer, Character, Study certificates with verification codes & PDF generation
- `reports/` — Aggregated dashboard & exportable (CSV/PDF) reports for Principal, Admin, Accountant
- `cms/` — Public website configurable sections, faculty showcase, news, gallery, testimonials, FAQs, careers, SEO metadata
- `audit/` — Immutable audit logging service and entity
- `common/` — `ApiResponse<T>`, `PagedResponse<T>`, `BaseEntity`, `SoftDeletableEntity`, `FileStorageService`
- `exception/` — `GlobalExceptionHandler`, typed domain exceptions

## 3. Role-Based Access Control (12 Roles)

1. `SUPER_ADMIN` — Full multi-branch & system administration
2. `SCHOOL_ADMIN` — School-wide operations, admissions, academics, CMS, users
3. `PRINCIPAL` — Executive analytics, approvals, academic & financial oversight
4. `TEACHER` — Assigned classes/subjects: attendance, homework, marks, timetable, notices
5. `STUDENT` — Own profile, timetable, attendance, homework submissions, results, fee status
6. `PARENT` — Linked children only: attendance, results, homework, fee payment, notices, PTMs, transport
7. `ACCOUNTANT` — Fee structures, invoices, offline/online payment reconciliation, expenses, payroll
8. `LIBRARIAN` — Book catalog, copies, issues, returns, fines
9. `TRANSPORT_MANAGER` — Vehicles, routes, stops, allocations, maintenance, fuel
10. `HR_MANAGER` — Staff directory, recruitment, staff attendance/leave, payroll, appraisals
11. `RECEPTIONIST` — Admission enquiries, visitor management, gate passes, front-desk notices
12. `STAFF` — Self-service attendance, leave, payslips, school notices

## 4. Security Architecture

- Passwords hashed with BCrypt (strength 12).
- Short-lived JWT access tokens + database-tracked refresh tokens (`login_sessions`) supporting revocation.
- Server-side validation via Jakarta Bean Validation (`@Valid`) and business rule validation in `@Service` layer.
- Record-level access control enforced in backend services and `@PreAuthorize("@securityGuard...")` so frontend visibility never substitutes for authorization.
- Payment verification strictly via backend HMAC-SHA256 signature verification (`RazorpayWebhookController` & `/payments/verify`), never trusting client-reported success alone.
- File upload validation: MIME type allowlist, extension check, size limit, UUID-renamed storage outside webroot.
