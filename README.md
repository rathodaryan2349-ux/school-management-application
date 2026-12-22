# Aurelia International Academy — School Digital Ecosystem & ERP

A production-oriented, full-stack **Public School Website + Enterprise School Management ERP + Responsive PWA** built strictly with:
- **Backend**: Java 21 LTS, Spring Boot 3.4, Spring Security, Spring Data JPA, Hibernate, Flyway, OpenPDF, SpringDoc OpenAPI
- **Frontend**: React 18 (JavaScript ES6+), Vite, React Router DOM, Bootstrap 5, Bootstrap Icons, Custom CSS3, Axios, React Hook Form, Recharts, Framer Motion, PWA Service Worker
- **Database**: PostgreSQL 16+ (UUID PKs, foreign keys, indexes, Flyway migrations `V1`–`V5`)

## Directory Structure
- `backend/` — Spring Boot REST API (`/api/v1/*`)
- `frontend/` — React.js + Bootstrap 5 SPA & PWA
- `nginx/` — Production reverse-proxy configuration
- `docs/` — Architecture, Database Schema, API Docs, Deployment, Security Checklist, User Guide
- `docker-compose.yml` — Multi-service orchestration (PostgreSQL + Backend + Frontend + Nginx)

## Quick Start (Local Development)
1. Configure environment variables from `.env.example` (or pass `DB_*` / `JWT_SECRET`).
2. Start PostgreSQL 16 and ensure database `school_erp` exists.
3. Run the backend:
   ```bash
   cd backend
   mvn spring-boot:run
   ```
4. Run the frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
5. Access:
   - Public Website & ERP: `http://localhost:5173`
   - Backend API & Swagger UI: `http://localhost:8080/swagger-ui.html`
