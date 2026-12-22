# REST API Documentation (`/api/v1`)

Interactive OpenAPI / Swagger UI is served at:
- Swagger UI: `http://localhost:8080/swagger-ui.html`
- OpenAPI JSON: `http://localhost:8080/v3/api-docs`

All endpoints return a unified envelope:
```json
{
  "success": true,
  "message": "Success",
  "data": { ... },
  "timestamp": "2026-12-10T10:00:00Z"
}
```

## Public Endpoints (Unauthenticated)
- `GET /api/v1/public/school-profile` — School metadata
- `GET /api/v1/public/cms/bundle` — Published CMS sections, articles, gallery, testimonials, FAQs, jobs
- `GET /api/v1/public/faculty` — Faculty profiles flagged `showOnWebsite=true`
- `GET /api/v1/public/academics/classes` — Active classes
- `GET /api/v1/public/academics/subjects` — Active subjects
- `GET /api/v1/public/events` — Public school events
- `GET /api/v1/public/announcements` — Public notices
- `POST /api/v1/public/enquiries` — Submit admission/contact enquiry (rate-limited)
- `POST /api/v1/public/admissions` — Submit online admission application (rate-limited)
- `GET /api/v1/public/admissions/track?applicationNumber=...&phone=...` — Track application status
- `GET /api/v1/certificates/verify/{code}` — Public QR/code certificate verification

## Authentication
- `POST /api/v1/auth/login` — Returns JWT `accessToken` + rotating `refreshToken`
- `POST /api/v1/auth/refresh` — Rotates refresh token and issues new access token
- `POST /api/v1/auth/logout` — Revokes active session(s)
- `GET /api/v1/auth/me` — Current authenticated principal, roles, permissions
- `POST /api/v1/auth/change-password` — Updates password and revokes active refresh sessions

## Core ERP Endpoints (Authenticated & Role-Guarded)
- **School & Admin**: `/school/profile`, `/branches`, `/sessions`, `/settings`, `/users`, `/roles`, `/permissions`, `/audit-logs`
- **Students & Guardians**: `/students`, `/students/my`, `/students/{id}`, `/students/{id}/guardians`, `/students/{id}/promote`, `/students/{id}/documents`, `/guardians`
- **Admissions**: `/admissions/enquiries`, `/admissions/applications`, `/admissions/applications/{id}/review`
- **Staff & HR**: `/staff`, `/teachers`, `/staff/attendance`, `/leaves`, `/leaves/{id}/review`
- **Academics**: `/departments`, `/academics/classes`, `/academics/sections`, `/academics/subjects`, `/academics/class-subjects`, `/timetable`, `/academics/syllabus`, `/homework`, `/homework/{id}/submit`, `/homework/{id}/submissions`, `/homework/submissions/{id}/grade`, `/academics/materials`
- **Attendance**: `/attendance/students/bulk`, `/attendance/class/{classId}`, `/attendance/student/{studentId}`, `/attendance/low-alerts`
- **Examinations**: `/examinations`, `/examinations/{id}/publish`, `/examinations/{id}/schedules`, `/examinations/{id}/marks`, `/results/report-card`, `/examinations/grade-scales`
- **Fees & Finance**: `/fees/categories`, `/fees/structures`, `/fees/invoices`, `/payments/offline`, `/payments/online/initiate/{invoiceId}`, `/payments/online/verify`, `/payments/{id}/receipt` (PDF), `/fees/refunds`, `/fees/expenses`, `POST /webhooks/razorpay` (HMAC-SHA256 verified)
- **Payroll**: `/payroll/salary-structures`, `/payroll/runs`, `/payroll/runs/{id}/items`, `/payroll/my-payslips`
- **Library**: `/library/books`, `/library/issues`, `/library/issues/{id}/return`
- **Transport**: `/transport/vehicles`, `/transport/routes`, `/transport/routes/{id}/stops`, `/transport/allocations`
- **Inventory**: `/inventory/items`, `/inventory/transactions`
- **Communication & Events**: `/announcements`, `/notifications`, `/notifications/{id}/read`, `/messages`, `/events`, `/events/{id}/register`
- **Visitors & Certificates**: `/visitors`, `/visitors/{id}/checkout`, `/visitors/incidents`, `/certificates`, `/certificates/{id}/pdf`
- **CMS & Reports**: `/cms/sections`, `/cms/articles`, `/cms/gallery`, `/cms/testimonials`, `/cms/faqs`, `/cms/jobs`, `/reports/executive-summary`, `/reports/export/students.csv`, `/reports/export/fees.csv`
