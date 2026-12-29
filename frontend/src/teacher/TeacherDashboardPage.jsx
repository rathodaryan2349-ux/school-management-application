import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookMarked,
  CalendarCheck2,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  FileCheck2,
  FolderUp,
  Megaphone,
  MessageSquareText,
  Users,
} from 'lucide-react';
import apiClient, { extractErrorMessage } from '../api/client';
import { LoadingSkeleton, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import StudentAuthImage from '../student/StudentAuthImage';

const DAYS_SHORT = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export default function TeacherDashboardPage() {
  useDocumentTitle('Teacher Dashboard | Aurelia Campus');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiClient.get('/teacher-portal/dashboard')
      .then((res) => { if (active) setData(res.data?.data || null); })
      .catch((err) => { if (active) setError(extractErrorMessage(err, 'Failed to load teacher dashboard')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  if (loading) return <LoadingSkeleton rows={6} />;
  if (error) return <StatusAlert error={error} />;
  if (!data) return null;

  const todayFormatted = data.todayDate
    ? new Date(`${data.todayDate}T00:00:00`).toLocaleDateString(undefined, {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      })
    : new Date().toLocaleDateString();

  return (
    <div className="d-flex flex-column gap-4">
      {/* Premium Educator Welcome Hero Banner */}
      <section className="student-hero-banner p-4">
        <div className="row g-3 align-items-center">
          <div className="col-lg-8 d-flex align-items-center gap-3 gap-md-4">
            <StudentAuthImage photoUrl={data.photoUrl} name={data.fullName} size={76} />
            <div className="min-width-0">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                <span className="badge rounded-pill" style={{ backgroundColor: 'rgba(214, 185, 120, 0.22)', color: '#D6B978', border: '1px solid rgba(214, 185, 120, 0.45)' }}>
                  {data.departmentName} • {data.employeeCode}
                </span>
                <span className="small text-white-50">{todayFormatted}</span>
              </div>
              <h1 className="h3 fw-bold mb-1" style={{ color: '#ffffff' }}>
                Welcome, {data.fullName}
              </h1>
              <div className="d-flex flex-wrap gap-3 small" style={{ color: 'rgba(255,255,255,0.85)' }}>
                <span><strong>Role:</strong> {data.designation}</span>
                <span><strong>Classes:</strong> {(data.assignedClasses || []).join(', ') || 'Unassigned'}</span>
                <span><strong>Subjects:</strong> {(data.assignedSubjects || []).join(', ') || '—'}</span>
              </div>
            </div>
          </div>
          <div className="col-lg-4 d-flex flex-wrap justify-content-lg-end gap-2">
            <Link to="/teacher/attendance" className="btn btn-sm rounded-pill px-3 fw-semibold" style={{ backgroundColor: 'rgba(255,255,255,0.14)', color: '#fff', border: '1px solid rgba(255,255,255,0.28)' }}>
              Mark Attendance
            </Link>
            <Link to="/teacher/evaluations" className="btn btn-sm rounded-pill px-3 fw-semibold" style={{ backgroundColor: '#D6B978', color: '#102744' }}>
              Review Submissions ({data.pendingAssignmentsToReview || 0})
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive KPI Cards — Every card navigates cleanly */}
      <div className="row g-3">
        <div className="col-6 col-md-4 col-xl-2">
          <Link to="/teacher/students" className="text-decoration-none d-block h-100">
            <div className="student-kpi-card p-3 h-100 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-secondary fw-semibold">Assigned Students</span>
                <Users size={18} style={{ color: '#1E5EFF' }} />
              </div>
              <div className="h4 fw-bold text-navy mb-1">{data.totalAssignedStudents}</div>
              <div className="text-secondary" style={{ fontSize: '0.73rem' }}>{(data.assignedClasses || []).length} assigned class(es)</div>
            </div>
          </Link>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <Link to="/teacher/timetable" className="text-decoration-none d-block h-100">
            <div className="student-kpi-card p-3 h-100 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-secondary fw-semibold">Today&apos;s Classes</span>
                <Clock3 size={18} style={{ color: '#16A36A' }} />
              </div>
              <div className="h4 fw-bold text-navy mb-1">{data.todayClassesCount}</div>
              <div className="text-secondary" style={{ fontSize: '0.73rem' }}>{(data.weeklyTimetable || []).length} weekly lectures</div>
            </div>
          </Link>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <Link to="/teacher/evaluations" className="text-decoration-none d-block h-100">
            <div className="student-kpi-card p-3 h-100 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-secondary fw-semibold">Pending Reviews</span>
                <ClipboardCheck size={18} style={{ color: '#E9A23B' }} />
              </div>
              <div className="h4 fw-bold text-navy mb-1">{data.pendingAssignmentsToReview}</div>
              <div className="text-secondary" style={{ fontSize: '0.73rem' }}>Awaiting evaluation</div>
            </div>
          </Link>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <Link to="/teacher/attendance" className="text-decoration-none d-block h-100">
            <div className="student-kpi-card p-3 h-100 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-secondary fw-semibold">Pending Attendance</span>
                <CalendarCheck2 size={18} style={{ color: data.pendingAttendanceCount > 0 ? '#DC4545' : '#16A36A' }} />
              </div>
              <div className="h4 fw-bold text-navy mb-1">{data.pendingAttendanceCount}</div>
              <div className="text-secondary" style={{ fontSize: '0.73rem' }}>Class(es) due today</div>
            </div>
          </Link>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <Link to="/teacher/examinations" className="text-decoration-none d-block h-100">
            <div className="student-kpi-card p-3 h-100 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-secondary fw-semibold">Upcoming Exams</span>
                <FileCheck2 size={18} style={{ color: '#1E5EFF' }} />
              </div>
              <div className="h4 fw-bold text-navy mb-1">{data.upcomingExaminationsCount}</div>
              <div className="text-secondary" style={{ fontSize: '0.73rem' }}>Marks & schedules</div>
            </div>
          </Link>
        </div>

        <div className="col-6 col-md-4 col-xl-2">
          <Link to="/teacher/notifications" className="text-decoration-none d-block h-100">
            <div className="student-kpi-card p-3 h-100 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="small text-secondary fw-semibold">Unread Alerts</span>
                <Megaphone size={18} style={{ color: '#D6B978' }} />
              </div>
              <div className="h4 fw-bold text-navy mb-1">{data.unreadNotifications}</div>
              <div className="text-secondary" style={{ fontSize: '0.73rem' }}>Inbox & notices</div>
            </div>
          </Link>
        </div>
      </div>

      {/* Quick Actions Strip */}
      <div className="card-enterprise p-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
        <span className="small fw-bold text-navy text-uppercase">Quick Faculty Actions</span>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/teacher/attendance" className="btn btn-sm btn-outline-primary rounded-pill px-3 d-inline-flex align-items-center gap-1">
            <CalendarCheck2 size={14} /> Attendance Roll
          </Link>
          <Link to="/teacher/homework" className="btn btn-sm btn-outline-primary rounded-pill px-3 d-inline-flex align-items-center gap-1">
            <ClipboardList size={14} /> Publish Homework
          </Link>
          <Link to="/teacher/marks" className="btn btn-sm btn-outline-primary rounded-pill px-3 d-inline-flex align-items-center gap-1">
            <Award size={14} /> Enter Marks
          </Link>
          <Link to="/teacher/materials" className="btn btn-sm btn-outline-primary rounded-pill px-3 d-inline-flex align-items-center gap-1">
            <FolderUp size={14} /> Upload Notes
          </Link>
          <Link to="/teacher/lessons" className="btn btn-sm btn-outline-primary rounded-pill px-3 d-inline-flex align-items-center gap-1">
            <BookMarked size={14} /> Lesson Planner
          </Link>
        </div>
      </div>

      {/* Today's Timetable + Weekly Teaching Snapshot */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h2 className="h5 fw-bold mb-0">Today&apos;s Teaching Schedule</h2>
                <div className="text-secondary small">Assigned lectures & classrooms</div>
              </div>
              <Link to="/teacher/timetable" className="btn btn-sm btn-outline-primary rounded-pill d-inline-flex align-items-center gap-1">
                Full Timetable <ArrowRight size={14} />
              </Link>
            </div>
            {(data.todayTimetable || []).length === 0 ? (
              <div className="text-secondary small py-4 text-center surface-soft rounded-3">
                No lectures scheduled for today — view weekly timetable for upcoming sessions.
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {data.todayTimetable.map((slot) => (
                  <div key={slot.id} className="d-flex align-items-center justify-content-between p-3 rounded-3 surface-soft border">
                    <div>
                      <div className="fw-semibold text-navy">{slot.subjectName}</div>
                      <div className="text-secondary small">{slot.className} • Sec {slot.sectionName} • Room {slot.roomNumber || '—'}</div>
                    </div>
                    <div className="text-end">
                      <span className="badge bg-primary bg-opacity-10 text-primary mb-1">Period {slot.periodNumber}</span>
                      <div className="small fw-semibold text-navy">{String(slot.startTime).slice(0, 5)} – {String(slot.endTime).slice(0, 5)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h2 className="h5 fw-bold mb-0">Weekly Teaching Matrix</h2>
                <div className="text-secondary small">Monday to Saturday lecture distribution</div>
              </div>
              <Link to="/teacher/classes" className="btn btn-sm btn-outline-primary rounded-pill d-inline-flex align-items-center gap-1">
                My Classes <ArrowRight size={14} />
              </Link>
            </div>
            <div className="d-flex flex-column gap-2">
              {DAYS_SHORT.map((day) => {
                const daySlots = (data.weeklyTimetable || []).filter((s) => String(s.dayOfWeek).toUpperCase().startsWith(day));
                return (
                  <div key={day} className="d-flex align-items-center justify-content-between p-2 px-3 rounded-3 surface-soft border">
                    <span className="badge bg-navy text-gold" style={{ minWidth: 52 }}>{day}</span>
                    <div className="flex-grow-1 mx-3 small text-truncate text-navy fw-medium">
                      {daySlots.length === 0 ? (
                        <span className="text-secondary">Prep & Evaluation Block</span>
                      ) : (
                        daySlots.map((s) => `${s.subjectName} (${s.className})`).join(' • ')
                      )}
                    </div>
                    <span className="small text-secondary fw-semibold">{daySlots.length} period(s)</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Pending Evaluations & Announcements & Messages & Events */}
      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 fw-bold mb-0 d-flex align-items-center gap-2"><ClipboardCheck size={18} className="text-warning" /> Pending Assignment Reviews</h2>
              <Link to="/teacher/evaluations" className="small text-decoration-none fw-semibold">Evaluate all</Link>
            </div>
            {(data.pendingEvaluations || []).length === 0 ? (
              <div className="text-secondary small py-3 text-center">All student submissions have been evaluated.</div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {data.pendingEvaluations.map((ev) => (
                  <Link key={ev.submissionId} to="/teacher/evaluations" className="text-decoration-none p-3 rounded-3 surface-soft border d-flex justify-content-between align-items-center">
                    <div>
                      <div className="fw-semibold text-navy small">{ev.studentName} — {ev.homeworkTitle}</div>
                      <div className="text-secondary" style={{ fontSize: '0.75rem' }}>{ev.className} • {ev.subjectName}</div>
                    </div>
                    <StatusBadge status={ev.status} />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 fw-bold mb-0 d-flex align-items-center gap-2"><MessageSquareText size={18} className="text-primary" /> Recent Messages & Notices</h2>
              <Link to="/teacher/communication" className="small text-decoration-none fw-semibold">Open Inbox</Link>
            </div>
            <div className="d-flex flex-column gap-2">
              {(data.recentMessages || []).slice(0, 3).map((m) => (
                <div key={m.id} className="p-2 px-3 rounded-3 surface-soft border">
                  <div className="d-flex justify-content-between small">
                    <span className="fw-semibold text-navy">{m.senderName}</span>
                    {!m.read && <span className="badge text-bg-primary">New</span>}
                  </div>
                  <div className="small text-secondary text-truncate">{m.subject}</div>
                </div>
              ))}
              {(data.recentAnnouncements || []).slice(0, 2).map((a) => (
                <div key={a.id} className="p-2 px-3 rounded-3 border bg-gold-soft">
                  <div className="fw-semibold small text-navy">{a.title}</div>
                  <div className="text-secondary text-truncate" style={{ fontSize: '0.76rem' }}>{a.content}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="col-12">
          <div className="card-enterprise p-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 fw-bold mb-0 d-flex align-items-center gap-2"><CalendarDays size={18} className="text-primary" /> Upcoming Examinations & Events</h2>
              <Link to="/teacher/events" className="small text-decoration-none fw-semibold">School Calendar</Link>
            </div>
            <div className="row g-3">
              {(data.upcomingExaminations || []).slice(0, 2).map((ex) => (
                <div key={ex.id} className="col-md-3">
                  <Link to="/teacher/examinations" className="text-decoration-none d-block p-3 rounded-3 surface-soft border h-100">
                    <StatusBadge status={ex.examType} />
                    <div className="fw-bold text-navy small mt-2">{ex.name}</div>
                    <div className="text-secondary" style={{ fontSize: '0.74rem' }}>{ex.startDate} → {ex.endDate}</div>
                  </Link>
                </div>
              ))}
              {(data.upcomingEvents || []).slice(0, 2).map((ev) => (
                <div key={ev.id} className="col-md-3">
                  <Link to="/teacher/events" className="text-decoration-none d-block p-3 rounded-3 surface-soft border h-100">
                    <StatusBadge status={ev.eventType} />
                    <div className="fw-bold text-navy small mt-2">{ev.title}</div>
                    <div className="text-secondary" style={{ fontSize: '0.74rem' }}>{ev.venue || 'Campus Hall'} • {ev.startDatetime ? new Date(ev.startDatetime).toLocaleDateString() : ''}</div>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
