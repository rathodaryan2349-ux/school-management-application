import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CalendarCheck2,
  CalendarDays,
  ClipboardList,
  Clock3,
  CreditCard,
  FileCheck2,
  Megaphone,
  MessageSquareText,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import apiClient, { extractErrorMessage } from '../api/client';
import { LoadingSkeleton, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import StudentAuthImage from './StudentAuthImage';

export default function StudentDashboardPage() {
  useDocumentTitle('Student Dashboard | Aurelia Campus');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiClient.get('/student-portal/dashboard')
      .then((res) => { if (active) setData(res.data?.data || null); })
      .catch((err) => { if (active) setError(extractErrorMessage(err, 'Failed to load student dashboard')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <LoadingSkeleton rows={6} />;
  if (error) return <StatusAlert error={error} />;
  if (!data) return null;

  const st = data.student || {};
  const att = data.attendance || {};
  const fees = data.feeSummary || {};
  const todayFormatted = new Date(`${data.today}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  const resultChartData = (data.latestResult?.subjects || []).map((s) => ({
    subject: s.subjectName.length > 14 ? `${s.subjectName.slice(0, 12)}…` : s.subjectName,
    marks: Number(s.totalMarks || 0),
    max: Number(s.maxMarks || 100),
  }));

  return (
    <div className="d-flex flex-column gap-4">
      {/* Luxury Student Welcome Banner */}
      <section className="student-hero-banner p-4 p-md-4">
        <div className="row g-3 align-items-center">
          <div className="col-lg-8 d-flex align-items-center gap-3 gap-md-4">
            <StudentAuthImage photoUrl={st.photoUrl} name={st.fullName} size={76} />
            <div className="min-width-0">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                <span className="badge rounded-pill" style={{ backgroundColor: 'rgba(214, 185, 120, 0.22)', color: '#D6B978', border: '1px solid rgba(214, 185, 120, 0.45)' }}>
                  Academic Year {data.academicSessionName}
                </span>
                <span className="small text-white-50">{todayFormatted}</span>
              </div>
              <h1 className="h3 fw-bold mb-1" style={{ color: '#ffffff' }}>
                Welcome back, {st.firstName || st.fullName}
              </h1>
              <div className="d-flex flex-wrap gap-3 small" style={{ color: 'rgba(255,255,255,0.84)' }}>
                <span><strong>ID:</strong> {st.admissionNumber}</span>
                <span><strong>Class:</strong> {data.className} — Section {data.sectionName}</span>
                <span><strong>Roll No:</strong> {st.rollNumber || '—'}</span>
              </div>
            </div>
          </div>
          <div className="col-lg-4 d-flex flex-wrap justify-content-lg-end gap-2">
            <Link to="/student/profile" className="btn btn-sm rounded-pill px-3 fw-semibold" style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: '#fff', border: '1px solid rgba(255,255,255,0.28)' }}>
              My Profile
            </Link>
            <Link to="/student/homework" className="btn btn-sm rounded-pill px-3 fw-semibold" style={{ backgroundColor: '#D6B978', color: '#102744' }}>
              Assignments ({data.pendingHomeworkCount || 0})
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive KPI Cards — Every card navigates cleanly */}
      <div className="row g-3">
        <div className="col-6 col-md-4 col-xl-2">
          <Link to="/student/attendance" className="text-decoration-none d-block h-100">
            <div className="student-kpi-card p-3 h-100 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-secondary fw-semibold">Attendance</span>
                <CalendarCheck2 size={18} style={{ color: '#16A36A' }} />
              </div>
              <div className="h4 fw-bold text-navy mb-1">{att.percentage ?? 100}%</div>
              <div className="text-secondary" style={{ fontSize: '0.73rem' }}>{att.presentDays || 0}/{att.totalDays || 0} days present</div>
            </div>
          </Link>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <Link to="/student/homework" className="text-decoration-none d-block h-100">
            <div className="student-kpi-card p-3 h-100 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-secondary fw-semibold">Pending Work</span>
                <ClipboardList size={18} style={{ color: '#E9A23B' }} />
              </div>
              <div className="h4 fw-bold text-navy mb-1">{data.pendingHomeworkCount ?? 0}</div>
              <div className="text-secondary" style={{ fontSize: '0.73rem' }}>Homework &amp; tasks</div>
            </div>
          </Link>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <Link to="/student/examinations" className="text-decoration-none d-block h-100">
            <div className="student-kpi-card p-3 h-100 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-secondary fw-semibold">Upcoming Exams</span>
                <FileCheck2 size={18} style={{ color: '#1E5EFF' }} />
              </div>
              <div className="h4 fw-bold text-navy mb-1">{(data.upcomingExams || []).length}</div>
              <div className="text-secondary" style={{ fontSize: '0.73rem' }}>Scheduled exams</div>
            </div>
          </Link>
        </div>

        <div className="col-6 col-md-4 col-xl-3">
          <Link to="/student/results" className="text-decoration-none d-block h-100">
            <div className="student-kpi-card p-3 h-100 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-secondary fw-semibold">Latest Result</span>
                <Award size={18} style={{ color: '#D6B978' }} />
              </div>
              <div className="h4 fw-bold text-navy mb-1">
                {data.latestResult ? `${data.latestResult.percentage}% (${data.latestResult.overallGrade})` : 'Pending'}
              </div>
              <div className="text-secondary text-truncate" style={{ fontSize: '0.73rem' }}>
                {data.latestResult?.examinationName || 'Published results appear here'}
              </div>
            </div>
          </Link>
        </div>

        <div className="col-12 col-md-8 col-xl-3">
          <Link to="/student/fees" className="text-decoration-none d-block h-100">
            <div className="student-kpi-card p-3 h-100 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-secondary fw-semibold">Fee Status</span>
                <CreditCard size={18} style={{ color: Number(fees.outstandingBalance || 0) > 0 ? '#DC4545' : '#16A36A' }} />
              </div>
              <div className="h4 fw-bold text-navy mb-1">
                {Number(fees.outstandingBalance || 0) > 0 ? `Rs. ${fees.outstandingBalance} Due` : 'All Settled'}
              </div>
              <div className="text-secondary" style={{ fontSize: '0.73rem' }}>
                {fees.nextDueDate ? `Next due: ${fees.nextDueDate}` : `${fees.unpaidInvoicesCount || 0} open invoice(s)`}
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* Main Content Row 1: Today's Timetable + Latest Academic Performance */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="d-flex align-items-center gap-2">
                <Clock3 size={18} className="text-primary" />
                <h2 className="h5 fw-bold mb-0">Today&apos;s Timetable ({data.todayDayOfWeek})</h2>
              </div>
              <Link to="/student/timetable" className="small fw-semibold text-decoration-none d-inline-flex align-items-center gap-1">
                Full Week <ArrowRight size={14} />
              </Link>
            </div>
            {(data.todayTimetable || []).length === 0 ? (
              <div className="p-4 text-center surface-soft rounded-3 small text-secondary">No periods scheduled for today.</div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {data.todayTimetable.map((slot) => (
                  <div key={slot.id} className="d-flex justify-content-between align-items-center p-2 px-3 rounded-3 border surface-soft">
                    <div>
                      <div className="fw-bold small text-navy">P{slot.periodNumber} • {slot.subjectName}</div>
                      <div className="text-secondary" style={{ fontSize: '0.75rem' }}>{slot.teacherName} &bull; {slot.roomNumber || 'Classroom'}</div>
                    </div>
                    <span className="badge bg-gold-soft text-navy">{slot.startTime.slice(0, 5)} – {slot.endTime.slice(0, 5)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="d-flex align-items-center gap-2">
                <Award size={18} className="text-primary" />
                <h2 className="h5 fw-bold mb-0">Latest Exam Subject Performance</h2>
              </div>
              <Link to="/student/results" className="small fw-semibold text-decoration-none d-inline-flex align-items-center gap-1">
                Report Cards <ArrowRight size={14} />
              </Link>
            </div>
            {resultChartData.length === 0 ? (
              <div className="p-4 text-center surface-soft rounded-3 small text-secondary">No published examination results available yet.</div>
            ) : (
              <div style={{ width: '100%', height: 245 }}>
                <ResponsiveContainer>
                  <BarChart data={resultChartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="marks" fill="#1E5EFF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Row 2: Pending Assignments + Teacher Messages + Notices & Events */}
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card-enterprise p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="d-flex align-items-center gap-2">
                <ClipboardList size={18} className="text-warning" />
                <h2 className="h6 fw-bold mb-0">Pending Assignments</h2>
              </div>
              <Link to="/student/homework" className="small fw-semibold text-decoration-none">Open All</Link>
            </div>
            {(data.pendingHomework || []).length === 0 ? (
              <div className="small text-secondary py-3">All published assignments have been submitted.</div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {data.pendingHomework.map((hw) => (
                  <Link key={hw.id} to="/student/homework" className="text-decoration-none p-2 px-3 rounded-3 border surface-soft d-block">
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="fw-semibold small text-navy text-truncate">{hw.title}</span>
                      <StatusBadge status={hw.status} />
                    </div>
                    <div className="text-secondary mt-1" style={{ fontSize: '0.74rem' }}>{hw.subjectName} &bull; Due {hw.dueDate}</div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card-enterprise p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="d-flex align-items-center gap-2">
                <MessageSquareText size={18} className="text-primary" />
                <h2 className="h6 fw-bold mb-0">Recent Teacher Messages</h2>
              </div>
              <Link to="/student/messages" className="small fw-semibold text-decoration-none">Inbox</Link>
            </div>
            {(data.recentMessages || []).length === 0 ? (
              <div className="small text-secondary py-3">No messages received yet.</div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {data.recentMessages.map((m) => (
                  <Link key={m.id} to="/student/messages" className="text-decoration-none p-2 px-3 rounded-3 border surface-soft d-block">
                    <div className="d-flex justify-content-between align-items-center">
                      <span className="fw-semibold small text-navy text-truncate">{m.subject}</span>
                      {!m.read && <span className="badge text-bg-primary">Unread</span>}
                    </div>
                    <div className="text-secondary mt-1 text-truncate" style={{ fontSize: '0.74rem' }}>From {m.senderName}: {m.body}</div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-4">
          <div className="card-enterprise p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="d-flex align-items-center gap-2">
                <Megaphone size={18} className="text-success" />
                <h2 className="h6 fw-bold mb-0">Notices &amp; Upcoming Events</h2>
              </div>
              <Link to="/student/events" className="small fw-semibold text-decoration-none">Calendar</Link>
            </div>
            <div className="d-flex flex-column gap-2">
              {(data.recentAnnouncements || []).slice(0, 2).map((a) => (
                <Link key={a.id} to="/student/announcements" className="text-decoration-none p-2 px-3 rounded-3 border surface-soft d-block">
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-semibold small text-navy text-truncate">{a.title}</span>
                    <StatusBadge status={a.priority} />
                  </div>
                  <div className="text-secondary text-truncate" style={{ fontSize: '0.74rem' }}>{a.content}</div>
                </Link>
              ))}
              {(data.upcomingEvents || []).slice(0, 2).map((ev) => (
                <Link key={ev.id} to="/student/events" className="text-decoration-none p-2 px-3 rounded-3 border surface-soft d-flex align-items-center justify-content-between gap-2">
                  <div className="min-width-0">
                    <div className="fw-semibold small text-navy text-truncate"><CalendarDays size={13} className="me-1" />{ev.title}</div>
                    <div className="text-secondary" style={{ fontSize: '0.72rem' }}>
                      {ev.startDatetime ? new Date(ev.startDatetime).toLocaleDateString() : ''} &bull; {ev.venue || 'Campus'}
                    </div>
                  </div>
                  <StatusBadge status={ev.eventType} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
