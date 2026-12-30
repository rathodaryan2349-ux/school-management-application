import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpenCheck,
  Building2,
  Bus,
  CalendarCheck2,
  CalendarDays,
  CalendarOff,
  CheckCheck,
  ChevronDown,
  ClipboardList,
  Clock3,
  CreditCard,
  FileBadge2,
  FileCheck2,
  FolderCog,
  FolderDown,
  GraduationCap,
  LayoutDashboard,
  Library,
  LifeBuoy,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareText,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PlaySquare,
  Settings,
  Sun,
  UserCircle2,
  X,
} from 'lucide-react';
import apiClient from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import StudentAuthImage from '../student/StudentAuthImage';

const PRIMARY_STUDENT_ITEMS = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/profile', label: 'My Profile', icon: UserCircle2 },
];

const STUDENT_SUBCATEGORIES = [
  {
    section: 'Academics',
    icon: GraduationCap,
    items: [
      { to: '/student/attendance', label: 'Attendance', icon: CalendarCheck2 },
      { to: '/student/timetable', label: 'My Timetable', icon: Clock3 },
      { to: '/student/subjects', label: 'Subjects & Syllabus', icon: BookOpenCheck },
      { to: '/student/homework', label: 'Homework & Assignments', icon: ClipboardList },
      { to: '/student/examinations', label: 'Examinations', icon: FileCheck2 },
      { to: '/student/results', label: 'Results & Report Cards', icon: Award },
      { to: '/student/materials', label: 'Study Materials', icon: FolderDown },
      { to: '/student/online-learning', label: 'Online Learning', icon: PlaySquare },
    ],
  },
  {
    section: 'Campus Services',
    icon: Building2,
    items: [
      { to: '/student/fees', label: 'Fees & Payments', icon: CreditCard },
      { to: '/student/library', label: 'Library', icon: Library },
      { to: '/student/transport', label: 'Transport', icon: Bus },
    ],
  },
  {
    section: 'Communication',
    icon: MessageSquareText,
    items: [
      { to: '/student/announcements', label: 'Announcements', icon: Megaphone },
      { to: '/student/messages', label: 'Messages', icon: MessageSquareText },
      { to: '/student/events', label: 'Events & Calendar', icon: CalendarDays },
    ],
  },
  {
    section: 'Requests & Account',
    icon: FolderCog,
    items: [
      { to: '/student/certificates', label: 'Certificates', icon: FileBadge2 },
      { to: '/student/leave', label: 'Leave Application', icon: CalendarOff },
      { to: '/student/support', label: 'Help & Support', icon: LifeBuoy },
      { to: '/student/settings', label: 'Settings', icon: Settings },
    ],
  },
];

const MOBILE_QUICK_ITEMS = [
  { to: '/student', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/student/attendance', label: 'Attendance', icon: CalendarCheck2 },
  { to: '/student/homework', label: 'Homework', icon: ClipboardList },
  { to: '/student/results', label: 'Results', icon: Award },
  { to: '/student/fees', label: 'Fees', icon: CreditCard },
];

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem('student_portal_collapsed') === '1'; } catch { return false; }
  });
  const [openGroups, setOpenGroups] = useState(() => {
    const match = STUDENT_SUBCATEGORIES.find((g) => g.items.some((item) => location.pathname === item.to));
    return match ? { [match.section]: true } : {};
  });
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [studentMeta, setStudentMeta] = useState(null);
  const notifWrapRef = useRef(null);

  useEffect(() => {
    const match = STUDENT_SUBCATEGORIES.find((g) => g.items.some((item) => location.pathname === item.to));
    if (match) setOpenGroups((prev) => ({ ...prev, [match.section]: true }));
  }, [location.pathname]);

  const toggleGroup = (section) => {
    if (sidebarCollapsed) {
      setSidebarCollapsed(false);
      try { localStorage.setItem('student_portal_collapsed', '0'); } catch { /* ignore */ }
      setOpenGroups((prev) => ({ ...prev, [section]: true }));
      return;
    }
    setOpenGroups((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const loadNotifications = useCallback(() => {
    apiClient.get('/notifications')
      .then((res) => setNotifications(res.data?.data || []))
      .catch(() => {});
  }, []);

  const loadStudentHeader = useCallback(() => {
    apiClient.get('/student-portal/dashboard')
      .then((res) => setStudentMeta(res.data?.data || null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadNotifications();
    loadStudentHeader();
  }, [loadNotifications, loadStudentHeader]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (notifWrapRef.current && !notifWrapRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const toggleCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem('student_portal_collapsed', next ? '1' : '0'); } catch { /* ignore */ }
      return next;
    });
  };

  const handleTopbarThemeToggle = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    toggleTheme();
    apiClient.put('/student-portal/preferences', { theme: nextTheme }).catch(() => {});
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markNotificationRead = async (n) => {
    try {
      if (!n.read) {
        await apiClient.patch(`/notifications/${n.id}/read`);
        setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      }
      setNotifOpen(false);
      if (n.linkUrl && n.linkUrl.startsWith('/student')) {
        navigate(n.linkUrl);
      }
    } catch {
      // Ignore transient mark-read error
    }
  };

  const markAllRead = async () => {
    try {
      await apiClient.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((x) => ({ ...x, read: true })));
    } catch {
      // Ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login?portal=student');
  };

  const displayName = studentMeta?.student?.fullName || user?.fullName || user?.username;
  const studentSub = studentMeta
    ? `${studentMeta.className} • Sec ${studentMeta.sectionName} • ${studentMeta.student?.admissionNumber}`
    : 'Student Portal';

  return (
    <div className="student-shell">
      {sidebarOpen && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50 d-lg-none"
          style={{ zIndex: 1040 }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`student-sidebar p-3 ${sidebarOpen ? 'open' : ''} ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="d-flex align-items-center justify-content-between mb-3 px-1">
          <Link to="/student" className="text-decoration-none d-flex align-items-center gap-2 text-white" onClick={() => setSidebarOpen(false)}>
            <img src="/icons/academy-mark.svg" alt="School Crest" width="34" height="34" />
            <div className="lh-1 student-brand-text">
              <div className="fw-bold font-heading small" style={{ color: '#ffffff' }}>Aurelia Campus</div>
              <div style={{ fontSize: '0.68rem', color: '#D6B978' }}>Student Portal</div>
            </div>
          </Link>
          <button
            type="button"
            className="btn btn-sm btn-link text-white d-lg-none p-1"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation drawer"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="nav flex-column flex-grow-1 overflow-auto pe-1" aria-label="Student Portal Navigation">
          <div className="mb-2">
            <div className="student-nav-section">Overview</div>
            <div className="d-flex flex-column gap-1">
              {PRIMARY_STUDENT_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    title={item.label}
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon size={17} className="flex-shrink-0" />
                    <span className="student-sidebar-label">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>

          <div className="student-nav-section">Modules</div>
          <div className="d-flex flex-column gap-1">
            {STUDENT_SUBCATEGORIES.map((group) => {
              const GroupIcon = group.icon;
              const isOpen = !sidebarCollapsed && Boolean(openGroups[group.section]);
              const hasActiveChild = group.items.some((i) => location.pathname === i.to);
              return (
                <div key={group.section}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    title={group.section}
                    className={`portal-subcat-btn ${isOpen ? 'is-open' : ''} ${hasActiveChild ? 'has-active' : ''}`}
                    onClick={() => toggleGroup(group.section)}
                  >
                    <span className="d-flex align-items-center gap-2 min-width-0">
                      <GroupIcon size={16} className="flex-shrink-0" style={{ color: '#D6B978' }} />
                      <span className="student-sidebar-label text-truncate">{group.section}</span>
                    </span>
                    <span className="d-flex align-items-center gap-1 portal-subcat-meta">
                      <span className="portal-subcat-count">{group.items.length}</span>
                      <ChevronDown size={14} className="portal-subcat-chevron" />
                    </span>
                  </button>

                  <div className={`portal-subcat-panel ${isOpen ? 'open' : ''}`}>
                    <div className="portal-subcat-inner">
                      <div className="portal-subcat-links">
                        {group.items.map((item) => {
                          const Icon = item.icon;
                          return (
                            <NavLink
                              key={item.to}
                              to={item.to}
                              tabIndex={isOpen ? 0 : -1}
                              title={item.label}
                              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                              onClick={() => setSidebarOpen(false)}
                            >
                              <Icon size={15} className="flex-shrink-0" />
                              <span className="student-sidebar-label">{item.label}</span>
                            </NavLink>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </nav>

        <div className="pt-2 mt-2 border-top border-light border-opacity-10 d-flex flex-column gap-1">
          <button
            type="button"
            onClick={handleLogout}
            title="Logout"
            className="nav-link border-0 bg-transparent text-start w-100"
            style={{ color: '#fca5a5' }}
          >
            <LogOut size={17} className="flex-shrink-0" />
            <span className="student-sidebar-label fw-semibold">Logout</span>
          </button>
        </div>
      </aside>

      <div className="erp-main">
        <header className="erp-topbar d-flex align-items-center justify-content-between gap-2 px-3 px-md-4">
          <div className="d-flex align-items-center gap-2 min-width-0">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-lg-none d-inline-flex align-items-center justify-content-center"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open Student Menu"
            >
              <Menu size={18} />
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-none d-lg-inline-flex align-items-center justify-content-center"
              onClick={toggleCollapse}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
            <div className="d-none d-sm-flex flex-column lh-sm text-truncate">
              <span className="fw-bold small text-navy text-truncate">{displayName}</span>
              <span className="text-secondary text-truncate" style={{ fontSize: '0.73rem' }}>{studentSub}</span>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center justify-content-center"
              style={{ width: 34, height: 34, padding: 0 }}
              onClick={handleTopbarThemeToggle}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>

            {/* Notification Center */}
            <div className="position-relative" ref={notifWrapRef}>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm position-relative d-inline-flex align-items-center justify-content-center"
                style={{ width: 34, height: 34, padding: 0 }}
                onClick={() => {
                  setNotifOpen((o) => !o);
                  if (!notifOpen) loadNotifications();
                }}
                aria-label="Notification Center"
              >
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '0.65rem' }}>
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="student-notif-popover p-3">
                  <div className="d-flex align-items-center justify-content-between pb-2 mb-2 border-bottom">
                    <div>
                      <div className="fw-bold small text-navy">Notifications</div>
                      <div className="text-secondary" style={{ fontSize: '0.72rem' }}>{unreadCount} unread alerts</div>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="btn btn-link btn-sm text-decoration-none p-0 d-inline-flex align-items-center gap-1"
                        style={{ fontSize: '0.75rem' }}
                        onClick={markAllRead}
                      >
                        <CheckCheck size={14} />Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="text-center text-secondary small py-4">You are all caught up.</div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {notifications.slice(0, 12).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => markNotificationRead(n)}
                          className={`text-start border rounded-3 p-2 w-100 ${n.read ? 'surface-soft opacity-75' : 'student-notif-item--unread'}`}
                        >
                          <div className="d-flex justify-content-between align-items-start gap-2">
                            <span className="fw-semibold small text-navy">{n.title}</span>
                            {!n.read && <span className="badge rounded-pill text-bg-primary" style={{ fontSize: '0.62rem' }}>New</span>}
                          </div>
                          <div className="text-secondary mt-1" style={{ fontSize: '0.76rem' }}>{n.message}</div>
                          <div className="text-muted mt-1" style={{ fontSize: '0.68rem' }}>
                            {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="dropdown">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm dropdown-toggle d-flex align-items-center gap-2 py-1 px-2 rounded-pill"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                <StudentAuthImage photoUrl={studentMeta?.student?.photoUrl} name={displayName} size={24} />
                <span className="fw-semibold small d-none d-md-inline">{displayName}</span>
              </button>
              <ul className="dropdown-menu dropdown-menu-end shadow-lg border-0 rounded-3 p-2">
                <li className="px-2 py-2 border-bottom mb-1">
                  <div className="fw-bold small text-navy">{displayName}</div>
                  <div className="text-secondary" style={{ fontSize: '0.74rem' }}>{user?.email}</div>
                </li>
                <li><Link className="dropdown-item rounded-2 small py-1" to="/student/profile">My Profile</Link></li>
                <li><Link className="dropdown-item rounded-2 small py-1" to="/student/settings">Settings</Link></li>
                <li><Link className="dropdown-item rounded-2 small py-1" to="/">Public School Website</Link></li>
                <li><hr className="dropdown-divider my-1" /></li>
                <li>
                  <button type="button" className="dropdown-item rounded-2 small py-1 text-danger fw-semibold" onClick={handleLogout}>
                    Logout
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </header>

        <main className="p-3 p-md-4 flex-grow-1 erp-content-pad student-page-enter">
          <Outlet context={{ refreshHeader: () => { loadNotifications(); loadStudentHeader(); }, studentMeta }} />
        </main>

        {/* Mobile Bottom Quick Bar */}
        <nav className="erp-bottom-nav" aria-label="Student Mobile Quick Navigation">
          {MOBILE_QUICK_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `text-decoration-none text-center small px-2 d-flex flex-column align-items-center ${isActive ? 'text-primary fw-bold' : 'text-secondary'}`
                }
              >
                <Icon size={18} />
                <span style={{ fontSize: '0.67rem' }}>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
