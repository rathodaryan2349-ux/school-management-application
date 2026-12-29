import React, { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { prefetchErpRoute } from '../utils/erpRoutes';

const NAV_ITEMS = [
  { to: '/erp', label: 'Dashboard', icon: 'bi-speedometer2', end: true, roles: ['ALL'] },
  { to: '/erp/students', label: 'Students', icon: 'bi-mortarboard', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'RECEPTIONIST', 'ACCOUNTANT'] },
  { to: '/erp/admissions', label: 'Admissions', icon: 'bi-person-plus', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'RECEPTIONIST'] },
  { to: '/erp/staff', label: 'Staff & HR', icon: 'bi-people', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'HR_MANAGER'] },
  { to: '/erp/academics', label: 'Academics & Timetable', icon: 'bi-journal-bookmark', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'STUDENT', 'PARENT'] },
  { to: '/erp/homework', label: 'Homework & Materials', icon: 'bi-pencil-square', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT', 'PARENT'] },
  { to: '/erp/attendance', label: 'Attendance', icon: 'bi-calendar-check', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'STUDENT', 'PARENT'] },
  { to: '/erp/examinations', label: 'Exams & Report Cards', icon: 'bi-award', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'STUDENT', 'PARENT'] },
  { to: '/erp/fees', label: 'Fees & Finance', icon: 'bi-cash-stack', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT', 'PARENT', 'STUDENT'] },
  { to: '/erp/payroll', label: 'Payroll', icon: 'bi-wallet2', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT', 'HR_MANAGER', 'TEACHER', 'STAFF'] },
  { to: '/erp/library', label: 'Library', icon: 'bi-book', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'LIBRARIAN', 'TEACHER', 'STUDENT'] },
  { to: '/erp/transport', label: 'Transport', icon: 'bi-bus-front', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'TRANSPORT_MANAGER', 'PARENT', 'STUDENT'] },
  { to: '/erp/inventory', label: 'Inventory & Assets', icon: 'bi-box-seam', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT'] },
  { to: '/erp/visitors', label: 'Security & Visitors', icon: 'bi-shield-check', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'RECEPTIONIST'] },
  { to: '/erp/certificates', label: 'Certificates', icon: 'bi-patch-check', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'PARENT', 'STUDENT'] },
  { to: '/erp/communication', label: 'Notices & Messages', icon: 'bi-megaphone', roles: ['ALL'] },
  { to: '/erp/cms', label: 'Website CMS', icon: 'bi-globe', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL'] },
  { to: '/erp/tour', label: 'Virtual Tour', icon: 'bi-globe2', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL'] },
  { to: '/erp/admin', label: 'System & RBAC', icon: 'bi-gear', roles: ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL'] },
];

export default function ErpLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isPureStudent = user?.roles?.includes('STUDENT') && user.roles.every((r) => r === 'STUDENT');
  const isPureTeacher = user?.roles?.includes('TEACHER') && !user.roles.some((r) => ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL'].includes(r));
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem('school_erp_sidebar_collapsed') === '1'; } catch { return false; }
  });
  const [unreadCount, setUnreadCount] = useState(0);

  const toggleDesktopSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem('school_erp_sidebar_collapsed', next ? '1' : '0'); } catch { /* ignore */ }
      return next;
    });
  };

  useEffect(() => {
    apiClient.get('/notifications')
      .then((res) => {
        const list = res.data?.data || [];
        setUnreadCount(list.filter((n) => !n.read).length);
      })
      .catch(() => {});

    // Gently pre-warm core ERP chunks during browser idle time for zero-lag tab switching
    const idleTimer = setTimeout(() => {
      prefetchErpRoute('/erp/attendance');
      prefetchErpRoute('/erp/fees');
    }, 350);
    return () => clearTimeout(idleTimer);
  }, []);

  const visibleNav = NAV_ITEMS.filter(
    (item) => item.roles.includes('ALL') || item.roles.some((r) => user?.roles?.includes(r))
  );

  const mobilePriority = ['/erp', '/erp/attendance', '/erp/homework', '/erp/fees', '/erp/communication'];
  const mobileBottomNav = [
    ...mobilePriority
      .map((path) => visibleNav.find((n) => n.to === path))
      .filter(Boolean),
    ...visibleNav.filter((n) => !mobilePriority.includes(n.to)),
  ].slice(0, 5);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (isPureStudent) {
    return <Navigate to="/student" replace />;
  }
  if (isPureTeacher) {
    return <Navigate to="/teacher" replace />;
  }

  return (
    <div className="erp-shell">
      {sidebarOpen && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-lg-none"
          style={{ zIndex: 1040 }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`erp-sidebar p-3 ${sidebarOpen ? 'open' : ''} ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="d-flex align-items-center justify-content-between mb-4 px-2">
          <Link to="/" className="text-decoration-none d-flex align-items-center gap-2 text-white">
            <img src="/icons/academy-mark.svg" alt="Crest" width="32" height="32" />
            <div className="lh-1 erp-brand-text">
              <div className="fw-bold font-heading small">Aurelia ERP</div>
              <div className="text-white-50" style={{ fontSize: '0.7rem' }}>Digital Campus</div>
            </div>
          </Link>
          <button
            className="btn btn-sm btn-link text-white d-lg-none"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <nav className="nav flex-column gap-1 flex-grow-1 overflow-auto" aria-label="ERP Sidebar Navigation">
          {visibleNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={item.label}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onMouseEnter={() => prefetchErpRoute(item.to)}
              onFocus={() => prefetchErpRoute(item.to)}
              onClick={() => setSidebarOpen(false)}
            >
              <i className={`bi ${item.icon}`} />
              <span className="sidebar-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="pt-3 mt-3 border-top border-light border-opacity-10">
          <Link to="/" title="Public Website" className="nav-link small text-gold">
            <i className="bi bi-box-arrow-up-right" />
            <span className="sidebar-label">Public Website</span>
          </Link>
        </div>
      </aside>

      <div className="erp-main">
        <header className="erp-topbar d-flex align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-2">
            <button
              className="btn btn-outline-secondary btn-sm d-lg-none"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <i className="bi bi-list fs-5" />
            </button>
            <button
              className="btn btn-outline-secondary btn-sm d-none d-lg-inline-flex align-items-center"
              onClick={toggleDesktopSidebar}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              <i className={`bi ${sidebarCollapsed ? 'bi-layout-sidebar' : 'bi-layout-sidebar-inset'}`} />
            </button>
            <div className="d-none d-sm-block">
              <span className="badge bg-gold-soft text-navy fw-semibold">
                {user?.roles?.join(' • ') || 'ERP'}
              </span>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 gap-md-3">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
            >
              <i className={`bi ${theme === 'light' ? 'bi-moon-stars' : 'bi-sun-fill'}`} />
            </button>
            <Link to="/erp/communication" className="btn btn-outline-secondary btn-sm position-relative" aria-label="Notifications">
              <i className="bi bi-bell" />
              {unreadCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                  {unreadCount}
                </span>
              )}
            </Link>

            <div className="dropdown">
              <button className="btn btn-outline-secondary btn-sm dropdown-toggle d-flex align-items-center gap-2" data-bs-toggle="dropdown">
                <i className="bi bi-person-circle text-primary" />
                <span className="fw-semibold small d-none d-md-inline">{user?.fullName || user?.username}</span>
              </button>
              <ul className="dropdown-menu dropdown-menu-end shadow-sm border-0">
                <li className="px-3 py-2 small text-secondary border-bottom">
                  <div className="fw-bold text-navy">{user?.fullName}</div>
                  <div>{user?.email}</div>
                </li>
                <li><Link className="dropdown-item small" to="/erp/profile">My Profile &amp; Password</Link></li>
                <li><button className="dropdown-item small text-danger" onClick={handleLogout}>Sign Out</button></li>
              </ul>
            </div>
          </div>
        </header>

        <main className="p-3 p-md-4 flex-grow-1 erp-content-pad">
          <Outlet />
        </main>

        {/* Mobile Bottom Navigation for Android / Phones */}
        <nav className="erp-bottom-nav" aria-label="Mobile Quick Navigation">
          {mobileBottomNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `text-decoration-none text-center small px-2 ${isActive ? 'text-primary fw-bold' : 'text-secondary'}`
              }
              onMouseEnter={() => prefetchErpRoute(item.to)}
              onFocus={() => prefetchErpRoute(item.to)}
            >
              <i className={`bi ${item.icon} d-block fs-5`} />
              <span style={{ fontSize: '0.68rem' }}>{item.label.split(' ')[0]}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}
