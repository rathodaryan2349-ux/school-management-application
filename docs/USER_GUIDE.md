# User & Role Portal Guide

## 1. Public Website (`/`)
Visitors can explore About, History, Principal's Message, Vision & Mission, Academics, Curriculum, Classes, Faculty, Campus Facilities, News, Events, Gallery, Careers, Contact, and Legal pages.
Prospective families can submit an **Online Admission Application** (`/admissions/apply`) and immediately track status at `/admissions/track`.

## 2. Signing In (`/login`)
All 12 ERP roles sign in through the unified `/login` screen. In local development mode (`vite dev`), quick-fill buttons are shown for testing each role; in production builds, quick-fill buttons are automatically stripped.

## 3. Role Capabilities
- **Super Admin / School Admin**: Full school setup, branches, academic sessions, user/role management, admissions approval, student/staff records, website CMS, audit logs.
- **Principal**: Executive dashboard analytics, CSV exports, leave approvals, exam publishing, academic & finance oversight.
- **Teacher**: Class/subject attendance marking, homework publishing & submission grading, exam marks entry, timetable & leave requests.
- **Parent**: Multi-child switcher, child attendance & low-attendance alerts, homework tracking, published report cards, fee invoices & PDF receipts, transport info.
- **Student**: Personal timetable, attendance summary, homework submission (text + file upload), published report cards, library loans.
- **Accountant**: Fee categories/structures, invoice generation, desk payment recording, PDF receipts, expenses, refunds, and payroll runs.
- **Librarian / Transport / HR / Receptionist**: Dedicated operational consoles for books, fleet/routes, staff/payroll, and front-desk enquiries/visitor gate passes.
