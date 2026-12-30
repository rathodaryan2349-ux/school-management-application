import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import apiClient from '../api/client';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import CampusAiAssistant from '../components/CampusAiAssistant';

export default function PublicLayout() {
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const location = useLocation();
  const [bundle, setBundle] = useState(() => {
    try {
      const cached = sessionStorage.getItem('aia_cms_bundle');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const navRef = useRef(null);

  useEffect(() => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpenDropdown(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    apiClient.get('/public/cms/bundle')
      .then((res) => {
        const nextBundle = res.data?.data || null;
        if (mounted && nextBundle) {
          setBundle(nextBundle);
          try {
            sessionStorage.setItem('aia_cms_bundle', JSON.stringify(nextBundle));
          } catch {
            // Ignore sessionStorage quota issues
          }
        }
      })
      .catch(() => {
        // Fallback renders configurable defaults cleanly without fabricated stats
      });
    return () => { mounted = false; };
  }, []);

  const school = bundle?.school;
  const sections = bundle?.sections || [];
  const announcementBar = sections.find((s) => s.sectionKey === 'ANNOUNCEMENT_BAR');

  const closeMenu = () => {
    setMobileMenuOpen(false);
    setOpenDropdown(null);
  };

  const toggleDropdown = (key) => {
    setOpenDropdown((prev) => (prev === key ? null : key));
  };

  return (
    <div className="d-flex flex-column min-vh-100 surface-section">
      {/* Top Announcement Bar */}
      <div className="bg-navy text-white py-2 px-3 small border-bottom border-light border-opacity-10">
        <div className="container d-flex justify-content-between align-items-center gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <span className="status-dot flex-shrink-0" aria-hidden="true" />
            <span className="badge bg-gold-soft text-gold fw-semibold flex-shrink-0">{t.admissionsBadge}</span>
            <span className="text-white-50 text-truncate">
              {announcementBar?.title || t.admissionsBar}
            </span>
          </div>
          <div className="d-flex align-items-center gap-3 flex-shrink-0">
            <Link to={announcementBar?.ctaUrl || '/admissions/apply'} className="text-gold text-decoration-none fw-semibold">
              {announcementBar?.ctaLabel || t.applyNow} <i className="bi bi-arrow-right ms-1" />
            </Link>
            <Link to="/admissions/track" className="text-white-50 text-decoration-none d-none d-md-inline">
              {t.trackApp}
            </Link>
            <Link to="/verify-certificate" className="text-white-50 text-decoration-none d-none d-lg-inline">
              {t.verifyCert}
            </Link>
          </div>
        </div>
      </div>

      {/* Main Frosted Glass Navigation */}
      <header className="sticky-top public-header" ref={navRef}>
        <nav className="navbar navbar-expand-lg py-2" aria-label="Primary School Navigation">
          <div className="container-fluid px-2 px-sm-3 px-lg-4 px-xxl-5 flex-wrap flex-lg-nowrap gap-2" style={{ maxWidth: 1440 }}>
            <Link className="navbar-brand d-flex align-items-center gap-2 fw-bold text-navy flex-shrink-0 me-0 me-lg-2 py-1" to="/" onClick={closeMenu}>
              <img src="/icons/academy-mark.svg" alt="School crest" width="36" height="36" className="flex-shrink-0" />
              <div className="lh-sm navbar-brand-text">
                <div className="font-heading fw-bold text-truncate navbar-brand-title">{school?.name || 'Aurelia International Academy'}</div>
                <div className="text-secondary text-truncate navbar-brand-sub d-none d-md-block">
                  {school?.affiliationBoard || 'K-12 Digital Campus'}
                </div>
              </div>
            </Link>

            <div className="d-flex align-items-center gap-1 gap-sm-2 ms-auto order-lg-3 flex-shrink-0">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm rounded-pill d-none d-sm-inline-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: 32, height: 32, padding: 0 }}
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
                title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
              >
                <i className={`bi ${theme === 'light' ? 'bi-moon-stars' : 'bi-sun-fill'}`} />
              </button>
              <div
                className="d-inline-flex align-items-center border rounded-pill px-2 surface-soft flex-shrink-0"
                style={{ height: 32 }}
                title="Language (English / Marathi / Hindi)"
              >
                <i className="bi bi-translate text-primary me-1 small d-none d-xxl-inline" aria-hidden="true" />
                <select
                  className="form-select form-select-sm border-0 bg-transparent py-0 ps-1 pe-3 fw-bold text-reset"
                  style={{ fontSize: '0.78rem', width: 'auto', boxShadow: 'none', minWidth: '46px', cursor: 'pointer' }}
                  aria-label="Language Selector"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                >
                  <option value="en">EN</option>
                  <option value="mr">MR</option>
                  <option value="hi">HI</option>
                </select>
              </div>
              <Link
                to="/admissions/apply"
                className="btn btn-premium-apply btn-sm rounded-pill px-3 py-1 text-nowrap flex-shrink-0 d-inline-flex align-items-center justify-content-center"
                style={{ height: 34, fontSize: '0.82rem' }}
                onClick={closeMenu}
              >
                <i className="bi bi-stars me-1 small d-none d-sm-inline" aria-hidden="true" />
                <span>{t.navApply}</span>
              </Link>
              <button
                className="navbar-toggler border-0 p-1 ms-1"
                type="button"
                aria-label="Toggle navigation"
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((v) => !v)}
              >
                <span className="navbar-toggler-icon" />
              </button>
            </div>

            <div className={`collapse navbar-collapse order-lg-2 ${mobileMenuOpen ? 'show' : ''}`}>
              <ul className="navbar-nav mx-auto mb-2 mb-lg-0 small fw-semibold text-nowrap">
                <li className="nav-item">
                  <NavLink className="nav-link" to="/" end onClick={closeMenu}>{t.navHome}</NavLink>
                </li>
                <li className={`nav-item dropdown ${openDropdown === 'about' ? 'show' : ''}`}>
                  <button
                    type="button"
                    className={`nav-link dropdown-toggle bg-transparent border-0 ${openDropdown === 'about' ? 'show' : ''}`}
                    aria-expanded={openDropdown === 'about'}
                    onClick={() => toggleDropdown('about')}
                  >
                    {t.navAbout}
                  </button>
                  <ul className={`dropdown-menu border-0 shadow-lg rounded-3 p-2 ${openDropdown === 'about' ? 'show' : ''}`}>
                    <li><Link className="dropdown-item rounded-2" to="/about" onClick={closeMenu}>About School</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/about/history" onClick={closeMenu}>School History</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/about/principal-message" onClick={closeMenu}>Principal&apos;s Message</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/about/vision-mission" onClick={closeMenu}>Vision &amp; Mission</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/about/management" onClick={closeMenu}>Management</Link></li>
                  </ul>
                </li>
                <li className={`nav-item dropdown ${openDropdown === 'academics' ? 'show' : ''}`}>
                  <button
                    type="button"
                    className={`nav-link dropdown-toggle bg-transparent border-0 ${openDropdown === 'academics' ? 'show' : ''}`}
                    aria-expanded={openDropdown === 'academics'}
                    onClick={() => toggleDropdown('academics')}
                  >
                    {t.navAcademics}
                  </button>
                  <ul className={`dropdown-menu border-0 shadow-lg rounded-3 p-2 ${openDropdown === 'academics' ? 'show' : ''}`}>
                    <li><Link className="dropdown-item rounded-2" to="/academics" onClick={closeMenu}>Academic Overview</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/academics/curriculum" onClick={closeMenu}>Curriculum</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/academics/classes" onClick={closeMenu}>Classes &amp; Subjects</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/academics/faculty" onClick={closeMenu}>Faculty</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/calendar" onClick={closeMenu}>Academic Calendar</Link></li>
                  </ul>
                </li>
                <li className={`nav-item dropdown ${openDropdown === 'admissions' ? 'show' : ''}`}>
                  <button
                    type="button"
                    className={`nav-link dropdown-toggle bg-transparent border-0 ${openDropdown === 'admissions' ? 'show' : ''}`}
                    aria-expanded={openDropdown === 'admissions'}
                    onClick={() => toggleDropdown('admissions')}
                  >
                    {t.navAdmissions}
                  </button>
                  <ul className={`dropdown-menu border-0 shadow-lg rounded-3 p-2 ${openDropdown === 'admissions' ? 'show' : ''}`}>
                    <li><Link className="dropdown-item rounded-2" to="/admissions" onClick={closeMenu}>Admission Process</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/admissions/requirements" onClick={closeMenu}>Requirements</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/admissions/apply" onClick={closeMenu}>Online Application</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/admissions/track" onClick={closeMenu}>Track Application</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/admissions/fees" onClick={closeMenu}>Fee Information</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/admissions/scholarships" onClick={closeMenu}>Scholarships</Link></li>
                  </ul>
                </li>
                <li className={`nav-item dropdown ${openDropdown === 'campus' ? 'show' : ''}`}>
                  <button
                    type="button"
                    className={`nav-link dropdown-toggle bg-transparent border-0 ${openDropdown === 'campus' ? 'show' : ''}`}
                    aria-expanded={openDropdown === 'campus'}
                    onClick={() => toggleDropdown('campus')}
                  >
                    {t.navCampus}
                  </button>
                  <ul className={`dropdown-menu border-0 shadow-lg rounded-3 p-2 ${openDropdown === 'campus' ? 'show' : ''}`}>
                    <li><Link className="dropdown-item rounded-2" to="/campus" onClick={closeMenu}>Campus &amp; Facilities</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/campus/laboratories" onClick={closeMenu}>Laboratories</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/campus/library" onClick={closeMenu}>Library</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/campus/sports" onClick={closeMenu}>Sports</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/campus/transportation" onClick={closeMenu}>Transportation</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/student-life" onClick={closeMenu}>Student Life</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/student-life/achievements" onClick={closeMenu}>Achievements</Link></li>
                  </ul>
                </li>
                <li className={`nav-item dropdown ${openDropdown === 'community' ? 'show' : ''}`}>
                  <button
                    type="button"
                    className={`nav-link dropdown-toggle bg-transparent border-0 ${openDropdown === 'community' ? 'show' : ''}`}
                    aria-expanded={openDropdown === 'community'}
                    onClick={() => toggleDropdown('community')}
                  >
                    {t.navCommunity}
                  </button>
                  <ul className={`dropdown-menu border-0 shadow-lg rounded-3 p-2 ${openDropdown === 'community' ? 'show' : ''}`}>
                    <li><Link className="dropdown-item rounded-2" to="/news" onClick={closeMenu}>News &amp; Circulars</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/events" onClick={closeMenu}>Events</Link></li>
                    <li><Link className="dropdown-item rounded-2" to="/careers" onClick={closeMenu}>Careers</Link></li>
                  </ul>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/contact" onClick={closeMenu}>{t.navContact}</NavLink>
                </li>
                <li className={`nav-item dropdown ${openDropdown === 'erp' ? 'show' : ''}`}>
                  <button
                    type="button"
                    className={`nav-link dropdown-toggle fw-bold text-primary bg-transparent border-0 ${openDropdown === 'erp' ? 'show' : ''}`}
                    aria-expanded={openDropdown === 'erp'}
                    onClick={() => toggleDropdown('erp')}
                  >
                    <i className="bi bi-grid-1x2 me-1 small" aria-hidden="true" />{t.navErp}
                  </button>
                  <ul className={`dropdown-menu border-0 shadow-lg rounded-3 p-2 ${openDropdown === 'erp' ? 'show' : ''}`}>
                    <li>
                      <Link className="dropdown-item rounded-2 d-flex align-items-center gap-2 py-2" to="/login?portal=student" onClick={closeMenu}>
                        <i className="bi bi-mortarboard text-primary" aria-hidden="true" />
                        <span>{t.portalStudent}</span>
                      </Link>
                    </li>
                    <li>
                      <Link className="dropdown-item rounded-2 d-flex align-items-center gap-2 py-2" to="/login?portal=parent" onClick={closeMenu}>
                        <i className="bi bi-people text-success" aria-hidden="true" />
                        <span>{t.portalParent}</span>
                      </Link>
                    </li>
                    <li>
                      <Link className="dropdown-item rounded-2 d-flex align-items-center gap-2 py-2" to="/login?portal=staff" onClick={closeMenu}>
                        <i className="bi bi-person-badge text-warning" aria-hidden="true" />
                        <span>{t.portalStaff}</span>
                      </Link>
                    </li>
                  </ul>
                </li>
              </ul>

              <div className="d-flex d-sm-none align-items-center justify-content-between pt-2 mt-2 border-top">
                <span className="small text-secondary fw-semibold">Display Theme</span>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                  onClick={toggleTheme}
                >
                  <i className={`bi ${theme === 'light' ? 'bi-moon-stars' : 'bi-sun-fill'} me-1`} />
                  {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
                </button>
              </div>
            </div>
          </div>
        </nav>
      </header>

      <main className="flex-grow-1">
        <Outlet context={{ bundle }} />
      </main>

      {/* Institutional Footer */}
      <footer className="bg-navy text-white pt-5 pb-4 mt-auto position-relative public-content-pad" style={{ borderTop: '3px solid var(--brand-gold)' }}>
        <div className="container">
          <div className="row g-4 pb-4 border-bottom border-secondary border-opacity-25">
            <div className="col-lg-4">
              <div className="d-flex align-items-center gap-2 mb-3">
                <img src="/icons/academy-mark.svg" alt="School crest" width="36" height="36" />
                <div>
                  <div className="font-heading fw-bold fs-5 text-white lh-1">
                    {school?.name || 'Aurelia International Academy'}
                  </div>
                  <div className="text-gold" style={{ fontSize: '0.72rem' }}>
                    {school?.affiliationBoard || 'K-12 Holistic Learning'}
                  </div>
                </div>
              </div>
              <p className="text-white-50 small mb-3">
                {school?.tagline || 'Inspiring Academic Excellence, Character & Global Citizenship'}
              </p>
              <div className="d-flex flex-column gap-1 small text-white-50">
                <div><i className="bi bi-geo-alt me-2 text-gold" />{school?.address || 'Campus Address Configurable via Admin CMS'}</div>
                <div><i className="bi bi-telephone me-2 text-gold" />{school?.phone || '+91-000-000-0000'}</div>
                <div><i className="bi bi-envelope me-2 text-gold" />{school?.email || 'admissions@aurelia.example.edu'}</div>
              </div>
            </div>
            <div className="col-6 col-lg-2">
              <h6 className="text-gold text-uppercase small fw-bold mb-3">{t.footerInstitution}</h6>
              <ul className="list-unstyled small d-flex flex-column gap-2">
                <li><Link className="text-white-50 text-decoration-none" to="/about">About School</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/about/history">History</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/about/principal-message">Principal&apos;s Message</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/about/management">Management</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/careers">Careers</Link></li>
              </ul>
            </div>
            <div className="col-6 col-lg-2">
              <h6 className="text-gold text-uppercase small fw-bold mb-3">{t.footerAcademics}</h6>
              <ul className="list-unstyled small d-flex flex-column gap-2">
                <li><Link className="text-white-50 text-decoration-none" to="/academics/curriculum">Curriculum</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/academics/classes">Classes &amp; Subjects</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/academics/faculty">Faculty</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/calendar">Academic Calendar</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/campus">Campus &amp; Facilities</Link></li>
              </ul>
            </div>
            <div className="col-6 col-lg-2">
              <h6 className="text-gold text-uppercase small fw-bold mb-3">{t.footerAdmissions}</h6>
              <ul className="list-unstyled small d-flex flex-column gap-2">
                <li><Link className="text-white-50 text-decoration-none" to="/admissions">Process</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/admissions/requirements">Requirements</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/admissions/apply">Apply Online</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/admissions/fees">Fee Structure</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/admissions/scholarships">Scholarships</Link></li>
              </ul>
            </div>
            <div className="col-6 col-lg-2">
              <h6 className="text-gold text-uppercase small fw-bold mb-3">{t.footerLegal}</h6>
              <ul className="list-unstyled small d-flex flex-column gap-2">
                <li><Link className="text-white-50 text-decoration-none" to="/verify-certificate">Verify Certificate</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/privacy-policy">Privacy Policy</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/terms">Terms &amp; Conditions</Link></li>
                <li><Link className="text-white-50 text-decoration-none" to="/contact">Contact Us</Link></li>
              </ul>
            </div>
          </div>
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-center pt-3 small text-white-50 gap-2">
            <div>&copy; {new Date().getFullYear()} {school?.name || 'Aurelia International Academy'}. All rights reserved.</div>
            <div>Unified K-12 Website, ERP &amp; Mobile PWA</div>
          </div>
        </div>
      </footer>

      {/* Mobile Quick-Action Bottom Dock for Public Website */}
      <nav className="public-mobile-dock" aria-label="Mobile Website Quick Dock">
        <NavLink to="/" end className={({ isActive }) => `text-decoration-none text-center small px-2 ${isActive ? 'text-primary fw-bold' : 'text-secondary'}`}>
          <i className="bi bi-house-door d-block fs-5" />
          <span style={{ fontSize: '0.68rem' }}>{t.mobileHome}</span>
        </NavLink>
        <NavLink to="/academics" className={({ isActive }) => `text-decoration-none text-center small px-2 ${isActive ? 'text-primary fw-bold' : 'text-secondary'}`}>
          <i className="bi bi-journal-bookmark d-block fs-5" />
          <span style={{ fontSize: '0.68rem' }}>{t.mobileAcademics}</span>
        </NavLink>
        <NavLink to="/admissions/apply" className={({ isActive }) => `text-decoration-none text-center small px-2 ${isActive ? 'text-primary fw-bold' : 'text-secondary'}`}>
          <i className="bi bi-file-earmark-plus d-block fs-5" />
          <span style={{ fontSize: '0.68rem' }}>{t.mobileApply}</span>
        </NavLink>
        <NavLink to="/contact" className={({ isActive }) => `text-decoration-none text-center small px-2 ${isActive ? 'text-primary fw-bold' : 'text-secondary'}`}>
          <i className="bi bi-telephone d-block fs-5" />
          <span style={{ fontSize: '0.68rem' }}>{t.mobileContact}</span>
        </NavLink>
      </nav>

      {/* Bottom-Right AI Assistant Bot */}
      <CampusAiAssistant />
    </div>
  );
}
