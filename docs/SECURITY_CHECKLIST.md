# Enterprise Security & Privacy Checklist

## Authentication & Session Security
- [x] BCrypt password hashing (cost factor 12)
- [x] Short-lived signed HS256 JWT access tokens + database-backed rotating refresh tokens (`login_sessions`)
- [x] Account lockout protection after 5 consecutive failed logins (15-minute lock window)
- [x] Rate limiting (`RateLimitingFilter`) on `/api/v1/auth/login`, `/api/v1/public/enquiries`, and `/api/v1/public/admissions`
- [x] Password change revokes all active refresh sessions

## Authorization & Data Isolation
- [x] Role-based `@PreAuthorize` on all protected endpoints (12 standard roles + custom roles)
- [x] Record-level `SecurityGuard` enforcing:
  - Parents can only access linked children (`student_guardians`)
  - Students can only access their own records
  - Teachers can only mark attendance / access classes assigned to them (`class_subjects`)
  - Students/Parents cannot view unpublished exam results or edit marks
- [x] `school_id` scoping across queries and entities
- [x] DTO projection / explicit request records (no raw password hashes or internal entities exposed in public endpoints)

## Input, Upload & Payment Integrity
- [x] Jakarta Bean Validation (`@Valid`) across request DTOs + `GlobalExceptionHandler`
- [x] File upload validation (`FileStorageService`): extension allowlist, MIME allowlist, 10MB cap, UUID rename, path traversal rejection
- [x] Razorpay payment signature & webhook HMAC-SHA256 verification (`PaymentGatewayService`, `WebhookController`); frontend success never trusted
- [x] Secrets externalized via environment variables (`.env.example` contains placeholders only)
- [x] Audit log trail (`audit_logs`) for logins, logouts, and financial payments

## Production Hardening Before Go-Live
- [ ] Rotate all bootstrap user passwords immediately after first login
- [ ] Terminate HTTPS with TLS 1.3 at load balancer / Nginx
- [ ] Restrict PostgreSQL port `5432` to private network only
- [ ] Configure offsite encrypted daily PostgreSQL backups
