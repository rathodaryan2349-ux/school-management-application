import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  BellRing,
  CalendarDays,
  CalendarOff,
  Check,
  Download,
  KeyRound,
  LifeBuoy,
  Lock,
  Megaphone,
  MessageSquareText,
  Send,
  Settings,
  Wallet,
} from 'lucide-react';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { EmptyState, LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function TeacherCommunicationPage() {
  useDocumentTitle('Communication | Teacher Portal');
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [recipients, setRecipients] = useState([]);
  const [form, setForm] = useState({ recipientId: '', subject: '', body: '' });
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [mRes, rRes] = await Promise.all([
        apiClient.get('/messages'),
        apiClient.get('/teacher-portal/recipients'),
      ]);
      setMessages(mRes.data?.data || []);
      const recs = rRes.data?.data || [];
      setRecipients(recs);
      if (!form.recipientId && recs.length > 0) {
        setForm((prev) => ({ ...prev, recipientId: recs[0].userId }));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load faculty messages'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    setSuccess('');
    try {
      await apiClient.post('/messages', form);
      setSuccess('Message sent securely.');
      setForm((prev) => ({ ...prev, subject: '', body: '' }));
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not send message'));
    } finally {
      setSending(false);
    }
  };

  const markRead = async (m) => {
    if (m.read || m.recipientId !== user?.id) return;
    try {
      await apiClient.patch(`/messages/${m.id}/read`);
      setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, read: true } : x)));
    } catch { /* ignore */ }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader
        title="Parent & Staff Communication"
        subtitle="Communicate directly with guardians of assigned students and school staff."
      />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="row g-4">
        <div className="col-lg-5">
          <form className="card-enterprise p-4" onSubmit={handleSend}>
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><Send size={17} className="text-primary" /> Compose Message</h2>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Recipient (Parents & Staff) *</label>
              <select className="form-select" required value={form.recipientId} onChange={(e) => setForm({ ...form, recipientId: e.target.value })}>
                {recipients.map((r) => (
                  <option key={r.userId} value={r.userId}>
                    {r.fullName} — {r.detail}
                  </option>
                ))}
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Subject *</label>
              <input className="form-control" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Message *</label>
              <textarea className="form-control" rows={4} required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-royal rounded-pill w-100" disabled={sending}>
              {sending ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>

        <div className="col-lg-7">
          <div className="card-enterprise p-4">
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><MessageSquareText size={17} className="text-primary" /> Message Thread History</h2>
            {messages.length === 0 ? (
              <EmptyState title="No messages yet" description="Compose a note to parents or colleagues." />
            ) : (
              <div className="d-flex flex-column gap-2">
                {messages.map((m) => {
                  const isInbox = m.recipientId === user?.id;
                  const counterpartyId = isInbox ? m.senderId : m.recipientId;
                  const counterparty = recipients.find((r) => r.userId === counterpartyId);
                  return (
                    <div key={m.id} className={`p-3 rounded-3 border ${isInbox && !m.read ? 'student-notif-item--unread' : 'surface-soft'}`}>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <div>
                          <strong className="small text-navy">{m.subject}</strong>
                          <div className="text-secondary" style={{ fontSize: '0.73rem' }}>
                            {isInbox ? 'From: ' : 'To: '}{counterparty ? `${counterparty.fullName} (${counterparty.detail})` : 'School Member'}
                          </div>
                        </div>
                        <div className="d-flex gap-2 align-items-center">
                          <span className="badge bg-secondary bg-opacity-10 text-secondary">{isInbox ? 'Received' : 'Sent'}</span>
                          {isInbox && !m.read && (
                            <button type="button" className="btn btn-sm btn-link p-0 small" onClick={() => markRead(m)}>Mark read</button>
                          )}
                        </div>
                      </div>
                      <p className="small text-secondary mb-1">{m.body}</p>
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>{m.createdAt ? new Date(m.createdAt).toLocaleString() : ''}</div>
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

export function TeacherAnnouncementsPage() {
  useDocumentTitle('Announcements | Teacher Portal');
  const [announcements, setAnnouncements] = useState([]);
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState({ title: '', content: '', audienceRole: 'STUDENT', priority: 'NORMAL', targetClassId: '' });
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [aRes, cRes] = await Promise.all([
        apiClient.get('/announcements'),
        apiClient.get('/academics/my-classes'),
      ]);
      setAnnouncements(aRes.data?.data || []);
      setClasses(cRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load announcements'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handlePublish = async (e) => {
    e.preventDefault();
    setPublishing(true);
    setError('');
    setSuccess('');
    try {
      await apiClient.post('/announcements', {
        ...form,
        targetClassId: form.targetClassId || null,
      });
      setSuccess('Class announcement published and notifications dispatched!');
      setForm({ title: '', content: '', audienceRole: 'STUDENT', priority: 'NORMAL', targetClassId: '' });
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not publish announcement'));
    } finally {
      setPublishing(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader
        title="School & Class Announcements"
        subtitle="Publish authorized class circulars and review official school notices."
      />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <form className="card-enterprise p-4 mb-4" onSubmit={handlePublish}>
        <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><Megaphone size={17} className="text-primary" /> Publish Class Notice</h2>
        <div className="row g-3">
          <div className="col-md-5">
            <label className="form-label small fw-semibold">Notice Title *</label>
            <input className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Target Class</label>
            <select className="form-select" value={form.targetClassId} onChange={(e) => setForm({ ...form, targetClassId: e.target.value })}>
              <option value="">All My Classes</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small fw-semibold">Audience</label>
            <select className="form-select" value={form.audienceRole} onChange={(e) => setForm({ ...form, audienceRole: e.target.value })}>
              <option value="STUDENT">Students</option>
              <option value="PARENT">Parents</option>
              <option value="ALL">Everyone</option>
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small fw-semibold">Priority</label>
            <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="NORMAL">Normal</option>
              <option value="HIGH">High</option>
            </select>
          </div>
          <div className="col-12">
            <label className="form-label small fw-semibold">Content *</label>
            <textarea className="form-control" rows={2} required value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          </div>
        </div>
        <div className="mt-3 d-flex justify-content-end">
          <button type="submit" className="btn btn-royal rounded-pill px-4" disabled={publishing}>
            {publishing ? 'Publishing...' : 'Publish Announcement'}
          </button>
        </div>
      </form>

      <div className="d-flex flex-column gap-3">
        {announcements.map((a) => (
          <div key={a.id} className="card-enterprise p-4">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h3 className="h6 fw-bold text-navy mb-0">{a.title}</h3>
              <div className="d-flex gap-2">
                <span className="badge bg-gold-soft text-navy">{a.audienceRole}</span>
                <StatusBadge status={a.priority} />
              </div>
            </div>
            <p className="small text-secondary mb-2">{a.content}</p>
            <div className="text-muted" style={{ fontSize: '0.73rem' }}>Published: {a.publishedAt ? new Date(a.publishedAt).toLocaleString() : ''}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TeacherEventsCalendarPage() {
  useDocumentTitle('Events & Calendar | Teacher Portal');
  const [events, setEvents] = useState([]);
  const [exams, setExams] = useState([]);
  const [homeworks, setHomeworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiClient.get('/events'),
      apiClient.get('/teacher-portal/examinations'),
      apiClient.get('/teacher-portal/homework'),
    ])
      .then(([evRes, exRes, hwRes]) => {
        setEvents(evRes.data?.data || []);
        setExams(exRes.data?.data || []);
        setHomeworks(hwRes.data?.data || []);
      })
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load academic calendar')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="School Events & Academic Calendar" subtitle="Unified view of campus events, holidays, exam windows, and assignment deadlines." />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <h2 className="h5 fw-bold text-navy mb-3 d-flex align-items-center gap-2"><CalendarDays size={18} className="text-primary" /> Upcoming Events & Holidays</h2>
            {events.length === 0 ? (
              <div className="small text-secondary">No upcoming school events.</div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {events.map((ev) => (
                  <div key={ev.id} className="p-3 rounded-3 surface-soft border">
                    <div className="d-flex justify-content-between mb-1">
                      <strong className="small text-navy">{ev.title}</strong>
                      <StatusBadge status={ev.eventType} />
                    </div>
                    <div className="small text-secondary">{ev.venue || 'School Campus'} • {ev.startDatetime ? new Date(ev.startDatetime).toLocaleString() : ''}</div>
                    {ev.description && <div className="small text-muted mt-1">{ev.description}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <h2 className="h5 fw-bold text-navy mb-3">Exam Dates & Assignment Deadlines</h2>
            <div className="d-flex flex-column gap-2">
              {exams.map((ex) => (
                <div key={ex.id} className="p-3 rounded-3 border bg-gold-soft d-flex justify-content-between align-items-center">
                  <div>
                    <div className="fw-bold small text-navy">{ex.name}</div>
                    <div className="text-secondary small">{ex.startDate} → {ex.endDate}</div>
                  </div>
                  <StatusBadge status={ex.examType} />
                </div>
              ))}
              {homeworks.filter((h) => h.status === 'PUBLISHED').map((hw) => (
                <div key={hw.id} className="p-2 px-3 rounded-3 surface-soft border d-flex justify-content-between align-items-center">
                  <div className="small">
                    <strong>{hw.title}</strong>
                    <div className="text-secondary">{hw.className} • {hw.subjectName}</div>
                  </div>
                  <span className="badge bg-primary bg-opacity-10 text-primary">Due {hw.dueDate}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TeacherLeaveApplicationPage() {
  useDocumentTitle('Leave Application | Teacher Portal');
  const [leaves, setLeaves] = useState([]);
  const [form, setForm] = useState({ leaveType: 'CASUAL', startDate: '', endDate: '', reason: '' });
  const [file, setFile] = useState(null);
  const leaveFileRef = React.useRef(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/leaves');
      setLeaves(res.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load leave history'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleLeaveFilePick = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) { setFile(null); return; }
    if (!/\.(pdf|png|jpe?g)$/i.test(picked.name)) {
      setError('Supporting document must be PDF, PNG, JPG, or JPEG.');
      e.target.value = '';
      setFile(null);
      return;
    }
    if (picked.size > 10 * 1024 * 1024) {
      setError('Supporting document must not exceed 10MB.');
      e.target.value = '';
      setFile(null);
      return;
    }
    setFile(picked);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (form.endDate < form.startDate) {
      setError('Leave end date cannot be before start date.');
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('leaveType', form.leaveType);
      fd.append('startDate', form.startDate);
      fd.append('endDate', form.endDate);
      fd.append('reason', form.reason);
      if (file) fd.append('file', file);
      await apiClient.post('/leaves/with-attachment', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setSuccess('Leave application submitted to Principal & HR approval workflow.');
      setForm({ leaveType: 'CASUAL', startDate: '', endDate: '', reason: '' });
      setFile(null);
      if (leaveFileRef.current) leaveFileRef.current.value = '';
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Leave application failed'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Faculty Leave Application" subtitle="Submit leave requests with optional supporting documents to Principal / HR Manager." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="row g-4">
        <div className="col-lg-5">
          <form className="card-enterprise p-4" onSubmit={handleSubmit}>
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><CalendarOff size={17} className="text-primary" /> Request Leave</h2>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Leave Type</label>
              <select className="form-select" value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })}>
                <option value="CASUAL">Casual Leave</option>
                <option value="MEDICAL">Medical Leave</option>
                <option value="EARNED">Earned Leave</option>
                <option value="DUTY">Academic Duty Leave</option>
              </select>
            </div>
            <div className="row g-2 mb-3">
              <div className="col-6">
                <label className="form-label small fw-semibold">Start Date *</label>
                <input type="date" required className="form-control" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div className="col-6">
                <label className="form-label small fw-semibold">End Date *</label>
                <input type="date" required className="form-control" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
              </div>
            </div>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Reason *</label>
              <textarea className="form-control" rows={3} required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            </div>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Supporting Document (Optional PDF/Image)</label>
              <input ref={leaveFileRef} type="file" className="form-control" accept=".pdf,.png,.jpg,.jpeg" onChange={handleLeaveFilePick} />
            </div>
            <button type="submit" className="btn btn-royal rounded-pill w-100" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Leave Application'}
            </button>
          </form>
        </div>

        <div className="col-lg-7">
          <div className="card-enterprise p-4">
            <h2 className="h5 fw-bold mb-3">Leave History & Approvals</h2>
            {leaves.length === 0 ? (
              <EmptyState title="No leave requests" description="Your submitted leave records will appear here." />
            ) : (
              <div className="d-flex flex-column gap-3">
                {leaves.map((l) => (
                  <div key={l.id} className="p-3 rounded-3 surface-soft border">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <strong className="small text-navy">{l.leaveType} ({l.startDate} → {l.endDate})</strong>
                      <StatusBadge status={l.status} />
                    </div>
                    <p className="small text-secondary mb-1">{l.reason}</p>
                    {l.reviewRemarks && (
                      <div className="small text-primary"><strong>Remarks:</strong> {l.reviewRemarks}</div>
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

export function TeacherSalaryPayslipsPage() {
  useDocumentTitle('My Salary & Payslips | Teacher Portal');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient.get('/payroll/my-payslips/summary')
      .then((res) => setSummary(res.data?.data || null))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load personal salary details')))
      .finally(() => setLoading(false));
  }, []);

  const downloadPdf = async (itemId, payslipNumber) => {
    setError('');
    try {
      const res = await apiClient.get(`/payroll/my-payslips/${itemId}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${payslipNumber || 'payslip'}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to download payslip PDF'));
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  const st = summary?.structure;
  const currency = (v) => `₹${Number(v || 0).toLocaleString()}`;

  return (
    <div>
      <PageHeader
        title="My Salary & Payslips"
        subtitle="Verified compensation breakdown and downloadable monthly PDF payslips (read-only)."
        actions={
          <span className="badge bg-gold-soft text-navy px-3 py-2 d-inline-flex align-items-center gap-1">
            <Lock size={13} /> HR Verified Read-Only
          </span>
        }
      />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      {!summary ? (
        <EmptyState title="Salary profile unavailable" description="Payroll setup is managed by School HR & Accounts." />
      ) : (
        <>
          <div className="row g-3 mb-4">
            <div className="col-md-4"><div className="card-enterprise p-4"><div className="small text-secondary">Latest Net Pay</div><div className="h3 fw-bold text-success mb-0">{currency(summary.latestNetSalary)}</div><div className="small text-secondary mt-1">{summary.employeeCode} • {summary.designation}</div></div></div>
            <div className="col-md-4"><div className="card-enterprise p-4"><div className="small text-secondary">Total Credited (History)</div><div className="h3 fw-bold text-navy mb-0">{currency(summary.totalCreditedNet)}</div><div className="small text-secondary mt-1">{(summary.payslips || []).length} payslip(s) issued</div></div></div>
            <div className="col-md-4"><div className="card-enterprise p-4"><div className="small text-secondary">Bank Account</div><div className="h4 fw-bold text-primary mb-0">{st?.bankAccountMasked || 'On File'}</div><div className="small text-secondary mt-1">Effective: {st?.effectiveFrom || '—'}</div></div></div>
          </div>

          {st && (
            <div className="row g-4 mb-4">
              <div className="col-md-6">
                <div className="card-enterprise p-4 h-100">
                  <h2 className="h6 fw-bold text-navy mb-3 d-flex align-items-center gap-2"><Wallet size={16} className="text-success" /> Approved Earnings Structure</h2>
                  <div className="d-flex justify-content-between py-2 border-bottom small"><span>Basic Salary</span><strong>{currency(st.basicSalary)}</strong></div>
                  <div className="d-flex justify-content-between py-2 border-bottom small"><span>HRA Allowance</span><strong>{currency(st.hraAllowance)}</strong></div>
                  <div className="d-flex justify-content-between py-2 border-bottom small"><span>Transport Allowance</span><strong>{currency(st.transportAllowance)}</strong></div>
                  <div className="d-flex justify-content-between py-2 small"><span>Other Academic Allowances</span><strong>{currency(st.otherAllowances)}</strong></div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="card-enterprise p-4 h-100">
                  <h2 className="h6 fw-bold text-navy mb-3">Standard Monthly Deductions</h2>
                  <div className="d-flex justify-content-between py-2 border-bottom small"><span>Provident Fund (PF)</span><strong className="text-danger">-{currency(st.pfDeduction)}</strong></div>
                  <div className="d-flex justify-content-between py-2 border-bottom small"><span>TDS / Income Tax</span><strong className="text-danger">-{currency(st.taxDeduction)}</strong></div>
                  <div className="d-flex justify-content-between py-2 small"><span>Other Statutory Deductions</span><strong className="text-danger">-{currency(st.otherDeductions)}</strong></div>
                </div>
              </div>
            </div>
          )}

          <div className="card-enterprise p-0 overflow-hidden">
            <div className="p-3 border-bottom fw-bold small text-navy">Monthly Payslip Archive</div>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Payslip No</th>
                    <th>Period</th>
                    <th>Working / Present</th>
                    <th>Gross</th>
                    <th>Deductions</th>
                    <th>Net Salary</th>
                    <th>Status</th>
                    <th className="text-end">PDF</th>
                  </tr>
                </thead>
                <tbody>
                  {(summary.payslips || []).map((p) => (
                    <tr key={p.id}>
                      <td className="small fw-semibold text-navy">{p.payslipNumber}</td>
                      <td className="small">{p.periodLabel}</td>
                      <td className="small">{p.presentDays} / {p.workingDays}</td>
                      <td className="small">{currency(p.grossSalary)}</td>
                      <td className="small text-danger">-{currency(p.totalDeductions)}</td>
                      <td className="small fw-bold text-success">{currency(p.netSalary)}</td>
                      <td><StatusBadge status={p.status} /></td>
                      <td className="text-end">
                        <button type="button" className="btn btn-sm btn-outline-primary rounded-pill d-inline-flex align-items-center gap-1" onClick={() => downloadPdf(p.id, p.payslipNumber)}>
                          <Download size={13} /> Download PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function TeacherNotificationsPage() {
  useDocumentTitle('Notifications | Teacher Portal');
  const outletCtx = useOutletContext() || {};
  const [list, setList] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/notifications');
      setList(res.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load notifications'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const markRead = async (id) => {
    await apiClient.patch(`/notifications/${id}/read`);
    setList((prev) => prev.map((x) => (x.id === id ? { ...x, read: true } : x)));
    outletCtx.refreshHeader?.();
  };

  const markAllRead = async () => {
    await apiClient.patch('/notifications/read-all');
    setList((prev) => prev.map((x) => ({ ...x, read: true })));
    outletCtx.refreshHeader?.();
  };

  if (loading) return <LoadingSkeleton rows={4} />;
  const visible = filter === 'UNREAD' ? list.filter((n) => !n.read) : list;

  return (
    <div>
      <PageHeader
        title="Notification Center"
        subtitle="Submissions, evaluation alerts, examination notices, timetable changes, and HR leave updates."
        actions={
          <button type="button" className="btn btn-sm btn-outline-primary rounded-pill" onClick={markAllRead}>
            Mark All Read
          </button>
        }
      />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      <div className="d-flex gap-2 mb-3">
        {['ALL', 'UNREAD'].map((f) => (
          <button key={f} type="button" className={`filter-pill ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>{f}</button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState title="No notifications" description="You are completely caught up." />
      ) : (
        <div className="d-flex flex-column gap-2">
          {visible.map((n) => (
            <div key={n.id} className={`card-enterprise p-3 d-flex justify-content-between align-items-center gap-3 ${!n.read ? 'border-start border-primary border-4' : ''}`}>
              <div>
                <div className="fw-bold small text-navy d-flex align-items-center gap-2">
                  <BellRing size={15} className="text-primary" /> {n.title}
                  {!n.read && <span className="badge text-bg-primary">Unread</span>}
                </div>
                <div className="small text-secondary mt-1">{n.message}</div>
                <div className="text-muted mt-1" style={{ fontSize: '0.72rem' }}>{n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}</div>
              </div>
              {!n.read && (
                <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill" onClick={() => markRead(n.id)}>
                  <Check size={14} /> Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TeacherSupportPage() {
  useDocumentTitle('Help & Support | Teacher Portal');
  const [form, setForm] = useState({ subject: '', body: '', recipientId: '' });
  const [staffRecipients, setStaffRecipients] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    apiClient.get('/teacher-portal/recipients')
      .then((res) => {
        const staffOnly = (res.data?.data || []).filter((r) => r.category === 'STAFF');
        setStaffRecipients(staffOnly);
        if (staffOnly.length > 0) setForm((prev) => ({ ...prev, recipientId: staffOnly[0].userId }));
      })
      .catch(() => {});
  }, []);

  const submitHelpDesk = async (e) => {
    e.preventDefault();
    setSending(true);
    setError('');
    setSuccess('');
    try {
      await apiClient.post('/messages', {
        recipientId: form.recipientId,
        subject: `[Faculty Support] ${form.subject}`,
        body: form.body,
      });
      setSuccess('Support inquiry sent to School Administration & IT Desk.');
      setForm((prev) => ({ ...prev, subject: '', body: '' }));
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not submit help request'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <PageHeader title="Faculty Help & IT Support" subtitle="Contact School Administration, Examination Cell, or IT Helpdesk directly." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="row g-4">
        <div className="col-lg-7">
          <form className="card-enterprise p-4" onSubmit={submitHelpDesk}>
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><LifeBuoy size={18} className="text-primary" /> Contact Administration Desk</h2>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Department / Staff Contact *</label>
              <select className="form-select" required value={form.recipientId} onChange={(e) => setForm({ ...form, recipientId: e.target.value })}>
                {staffRecipients.map((r) => <option key={r.userId} value={r.userId}>{r.fullName} ({r.detail})</option>)}
              </select>
            </div>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Issue Subject *</label>
              <input className="form-control" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="e.g., Smartboard projection setup or syllabus query" />
            </div>
            <div className="mb-3">
              <label className="form-label small fw-semibold">Details *</label>
              <textarea className="form-control" rows={4} required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-royal rounded-pill px-4" disabled={sending || !form.recipientId}>
              {sending ? 'Sending...' : 'Send Support Request'}
            </button>
          </form>
        </div>
        <div className="col-lg-5">
          <div className="card-enterprise p-4">
            <h2 className="h6 fw-bold text-navy mb-3">Quick Faculty Guides</h2>
            <ul className="small text-secondary ps-3 mb-0 d-flex flex-column gap-2">
              <li><strong>Attendance Lock:</strong> Once submitted, a confirmation guard protects against double-marking; click Enable Edit Mode for authorized updates.</li>
              <li><strong>Marks Validation:</strong> Theory + Practical + Internal scores must stay between 0 and Max Marks.</li>
              <li><strong>Study Materials:</strong> Only PUBLISHED resources are visible in Student Portals.</li>
              <li><strong>Payslips:</strong> Issued monthly by Payroll Office and downloadable in PDF format.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TeacherSettingsPage() {
  useDocumentTitle('Settings | Teacher Portal');
  const { theme, toggleTheme } = useTheme();
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [savingPw, setSavingPw] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    setSavingPw(true);
    setError('');
    setSuccess('');
    try {
      await apiClient.post('/auth/change-password', pwForm);
      setSuccess('Password changed cleanly. Use the new password on your next login.');
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update password'));
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div>
      <PageHeader title="Portal Settings & Security" subtitle="Customize Light / Dark theme and manage account credentials." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card-enterprise p-4 h-100">
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><Settings size={17} className="text-primary" /> Display Preferences</h2>
            <p className="small text-secondary mb-3">Switch comfortably between Light Day Workspace and Dark Low-Glare Mode.</p>
            <button type="button" className="btn btn-outline-primary rounded-pill px-4" onClick={toggleTheme}>
              Active Theme: <strong className="text-uppercase ms-1">{theme}</strong> (Click to Toggle)
            </button>
          </div>
        </div>
        <div className="col-lg-7">
          <form className="card-enterprise p-4" onSubmit={handlePasswordChange}>
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><KeyRound size={17} className="text-primary" /> Update Password</h2>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Current Password *</label>
                <input type="password" required className="form-control" value={pwForm.currentPassword} onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">New Password (8+ chars) *</label>
                <input type="password" required minLength={8} className="form-control" value={pwForm.newPassword} onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })} />
              </div>
            </div>
            <div className="mt-3 d-flex justify-content-end">
              <button type="submit" className="btn btn-royal rounded-pill px-4" disabled={savingPw}>
                {savingPw ? 'Updating...' : 'Change Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
