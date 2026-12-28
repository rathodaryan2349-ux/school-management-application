import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import apiClient from '../../api/client';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

function PublicPageBanner({ badge, title, subtitle }) {
  useDocumentTitle(`${title} | Aurelia International Academy`, subtitle);
  return (
    <section className="hero-academy py-5">
      <div className="container py-2">
        {badge && <span className="badge bg-gold-soft text-gold mb-2">{badge}</span>}
        <h1 className="display-6 fw-bold mb-2">{title}</h1>
        {subtitle && <p className="text-white-50 mb-0" style={{ maxWidth: 680 }}>{subtitle}</p>}
      </div>
    </section>
  );
}

function CmsCopyBlock({ sectionKey, fallbackTitle, fallbackBody }) {
  const { bundle } = useOutletContext() || {};
  const sec = bundle?.sections?.find((s) => s.sectionKey === sectionKey);
  return (
    <div className="card-enterprise p-4 p-md-5">
      <h2 className="h4 fw-bold mb-3">{sec?.title || fallbackTitle}</h2>
      <p className="text-secondary mb-0" style={{ whiteSpace: 'pre-line' }}>
        {sec?.body || fallbackBody}
      </p>
    </div>
  );
}

export function AboutPage() {
  return (
    <>
      <PublicPageBanner badge="About Us" title="About Our School" subtitle="A welcoming K-12 learning community uniting academic rigor, caring mentorship, and whole-child development." />
      <div className="container py-5">
        <div className="row g-4">
          <div className="col-lg-8">
            <CmsCopyBlock
              sectionKey="ABOUT_INTRO"
              fallbackTitle="An Institution Built on Purpose and Integrity"
              fallbackBody="Our school provides a structured K-12 learning pathway uniting academic depth, ethical values, scientific inquiry, and co-curricular excellence."
            />
          </div>
          <div className="col-lg-4">
            <div className="card-enterprise bento-card p-4 h-100 d-flex flex-column justify-content-between">
              <div>
                <span className="section-eyebrow">Quick Links</span>
                <h3 className="h5 fw-bold mt-1 mb-3">Institutional Pillars</h3>
                <div className="d-flex flex-column gap-2 small">
                  <Link to="/about/principal-message" className="text-decoration-none fw-semibold"><i className="bi bi-arrow-right me-2" />Principal&apos;s Message</Link>
                  <Link to="/about/vision-mission" className="text-decoration-none fw-semibold"><i className="bi bi-arrow-right me-2" />Vision &amp; Mission</Link>
                  <Link to="/about/management" className="text-decoration-none fw-semibold"><i className="bi bi-arrow-right me-2" />Board &amp; Management</Link>
                  <Link to="/about/history" className="text-decoration-none fw-semibold"><i className="bi bi-arrow-right me-2" />Institutional Heritage</Link>
                </div>
              </div>
              <Link to="/admissions/apply" className="btn btn-royal btn-sm rounded-pill mt-4">Apply for Admission</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export function HistoryPage() {
  return (
    <>
      <PublicPageBanner badge="Heritage" title="School History" subtitle="A legacy of academic care, joyful discovery, and trusted family partnerships." />
      <div className="container py-5">
        <CmsCopyBlock
          sectionKey="SCHOOL_HISTORY"
          fallbackTitle="Rooted in Educational Trust"
          fallbackBody="Founded with a commitment to nurturing curious minds and compassionate citizens, our institution has grown into a modern K-12 campus uniting strong foundational academics with STEM laboratories, arts, and athletics."
        />
      </div>
    </>
  );
}

export function PrincipalMessagePage() {
  return (
    <>
      <PublicPageBanner badge="Leadership" title="Principal's Message" subtitle="A warm welcome from our school leadership to parents, guardians, and students." />
      <div className="container py-5">
        <CmsCopyBlock
          sectionKey="PRINCIPAL_MESSAGE"
          fallbackTitle="Message from the Principal"
          fallbackBody="Dear Parents and Guardians — Every child enters school with unique curiosity and potential. Our dedicated educators partner closely with families to nurture joyful learning, strong moral character, emotional wellbeing, and academic excellence."
        />
      </div>
    </>
  );
}

export function VisionMissionPage() {
  return (
    <>
      <PublicPageBanner badge="Guiding Values" title="Vision & Mission" subtitle="Our educational philosophy and institutional commitments." />
      <div className="container py-5">
        <CmsCopyBlock
          sectionKey="VISION_MISSION"
          fallbackTitle="Vision & Mission"
          fallbackBody="Vision: To nurture compassionate, resilient, and analytical lifelong learners. Mission: To deliver accessible, future-ready education backed by foundational literacy, STEM, and arts."
        />
      </div>
    </>
  );
}

export function ManagementPage() {
  return (
    <>
      <PublicPageBanner badge="Governance" title="School Management" subtitle="Experienced educators and community stewards dedicated to child safety and excellence." />
      <div className="container py-5">
        <CmsCopyBlock
          sectionKey="MANAGEMENT_BOARD"
          fallbackTitle="Governance & Leadership"
          fallbackBody="Guided by experienced academicians and institutional trustees committed to student wellbeing, transparent parent communication, qualified teacher mentorship, and continuous campus innovation."
        />
      </div>
    </>
  );
}

export function AcademicsPage() {
  return (
    <>
      <PublicPageBanner badge="Academics" title="Academic Programs" subtitle="Inquiry-based learning from Primary through Senior Secondary." />
      <div className="container py-5">
        <div className="row g-4">
          {[
            { title: 'Primary Wing (Grades 1–5)', body: 'Foundational literacy, numeracy, environmental discovery, languages, and creative expression.' },
            { title: 'Middle School (Grades 6–8)', body: 'Integrated sciences, mathematics, coding & AI foundations, social sciences, and structured assessments.' },
            { title: 'Senior Secondary (Grades 9–12)', body: 'Board examination readiness, specialized science/commerce/humanities streams, and laboratory practicums.' },
          ].map((w) => (
            <div className="col-md-4" key={w.title}>
              <div className="card-enterprise p-4 h-100">
                <h2 className="h5 fw-bold mb-2">{w.title}</h2>
                <p className="text-secondary small mb-0">{w.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export function CurriculumPage() {
  const [subjects, setSubjects] = useState([]);
  useEffect(() => {
    apiClient.get('/public/academics/subjects').then((r) => setSubjects(r.data?.data || [])).catch(() => {});
  }, []);
  return (
    <>
      <PublicPageBanner badge="Curriculum" title="Curriculum & Subjects" subtitle="Board-aligned subjects actively configured in the academic catalog." />
      <div className="container py-5">
        <div className="row g-3">
          {subjects.map((sub) => (
            <div className="col-md-6 col-lg-4" key={sub.id}>
              <div className="card-enterprise p-4 h-100">
                <span className="badge bg-gold-soft text-navy mb-2">{sub.code} &bull; {sub.subjectType}</span>
                <h2 className="h5 fw-bold mb-1">{sub.name}</h2>
                <p className="text-secondary small mb-0">Max Marks: {sub.maxMarks} | Passing: {sub.passingMarks}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export function ClassesGradesPage() {
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  useEffect(() => {
    apiClient.get('/public/academics/classes').then((r) => setClasses(r.data?.data || [])).catch(() => {});
    apiClient.get('/public/academics/subjects').then((r) => setSubjects(r.data?.data || [])).catch(() => {});
  }, []);
  return (
    <>
      <PublicPageBanner badge="Grades & Subjects" title="Classes & Subjects" subtitle="Active grade levels and core/elective subjects available for enrollment." />
      <div className="container py-5">
        <h2 className="h4 fw-bold mb-3">Grade Levels</h2>
        <div className="row g-3 mb-5">
          {classes.map((c) => (
            <div className="col-md-4 col-lg-3" key={c.id}>
              <div className="card-enterprise p-4 h-100">
                <span className="badge text-bg-primary mb-2">{c.code}</span>
                <h3 className="h5 fw-bold mb-1">{c.name}</h3>
                <p className="text-secondary small mb-0">{c.description || 'Academic Wing'}</p>
              </div>
            </div>
          ))}
        </div>

        <h2 className="h4 fw-bold mb-3">Core &amp; Elective Subjects</h2>
        <div className="row g-3">
          {subjects.map((sub) => (
            <div className="col-md-6 col-lg-4" key={sub.id}>
              <div className="card-enterprise p-4 h-100">
                <span className="badge bg-gold-soft text-navy mb-2">{sub.code} &bull; {sub.subjectType}</span>
                <h3 className="h5 fw-bold mb-1">{sub.name}</h3>
                <p className="text-secondary small mb-0">Max Marks: {sub.maxMarks} | Passing: {sub.passingMarks}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export function FacultyPage() {
  const [faculty, setFaculty] = useState([]);
  const [query, setQuery] = useState('');
  useEffect(() => {
    apiClient.get('/public/faculty').then((r) => setFaculty(r.data?.data || [])).catch(() => {});
  }, []);
  const filtered = faculty.filter((f) =>
    `${f.fullName} ${f.designation} ${f.subjectsSummary || ''} ${f.qualification || ''}`.toLowerCase().includes(query.toLowerCase())
  );
  return (
    <>
      <PublicPageBanner badge="Educators" title="Our Faculty" subtitle="Qualified teachers and academic mentors." />
      <div className="container py-5">
        <div className="row mb-4">
          <div className="col-md-5">
            <input
              className="form-control"
              placeholder="Search faculty by name, subject, or designation..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
        {filtered.length === 0 ? (
          <div className="card-enterprise p-4 text-secondary">No matching public faculty profiles found.</div>
        ) : (
          <div className="row g-4">
            {filtered.map((f) => (
              <div className="col-md-6 col-lg-4" key={f.id}>
                <div className="card-enterprise bento-card p-4 h-100">
                  <div className="rounded-circle bg-navy text-gold d-flex align-items-center justify-content-center fw-bold mb-3" style={{ width: 52, height: 52 }}>
                    {f.fullName?.slice(0, 2).toUpperCase()}
                  </div>
                  <h2 className="h5 fw-bold mb-1">{f.fullName}</h2>
                  <div className="small text-primary fw-semibold mb-2">{f.designation}</div>
                  <div className="small text-secondary mb-2">{f.qualification} {f.subjectsSummary ? `• ${f.subjectsSummary}` : ''}</div>
                  <p className="small text-secondary mb-0">{f.bio}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export function CampusPage() {
  return (
    <>
      <PublicPageBanner badge="Campus" title="Campus & Facilities" subtitle="Safe, modern, technology-enabled spaces built for holistic learning." />
      <div className="container py-5">
        <div className="row g-4">
          {[
            { title: 'Laboratories', icon: 'bi-eyedropper', to: '/campus/laboratories', desc: 'Dedicated Physics, Chemistry, Biology, and Computer Science labs.' },
            { title: 'Library', icon: 'bi-book', to: '/campus/library', desc: 'Cataloged books, periodicals, and quiet academic study zones.' },
            { title: 'Sports & Athletics', icon: 'bi-trophy', to: '/campus/sports', desc: 'Indoor and outdoor athletic facilities and team coaching.' },
            { title: 'Transportation', icon: 'bi-bus-front', to: '/campus/transportation', desc: 'Managed school bus routes with driver verification and stop schedules.' },
          ].map((item) => (
            <div className="col-md-6" key={item.title}>
              <div className="card-enterprise bento-card overflow-hidden h-100 d-flex flex-column p-4">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <i className={`bi ${item.icon} text-primary fs-4`} />
                  <h2 className="h5 fw-bold mb-0">{item.title}</h2>
                </div>
                <p className="text-secondary small flex-grow-1">{item.desc}</p>
                <Link to={item.to} className="btn btn-outline-primary btn-sm rounded-pill align-self-start">Explore {item.title}</Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export function LaboratoriesPage() {
  return (
    <>
      <PublicPageBanner badge="STEM" title="Laboratories" subtitle="Hands-on Physics, Chemistry, Biology, Robotics, and Computer Science labs." />
      <div className="container py-5">
        <div className="row g-4 mb-4">
          <div className="col-md-6">
            <div className="card-enterprise p-4 h-100">
              <div className="fw-bold text-navy mb-1"><i className="bi bi-eyedropper text-primary me-2" />Science Laboratory</div>
              <p className="small text-secondary mb-0">Dedicated Physics, Chemistry &amp; Biology practicum workstations equipped for guided experiments.</p>
            </div>
          </div>
          <div className="col-md-6">
            <div className="card-enterprise p-4 h-100">
              <div className="fw-bold text-navy mb-1"><i className="bi bi-pc-display text-primary me-2" />Computer &amp; AI Lab</div>
              <p className="small text-secondary mb-0">Modern workstations for coding, data science, robotics, and interactive STEM projects.</p>
            </div>
          </div>
        </div>
        <CmsCopyBlock sectionKey="CAMPUS_LABS" fallbackTitle="Scientific & Computing Labs" fallbackBody="All laboratory equipment and safety protocols are tracked centrally through school asset management." />
      </div>
    </>
  );
}

export function LibraryPublicPage() {
  return (
    <>
      <PublicPageBanner badge="Knowledge Center" title="School Library" subtitle="Digital cataloged books, reference archives, and student reading programs." />
      <div className="container py-5">
        <CmsCopyBlock sectionKey="CAMPUS_LIBRARY" fallbackTitle="Library & Reading Commons" fallbackBody="Curated print and digital volumes, reference archives, and quiet reading rooms for students across all wings." />
      </div>
    </>
  );
}

export function SportsPage() {
  return (
    <>
      <PublicPageBanner badge="Athletics" title="Sports & Physical Education" subtitle="Building resilience, teamwork, and sportsmanship." />
      <div className="container py-5">
        <CmsCopyBlock sectionKey="CAMPUS_SPORTS" fallbackTitle="Sports Programs" fallbackBody="Structured physical education, inter-house tournaments, and athletics coaching across age groups." />
      </div>
    </>
  );
}

export function TransportationPublicPage() {
  return (
    <>
      <PublicPageBanner badge="Commute" title="School Transportation" subtitle="Safe, route-managed student commute with stop schedules." />
      <div className="container py-5">
        <CmsCopyBlock sectionKey="CAMPUS_TRANSPORT" fallbackTitle="Fleet & Route Management" fallbackBody="Routes, stops, pickup/drop timings, and vehicle fitness compliance are managed in the Transport ERP module and visible to parents." />
      </div>
    </>
  );
}

export function StudentLifePage() {
  return (
    <>
      <PublicPageBanner badge="Campus Culture" title="Student Life" subtitle="Clubs, houses, cultural festivals, debates, and community service." />
      <div className="container py-5">
        <CmsCopyBlock sectionKey="STUDENT_LIFE" fallbackTitle="Life Beyond Textbooks" fallbackBody="Student clubs, leadership councils, performing arts, and annual cultural gatherings enrich campus life." />
      </div>
    </>
  );
}

export function AchievementsPage() {
  const { bundle } = useOutletContext() || {};
  const achievements = (bundle?.articles || []).filter((a) => a.category === 'ACHIEVEMENT');
  return (
    <>
      <PublicPageBanner badge="Recognition" title="Student Achievements" subtitle="Verified academic, STEM, arts, and sports milestones published by the school." />
      <div className="container py-5">
        {achievements.length === 0 ? (
          <div className="card-enterprise p-4 text-secondary">
            Recent student honors across academics, Olympiads, robotics, sports, and performing arts are highlighted here as announced by the school.
          </div>
        ) : (
          <div className="row g-4">
            {achievements.map((a) => (
              <div className="col-md-6" key={a.id}>
                <div className="card-enterprise p-4 h-100">
                  <h2 className="h5 fw-bold">{a.title}</h2>
                  <p className="text-secondary small mb-0">{a.content}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export function NewsPage() {
  const { bundle } = useOutletContext() || {};
  const articles = bundle?.articles || [];
  const [cat, setCat] = useState('ALL');
  const filtered = cat === 'ALL' ? articles : articles.filter((a) => a.category === cat);
  return (
    <>
      <PublicPageBanner badge="Updates" title="School News & Circulars" subtitle="Official announcements and news from the school administration." />
      <div className="container py-5">
        <div className="d-flex flex-nowrap overflow-auto gap-2 mb-4 pb-1">
          {['ALL', 'NEWS', 'CIRCULAR', 'ACHIEVEMENT'].map((c) => (
            <button key={c} type="button" className={`filter-pill ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
        {filtered.length === 0 ? (
          <div className="card-enterprise p-4 text-secondary">No articles published in this category yet.</div>
        ) : (
          <div className="row g-4">
            {filtered.map((a) => (
              <div className="col-md-6" key={a.id}>
                <div className="card-enterprise bento-card p-4 h-100">
                  <span className="badge bg-gold-soft text-navy mb-2">{a.category}</span>
                  <h2 className="h5 fw-bold">{a.title}</h2>
                  <p className="text-secondary small mb-0">{a.content || a.summary}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export function EventsPublicPage() {
  const [events, setEvents] = useState([]);
  useEffect(() => {
    apiClient.get('/public/events').then((r) => setEvents(r.data?.data || [])).catch(() => {});
  }, []);
  return (
    <>
      <PublicPageBanner badge="Calendar" title="School Events" subtitle="Upcoming academic, cultural, and sports events." />
      <div className="container py-5">
        {events.length === 0 ? (
          <div className="card-enterprise p-4 text-secondary">No public events scheduled yet.</div>
        ) : (
          <div className="row g-3">
            {events.map((ev) => (
              <div className="col-md-6" key={ev.id}>
                <div className="card-enterprise p-4 h-100">
                  <span className="badge text-bg-primary mb-2">{ev.eventType}</span>
                  <h2 className="h5 fw-bold">{ev.title}</h2>
                  <div className="small text-secondary mb-2">
                    <i className="bi bi-calendar-event me-1" />{new Date(ev.startDatetime).toLocaleString()} &bull; {ev.venue || 'Campus'}
                  </div>
                  <p className="small text-secondary mb-0">{ev.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export function AcademicCalendarPage() {
  return <EventsPublicPage />;
}

export function GalleryPage() {
  return (
    <>
      <PublicPageBanner badge="Campus Tour" title="Interactive 3D Campus" subtitle="Explore every wing inside our 3D virtual school walkthrough on the Home page." />
      <div className="container py-5">
        <div className="card-enterprise p-4 p-md-5 text-center">
          <h2 className="h4 fw-bold mb-2">Explore Rooms in Interactive 3D</h2>
          <p className="text-secondary small mb-4">
            Walk through our Reception Area, Smart Classrooms, Computer Lab, Science Lab, Library, Principal Office, Playground, and Auditorium inside the 3D Virtual Tour.
          </p>
          <Link to="/" className="btn btn-royal rounded-pill px-4">Open 3D Campus Tour</Link>
        </div>
      </div>
    </>
  );
}

export function CareersPage() {
  const { bundle } = useOutletContext() || {};
  const jobs = bundle?.jobs || [];
  return (
    <>
      <PublicPageBanner badge="Join Us" title="Careers at Our School" subtitle="Open academic and administrative positions." />
      <div className="container py-5">
        {jobs.length === 0 ? (
          <div className="card-enterprise p-4 text-secondary">
            Thank you for your interest in teaching with us. Send your resume via the Contact page for upcoming academic and pastoral positions.
          </div>
        ) : (
          <div className="row g-4">
            {jobs.map((j) => (
              <div className="col-md-6" key={j.id}>
                <div className="card-enterprise p-4 h-100">
                  <span className="badge text-bg-primary mb-2">{j.department} &bull; {j.employmentType}</span>
                  <h2 className="h5 fw-bold">{j.title}</h2>
                  <p className="small text-secondary">{j.description}</p>
                  {j.closingDate && <div className="small text-muted">Apply before: {j.closingDate}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export function ContactPage() {
  const { bundle } = useOutletContext() || {};
  const school = bundle?.school;
  const [form, setForm] = useState({ studentName: '', parentName: '', email: '', phone: '', notes: '' });
  const [status, setStatus] = useState({ error: '', success: '' });

  const submit = async (e) => {
    e.preventDefault();
    setStatus({ error: '', success: '' });
    try {
      const res = await apiClient.post('/public/enquiries', { ...form, source: 'CONTACT_PAGE' });
      setStatus({ error: '', success: `Enquiry received. Reference Number: ${res.data?.data?.enquiryNumber}` });
      setForm({ studentName: '', parentName: '', email: '', phone: '', notes: '' });
    } catch (err) {
      setStatus({ error: err?.response?.data?.message || 'Failed to submit enquiry', success: '' });
    }
  };

  return (
    <>
      <PublicPageBanner badge="Connect" title="Contact Us" subtitle="Reach the school office or submit an enquiry directly to our front desk." />
      <div className="container py-5">
        <div className="row g-4">
          <div className="col-lg-5">
            <div className="card-enterprise p-4 h-100">
              <h2 className="h5 fw-bold mb-3">Campus Office</h2>
              <p className="small text-secondary mb-2"><i className="bi bi-building me-2 text-primary" />{school?.name || 'Aurelia International Academy'}</p>
              <p className="small text-secondary mb-2"><i className="bi bi-geo-alt me-2 text-primary" />{school?.address || 'Knowledge Park Campus — Admissions Desk Open Mon–Sat, 8:30 AM – 4:00 PM'}</p>
              <p className="small text-secondary mb-2"><i className="bi bi-telephone me-2 text-primary" />{school?.phone || '+91-000-000-0000'}</p>
              <p className="small text-secondary mb-0"><i className="bi bi-envelope me-2 text-primary" />{school?.email || 'admissions@aurelia.example.edu'}</p>
            </div>
          </div>
          <div className="col-lg-7">
            <div className="card-enterprise p-4">
              <h2 className="h5 fw-bold mb-3">Send an Enquiry</h2>
              {status.error && <div className="alert alert-danger small">{status.error}</div>}
              {status.success && <div className="alert alert-success small">{status.success}</div>}
              <form onSubmit={submit} className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Parent / Guardian Name *</label>
                  <input className="form-control" required value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Student Name *</label>
                  <input className="form-control" required value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Phone *</label>
                  <input className="form-control" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Email</label>
                  <input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Message / Enquiry Details</label>
                  <textarea className="form-control" rows="3" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
                <div className="col-12">
                  <button className="btn btn-royal px-4" type="submit">Submit Enquiry</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export function PrivacyPolicyPage() {
  return (
    <>
      <PublicPageBanner badge="Legal" title="Privacy Policy" subtitle="Child data protection, consent, and institutional privacy practices." />
      <div className="container py-5">
        <div className="card-enterprise p-4 p-md-5">
          <h2 className="h5 fw-bold mb-3">Student &amp; Family Data Protection</h2>
          <p className="text-secondary small">
            Student records, guardian contact information, academic transcripts, and health notes are stored with strict role-based and record-level access controls in compliance with applicable Indian data protection and child-data privacy principles. Sensitive records are never exposed publicly.
          </p>
        </div>
      </div>
    </>
  );
}

export function TermsPage() {
  return (
    <>
      <PublicPageBanner badge="Legal" title="Terms and Conditions" subtitle="Usage terms for the public school website and ERP portals." />
      <div className="container py-5">
        <div className="card-enterprise p-4 p-md-5">
          <h2 className="h5 fw-bold mb-3">Portal &amp; Website Terms</h2>
          <p className="text-secondary small mb-0">
            Access to the School ERP portals is restricted to authorized students, parents, educators, and staff members. Credentials must not be shared, and all financial transactions are verified exclusively through backend-authenticated records.
          </p>
        </div>
      </div>
    </>
  );
}
