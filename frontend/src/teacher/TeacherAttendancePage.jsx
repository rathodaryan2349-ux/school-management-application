import React, { useEffect, useState } from 'react';
import { CalendarCheck2, CheckCheck, Download, Edit3, FileSpreadsheet, History, Lock, Save, ShieldCheck, Users } from 'lucide-react';
import apiClient, { extractErrorMessage } from '../api/client';
import { EmptyState, LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const STATUS_OPTIONS = [
  { value: 'PRESENT', label: 'Present', badge: 'success' },
  { value: 'ABSENT', label: 'Absent', badge: 'danger' },
  { value: 'LATE', label: 'Late', badge: 'warning' },
  { value: 'LEAVE', label: 'On Leave', badge: 'info' },
];

export default function TeacherAttendancePage() {
  useDocumentTitle('Attendance Management | Teacher Portal');
  const todayIso = new Date().toISOString().slice(0, 10);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [recordsMap, setRecordsMap] = useState({});
  const [existingSubmitted, setExistingSubmitted] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [date, setDate] = useState(() => todayIso);
  const [historyDate, setHistoryDate] = useState('');
  const [historyRows, setHistoryRows] = useState([]);

  const [reportMonth, setReportMonth] = useState(() => new Date().getMonth() + 1);
  const [reportYear, setReportYear] = useState(() => new Date().getFullYear());
  const [monthlyRows, setMonthlyRows] = useState([]);
  const [loadingMonthly, setLoadingMonthly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    Promise.all([
      apiClient.get('/teacher-portal/classes'),
      apiClient.get('/academics/my-classes'),
      apiClient.get('/academics/sections'),
      apiClient.get('/academics/subjects'),
    ])
      .then(([tcRes, clsRes, secRes, subRes]) => {
        const allocs = tcRes.data?.data || [];
        const myCls = clsRes.data?.data || [];
        setClasses(myCls);
        setSections(secRes.data?.data || []);
        setSubjects(subRes.data?.data || []);
        if (myCls.length > 0) {
          setClassId(myCls[0].id);
          const firstAlloc = allocs.find((a) => a.classId === myCls[0].id);
          if (firstAlloc?.sectionId) setSectionId(firstAlloc.sectionId);
        }
      })
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load attendance setup')))
      .finally(() => setLoading(false));
  }, []);

  const loadRosterAndExisting = async (cid = classId, targetDate = date) => {
    if (!cid || !targetDate) return;
    setError('');
    try {
      const [stuRes, attRes] = await Promise.all([
        apiClient.get('/teacher-portal/students', { params: { classId: cid } }),
        apiClient.get(`/attendance/class/${cid}`, { params: { date: targetDate } }),
      ]);
      const roster = stuRes.data?.data || [];
      const existing = attRes.data?.data || [];
      setStudents(roster);

      const hasExisting = existing.length > 0;
      setExistingSubmitted(hasExisting);
      setEditMode(!hasExisting);

      const nextMap = {};
      roster.forEach((st) => {
        const match = existing.find((e) => e.studentId === st.id);
        nextMap[st.id] = {
          status: match ? match.status : 'PRESENT',
          remarks: match?.remarks || '',
        };
      });
      setRecordsMap(nextMap);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load class roster'));
    }
  };

  useEffect(() => {
    if (classId && date) {
      loadRosterAndExisting(classId, date);
    }
  }, [classId, date]);

  const loadHistory = async () => {
    if (!classId || !historyDate) return;
    setError('');
    try {
      const res = await apiClient.get(`/attendance/class/${classId}`, { params: { date: historyDate } });
      setHistoryRows(res.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load attendance history'));
    }
  };

  const loadMonthlyReport = async () => {
    if (!classId) return;
    setLoadingMonthly(true);
    setError('');
    try {
      const res = await apiClient.get(`/attendance/class/${classId}/monthly`, {
        params: { month: reportMonth, year: reportYear },
      });
      setMonthlyRows(res.data?.data?.rows || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load monthly attendance report'));
    } finally {
      setLoadingMonthly(false);
    }
  };

  const downloadMonthlyCsv = async () => {
    if (!classId) return;
    setError('');
    try {
      const res = await apiClient.get(`/attendance/class/${classId}/monthly/report`, {
        params: { month: reportMonth, year: reportYear },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `class-attendance-${reportYear}-${reportMonth}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to download monthly attendance CSV'));
    }
  };

  const setStudentStatus = (studentId, status) => {
    if (existingSubmitted && !editMode) return;
    setRecordsMap((prev) => ({
      ...prev,
      [studentId]: { ...(prev[studentId] || {}), status },
    }));
  };

  const setStudentRemarks = (studentId, remarks) => {
    if (existingSubmitted && !editMode) return;
    setRecordsMap((prev) => ({
      ...prev,
      [studentId]: { ...(prev[studentId] || { status: 'PRESENT' }), remarks },
    }));
  };

  const markAll = (status) => {
    if (existingSubmitted && !editMode) return;
    const next = {};
    students.forEach((st) => {
      next[st.id] = { status, remarks: recordsMap[st.id]?.remarks || '' };
    });
    setRecordsMap(next);
  };

  const handleOpenConfirm = () => {
    setError('');
    if (!date) {
      setError('Please select a valid attendance date.');
      return;
    }
    if (date > todayIso) {
      setError('Attendance cannot be marked for future dates.');
      return;
    }
    if (students.length === 0) {
      setError('Cannot submit empty attendance without enrolled students.');
      return;
    }
    setConfirmOpen(true);
  };

  const handleFinalSubmit = async () => {
    if (date > todayIso) {
      setConfirmOpen(false);
      setError('Attendance cannot be marked for future dates.');
      return;
    }
    if (students.length === 0) {
      setConfirmOpen(false);
      setError('Cannot submit empty attendance without enrolled students.');
      return;
    }
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const records = students.map((st) => ({
        studentId: st.id,
        status: recordsMap[st.id]?.status || 'PRESENT',
        remarks: recordsMap[st.id]?.remarks || '',
      }));
      await apiClient.post('/attendance/students/bulk', {
        classId,
        sectionId: sectionId || null,
        subjectId: subjectId || null,
        date,
        preventDuplicate: !existingSubmitted,
        records,
      });
      setConfirmOpen(false);
      setSuccess(`Attendance ${existingSubmitted ? 'updated' : 'submitted'} and audit-logged for ${date}.`);
      await loadRosterAndExisting(classId, date);
    } catch (err) {
      setConfirmOpen(false);
      setError(extractErrorMessage(err, 'Attendance submission failed'));
    } finally {
      setSubmitting(false);
    }
  };

  const stats = students.reduce(
    (acc, st) => {
      const val = recordsMap[st.id]?.status || 'PRESENT';
      if (val === 'PRESENT') acc.present++;
      else if (val === 'ABSENT') acc.absent++;
      else if (val === 'LATE') acc.late++;
      else if (val === 'LEAVE') acc.leave++;
      return acc;
    },
    { present: 0, absent: 0, late: 0, leave: 0 }
  );

  const classSections = sections.filter((s) => !classId || s.classId === classId);

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div>
      <PageHeader
        title="Attendance Management"
        subtitle="Mark daily or subject-wise attendance for assigned classes with duplicate prevention and audit trail."
        actions={
          existingSubmitted && !editMode ? (
            <button type="button" className="btn btn-sm btn-outline-primary rounded-pill px-3 d-inline-flex align-items-center gap-1" onClick={() => setEditMode(true)}>
              <Edit3 size={14} /> Enable Edit Mode
            </button>
          ) : null
        }
      />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {/* Selection Bar */}
      <div className="card-enterprise p-3 mb-4">
        <div className="row g-2 align-items-end">
          <div className="col-md-3">
            <label className="form-label small fw-semibold mb-1">Class</label>
            <select className="form-select form-select-sm" value={classId} onChange={(e) => setClassId(e.target.value)}>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small fw-semibold mb-1">Section</label>
            <select className="form-select form-select-sm" value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
              <option value="">All Sections</option>
              {classSections.map((s) => <option key={s.id} value={s.id}>Section {s.name}</option>)}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold mb-1">Subject (Optional)</label>
            <select className="form-select form-select-sm" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">Daily Homeroom Roll</option>
              {subjects.map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
            </select>
          </div>
          <div className="col-md-2">
            <label className="form-label small fw-semibold mb-1">Date</label>
            <input type="date" max={todayIso} className="form-control form-control-sm" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="col-md-2 d-grid">
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => loadRosterAndExisting(classId, date)}>
              Refresh Roll
            </button>
          </div>
        </div>
      </div>

      {/* Live Statistics */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-2"><div className="card-enterprise p-3 text-center"><div className="small text-secondary">Total</div><div className="h4 fw-bold text-navy mb-0">{students.length}</div></div></div>
        <div className="col-6 col-md-2"><div className="card-enterprise p-3 text-center"><div className="small text-secondary">Present</div><div className="h4 fw-bold text-success mb-0">{stats.present}</div></div></div>
        <div className="col-6 col-md-2"><div className="card-enterprise p-3 text-center"><div className="small text-secondary">Absent</div><div className="h4 fw-bold text-danger mb-0">{stats.absent}</div></div></div>
        <div className="col-6 col-md-3"><div className="card-enterprise p-3 text-center"><div className="small text-secondary">Late Arrivals</div><div className="h4 fw-bold text-warning mb-0">{stats.late}</div></div></div>
        <div className="col-12 col-md-3"><div className="card-enterprise p-3 text-center"><div className="small text-secondary">On Leave</div><div className="h4 fw-bold text-primary mb-0">{stats.leave}</div></div></div>
      </div>

      {existingSubmitted && !editMode && (
        <div className="alert alert-info d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div className="small fw-semibold d-flex align-items-center gap-2">
            <Lock size={15} /> Attendance for {date} has already been submitted and locked to prevent duplicate entries.
          </div>
          <button type="button" className="btn btn-sm btn-outline-primary rounded-pill" onClick={() => setEditMode(true)}>
            Modify Submitted Roll
          </button>
        </div>
      )}

      {students.length === 0 ? (
        <EmptyState title="No students in selected class" description="Choose an assigned class to mark attendance." />
      ) : (
        <div className="card-enterprise p-0 overflow-hidden mb-4">
          <div className="p-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2 surface-soft">
            <div className="small fw-bold text-navy d-flex align-items-center gap-2">
              <Users size={16} /> Bulk Class Action
            </div>
            <div className="d-flex flex-wrap gap-2">
              <button type="button" disabled={existingSubmitted && !editMode} className="btn btn-sm btn-outline-success rounded-pill" onClick={() => markAll('PRESENT')}>
                Mark All Present
              </button>
              <button type="button" disabled={existingSubmitted && !editMode} className="btn btn-sm btn-outline-danger rounded-pill" onClick={() => markAll('ABSENT')}>
                Mark All Absent
              </button>
              <button
                type="button"
                disabled={(existingSubmitted && !editMode) || submitting}
                className="btn btn-sm btn-royal rounded-pill px-4 d-inline-flex align-items-center gap-1"
                onClick={handleOpenConfirm}
              >
                <CheckCheck size={15} /> {existingSubmitted ? 'Update Attendance' : 'Submit Attendance'}
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Roll / Adm No</th>
                  <th>Student Name</th>
                  <th>Status</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st) => {
                  const current = recordsMap[st.id]?.status || 'PRESENT';
                  return (
                    <tr key={st.id}>
                      <td className="small">
                        <div className="fw-bold">{st.rollNumber || '—'}</div>
                        <div className="text-secondary">{st.admissionNumber}</div>
                      </td>
                      <td className="fw-semibold small text-navy">{st.fullName}</td>
                      <td>
                        <div className="btn-group btn-group-sm" role="group">
                          {STATUS_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              disabled={existingSubmitted && !editMode}
                              onClick={() => setStudentStatus(st.id, opt.value)}
                              className={`btn ${current === opt.value ? `btn-${opt.badge}` : 'btn-outline-secondary'}`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td style={{ minWidth: 180 }}>
                        <input
                          className="form-control form-control-sm"
                          disabled={existingSubmitted && !editMode}
                          placeholder="Optional note..."
                          value={recordsMap[st.id]?.remarks || ''}
                          onChange={(e) => setStudentRemarks(st.id, e.target.value)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Attendance History & Monthly Reports */}
      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card-enterprise p-4 h-100">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h2 className="h6 fw-bold mb-0 d-flex align-items-center gap-2"><History size={16} /> Attendance History Lookup</h2>
              <div className="d-flex gap-2">
                <input type="date" className="form-control form-control-sm" value={historyDate} onChange={(e) => setHistoryDate(e.target.value)} />
                <button type="button" className="btn btn-sm btn-outline-primary text-nowrap" onClick={loadHistory}>View Date</button>
              </div>
            </div>
            {historyRows.length === 0 ? (
              <div className="small text-secondary">Select a past date and click &ldquo;View Date&rdquo; to inspect submitted roll history.</div>
            ) : (
              <div className="d-flex flex-wrap gap-2">
                {historyRows.map((row) => {
                  const st = students.find((s) => s.id === row.studentId);
                  return (
                    <div key={row.id} className="p-2 px-3 rounded-3 surface-soft border small d-flex align-items-center gap-2">
                      <strong>{st?.fullName || row.studentId.slice(0, 8)}</strong>
                      <StatusBadge status={row.status} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card-enterprise p-4 h-100">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h2 className="h6 fw-bold mb-0 d-flex align-items-center gap-2"><FileSpreadsheet size={16} className="text-primary" /> Monthly Class Attendance Report</h2>
              <div className="d-flex flex-wrap gap-2 align-items-center">
                <select className="form-select form-select-sm" style={{ width: 110 }} value={reportMonth} onChange={(e) => setReportMonth(Number(e.target.value))}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                    <option key={m} value={m}>{new Date(2026, m - 1, 1).toLocaleString(undefined, { month: 'short' })}</option>
                  ))}
                </select>
                <input type="number" className="form-control form-control-sm" style={{ width: 82 }} min="2020" max="2100" value={reportYear} onChange={(e) => setReportYear(Number(e.target.value))} />
                <button type="button" className="btn btn-sm btn-outline-primary" disabled={loadingMonthly} onClick={loadMonthlyReport}>
                  {loadingMonthly ? 'Loading...' : 'Load Summary'}
                </button>
                <button type="button" className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1" onClick={downloadMonthlyCsv}>
                  <Download size={13} /> CSV
                </button>
              </div>
            </div>
            {monthlyRows.length === 0 ? (
              <div className="small text-secondary">Click &ldquo;Load Summary&rdquo; to inspect monthly present/absent totals for every student or export CSV.</div>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm small mb-0">
                  <thead><tr><th>Student</th><th>Days</th><th>Present</th><th>Absent</th><th>Late</th><th>%</th></tr></thead>
                  <tbody>
                    {monthlyRows.map((r) => (
                      <tr key={r.studentId}>
                        <td className="fw-semibold text-navy">{r.studentName}</td>
                        <td>{r.totalDays}</td>
                        <td className="text-success fw-semibold">{r.presentDays}</td>
                        <td className="text-danger">{r.absentDays}</td>
                        <td className="text-warning">{r.lateDays}</td>
                        <td className="fw-bold">{r.percentage}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex="-1" role="dialog">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow-lg">
              <div className="modal-header">
                <h2 className="h5 fw-bold mb-0 d-flex align-items-center gap-2"><ShieldCheck size={18} className="text-primary" /> Confirm Attendance Submission</h2>
                <button type="button" className="btn-close" onClick={() => setConfirmOpen(false)} />
              </div>
              <div className="modal-body small">
                <p className="mb-2">Please verify the summary before recording attendance for <strong>{date}</strong>:</p>
                <ul className="mb-0">
                  <li>Present: <strong>{stats.present}</strong></li>
                  <li>Absent: <strong className="text-danger">{stats.absent}</strong></li>
                  <li>Late: <strong className="text-warning">{stats.late}</strong></li>
                  <li>On Leave: <strong className="text-primary">{stats.leave}</strong></li>
                </ul>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill" onClick={() => setConfirmOpen(false)}>Cancel</button>
                <button type="button" className="btn btn-sm btn-royal rounded-pill px-4 d-inline-flex align-items-center gap-1" disabled={submitting} onClick={handleFinalSubmit}>
                  <Save size={14} /> {submitting ? 'Submitting...' : 'Confirm & Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
