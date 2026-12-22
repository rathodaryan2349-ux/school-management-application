import React, { useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';

export default function AttendanceModule() {
  const { hasAnyRole } = useAuth();
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState([]);
  const [marksMap, setMarksMap] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [myKids, setMyKids] = useState([]);
  const [studentSummary, setStudentSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const canMark = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER');

  useEffect(() => {
    async function init() {
      setLoading(true);
      try {
        if (canMark) {
          const [clsRes, alertRes] = await Promise.all([
            apiClient.get('/academics/my-classes'),
            apiClient.get('/attendance/low-alerts'),
          ]);
          const cls = clsRes.data?.data || [];
          setClasses(cls);
          setAlerts(alertRes.data?.data || []);
          if (cls.length > 0) setSelectedClassId(cls[0].id);
        } else {
          const kidsRes = await apiClient.get('/students/my');
          const kids = kidsRes.data?.data || [];
          setMyKids(kids);
          if (kids.length > 0) {
            const sumRes = await apiClient.get(`/attendance/student/${kids[0].id}`);
            setStudentSummary(sumRes.data?.data || null);
          }
        }
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load attendance'));
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [canMark]);

  useEffect(() => {
    if (!canMark || !selectedClassId) return;
    let cancelled = false;
    Promise.all([
      apiClient.get('/students', { params: { classId: selectedClassId, size: 100 } }),
      apiClient.get(`/attendance/class/${selectedClassId}`, { params: { date } }),
    ])
      .then(([stuRes, attRes]) => {
        if (cancelled) return;
        const list = stuRes.data?.data?.content || [];
        setStudents(list);
        const existing = attRes.data?.data || [];
        const nextMap = {};
        list.forEach((s) => {
          const found = existing.find((r) => r.studentId === s.id);
          nextMap[s.id] = found ? found.status : 'PRESENT';
        });
        setMarksMap(nextMap);
      })
      .catch((err) => {
        if (!cancelled) setError(extractErrorMessage(err, 'Failed to load class attendance'));
      });
    return () => { cancelled = true; };
  }, [canMark, selectedClassId, date]);

  const saveAttendance = async () => {
    setError('');
    setSuccess('');
    try {
      const records = students.map((s) => ({
        studentId: s.id,
        status: marksMap[s.id] || 'PRESENT',
        remarks: '',
      }));
      await apiClient.post('/attendance/students/bulk', {
        classId: selectedClassId,
        date,
        source: 'MANUAL',
        records,
      });
      setSuccess(`Attendance saved for ${records.length} students on ${date}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save attendance'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Attendance Management" subtitle="Daily & subject attendance register, correction, and low-attendance monitoring." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {canMark ? (
        <>
          <div className="card-enterprise p-3 mb-4">
            <div className="row g-2 align-items-end">
              <div className="col-md-5">
                <label className="form-label small fw-semibold">Class</label>
                <select className="form-select" value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)}>
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-semibold">Date</label>
                <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="col-md-3 d-grid">
                <button className="btn btn-royal" onClick={saveAttendance} disabled={students.length === 0}>
                  Save Attendance
                </button>
              </div>
            </div>
          </div>

          <div className="card-enterprise overflow-hidden mb-4">
            <div className="table-responsive">
              <table className="table table-enterprise mb-0">
                <thead>
                  <tr>
                    <th>Adm No.</th>
                    <th>Student Name</th>
                    <th>Attendance Status</th>
                  </tr>
                </thead>
                <tbody>
                  {students.length === 0 ? (
                    <tr><td colSpan="3" className="text-center text-secondary py-4">No students enrolled in this class yet.</td></tr>
                  ) : (
                    students.map((s) => (
                      <tr key={s.id}>
                        <td className="fw-semibold text-navy">{s.admissionNumber}</td>
                        <td>{s.firstName} {s.lastName}</td>
                        <td>
                          <div className="btn-group btn-group-sm" role="group">
                            {['PRESENT', 'ABSENT', 'LATE', 'LEAVE'].map((st) => (
                              <button
                                key={st}
                                type="button"
                                className={`btn ${marksMap[s.id] === st ? 'btn-royal' : 'btn-outline-secondary'}`}
                                onClick={() => setMarksMap({ ...marksMap, [s.id]: st })}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {alerts.length > 0 && (
            <div className="card-enterprise p-4 border-start border-4 border-danger">
              <h2 className="h6 fw-bold text-danger mb-2">Low Attendance Alerts (&lt; 75%)</h2>
              {alerts.map((a) => (
                <div key={a.studentId} className="small text-secondary">
                  {a.studentName} ({a.admissionNumber}) — <strong>{a.percentage}%</strong> ({a.presentDays}/{a.totalDays} days)
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="card-enterprise p-4">
          {myKids.length > 1 && (
            <div className="mb-3 d-flex gap-2">
              {myKids.map((k) => (
                <button
                  key={k.id}
                  className="btn btn-sm btn-outline-primary"
                  onClick={() => apiClient.get(`/attendance/student/${k.id}`).then((r) => setStudentSummary(r.data?.data))}
                >
                  {k.firstName} {k.lastName}
                </button>
              ))}
            </div>
          )}
          {studentSummary ? (
            <>
              <div className="d-flex gap-4 mb-3 flex-wrap">
                <div><strong>Rate:</strong> {studentSummary.percentage}%</div>
                <div><strong>Present:</strong> {studentSummary.presentDays}</div>
                <div><strong>Absent:</strong> {studentSummary.absentDays}</div>
                <div><strong>Leave:</strong> {studentSummary.leaveDays}</div>
              </div>
              <div className="table-responsive">
                <table className="table table-enterprise mb-0">
                  <thead><tr><th>Date</th><th>Status</th><th>Remarks</th></tr></thead>
                  <tbody>
                    {studentSummary.records.map((r) => (
                      <tr key={r.id}>
                        <td>{r.attendanceDate}</td>
                        <td><StatusBadge status={r.status} /></td>
                        <td className="small text-secondary">{r.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <p className="text-secondary small mb-0">No attendance records available yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
