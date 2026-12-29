import React, { useEffect, useMemo, useState } from 'react';
import { CalendarCheck2, ChevronLeft, ChevronRight, Download, ShieldCheck } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import apiClient, { extractErrorMessage } from '../api/client';
import { LoadingSkeleton, PageHeader, StatCard, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function StudentAttendancePage() {
  useDocumentTitle('My Attendance | Student Portal');
  const [student, setStudent] = useState(null);
  const [summary, setSummary] = useState(null);
  const [monthDate, setMonthDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const myRes = await apiClient.get('/students/my');
        const kids = myRes.data?.data || [];
        if (!kids.length) return;
        const st = kids[0];
        if (!active) return;
        setStudent(st);
        const attRes = await apiClient.get(`/attendance/student/${st.id}`);
        if (active) setSummary(attRes.data?.data || null);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to load attendance records'));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const records = summary?.records || [];

  const statusByDate = useMemo(() => {
    const map = {};
    records.forEach((r) => {
      if (!map[r.attendanceDate]) map[r.attendanceDate] = r.status;
    });
    return map;
  }, [records]);

  const calendarDays = useMemo(() => {
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({ day, iso, status: statusByDate[iso] || null });
    }
    return cells;
  }, [monthDate, statusByDate]);

  const monthlySummaryData = useMemo(() => {
    const map = {};
    records.forEach((r) => {
      const ym = String(r.attendanceDate).slice(0, 7);
      if (!map[ym]) map[ym] = { month: ym, Present: 0, Absent: 0, Leave: 0 };
      if (r.status === 'PRESENT' || r.status === 'LATE') map[ym].Present += 1;
      else if (r.status === 'ABSENT') map[ym].Absent += 1;
      else if (r.status === 'LEAVE') map[ym].Leave += 1;
    });
    return Object.values(map).sort((a, b) => a.month.localeCompare(b.month));
  }, [records]);

  const filteredHistory = useMemo(() => {
    return records.filter((r) => statusFilter === 'ALL' || r.status === statusFilter);
  }, [records, statusFilter]);

  const downloadReport = async () => {
    if (!student) return;
    try {
      const res = await apiClient.get(`/attendance/student/${student.id}/report`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance-report-${student.admissionNumber}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to download attendance report'));
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  const todayIso = new Date().toISOString().slice(0, 10);
  const monthLabel = monthDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  return (
    <div>
      <PageHeader
        title="My Attendance"
        subtitle="Verified institutional attendance log, monthly calendar view, and downloadable reports."
        actions={
          <button type="button" className="btn btn-royal btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1" onClick={downloadReport}>
            <Download size={15} /> Download Report (CSV)
          </button>
        }
      />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      {summary?.lowAttendanceAlert && (
        <div className="alert alert-warning d-flex align-items-center gap-2 small">
          <CalendarCheck2 size={16} />
          <span>Your attendance is currently below 75%. Please maintain regular attendance or apply for approved leave when absent.</span>
        </div>
      )}

      {/* KPI Row */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3"><StatCard title="Attendance %" value={`${summary?.percentage ?? 100}%`} icon="bi-check-circle" tone={summary?.lowAttendanceAlert ? 'danger' : 'success'} /></div>
        <div className="col-6 col-md-3"><StatCard title="Present Days" value={summary?.presentDays ?? 0} subtitle={`${summary?.lateDays ?? 0} late arrivals`} icon="bi-calendar-check" tone="primary" /></div>
        <div className="col-6 col-md-3"><StatCard title="Absent Days" value={summary?.absentDays ?? 0} icon="bi-x-circle" tone="danger" /></div>
        <div className="col-6 col-md-3"><StatCard title="Approved Leave" value={summary?.leaveDays ?? 0} subtitle={`Total marked: ${summary?.totalDays ?? 0}`} icon="bi-journal-medical" tone="warning" /></div>
      </div>

      {/* Calendar + Chart */}
      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="card-enterprise p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 fw-bold mb-0">{monthLabel}</h2>
              <div className="btn-group btn-group-sm">
                <button type="button" className="btn btn-outline-secondary" onClick={() => setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1))} aria-label="Previous month">
                  <ChevronLeft size={15} />
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => { const d = new Date(); setMonthDate(new Date(d.getFullYear(), d.getMonth(), 1)); }}>
                  Today
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => setMonthDate(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1))} aria-label="Next month">
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>

            <div className="student-cal-grid mb-2 text-center fw-bold small text-secondary">
              {WEEKDAYS.map((w) => <div key={w}>{w}</div>)}
            </div>
            <div className="student-cal-grid">
              {calendarDays.map((cell, idx) => {
                if (!cell) return <div key={`empty-${idx}`} />;
                const cls = cell.status ? `student-cal-cell--${cell.status.toLowerCase()}` : '';
                const todayCls = cell.iso === todayIso ? 'student-cal-cell--today' : '';
                return (
                  <div key={cell.iso} className={`student-cal-cell ${cls} ${todayCls}`}>
                    <span className="fw-bold text-navy">{cell.day}</span>
                    {cell.status && (
                      <span style={{ fontSize: '0.65rem', fontWeight: 700 }}>{cell.status.slice(0, 4)}</span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="d-flex flex-wrap gap-3 mt-3 small text-secondary">
              <span><span className="badge text-bg-success me-1">PRES</span>Present</span>
              <span><span className="badge text-bg-warning me-1">LATE</span>Late</span>
              <span><span className="badge text-bg-primary me-1">LEAV</span>Leave</span>
              <span><span className="badge text-bg-danger me-1">ABSE</span>Absent</span>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card-enterprise p-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <h2 className="h5 fw-bold mb-1">Monthly Attendance Summary</h2>
              <p className="small text-secondary mb-3">Distribution across marked school days.</p>
              <div style={{ width: '100%', height: 240 }}>
                <ResponsiveContainer>
                  <BarChart data={monthlySummaryData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="Present" fill="#16A36A" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Leave" fill="#1E5EFF" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Absent" fill="#DC4545" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="p-2 px-3 rounded-3 surface-soft border small text-secondary d-flex align-items-center gap-2 mt-3">
              <ShieldCheck size={16} className="text-primary flex-shrink-0" />
              <span>Attendance records are faculty-verified and read-only for students.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Attendance History */}
      <div className="card-enterprise overflow-hidden">
        <div className="p-3 border-bottom surface-soft d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span className="fw-bold small text-navy">Attendance History ({filteredHistory.length})</span>
          <div className="d-flex flex-wrap gap-1">
            {['ALL', 'PRESENT', 'LATE', 'LEAVE', 'ABSENT'].map((st) => (
              <button key={st} type="button" className={`filter-pill ${statusFilter === st ? 'active' : ''}`} onClick={() => setStatusFilter(st)}>
                {st}
              </button>
            ))}
          </div>
        </div>
        <div className="table-responsive">
          <table className="table table-enterprise mb-0">
            <thead><tr><th>Date</th><th>Status</th><th>Source</th><th>Remarks</th></tr></thead>
            <tbody>
              {filteredHistory.length === 0 ? (
                <tr><td colSpan="4" className="text-center text-secondary small py-4">No attendance records match this filter.</td></tr>
              ) : filteredHistory.map((r) => (
                <tr key={r.id}>
                  <td className="fw-semibold text-navy">{r.attendanceDate}</td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="small text-secondary">{r.source}</td>
                  <td className="small text-secondary">{r.remarks || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
