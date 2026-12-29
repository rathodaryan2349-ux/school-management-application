import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { extractErrorMessage } from '../api/client';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const DEV_ACCOUNTS = [
  { label: 'Super Admin', login: 'superadmin', pass: 'Admin@1234', portal: 'staff' },
  { label: 'Principal', login: 'principal', pass: 'Principal@1234', portal: 'staff' },
  { label: 'Teacher', login: 'teacher1', pass: 'Teacher@1234', portal: 'staff' },
  { label: 'Parent', login: 'parent1', pass: 'Parent@1234', portal: 'parent' },
  { label: 'Student', login: 'student1', pass: 'Student@1234', portal: 'student' },
  { label: 'Accountant', login: 'accountant', pass: 'Accountant@1234', portal: 'staff' },
  { label: 'Librarian', login: 'librarian', pass: 'Librarian@1234', portal: 'staff' },
  { label: 'Transport Mgr', login: 'transport', pass: 'Transport@1234', portal: 'staff' },
  { label: 'HR Manager', login: 'hr', pass: 'Hr@123456', portal: 'staff' },
  { label: 'Receptionist', login: 'reception', pass: 'Reception@1234', portal: 'staff' },
];

const STAFF_ROLES = [
  'SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER',
  'ACCOUNTANT', 'LIBRARIAN', 'TRANSPORT_MANAGER', 'HR_MANAGER', 'RECEPTIONIST', 'STAFF',
];

export default function LoginPage() {
  const { login, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const portalParam = (searchParams.get('portal') || '').toLowerCase();
  const portalLabelMap = {
    student: 'Student Portal',
    parent: 'Parent Portal',
    staff: 'Staff Portal',
  };
  const portalSubtitleMap = {
    student: 'Sign in with your Student ID or institutional email to open your Student Portal.',
    parent: 'Sign in with your Parent credentials to track attendance, fees, and progress.',
    staff: 'Sign in with your Faculty or Administrator credentials.',
  };
  const portalPlaceholderMap = {
    student: 'e.g. student1 or student@aurelia.example.edu',
    parent: 'e.g. parent1 or parent@aurelia.example.edu',
    staff: 'e.g. principal or teacher1',
  };
  const activePortalLabel = portalLabelMap[portalParam] || 'Portal Access';
  useDocumentTitle(`Sign In | ${portalLabelMap[portalParam] || 'School ERP Portal'}`);

  const visibleAccounts = portalLabelMap[portalParam]
    ? DEV_ACCOUNTS.filter((acc) => acc.portal === portalParam)
    : DEV_ACCOUNTS;

  const [loginInput, setLoginInput] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoginInput('');
    setPassword('');
    setError('');
  }, [portalParam]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login(loginInput, password);
      const roles = loggedUser?.roles || [];

      if (portalParam === 'student' && !roles.includes('STUDENT')) {
        await logout();
        setError('This login is strictly for Student accounts. Please sign in with your Student ID.');
        return;
      }
      if (portalParam === 'parent' && !roles.includes('PARENT')) {
        await logout();
        setError('This login is strictly for Parent / Guardian accounts.');
        return;
      }
      if (portalParam === 'staff' && !roles.some((r) => STAFF_ROLES.includes(r))) {
        await logout();
        setError('This login is strictly for School Faculty and Staff accounts.');
        return;
      }

      if (portalParam === 'student' || (roles.includes('STUDENT') && roles.every((r) => r === 'STUDENT'))) {
        navigate('/student');
      } else if (roles.includes('TEACHER') && !roles.some((r) => ['SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL'].includes(r))) {
        navigate('/teacher');
      } else {
        navigate('/erp');
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid credentials'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-stretch position-relative" style={{ backgroundColor: 'var(--surface-bg)' }}>
      <button
        type="button"
        className="btn btn-outline-secondary btn-sm rounded-pill position-absolute top-0 end-0 m-3 px-3"
        style={{ zIndex: 10 }}
        onClick={toggleTheme}
        aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
        title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
      >
        <i className={`bi ${theme === 'light' ? 'bi-moon-stars' : 'bi-sun-fill'} me-1`} />
        {theme === 'light' ? 'Dark' : 'Light'}
      </button>

      <div className="container-fluid p-0">
        <div className="row g-0 min-vh-100">
          {/* Centered Sign-In Form */}
          <div className="col-12 d-flex align-items-center justify-content-center p-4 p-md-5">
            <div style={{ maxWidth: 460, width: '100%' }}>
              <div className="text-center mb-4">
                <Link to="/" className="text-decoration-none d-inline-flex align-items-center gap-2">
                  <img src="/icons/academy-mark.svg" alt="School crest" width="44" height="44" />
                  <div className="text-start">
                    <div className="font-heading fw-bold fs-5 text-navy">Aurelia International Academy</div>
                    <div className="small text-secondary">Unified School ERP &amp; Learning Portal</div>
                  </div>
                </Link>
              </div>

              <div className="card-enterprise p-4 p-md-5">
                <span className="section-eyebrow">{activePortalLabel}</span>
                <h1 className="h3 fw-bold mt-1 mb-1">Sign in to {portalLabelMap[portalParam] || 'ERP Portal'}</h1>
                <p className="text-secondary small mb-4">
                  {portalSubtitleMap[portalParam] || 'Use your institutional username or email address.'}
                </p>

                {error && <div className="alert alert-danger small">{error}</div>}

                <form onSubmit={handleSubmit} className="d-flex flex-column gap-3">
                  <div>
                    <label className="form-label small fw-semibold">
                      {portalParam === 'student' ? 'Student ID or Email' : 'Username or Email'}
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      required
                      autoComplete="username"
                      value={loginInput}
                      onChange={(e) => setLoginInput(e.target.value)}
                      placeholder={portalPlaceholderMap[portalParam] || 'e.g. principal or email@school.edu'}
                    />
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">Password</label>
                    <div className="input-group">
                      <input
                        type={showPass ? 'text' : 'password'}
                        className="form-control"
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => setShowPass((v) => !v)}
                        aria-label="Toggle password visibility"
                      >
                        <i className={`bi ${showPass ? 'bi-eye-slash' : 'bi-eye'}`} />
                      </button>
                    </div>
                  </div>
                  <button className="btn btn-royal btn-lg rounded-pill mt-2" type="submit" disabled={submitting}>
                    {submitting ? 'Signing in...' : 'Sign In'}
                  </button>
                </form>

                {import.meta.env.DEV && visibleAccounts.length > 0 && (
                  <div className="mt-4 pt-3 border-top">
                    <div className="small fw-semibold text-secondary mb-2">
                      {portalParam === 'student'
                        ? 'Student Quick-Fill (Local Testing):'
                        : portalParam === 'parent'
                          ? 'Parent Quick-Fill (Local Testing):'
                          : 'Development Quick-Fill (Local Testing Only):'}
                    </div>
                    <div className="d-flex flex-wrap gap-1">
                      {visibleAccounts.map((acc) => (
                        <button
                          key={acc.login}
                          type="button"
                          className="filter-pill py-1 px-2"
                          style={{ fontSize: '0.72rem' }}
                          onClick={() => {
                            setLoginInput(acc.login);
                            setPassword(acc.pass);
                          }}
                        >
                          {acc.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="text-center mt-4">
                  <Link to="/" className="small text-decoration-none">
                    <i className="bi bi-arrow-left me-1" />Back to Public School Website
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
