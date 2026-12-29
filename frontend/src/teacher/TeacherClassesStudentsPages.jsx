import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Eye, Phone, Search, Users, X } from 'lucide-react';
import apiClient, { extractErrorMessage } from '../api/client';
import { EmptyState, LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import StudentAuthImage from '../student/StudentAuthImage';

export function TeacherClassesPage() {
  useDocumentTitle('My Classes | Teacher Portal');
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient.get('/teacher-portal/classes')
      .then((res) => setClasses(res.data?.data || []))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load assigned classes')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader
        title="My Assigned Classes & Subjects"
        subtitle="Authorized class sections, student counts, periods per week, and class teacher assignments."
      />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      {classes.length === 0 ? (
        <EmptyState title="No classes assigned yet" description="Academic allocations appear here once assigned by Administration." />
      ) : (
        <div className="row g-4">
          {classes.map((cls) => (
            <div key={cls.allocationId} className="col-md-6 col-xl-4">
              <div className="card-enterprise p-4 h-100 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="badge bg-primary bg-opacity-10 text-primary">{cls.classCode} • Sec {cls.sectionName}</span>
                    <span className="badge bg-gold-soft text-navy">{cls.periodsPerWeek} periods/wk</span>
                  </div>
                  <h2 className="h5 fw-bold text-navy mb-1 d-flex align-items-center gap-2">
                    <BookOpen size={18} className="text-primary" /> {cls.subjectName}
                  </h2>
                  <p className="text-secondary small mb-3">{cls.className} ({cls.subjectCode}) • Room {cls.roomNumber || '—'}</p>

                  <div className="surface-soft rounded-3 p-3 small mb-3">
                    <div className="d-flex justify-content-between mb-1">
                      <span className="text-secondary">Enrolled Students</span>
                      <strong className="text-navy">{cls.totalStudents}</strong>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="text-secondary">Class Teacher</span>
                      <strong className="text-navy">{cls.classTeacherName}</strong>
                    </div>
                  </div>
                </div>

                <div className="d-flex flex-wrap gap-2">
                  <Link to="/teacher/students" className="btn btn-sm btn-outline-primary rounded-pill flex-grow-1">
                    Roster
                  </Link>
                  <Link to="/teacher/attendance" className="btn btn-sm btn-outline-secondary rounded-pill flex-grow-1">
                    Attendance
                  </Link>
                  <Link to="/teacher/timetable" className="btn btn-sm btn-royal rounded-pill flex-grow-1">
                    Timetable
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TeacherStudentsPage() {
  useDocumentTitle('My Students | Teacher Portal');
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [classFilter, setClassFilter] = useState('');
  const [search, setSearch] = useState('');
  const [selectedOverview, setSelectedOverview] = useState(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async (cid = classFilter, q = search) => {
    setLoading(true);
    setError('');
    try {
      const [clsRes, stuRes] = await Promise.all([
        classes.length ? Promise.resolve({ data: { data: classes } }) : apiClient.get('/academics/my-classes'),
        apiClient.get('/teacher-portal/students', {
          params: {
            ...(cid ? { classId: cid } : {}),
            ...(q.trim() ? { search: q.trim() } : {}),
          },
        }),
      ]);
      setClasses(clsRes.data?.data || []);
      setStudents(stuRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load assigned students'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load('', ''); }, []);

  const openStudentProfile = async (studentId) => {
    setLoadingOverview(true);
    setError('');
    try {
      const res = await apiClient.get(`/teacher-portal/students/${studentId}/overview`);
      setSelectedOverview(res.data?.data || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load student academic profile'));
    } finally {
      setLoadingOverview(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="My Students Roster"
        subtitle="Only students enrolled in classes allocated to you are accessible under role security."
      />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      <form className="card-enterprise p-3 mb-4" onSubmit={(e) => { e.preventDefault(); load(classFilter, search); }}>
        <div className="row g-2 align-items-center">
          <div className="col-md-5">
            <div className="input-group input-group-sm">
              <span className="input-group-text"><Search size={14} /></span>
              <input
                className="form-control"
                placeholder="Search by student name, admission no, or roll no..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="col-md-4">
            <select className="form-select form-select-sm" value={classFilter} onChange={(e) => { setClassFilter(e.target.value); load(e.target.value, search); }}>
              <option value="">All Assigned Classes</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="col-md-3 d-grid">
            <button type="submit" className="btn btn-sm btn-royal">
              Apply Filter
            </button>
          </div>
        </div>
      </form>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : students.length === 0 ? (
        <EmptyState title="No matching students found" description="Adjust search filters or confirm class assignments." />
      ) : (
        <div className="card-enterprise p-0 overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Adm & Roll No</th>
                  <th>Class / Sec</th>
                  <th>Attendance</th>
                  <th>Latest Exam</th>
                  <th>Guardian Contact</th>
                  <th className="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st) => (
                  <tr key={st.id}>
                    <td>
                      <div className="d-flex align-items-center gap-2">
                        <StudentAuthImage photoUrl={st.photoUrl} name={st.fullName} size={36} />
                        <div>
                          <div className="fw-semibold text-navy small">{st.fullName}</div>
                          <StatusBadge status={st.status} />
                        </div>
                      </div>
                    </td>
                    <td className="small">
                      <div className="fw-semibold">{st.admissionNumber}</div>
                      <div className="text-secondary">Roll: {st.rollNumber || '—'}</div>
                    </td>
                    <td className="small">{st.className} • Sec {st.sectionName}</td>
                    <td className="small fw-semibold text-success">{st.attendancePercentage}%</td>
                    <td className="small fw-semibold text-primary">{st.academicPercentage}%</td>
                    <td className="small">
                      <div>{st.guardianName || '—'}</div>
                      {st.guardianPhone && <div className="text-secondary"><Phone size={11} /> {st.guardianPhone}</div>}
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary rounded-pill d-inline-flex align-items-center gap-1"
                        onClick={() => openStudentProfile(st.id)}
                        disabled={loadingOverview}
                      >
                        <Eye size={14} /> Profile
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Detailed Student Academic Modal */}
      {selectedOverview && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex="-1" role="dialog">
          <div className="modal-dialog modal-lg modal-dialog-scrollable">
            <div className="modal-content rounded-4 border-0 shadow-lg">
              <div className="modal-header border-bottom">
                <div className="d-flex align-items-center gap-3">
                  <StudentAuthImage photoUrl={selectedOverview.photoUrl} name={selectedOverview.fullName} size={48} />
                  <div>
                    <h2 className="h5 fw-bold mb-0 text-navy">{selectedOverview.fullName}</h2>
                    <div className="small text-secondary">
                      {selectedOverview.admissionNumber} • {selectedOverview.className} ({selectedOverview.sectionName}) • Roll {selectedOverview.rollNumber || '—'}
                    </div>
                  </div>
                </div>
                <button type="button" className="btn-close" aria-label="Close" onClick={() => setSelectedOverview(null)} />
              </div>
              <div className="modal-body d-flex flex-column gap-4">
                <div className="row g-2 text-center">
                  <div className="col-3"><div className="p-2 rounded-3 surface-soft"><div className="small text-secondary">Present</div><strong className="text-success">{selectedOverview.presentDays}</strong></div></div>
                  <div className="col-3"><div className="p-2 rounded-3 surface-soft"><div className="small text-secondary">Absent</div><strong className="text-danger">{selectedOverview.absentDays}</strong></div></div>
                  <div className="col-3"><div className="p-2 rounded-3 surface-soft"><div className="small text-secondary">Late</div><strong className="text-warning">{selectedOverview.lateDays}</strong></div></div>
                  <div className="col-3"><div className="p-2 rounded-3 surface-soft"><div className="small text-secondary">Leave</div><strong className="text-primary">{selectedOverview.leaveDays}</strong></div></div>
                </div>

                <div>
                  <h3 className="h6 fw-bold text-navy mb-2">Homework Progress</h3>
                  <div className="table-responsive">
                    <table className="table table-sm small mb-0">
                      <thead><tr><th>Assignment</th><th>Subject</th><th>Due</th><th>Status</th><th>Score</th></tr></thead>
                      <tbody>
                        {(selectedOverview.homeworkHistory || []).map((hw) => (
                          <tr key={hw.homeworkId}>
                            <td>{hw.title}</td>
                            <td>{hw.subjectName}</td>
                            <td>{hw.dueDate}</td>
                            <td><StatusBadge status={hw.status} /></td>
                            <td>{hw.score != null ? `${hw.score}/${hw.maxScore}` : '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h3 className="h6 fw-bold text-navy mb-2">Examination Summary</h3>
                  {(selectedOverview.examResults || []).length === 0 ? (
                    <div className="small text-secondary">No examination marks recorded yet.</div>
                  ) : (
                    selectedOverview.examResults.map((ex) => (
                      <div key={ex.examinationId} className="p-3 rounded-3 surface-soft border mb-2">
                        <div className="d-flex justify-content-between fw-bold small mb-2">
                          <span>{ex.examinationName}</span>
                          <span className="text-primary">{ex.totalMarks}/{ex.maxMarks} ({ex.percentage}%)</span>
                        </div>
                        <div className="d-flex flex-wrap gap-2">
                          {(ex.subjectMarks || []).map((m) => (
                            <span key={m.subjectId} className="badge bg-white text-navy border">
                              {m.subjectName}: {m.totalMarks}/{m.maxMarks} ({m.grade})
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {(selectedOverview.guardians || []).length > 0 && (
                  <div>
                    <h3 className="h6 fw-bold text-navy mb-2">Guardian Contacts</h3>
                    <div className="d-flex flex-wrap gap-2">
                      {selectedOverview.guardians.map((g) => (
                        <div key={g.id} className="p-2 px-3 rounded-3 border small">
                          <strong>{g.fullName}</strong> ({g.relationType}) • {g.phone}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-sm btn-secondary rounded-pill px-4" onClick={() => setSelectedOverview(null)}>
                  <X size={14} className="me-1" /> Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
