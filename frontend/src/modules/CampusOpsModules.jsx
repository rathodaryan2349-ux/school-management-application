import React, { useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';

export function VisitorsModule() {
  const [visitors, setVisitors] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [vForm, setVForm] = useState({ visitorName: '', phone: '', purpose: '', personToMeet: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [vRes, iRes] = await Promise.all([apiClient.get('/visitors'), apiClient.get('/visitors/incidents')]);
      setVisitors(vRes.data?.data || []);
      setIncidents(iRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load visitor records'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const checkIn = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/visitors', vForm);
      setSuccess('Visitor gate pass issued');
      setVForm({ visitorName: '', phone: '', purpose: '', personToMeet: '' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to check in visitor'));
    }
  };

  const checkOut = async (id) => {
    try {
      await apiClient.patch(`/visitors/${id}/checkout`);
      setSuccess('Visitor checked out');
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Check-out failed'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Security & Visitor Management" subtitle="Gate passes, campus visitor entry/exit logs, and safety incident tracking." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="card-enterprise p-4 mb-4">
        <h2 className="h5 fw-bold mb-3">Issue Visitor Gate Pass</h2>
        <form onSubmit={checkIn} className="row g-2">
          <div className="col-md-3"><input className="form-control form-control-sm" placeholder="Visitor Name *" required value={vForm.visitorName} onChange={(e) => setVForm({ ...vForm, visitorName: e.target.value })} /></div>
          <div className="col-md-2"><input className="form-control form-control-sm" placeholder="Phone *" required value={vForm.phone} onChange={(e) => setVForm({ ...vForm, phone: e.target.value })} /></div>
          <div className="col-md-3"><input className="form-control form-control-sm" placeholder="Purpose *" required value={vForm.purpose} onChange={(e) => setVForm({ ...vForm, purpose: e.target.value })} /></div>
          <div className="col-md-2"><input className="form-control form-control-sm" placeholder="Person to Meet" value={vForm.personToMeet} onChange={(e) => setVForm({ ...vForm, personToMeet: e.target.value })} /></div>
          <div className="col-md-2 d-grid"><button className="btn btn-royal btn-sm" type="submit">Check In</button></div>
        </form>
      </div>

      <div className="card-enterprise overflow-hidden mb-4">
        <div className="table-responsive">
          <table className="table table-enterprise mb-0">
            <thead><tr><th>Pass No.</th><th>Visitor</th><th>Purpose</th><th>Meeting</th><th>Status</th><th className="text-end">Action</th></tr></thead>
            <tbody>
              {visitors.map((v) => (
                <tr key={v.id}>
                  <td className="fw-semibold text-navy">{v.passNumber}</td>
                  <td>{v.visitorName}<div className="small text-secondary">{v.phone}</div></td>
                  <td className="small">{v.purpose}</td>
                  <td className="small text-secondary">{v.personToMeet || '—'}</td>
                  <td><StatusBadge status={v.status} /></td>
                  <td className="text-end">
                    {v.status === 'CHECKED_IN' && (
                      <button className="btn btn-outline-secondary btn-sm" onClick={() => checkOut(v.id)}>Check Out</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {incidents.length > 0 && (
        <div className="card-enterprise p-4">
          <h2 className="h5 fw-bold mb-2">Safety Incidents ({incidents.length})</h2>
          {incidents.map((inc) => (
            <div key={inc.id} className="small py-1 border-top">{inc.title} ({inc.severity}) — {inc.description}</div>
          ))}
        </div>
      )}
    </div>
  );
}

export function CertificatesModule() {
  const { hasAnyRole } = useAuth();
  const [certs, setCerts] = useState([]);
  const [certRequests, setCertRequests] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ studentId: '', certificateType: 'BONAFIDE', purpose: '' });

  const canIssue = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL');

  const load = async () => {
    setLoading(true);
    try {
      const reqs = [apiClient.get('/certificates')];
      if (canIssue) {
        reqs.push(apiClient.get('/students', { params: { size: 100 } }));
        reqs.push(apiClient.get('/student-portal/admin/certificates/requests'));
      }
      const [cRes, sRes, crRes] = await Promise.all(reqs);
      setCerts(cRes.data?.data || []);
      if (sRes) setStudents(sRes.data?.data?.content || []);
      if (crRes) setCertRequests(crRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load certificates'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const issue = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/certificates', form);
      setSuccess('Certificate issued with verification code');
      setForm({ studentId: '', certificateType: 'BONAFIDE', purpose: '' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to issue certificate'));
    }
  };

  const downloadPdf = async (id, number) => {
    try {
      const res = await apiClient.get(`/certificates/${id}/pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${number}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, 'Download failed'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Certificates & Official Documents" subtitle="Issue Bonafide, Transfer, Character, and Study certificates with PDF download & public verification codes." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {canIssue && (
        <div className="card-enterprise p-4 mb-4">
          <h2 className="h5 fw-bold mb-3">Issue Certificate</h2>
          <form onSubmit={issue} className="row g-2">
            <div className="col-md-4">
              <select className="form-select form-select-sm" required value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}>
                <option value="">Select Student...</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.admissionNumber})</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <select className="form-select form-select-sm" value={form.certificateType} onChange={(e) => setForm({ ...form, certificateType: e.target.value })}>
                <option value="BONAFIDE">Bonafide Certificate</option>
                <option value="TRANSFER">Transfer Certificate</option>
                <option value="CHARACTER">Character Certificate</option>
                <option value="STUDY">Study Certificate</option>
              </select>
            </div>
            <div className="col-md-3"><input className="form-control form-control-sm" placeholder="Purpose" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} /></div>
            <div className="col-md-2 d-grid"><button className="btn btn-royal btn-sm" type="submit">Issue</button></div>
          </form>
        </div>
      )}

      <div className="card-enterprise overflow-hidden">
        <div className="table-responsive">
          <table className="table table-enterprise mb-0">
            <thead><tr><th>Cert No.</th><th>Type</th><th>Verification Code</th><th>Issue Date</th><th className="text-end">PDF</th></tr></thead>
            <tbody>
              {certs.map((c) => (
                <tr key={c.id}>
                  <td className="fw-semibold text-navy">{c.certificateNumber}</td>
                  <td>{c.certificateType}</td>
                  <td><code>{c.verificationCode}</code></td>
                  <td className="small">{c.issueDate}</td>
                  <td className="text-end">
                    <button className="btn btn-outline-primary btn-sm" onClick={() => downloadPdf(c.id, c.certificateNumber)}>
                      <i className="bi bi-file-earmark-pdf me-1" />Download PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {canIssue && certRequests.length > 0 && (
        <div className="card-enterprise overflow-hidden mt-4">
          <div className="p-3 border-bottom surface-soft fw-bold small text-navy">
            Student Certificate Requests ({certRequests.filter((r) => r.status === 'PENDING').length} pending)
          </div>
          <div className="table-responsive">
            <table className="table table-enterprise mb-0">
              <thead><tr><th>Type</th><th>Purpose</th><th>Status</th><th className="text-end">Action</th></tr></thead>
              <tbody>
                {certRequests.map((req) => (
                  <tr key={req.id}>
                    <td className="fw-semibold small">{req.certificateType}</td>
                    <td className="small">{req.purpose}</td>
                    <td><StatusBadge status={req.status} /></td>
                    <td className="text-end">
                      {req.status === 'PENDING' && (
                        <div className="btn-group btn-group-sm">
                          <button
                            type="button"
                            className="btn btn-outline-success"
                            onClick={async () => {
                              await apiClient.patch(`/student-portal/admin/certificates/requests/${req.id}/review`, {
                                approved: true, remarks: 'Issued by School Office',
                              });
                              setSuccess('Certificate approved and issued.');
                              load();
                            }}
                          >
                            Approve &amp; Issue
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger"
                            onClick={async () => {
                              await apiClient.patch(`/student-portal/admin/certificates/requests/${req.id}/review`, {
                                approved: false, remarks: 'Please verify details with office',
                              });
                              setSuccess('Certificate request rejected.');
                              load();
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function CommunicationModule() {
  const { hasAnyRole } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [messages, setMessages] = useState([]);
  const [mobileLogs, setMobileLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [annForm, setAnnForm] = useState({ title: '', content: '', audienceRole: 'ALL', priority: 'NORMAL' });
  const [holidayForm, setHolidayForm] = useState({ title: '', holidayDate: '', description: '' });

  const canPublish = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'RECEPTIONIST');
  const canRunFeeAlerts = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT');
  const canViewMobileLogs = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT', 'RECEPTIONIST', 'TEACHER', 'PARENT');

  const load = async () => {
    setLoading(true);
    try {
      const reqs = [
        apiClient.get('/announcements'),
        apiClient.get('/notifications'),
        apiClient.get('/messages'),
      ];
      if (canViewMobileLogs) {
        reqs.push(apiClient.get('/communications/parent-mobile-messages'));
      }
      const [aRes, nRes, mRes, mobRes] = await Promise.all(reqs);
      setAnnouncements(aRes.data?.data || []);
      setNotifications(nRes.data?.data || []);
      setMessages(mRes.data?.data || []);
      if (mobRes) setMobileLogs(mobRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load communications'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const publish = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/announcements', annForm);
      setSuccess('Announcement published and notifications dispatched');
      setAnnForm({ title: '', content: '', audienceRole: 'ALL', priority: 'NORMAL' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Publish failed'));
    }
  };

  const declareHoliday = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiClient.post('/communications/alerts/send-holiday', holidayForm);
      setSuccess(res.data?.message || 'Holiday declared and personal parent mobile messages sent');
      setHolidayForm({ title: '', holidayDate: '', description: '' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to send holiday parent messages'));
    }
  };

  const runFeeDueAlerts = async () => {
    setError('');
    try {
      const res = await apiClient.post('/communications/alerts/run-fee-due');
      setSuccess(res.data?.message || 'Fee due-date mobile alerts processed');
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to process fee due-date alerts'));
    }
  };

  const markRead = async (id) => {
    try {
      await apiClient.patch(`/notifications/${id}/read`);
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to mark notification read'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader
        title="Communication Center"
        subtitle="School-wide announcements, automated fee due-date SMS alerts, personal holiday messages to parents, and notifications."
        actions={
          canRunFeeAlerts && (
            <button className="btn btn-outline-primary btn-sm" onClick={runFeeDueAlerts}>
              <i className="bi bi-phone-vibrate me-1" />Run Fee Due-Date Check Now
            </button>
          )
        }
      />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {canPublish && (
        <div className="row g-4 mb-4">
          <div className="col-lg-6">
            <div className="card-enterprise p-4 h-100">
              <h2 className="h5 fw-bold mb-3">Broadcast Notice</h2>
              <form onSubmit={publish} className="row g-2">
                <div className="col-12"><input className="form-control form-control-sm" placeholder="Notice Title *" required value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} /></div>
                <div className="col-md-6">
                  <select className="form-select form-select-sm" value={annForm.audienceRole} onChange={(e) => setAnnForm({ ...annForm, audienceRole: e.target.value })}>
                    <option value="ALL">All Roles</option>
                    <option value="PARENT">Parents</option>
                    <option value="STUDENT">Students</option>
                    <option value="TEACHER">Teachers</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <select className="form-select form-select-sm" value={annForm.priority} onChange={(e) => setAnnForm({ ...annForm, priority: e.target.value })}>
                    <option value="NORMAL">Normal</option>
                    <option value="HIGH">Urgent</option>
                  </select>
                </div>
                <div className="col-12"><textarea className="form-control form-control-sm" rows="2" placeholder="Notice content *" required value={annForm.content} onChange={(e) => setAnnForm({ ...annForm, content: e.target.value })} /></div>
                <div className="col-12 d-grid"><button className="btn btn-royal btn-sm" type="submit">Publish Notice</button></div>
              </form>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="card-enterprise p-4 h-100 border-start border-4 border-warning">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <h2 className="h5 fw-bold mb-0">Declare Holiday &amp; Message All Parents</h2>
                <span className="badge bg-gold-soft text-navy">Auto SMS / Mobile</span>
              </div>
              <p className="small text-secondary mb-3">Automatically sends a personal message to every parent&apos;s registered mobile number.</p>
              <form onSubmit={declareHoliday} className="row g-2">
                <div className="col-md-7">
                  <input className="form-control form-control-sm" placeholder="Holiday Title (e.g. Republic Day Holiday) *" required value={holidayForm.title} onChange={(e) => setHolidayForm({ ...holidayForm, title: e.target.value })} />
                </div>
                <div className="col-md-5">
                  <input type="date" className="form-control form-control-sm" required value={holidayForm.holidayDate} onChange={(e) => setHolidayForm({ ...holidayForm, holidayDate: e.target.value })} />
                </div>
                <div className="col-12">
                  <textarea className="form-control form-control-sm" rows="2" placeholder="Optional personal note for parents (e.g. School reopens next working day)" value={holidayForm.description} onChange={(e) => setHolidayForm({ ...holidayForm, description: e.target.value })} />
                </div>
                <div className="col-12 d-grid">
                  <button className="btn btn-gold btn-sm" type="submit">
                    <i className="bi bi-send-check me-1" />Declare Holiday &amp; Alert All Parents
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {canViewMobileLogs && (
        <div className="card-enterprise overflow-hidden mb-4">
          <div className="p-3 border-bottom surface-soft d-flex justify-content-between align-items-center">
            <div>
              <span className="fw-bold small text-navy">Parent Mobile Alerts Log ({mobileLogs.length})</span>
              <span className="small text-secondary ms-2">Automated fee due-date reminders &amp; personal holiday messages</span>
            </div>
          </div>
          {mobileLogs.length === 0 ? (
            <div className="p-4 small text-secondary">No parent mobile alerts dispatched yet. Alerts are sent automatically when a fee due date arrives or a holiday is declared.</div>
          ) : (
            <div className="table-responsive">
              <table className="table table-enterprise mb-0">
                <thead>
                  <tr>
                    <th>Parent</th>
                    <th>Mobile No.</th>
                    <th>Type</th>
                    <th>Personal Message</th>
                    <th>Channel &amp; Status</th>
                    <th>Sent At</th>
                  </tr>
                </thead>
                <tbody>
                  {mobileLogs.map((m) => (
                    <tr key={m.id}>
                      <td className="fw-semibold text-navy small">{m.parentName}</td>
                      <td className="small"><code>{m.mobileNumber}</code></td>
                      <td>
                        <span className={`badge ${m.messageType === 'FEE_DUE_REMINDER' ? 'text-bg-warning' : 'text-bg-info'}`}>
                          {m.messageType === 'FEE_DUE_REMINDER' ? 'FEE DUE' : 'HOLIDAY'}
                        </span>
                      </td>
                      <td className="small" style={{ maxWidth: 420 }}>{m.messageBody}</td>
                      <td className="small">
                        <span className="badge text-bg-secondary me-1">{m.channel}</span>
                        <StatusBadge status={m.deliveryStatus === 'LOGGED_LOCAL' ? 'SENT' : m.deliveryStatus} />
                      </td>
                      <td className="small text-secondary">{new Date(m.sentAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <h2 className="h5 fw-bold mb-3">Notices ({announcements.length})</h2>
            {announcements.map((a) => (
              <div key={a.id} className="py-2 border-top">
                <div className="d-flex justify-content-between"><strong className="small text-navy">{a.title}</strong><StatusBadge status={a.priority} /></div>
                <div className="small text-secondary">{a.content}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <h2 className="h5 fw-bold mb-3">Notifications ({notifications.length}) &amp; Messages ({messages.length})</h2>
            {notifications.map((n) => (
              <div key={n.id} className="py-2 border-top d-flex justify-content-between align-items-center">
                <div>
                  <div className="small fw-semibold">{n.title}</div>
                  <div className="small text-secondary">{n.message}</div>
                </div>
                {!n.read && <button className="btn btn-outline-primary btn-sm" onClick={() => markRead(n.id)}>Mark Read</button>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
