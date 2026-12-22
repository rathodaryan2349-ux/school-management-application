# Production Deployment & Operations Guide

## 1. Prerequisites
- Docker & Docker Compose (recommended for production) OR:
  - Java 21 LTS + Maven 3.9+
  - Node.js 20+ / npm 10+
  - PostgreSQL 16+

## 2. Environment Configuration
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Replace ALL placeholder secrets in `.env`:
   - `DB_PASSWORD` (strong database password)
   - `JWT_SECRET` (minimum 64 random characters)
   - `CORS_ALLOWED_ORIGINS` (exact production HTTPS domain(s))
   - Optional integrations: `RAZORPAY_*`, `MAIL_*`, `SMS_*`, `WHATSAPP_*`, `FCM_*`
3. **Never** commit `.env` to Git.

## 3. Docker Compose Deployment
```bash
docker compose --env-file .env up -d --build
```
Services started:
- `postgres` (PostgreSQL 16 with persistent `postgres_data` volume)
- `backend` (Spring Boot 3.4 running Flyway migrations automatically on startup)
- `frontend` (Static Vite production bundle served by Nginx)
- `nginx` (Gateway routing `/api/*` to Spring Boot and `/*` to React SPA on port 80; place behind TLS termination / Certbot in production)

## 4. Database Backup & Restore
### Automated Daily Backup (PostgreSQL `pg_dump`)
```bash
docker exec school-erp-postgres pg_dump -U "$DB_USERNAME" "$DB_NAME" | gzip > "backup-$(date +%F).sql.gz"
```
### Restore
```bash
gunzip -c backup-YYYY-MM-DD.sql.gz | docker exec -i school-erp-postgres psql -U "$DB_USERNAME" "$DB_NAME"
```

## 5. Health & Monitoring
- Backend health check: `GET /actuator/health`
- Metrics endpoint: `GET /actuator/metrics` (authenticated in production)
- Structured logs written to container stdout / Spring Boot logging appender.
