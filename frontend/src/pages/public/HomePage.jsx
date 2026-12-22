import React, { Suspense, lazy, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import apiClient from '../../api/client';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

const loadVirtualTour = () => import('../../components/VirtualTour3D');
if (typeof window !== 'undefined') {
  loadVirtualTour();
}
const VirtualTour3D = lazy(loadVirtualTour);

export default function HomePage() {
  const { bundle } = useOutletContext() || {};
  const sectionsRef = useRef(null);

  const [contactForm, setContactForm] = useState({ parentName: '', studentName: '', phone: '', email: '', notes: '' });
  const [contactStatus, setContactStatus] = useState({ error: '', success: '' });

  const school = bundle?.school;
  const sections = bundle?.sections || [];
  const schoolName = school?.name || 'Aurelia International Academy';

  useDocumentTitle(
    `${schoolName} | 3D Virtual Campus Tour`,
    school?.tagline || 'Interactive 3D virtual school tour, about our institution, and admissions enquiry.'
  );

  const scrollToSections = () => {
    sectionsRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const section = (key) => sections.find((s) => s.sectionKey === key);
  const about = section('ABOUT_INTRO');
  const vision = section('VISION_MISSION');

  const submitContact = async (e) => {
    e.preventDefault();
    setContactStatus({ error: '', success: '' });
    try {
      const res = await apiClient.post('/public/enquiries', { ...contactForm, source: 'HOME_CONTACT' });
      setContactStatus({ error: '', success: `Enquiry received! Reference: ${res.data?.data?.enquiryNumber}` });
      setContactForm({ parentName: '', studentName: '', phone: '', email: '', notes: '' });
    } catch (err) {
      setContactStatus({ error: err?.response?.data?.message || 'Unable to send enquiry', success: '' });
    }
  };

  return (
    <div>
      <Suspense
        fallback={
          <section className="position-relative tour-sticky-stage hero-academy d-flex flex-column justify-content-between p-3 p-md-5 text-white">
            <div className="text-center mt-3 pt-2">
              <div className="d-inline-flex align-items-center gap-2 tour-glass-pill px-4 py-1 mb-2">
                <span className="status-dot" />
                <span className="text-gold small fw-bold text-uppercase" style={{ letterSpacing: '0.12em' }}>
                  {schoolName}
                </span>
              </div>
              <h1 className="cinematic-title text-white mb-2">WELCOME TO OUR SCHOOL</h1>
              <p className="cinematic-subtitle mb-0">Where Learning Meets Excellence</p>
            </div>
            <div className="text-center tour-hero-cta mb-3 pb-2">
              <button type="button" className="btn btn-gold btn-lg rounded-pill px-5 shadow mb-2" onClick={scrollToSections}>
                <i className="bi bi-compass me-2" />Start Exploring
              </button>
              <div className="small text-white-50">Scroll down to walk inside the school</div>
            </div>
          </section>
        }
      >
        <VirtualTour3D
          schoolName={schoolName}
          onSkipToSections={scrollToSections}
        />
      </Suspense>

      {/* Post-Tour End Sections: About & Enquiry Form */}
      <div ref={sectionsRef}>
        <section id="about" className="py-5 surface-section cv-auto">
          <div className="container py-3">
            <div className="row g-4 align-items-stretch">
              <div className="col-lg-6">
                <div className="card-enterprise bento-card p-4 p-md-5 h-100 d-flex flex-column">
                  <span className="section-eyebrow mb-2">About Our School</span>
                  <h2 className="h3 fw-bold mb-3">{about?.title || 'An Institution Built on Purpose and Integrity'}</h2>
                  <p className="text-secondary mb-4 flex-grow-1">
                    {about?.body || 'Our campus fosters inquiry-driven learning across Primary, Middle, and Senior Secondary wings.'}
                  </p>
                  <div className="d-flex flex-wrap gap-2 mb-4">
                    <span className="badge surface-soft border text-navy py-2 px-3 rounded-pill">Inquiry-Led Learning</span>
                    <span className="badge surface-soft border text-navy py-2 px-3 rounded-pill">Global Citizenship</span>
                    <span className="badge surface-soft border text-navy py-2 px-3 rounded-pill">Safe Digital Campus</span>
                  </div>
                  <div>
                    <Link to="/about" className="btn btn-outline-primary btn-sm rounded-pill px-4">
                      Read Full Profile <i className="bi bi-arrow-right ms-1" />
                    </Link>
                  </div>
                </div>
              </div>

              <div className="col-lg-6">
                <div className="card-enterprise bento-card p-4 p-md-5 h-100 d-flex flex-column" style={{ borderLeft: '4px solid var(--brand-gold)' }}>
                  <span className="section-eyebrow text-gold mb-2">Our Vision &amp; Mission</span>
                  <h2 className="h3 fw-bold mb-3">{vision?.title || 'Vision & Mission'}</h2>
                  <blockquote className="font-editorial fst-italic fs-5 text-navy mb-3">
                    &ldquo;Nurturing compassionate, analytical, and resilient learners for a connected world.&rdquo;
                  </blockquote>
                  <p className="text-secondary mb-4 flex-grow-1">
                    {vision?.body || 'To deliver accessible, future-ready education backed by strong foundational literacy, STEM innovation, and creative arts.'}
                  </p>
                  <div>
                    <Link to="/about/vision-mission" className="btn btn-royal btn-sm rounded-pill px-4">
                      Explore Vision &amp; Mission <i className="bi bi-arrow-right ms-1" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-5 surface-muted cv-auto">
          <div className="container">
            <div id="contact-section" className="row g-4 align-items-stretch">
              <div className="col-lg-5">
                <div className="card-enterprise p-4 p-md-5 hero-academy text-white h-100 border-0 d-flex flex-column justify-content-between">
                  <div>
                    <span className="badge bg-gold-soft text-gold mb-2">Contact Us</span>
                    <h2 className="h3 fw-bold text-white mb-3">Visit or Reach Our Campus Office</h2>
                    <p className="small text-white-50 mb-4">
                      Schedule a guided campus visit or enquire directly with our Admissions Desk.
                    </p>
                    <div className="d-flex flex-column gap-2 small text-white-50">
                      <div><i className="bi bi-geo-alt text-gold me-2" />{school?.address || '100 Academic Avenue, Knowledge Park'}</div>
                      <div><i className="bi bi-telephone text-gold me-2" />{school?.phone || '+91-000-000-0000'}</div>
                      <div><i className="bi bi-envelope text-gold me-2" />{school?.email || 'admissions@aurelia.example.edu'}</div>
                    </div>
                  </div>
                  <div className="d-flex flex-wrap gap-2 mt-4">
                    <Link to="/admissions/apply" className="btn btn-gold btn-sm rounded-pill px-3">Apply Online</Link>
                  </div>
                </div>
              </div>

              <div className="col-lg-7">
                <div className="card-enterprise p-4 p-md-5 h-100">
                  <span className="section-eyebrow">Direct Enquiry</span>
                  <h2 className="h4 fw-bold mt-1 mb-3">Send a Message to Admissions</h2>
                  {contactStatus.error && <div className="alert alert-danger small">{contactStatus.error}</div>}
                  {contactStatus.success && <div className="alert alert-success small">{contactStatus.success}</div>}
                  <form onSubmit={submitContact} className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Parent / Guardian Name *</label>
                      <input className="form-control" required value={contactForm.parentName} onChange={(e) => setContactForm({ ...contactForm, parentName: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Student Name *</label>
                      <input className="form-control" required value={contactForm.studentName} onChange={(e) => setContactForm({ ...contactForm, studentName: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Phone *</label>
                      <input className="form-control" required value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Email</label>
                      <input type="email" className="form-control" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Message</label>
                      <textarea className="form-control" rows="2" value={contactForm.notes} onChange={(e) => setContactForm({ ...contactForm, notes: e.target.value })} />
                    </div>
                    <div className="col-12">
                      <button className="btn btn-royal rounded-pill px-4" type="submit">Submit Enquiry</button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
