import React, { useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';

export function CmsModule() {
  const { hasAnyRole } = useAuth();
  const canEditCms = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN');
  const [sections, setSections] = useState([]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [secForm, setSecForm] = useState({ sectionKey: 'HERO', title: '', subtitle: '', body: '', ctaLabel: '', ctaUrl: '', status: 'PUBLISHED', displayOrder: 1 });
  const [artForm, setArtForm] = useState({ category: 'NEWS', title: '', summary: '', content: '', status: 'PUBLISHED' });

  const load = async () => {
    setLoading(true);
    try {
      const [sRes, aRes] = await Promise.all([apiClient.get('/cms/sections'), apiClient.get('/cms/articles')]);
      const secList = sRes.data?.data || [];
      setSections(secList);
      setArticles(aRes.data?.data || []);
      const initial = secList.find((s) => s.sectionKey === secForm.sectionKey);
      if (initial) setSecForm({ ...initial });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load CMS'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const saveSection = async (e) => {
    e.preventDefault();
    try {
      await apiClient.put('/cms/sections', secForm);
      setSuccess(`CMS section ${secForm.sectionKey} saved`);
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update section'));
    }
  };

  const createArticle = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/cms/articles', artForm);
      setSuccess('Article published');
      setArtForm({ category: 'NEWS', title: '', summary: '', content: '', status: 'PUBLISHED' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to publish article'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Public Website CMS" subtitle="Manage homepage sections, institutional messaging, news, achievements, and circulars." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {canEditCms && (
        <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <h2 className="h5 fw-bold mb-3">Edit Website Section</h2>
            <form onSubmit={saveSection} className="d-flex flex-column gap-2">
              <select
                className="form-select form-select-sm"
                value={secForm.sectionKey}
                onChange={(e) => {
                  const found = sections.find((s) => s.sectionKey === e.target.value);
                  setSecForm(found ? { ...found } : { ...secForm, sectionKey: e.target.value });
                }}
              >
                {['ANNOUNCEMENT_BAR', 'HERO', 'ABOUT_INTRO', 'PRINCIPAL_MESSAGE', 'VISION_MISSION', 'SCHOOL_HISTORY', 'MANAGEMENT_BOARD'].map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
              <input className="form-control form-control-sm" placeholder="Heading *" required value={secForm.title} onChange={(e) => setSecForm({ ...secForm, title: e.target.value })} />
              <input className="form-control form-control-sm" placeholder="Subtitle" value={secForm.subtitle || ''} onChange={(e) => setSecForm({ ...secForm, subtitle: e.target.value })} />
              <textarea className="form-control form-control-sm" rows="3" placeholder="Body Copy" value={secForm.body || ''} onChange={(e) => setSecForm({ ...secForm, body: e.target.value })} />
              <button className="btn btn-royal btn-sm align-self-start" type="submit">Save &amp; Publish Section</button>
            </form>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <h2 className="h5 fw-bold mb-3">Publish News / Achievement</h2>
            <form onSubmit={createArticle} className="d-flex flex-column gap-2">
              <div className="row g-2">
                <div className="col-4">
                  <select className="form-select form-select-sm" value={artForm.category} onChange={(e) => setArtForm({ ...artForm, category: e.target.value })}>
                    <option value="NEWS">News</option>
                    <option value="ACHIEVEMENT">Achievement</option>
                    <option value="CIRCULAR">Circular</option>
                  </select>
                </div>
                <div className="col-4">
                  <select className="form-select form-select-sm" value={artForm.status} onChange={(e) => setArtForm({ ...artForm, status: e.target.value })}>
                    <option value="PUBLISHED">Publish</option>
                    <option value="DRAFT">Draft</option>
                  </select>
                </div>
              </div>
              <input className="form-control form-control-sm" placeholder="Article Title *" required value={artForm.title} onChange={(e) => setArtForm({ ...artForm, title: e.target.value })} />
              <input className="form-control form-control-sm" placeholder="Summary" value={artForm.summary} onChange={(e) => setArtForm({ ...artForm, summary: e.target.value })} />
              <textarea className="form-control form-control-sm" rows="3" placeholder="Content *" required value={artForm.content} onChange={(e) => setArtForm({ ...artForm, content: e.target.value })} />
              <button className="btn btn-royal btn-sm align-self-start" type="submit">Save Article</button>
            </form>
          </div>
        </div>
      </div>
      )}

      <div className="card-enterprise p-4">
        <h2 className="h5 fw-bold mb-3">Articles ({articles.length})</h2>
        {articles.map((a) => (
          <div key={a.id} className="py-2 border-top d-flex justify-content-between align-items-center">
            <div><span className="badge surface-soft border text-navy me-2">{a.category}</span><strong className="small">{a.title}</strong></div>
            <StatusBadge status={a.status} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SystemAdminModule() {
  const { hasAnyRole } = useAuth();
  const canCreateUsers = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN');
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [uForm, setUForm] = useState({ username: '', email: '', firstName: '', lastName: '', password: '', roleCode: 'STAFF' });

  const load = async () => {
    setLoading(true);
    try {
      const [uRes, rRes, lRes] = await Promise.all([
        apiClient.get('/users', { params: { size: 50 } }),
        apiClient.get('/roles'),
        apiClient.get('/audit-logs', { params: { size: 20 } }),
      ]);
      setUsers(uRes.data?.data?.content || []);
      setRoles(rRes.data?.data || []);
      setLogs(lRes.data?.data?.content || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admin console'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const createUser = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/users', {
        username: uForm.username,
        email: uForm.email,
        firstName: uForm.firstName,
        lastName: uForm.lastName,
        password: uForm.password,
        roleCodes: [uForm.roleCode],
      });
      setSuccess('User account created');
      setUForm({ username: '', email: '', firstName: '', lastName: '', password: '', roleCode: 'STAFF' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to create user'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="System Administration, RBAC & Audit Logs" subtitle="Manage institutional users, 12 RBAC roles, and immutable security audit history." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {canCreateUsers && (
      <div className="card-enterprise p-4 mb-4">
        <h2 className="h5 fw-bold mb-3">Create User Account</h2>
        <form onSubmit={createUser} className="row g-2">
          <div className="col-md-2"><input className="form-control form-control-sm" placeholder="Username *" required value={uForm.username} onChange={(e) => setUForm({ ...uForm, username: e.target.value })} /></div>
          <div className="col-md-2"><input type="email" className="form-control form-control-sm" placeholder="Email *" required value={uForm.email} onChange={(e) => setUForm({ ...uForm, email: e.target.value })} /></div>
          <div className="col-md-2"><input className="form-control form-control-sm" placeholder="First Name *" required value={uForm.firstName} onChange={(e) => setUForm({ ...uForm, firstName: e.target.value })} /></div>
          <div className="col-md-2"><input className="form-control form-control-sm" placeholder="Last Name" value={uForm.lastName} onChange={(e) => setUForm({ ...uForm, lastName: e.target.value })} /></div>
          <div className="col-md-2"><input type="password" className="form-control form-control-sm" placeholder="Password *" required value={uForm.password} onChange={(e) => setUForm({ ...uForm, password: e.target.value })} /></div>
          <div className="col-md-1">
            <select className="form-select form-select-sm" value={uForm.roleCode} onChange={(e) => setUForm({ ...uForm, roleCode: e.target.value })}>
              {roles.map((r) => <option key={r.id} value={r.code}>{r.name}</option>)}
            </select>
          </div>
          <div className="col-md-1 d-grid"><button className="btn btn-royal btn-sm" type="submit">Add</button></div>
        </form>
      </div>
      )}

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-enterprise overflow-hidden">
            <div className="p-3 border-bottom surface-soft fw-bold small text-navy">Users ({users.length})</div>
            <div className="table-responsive">
              <table className="table table-enterprise mb-0">
                <thead><tr><th>User</th><th>Roles</th><th>Status</th></tr></thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td><strong className="small">{u.fullName}</strong><div className="text-secondary" style={{ fontSize: '0.75rem' }}>{u.username} &bull; {u.email}</div></td>
                      <td className="small">{u.roles.join(', ')}</td>
                      <td><StatusBadge status={u.active ? 'ACTIVE' : 'ARCHIVED'} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card-enterprise p-4">
            <h2 className="h5 fw-bold mb-3">Recent Security Audit Logs</h2>
            {logs.map((l) => (
              <div key={l.id} className="small py-2 border-top">
                <span className="badge surface-soft border text-navy me-2">{l.action}</span>
                <strong>{l.username || 'system'}</strong> — {l.details}
                <div className="text-secondary" style={{ fontSize: '0.72rem' }}>{new Date(l.createdAt).toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfileModule() {
  const { user } = useAuth();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const updatePass = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiClient.post('/auth/change-password', form);
      setSuccess('Password updated successfully');
      setForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setError(extractErrorMessage(err, 'Password update failed'));
    }
  };

  return (
    <div>
      <PageHeader title="My Account & Security" subtitle="Manage your profile and password." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />
      <div className="row g-4">
        <div className="col-md-6">
          <div className="card-enterprise p-4">
            <h2 className="h5 fw-bold mb-3">Account Details</h2>
            <div className="small mb-1"><strong>Name:</strong> {user?.fullName}</div>
            <div className="small mb-1"><strong>Username:</strong> {user?.username}</div>
            <div className="small mb-1"><strong>Email:</strong> {user?.email}</div>
            <div className="small"><strong>Roles:</strong> {user?.roles?.join(', ')}</div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card-enterprise p-4">
            <h2 className="h5 fw-bold mb-3">Change Password</h2>
            <form onSubmit={updatePass} className="d-flex flex-column gap-2">
              <input type="password" className="form-control form-control-sm" placeholder="Current Password" required value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
              <input type="password" className="form-control form-control-sm" placeholder="New Password (min 8 chars)" minLength={8} required value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
              <button className="btn btn-royal btn-sm align-self-start" type="submit">Update Password</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
