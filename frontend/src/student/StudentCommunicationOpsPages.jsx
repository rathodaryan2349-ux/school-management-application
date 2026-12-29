import React, { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  BellRing,
  CalendarDays,
  CalendarOff,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileBadge2,
  KeyRound,
  LifeBuoy,
  Megaphone,
  MessageSquareText,
  Send,
  Settings,
} from 'lucide-react';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { EmptyState, LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function StudentAnnouncementsPage() {
  useDocumentTitle('Announcements | Student Portal');
  const [announcements, setAnnouncements] = useState([]);
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient.get('/announcements')
      .then((res) => setAnnouncements(res.data?.data || []))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load announcements')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;

  const filtered = announcements.filter((a) => {
    const audienceOk = ['ALL', 'STUDENT'].includes((a.audienceRole || 'ALL').toUpperCase());
    const priOk = priorityFilter === 'ALL' || a.priority === priorityFilter;
    const q = search.trim().toLowerCase();
    const qOk = !q || a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q);
    return audienceOk && priOk && qOk;
  });

  return (
    <div>
      <PageHeader title="School & Examination Announcements" subtitle="Official circulars, holiday alerts, examination notices, and campus updates." />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      <div className="card-enterprise p-3 mb-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div className="d-flex flex-wrap gap-1">
          {['ALL', 'HIGH', 'NORMAL', 'LOW'].map((p) => (
            <button key={p} type="button" className={`filter-pill ${priorityFilter === p ? 'active' : ''}`} onClick={() => setPriorityFilter(p)}>{p}</button>
          ))}
        </div>
        <input className="form-control form-control-sm" style={{ maxWidth: 260 }} placeholder="Search announcements..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No announcements available" description="New school notices will appear here automatically." />
      ) : (
        <div className="d-flex flex-column gap-3">
          {filtered.map((a) => (
            <div className="card-enterprise p-4" key={a.id}>
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                <h2 className="h5 fw-bold mb-0 d-flex align-items-center gap-2"><Megaphone size={18} className="text-primary" /> {a.title}</h2>
                <div className="d-flex align-items-center gap-2">
                  <span className="badge bg-gold-soft text-navy">{a.audienceRole}</span>
                  <StatusBadge status={a.priority} />
                </div>
              </div>
              <p className="small text-secondary mb-2">{a.content}</p>
              <div className="text-muted" style={{ fontSize: '0.73rem' }}>Published: {a.publishedAt ? new Date(a.publishedAt).toLocaleString() : ''}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function StudentMessagesPage() {
  useDocumentTitle('Messages | Student Portal');
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ recipientId: '', subject: '', body: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [mRes, rRes] = await Promise.all([
        apiClient.get('/messages'),
        apiClient.get('/student-portal/recipients'),
      ]);
      const recs = rRes.data?.data || [];
      setMessages(mRes.data?.data || []);
      setRecipients(recs);
      if (!form.recipientId && recs.length > 0) {
        setForm((f) => ({ ...f, recipientId: recs[0].id }));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load messages'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const sendMessage = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiClient.post('/messages', form);
      setSuccess('Message sent securely to staff recipient.');
      setForm((f) => ({ ...f, subject: '', body: '' }));
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not send message'));
    }
  };

  const markRead = async (m) => {
    try {
      await apiClient.patch(`/messages/${m.id}/read`);
      setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, read: true } : x)));
    } catch {
      // Ignore
    }
  };

  const nameOf = (id) => {
    if (id === user?.id) return 'You';
    return recipients.find((r) => r.id === id)?.fullName || 'School Staff';
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Teacher & Staff Messages" subtitle="Communicate directly with your subject teachers and authorized school offices." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card-enterprise p-4">
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><Send size={17} className="text-primary" /> Compose Message</h2>
            <form onSubmit={sendMessage} className="d-flex flex-column gap-3">
              <div>
                <label className="form-label small fw-semibold">Authorized Teacher / Staff *</label>
                <select className="form-select" required value={form.recipientId} onChange={(e) => setForm({ ...form, recipientId: e.target.value })}>
                  <option value="">Select Recipient...</option>
                  {recipients.map((r) => <option key={r.id} value={r.id}>{r.fullName} ({r.roleLabel})</option>)}
                </select>
              </div>
              <div>
                <label className="form-label small fw-semibold">Subject *</label>
                <input className="form-control" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Topic or question..." />
              </div>
              <div>
                <label className="form-label small fw-semibold">Message *</label>
                <textarea rows="4" className="form-control" required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Write clearly..." />
              </div>
              <button type="submit" className="btn btn-royal rounded-pill px-4 align-self-start">Send Message</button>
            </form>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card-enterprise p-4">
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><MessageSquareText size={18} className="text-primary" /> Message History ({messages.length})</h2>
            {messages.length === 0 ? (
              <div className="small text-secondary py-3">No messages yet.</div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {messages.map((m) => {
                  const isIncoming = m.recipientId === user?.id;
                  return (
                    <div key={m.id} className={`p-3 rounded-3 border ${isIncoming && !m.read ? 'border-primary bg-primary bg-opacity-10' : 'surface-soft'}`}>
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                        <strong className="text-navy small">{m.subject}</strong>
                        <div className="d-flex align-items-center gap-2">
                          <span className="badge surface-soft border text-navy">{isIncoming ? `From: ${nameOf(m.senderId)}` : `To: ${nameOf(m.recipientId)}`}</span>
                          {isIncoming && !m.read && (
                            <button type="button" className="btn btn-outline-primary btn-sm py-0 px-2" style={{ fontSize: '0.72rem' }} onClick={() => markRead(m)}>
                              <Check size={12} className="me-1" />Mark Read
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="small text-secondary mb-1">{m.body}</p>
                      <div className="text-muted" style={{ fontSize: '0.7rem' }}>{m.createdAt ? new Date(m.createdAt).toLocaleString() : ''}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudentEventsCalendarPage() {
  useDocumentTitle('Events & Calendar | Student Portal');
  const [events, setEvents] = useState([]);
  const [homework, setHomework] = useState([]);
  const [exams, setExams] = useState([]);
  const [monthDate, setMonthDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    Promise.all([
      apiClient.get('/events'),
      apiClient.get('/homework/my'),
      apiClient.get('/examinations/upcoming'),
    ])
      .then(([evRes, hwRes, exRes]) => {
        setEvents(evRes.data?.data || []);
        setHomework(hwRes.data?.data || []);
        setExams(exRes.data?.data || []);
      })
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load calendar')))
      .finally(() => setLoading(false));
  }, []);

  const calendarItems = useMemo(() => {
    const items = [];
    events.forEach((ev) => {
      const dateStr = ev.startDatetime ? new Date(ev.startDatetime).toISOString().slice(0, 10) : '';
      if (dateStr) items.push({ date: dateStr, title: ev.title, kind: ev.eventType === 'HOLIDAY' ? 'HOLIDAY' : 'EVENT' });
    });
    homework.forEach((h) => {
      if (h.dueDate) items.push({ date: h.dueDate, title: `Due: ${h.title}`, kind: 'ASSIGNMENT' });
    });
    exams.forEach((ex) => {
      if (ex.startDate) items.push({ date: ex.startDate, title: `Exam: ${ex.name}`, kind: 'EXAM' });
    });
    return items;
  }, [events, homework, exams]);

  const calendarCells = useMemo(() => {
    const y = monthDate.getFullYear();
    const m = monthDate.getMonth();
    const firstDay = new Date(y, m, 1).getDay();
    const count = new Date(y, m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= count; d++) {
      const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso, items: calendarItems.filter((it) => it.date === iso) });
    }
    return cells;
  }, [monthDate, calendarItems]);

  const registerEvent = async (ev) => {
    setError('');
    try {
      await apiClient.post(`/events/${ev.id}/register`);
      setSuccess(`Registered for "${ev.title}" successfully.`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  const kindColor = {
    EVENT: 'text-bg-primary',
    HOLIDAY: 'text-bg-success',
    EXAM: 'text-bg-danger',
    ASSIGNMENT: 'text-bg-warning',
  };

  return (
    <div>
      <PageHeader title="School Events & Academic Calendar" subtitle="Unified view of school events, holidays, exam schedules, and homework deadlines." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card-enterprise p-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 fw-bold mb-0">{monthDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
              <div className="btn-group btn-group-sm">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1))}><ChevronLeft size={15} /></button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => { const d = new Date(); setMonthDate(new Date(d.getFullYear(), d.getMonth(), 1)); }}>Today</button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1))}><ChevronRight size={15} /></button>
              </div>
            </div>
            <div className="student-cal-grid mb-2 text-center fw-bold small text-secondary">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((w) => <div key={w}>{w}</div>)}
            </div>
            <div className="student-cal-grid">
              {calendarCells.map((c, idx) => {
                if (!c) return <div key={`e-${idx}`} />;
                return (
                  <div key={c.iso} className="student-cal-cell">
                    <span className="fw-bold text-navy">{c.day}</span>
                    <div className="d-flex flex-column gap-1">
                      {c.items.slice(0, 2).map((it, i) => (
                        <span key={i} className={`badge text-truncate ${kindColor[it.kind] || 'text-bg-secondary'}`} style={{ fontSize: '0.6rem', maxWidth: '100%' }} title={it.title}>
                          {it.title}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="d-flex flex-wrap gap-3 mt-3 small text-secondary">
              <span><span className="badge text-bg-primary me-1">Event</span>School Event</span>
              <span><span className="badge text-bg-success me-1">Holiday</span>Holiday</span>
              <span><span className="badge text-bg-danger me-1">Exam</span>Examination</span>
              <span><span className="badge text-bg-warning me-1">Due</span>Assignment Deadline</span>
            </div>
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card-enterprise p-4 h-100">
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><CalendarDays size={18} className="text-primary" /> Upcoming Events</h2>
            {events.length === 0 ? (
              <div className="small text-secondary">No upcoming events listed.</div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {events.map((ev) => (
                  <div key={ev.id} className="p-3 rounded-3 border surface-soft small">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <strong className="text-navy">{ev.title}</strong>
                      <StatusBadge status={ev.eventType} />
                    </div>
                    <div className="text-secondary">{ev.description}</div>
                    <div className="text-muted mt-1" style={{ fontSize: '0.72rem' }}>
                      {ev.startDatetime ? new Date(ev.startDatetime).toLocaleString() : ''} &bull; {ev.venue || 'Campus'}
                    </div>
                    {ev.registrationRequired && (
                      <button type="button" className="btn btn-outline-primary btn-sm rounded-pill mt-2" onClick={() => registerEvent(ev)}>
                        Register to Attend
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudentCertificatesPage() {
  useDocumentTitle('Certificates | Student Portal');
  const [certs, setCerts] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ certificateType: 'BONAFIDE', purpose: '', notes: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [cRes, rRes] = await Promise.all([
        apiClient.get('/certificates'),
        apiClient.get('/student-portal/certificates/requests'),
      ]);
      setCerts(cRes.data?.data || []);
      setRequests(rRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load certificates'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const requestCert = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post('/student-portal/certificates/requests', form);
      setSuccess('Certificate request submitted to Principal / School Office.');
      setForm({ certificateType: 'BONAFIDE', purpose: '', notes: '' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not submit certificate request'));
    }
  };

  const downloadPdf = async (c) => {
    try {
      const res = await apiClient.get(`/certificates/${c.id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${c.certificateNumber}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, 'PDF download failed'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Official Certificates" subtitle="Download approved certificates and request new Bonafide, Study, Character, or Transfer certificates." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card-enterprise p-4">
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><FileBadge2 size={18} className="text-primary" /> Request Official Certificate</h2>
            <form onSubmit={requestCert} className="d-flex flex-column gap-3">
              <div>
                <label className="form-label small fw-semibold">Certificate Type *</label>
                <select className="form-select" value={form.certificateType} onChange={(e) => setForm({ ...form, certificateType: e.target.value })}>
                  <option value="BONAFIDE">Bonafide Student Certificate</option>
                  <option value="STUDY">Study / Enrollment Certificate</option>
                  <option value="CHARACTER">Character &amp; Conduct Certificate</option>
                  <option value="TRANSFER">Transfer Certificate</option>
                </select>
              </div>
              <div>
                <label className="form-label small fw-semibold">Purpose *</label>
                <input className="form-control" required value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} placeholder="e.g. Passport, Bank Account, Scholarship" />
              </div>
              <div>
                <label className="form-label small fw-semibold">Additional Notes</label>
                <textarea rows="2" className="form-control" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-royal rounded-pill px-4 align-self-start">Submit Request</button>
            </form>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card-enterprise overflow-hidden mb-4">
            <div className="p-3 border-bottom surface-soft fw-bold small text-navy">Approved &amp; Issued Certificates ({certs.length})</div>
            <div className="table-responsive">
              <table className="table table-enterprise mb-0">
                <thead><tr><th>Number</th><th>Type</th><th>Verification Code</th><th>Issue Date</th><th className="text-end">Download</th></tr></thead>
                <tbody>
                  {certs.length === 0 ? (
                    <tr><td colSpan="5" className="text-center text-secondary small py-3">No certificates issued yet.</td></tr>
                  ) : certs.map((c) => (
                    <tr key={c.id}>
                      <td className="fw-semibold text-navy">{c.certificateNumber}</td>
                      <td>{c.certificateType}</td>
                      <td><code>{c.verificationCode}</code></td>
                      <td className="small">{c.issueDate}</td>
                      <td className="text-end">
                        <button type="button" className="btn btn-outline-primary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1" onClick={() => downloadPdf(c)}>
                          <Download size={13} /> PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card-enterprise overflow-hidden">
            <div className="p-3 border-bottom surface-soft fw-bold small text-navy">My Certificate Requests ({requests.length})</div>
            <div className="table-responsive">
              <table className="table table-enterprise mb-0">
                <thead><tr><th>Type</th><th>Purpose</th><th>Status</th><th>Remarks</th></tr></thead>
                <tbody>
                  {requests.length === 0 ? (
                    <tr><td colSpan="4" className="text-center text-secondary small py-3">No pending requests.</td></tr>
                  ) : requests.map((r) => (
                    <tr key={r.id}>
                      <td className="fw-semibold small">{r.certificateType}</td>
                      <td className="small">{r.purpose}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td className="small text-secondary">{r.reviewRemarks || 'In queue'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudentLeavePage() {
  useDocumentTitle('Leave Application | Student Portal');
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ leaveType: 'MEDICAL', startDate: '', endDate: '', reason: '' });
  const [file, setFile] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/leaves');
      setLeaves(res.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load leave applications'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const submitLeave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!form.reason.trim()) {
      setError('Please enter a valid leave reason.');
      return;
    }
    if (form.startDate && form.endDate && form.endDate < form.startDate) {
      setError('Leave end date cannot be before start date.');
      return;
    }
    try {
      if (file) {
        const fd = new FormData();
        fd.append('leaveType', form.leaveType);
        fd.append('startDate', form.startDate);
        fd.append('endDate', form.endDate);
        fd.append('reason', form.reason.trim());
        fd.append('file', file);
        await apiClient.post('/leaves/with-attachment', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await apiClient.post('/leaves', { ...form, reason: form.reason.trim() });
      }
      setSuccess('Leave application submitted to authorized approval workflow.');
      setForm({ leaveType: 'MEDICAL', startDate: '', endDate: '', reason: '' });
      setFile(null);
      e.target.reset();
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not submit leave request'));
    }
  };

  const downloadAttachment = async (lv) => {
    try {
      const res = await apiClient.get(`/leaves/${lv.id}/attachment`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `leave-supporting-${lv.id}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, 'Download failed'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Leave Application" subtitle="Apply for planned or medical student leave with optional supporting proof and track approval status." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card-enterprise p-4">
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><CalendarOff size={18} className="text-primary" /> Apply for Leave</h2>
            <form onSubmit={submitLeave} className="d-flex flex-column gap-3">
              <div>
                <label className="form-label small fw-semibold">Leave Category *</label>
                <select className="form-select" value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })}>
                  <option value="MEDICAL">Medical / Sick Leave</option>
                  <option value="FAMILY">Family Event / Personal</option>
                  <option value="COMPETITION">Sports / Academic Representation</option>
                  <option value="OTHER">Other Authorized Reason</option>
                </select>
              </div>
              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold">From Date *</label>
                  <input type="date" className="form-control" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold">To Date *</label>
                  <input type="date" className="form-control" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="form-label small fw-semibold">Reason *</label>
                <textarea rows="3" className="form-control" required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Explain leave reason clearly..." />
              </div>
              <div>
                <label className="form-label small fw-semibold">Supporting Document (Optional PDF / Image, max 10MB)</label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  className="form-control form-control-sm"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) { setFile(null); return; }
                    if (!/\.(pdf|docx?|png|jpe?g)$/i.test(f.name)) {
                      setError('Allowed supporting formats: PDF, DOC, DOCX, PNG, JPG.');
                      e.target.value = '';
                      setFile(null);
                      return;
                    }
                    if (f.size > 10 * 1024 * 1024) {
                      setError('Supporting document cannot exceed 10MB.');
                      e.target.value = '';
                      setFile(null);
                      return;
                    }
                    setFile(f);
                  }}
                />
              </div>
              <button type="submit" className="btn btn-royal rounded-pill px-4 align-self-start">Submit Leave Request</button>
            </form>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card-enterprise overflow-hidden">
            <div className="p-3 border-bottom surface-soft fw-bold small text-navy">Leave Request History ({leaves.length})</div>
            <div className="table-responsive">
              <table className="table table-enterprise mb-0">
                <thead><tr><th>Type</th><th>Dates</th><th>Reason</th><th>Status</th><th>Remarks</th></tr></thead>
                <tbody>
                  {leaves.length === 0 ? (
                    <tr><td colSpan="5" className="text-center text-secondary small py-4">No leave applications submitted.</td></tr>
                  ) : leaves.map((lv) => (
                    <tr key={lv.id}>
                      <td className="fw-semibold small">{lv.leaveType}</td>
                      <td className="small text-nowrap">{lv.startDate} to {lv.endDate}</td>
                      <td className="small">
                        {lv.reason}
                        {lv.attachmentPath && (
                          <div>
                            <button type="button" className="btn btn-link btn-sm p-0 small text-decoration-none" onClick={() => downloadAttachment(lv)}>
                              <Download size={12} className="me-1" />Attachment
                            </button>
                          </div>
                        )}
                      </td>
                      <td><StatusBadge status={lv.status} /></td>
                      <td className="small text-secondary">{lv.reviewRemarks || 'Awaiting review'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StudentSupportPage() {
  useDocumentTitle('Help & Support | Student Portal');
  const [tickets, setTickets] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ category: 'ACADEMIC', priority: 'NORMAL', subject: '', description: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [tRes, cmsRes] = await Promise.all([
        apiClient.get('/student-portal/support/tickets'),
        apiClient.get('/public/cms/bundle'),
      ]);
      setTickets(tRes.data?.data || []);
      setFaqs(cmsRes.data?.data?.faqs || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load support center'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const submitTicket = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post('/student-portal/support/tickets', form);
      setSuccess('Support ticket raised successfully. School support desk will respond here.');
      setForm({ category: 'ACADEMIC', priority: 'NORMAL', subject: '', description: '' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not submit support ticket'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Help & Support Desk" subtitle="Submit academic, IT, fee, library, or transport helpdesk tickets and browse FAQs." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="row g-4 mb-4">
        <div className="col-lg-5">
          <div className="card-enterprise p-4 h-100">
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><LifeBuoy size={18} className="text-primary" /> Raise Support Ticket</h2>
            <form onSubmit={submitTicket} className="d-flex flex-column gap-3">
              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold">Department</label>
                  <select className="form-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    <option value="ACADEMIC">Academics / Classes</option>
                    <option value="IT_PORTAL">Portal &amp; Password</option>
                    <option value="FEES">Fees &amp; Receipts</option>
                    <option value="TRANSPORT">School Transport</option>
                    <option value="LIBRARY">Library</option>
                    <option value="GENERAL">General Enquiry</option>
                  </select>
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold">Priority</label>
                  <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                    <option value="NORMAL">Normal</option>
                    <option value="HIGH">High</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="form-label small fw-semibold">Subject *</label>
                <input className="form-control" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Brief issue summary..." />
              </div>
              <div>
                <label className="form-label small fw-semibold">Details *</label>
                <textarea rows="3" className="form-control" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-royal rounded-pill px-4 align-self-start">Submit Ticket</button>
            </form>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card-enterprise p-4 h-100">
            <h2 className="h5 fw-bold mb-3">My Support Tickets ({tickets.length})</h2>
            {tickets.length === 0 ? (
              <div className="small text-secondary py-3">No support tickets submitted yet.</div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {tickets.map((tk) => (
                  <div key={tk.id} className="p-3 rounded-3 border surface-soft small">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <strong className="text-navy">{tk.ticketNumber} — {tk.subject}</strong>
                      <StatusBadge status={tk.status} />
                    </div>
                    <div className="text-secondary">{tk.description}</div>
                    {tk.adminReply && (
                      <div className="mt-2 p-2 rounded-2 bg-success bg-opacity-10 border border-success border-opacity-25 text-navy">
                        <strong>School Desk Reply:</strong> {tk.adminReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {faqs.length > 0 && (
        <div className="card-enterprise p-4">
          <h2 className="h5 fw-bold mb-3">Frequently Asked Questions</h2>
          <div className="d-flex flex-column gap-2">
            {faqs.map((f) => (
              <div key={f.id} className="p-3 rounded-3 border surface-soft small">
                <div className="fw-bold text-navy mb-1">{f.question}</div>
                <div className="text-secondary">{f.answer}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function StudentSettingsPage() {
  useDocumentTitle('Settings | Student Portal');
  const { theme, setTheme } = useTheme();
  const outletCtx = useOutletContext() || {};
  const [prefs, setPrefs] = useState({
    theme: theme || 'light',
    emailNotifications: true,
    smsNotifications: true,
    examAlerts: true,
    assignmentAlerts: true,
    feeAlerts: true,
  });
  const [passForm, setPassForm] = useState({ currentPassword: '', newPassword: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    apiClient.get('/student-portal/preferences')
      .then((res) => {
        if (res.data?.data) setPrefs({ ...res.data.data, theme });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [theme]);

  const savePreferences = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await apiClient.put('/student-portal/preferences', prefs);
      const saved = res.data?.data;
      if (saved?.theme) setTheme(saved.theme);
      setSuccess('Portal preferences saved to your account.');
      outletCtx.refreshHeader?.();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not save preferences'));
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiClient.post('/auth/change-password', passForm);
      setSuccess('Password changed cleanly.');
      setPassForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setError(extractErrorMessage(err, 'Password update failed'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Portal Settings & Security" subtitle="Manage appearance theme, notification channels, and account password." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><Settings size={18} className="text-primary" /> Display &amp; Alert Preferences</h2>
            <form onSubmit={savePreferences} className="d-flex flex-column gap-3">
              <div>
                <label className="form-label small fw-semibold">Theme Mode</label>
                <div className="btn-group w-100">
                  <button
                    type="button"
                    className={`btn btn-sm ${prefs.theme === 'light' ? 'btn-royal' : 'btn-outline-secondary'}`}
                    onClick={() => { setPrefs({ ...prefs, theme: 'light' }); setTheme('light'); }}
                  >
                    Light Mode
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${prefs.theme === 'dark' ? 'btn-royal' : 'btn-outline-secondary'}`}
                    onClick={() => { setPrefs({ ...prefs, theme: 'dark' }); setTheme('dark'); }}
                  >
                    Dark Mode
                  </button>
                </div>
              </div>

              <div className="d-flex flex-column gap-2 pt-2 border-top small">
                <div className="fw-bold text-navy d-flex align-items-center gap-1"><BellRing size={15} className="text-primary" /> Alert Subscriptions</div>
                {[
                  ['emailNotifications', 'Email Notifications'],
                  ['smsNotifications', 'Mobile / SMS Notifications'],
                  ['assignmentAlerts', 'Homework & Assignment Deadlines'],
                  ['examAlerts', 'Examinations & Result Publications'],
                  ['feeAlerts', 'Fee Due Reminders'],
                ].map(([key, label]) => (
                  <div className="form-check form-switch" key={key}>
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id={`pref-${key}`}
                      checked={Boolean(prefs[key])}
                      onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })}
                    />
                    <label className="form-check-label" htmlFor={`pref-${key}`}>{label}</label>
                  </div>
                ))}
              </div>
              <button type="submit" className="btn btn-royal rounded-pill px-4 align-self-start">Save Preferences</button>
            </form>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><KeyRound size={18} className="text-primary" /> Account Security</h2>
            <p className="small text-secondary mb-3">Update your student login password regularly to protect your academic profile.</p>
            <form onSubmit={changePassword} className="d-flex flex-column gap-3">
              <div>
                <label className="form-label small fw-semibold">Current Password *</label>
                <input type="password" className="form-control" required value={passForm.currentPassword} onChange={(e) => setPassForm({ ...passForm, currentPassword: e.target.value })} />
              </div>
              <div>
                <label className="form-label small fw-semibold">New Password (min 8 characters) *</label>
                <input type="password" className="form-control" minLength={8} required value={passForm.newPassword} onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-outline-primary rounded-pill px-4 align-self-start">Update Password</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
