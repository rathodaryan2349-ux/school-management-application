import React, { useEffect, useMemo, useState } from 'react';
import { Award, BarChart3, CheckCircle2, Download, FileCheck2, Save, TrendingUp } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import apiClient, { extractErrorMessage } from '../api/client';
import { EmptyState, LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function TeacherExaminationsPage() {
  useDocumentTitle('Examinations | Teacher Portal');
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient.get('/teacher-portal/examinations')
      .then((res) => setExams(res.data?.data || []))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load examinations')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader
        title="Examinations & Schedules"
        subtitle="Examination windows and timetables relevant to your assigned classes and subjects."
      />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      {exams.length === 0 ? (
        <EmptyState title="No examinations scheduled" description="Authorized exam timetables will appear here." />
      ) : (
        <div className="d-flex flex-column gap-4">
          {exams.map((ex) => (
            <div key={ex.id} className="card-enterprise p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                  <h2 className="h5 fw-bold text-navy mb-1 d-flex align-items-center gap-2">
                    <FileCheck2 size={18} className="text-primary" /> {ex.name}
                  </h2>
                  <div className="small text-secondary">{ex.startDate} to {ex.endDate} {ex.description ? `• ${ex.description}` : ''}</div>
                </div>
                <div className="d-flex gap-2">
                  <StatusBadge status={ex.examType} />
                  <StatusBadge status={ex.published ? 'PUBLISHED' : 'DRAFT'} />
                </div>
              </div>

              {(ex.schedules || []).length === 0 ? (
                <div className="small text-secondary surface-soft p-3 rounded-3">No subject schedules mapped to your classes in this exam yet.</div>
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm align-middle mb-0">
                    <thead>
                      <tr>
                        <th>Date & Time</th>
                        <th>Class</th>
                        <th>Subject</th>
                        <th>Max / Pass Marks</th>
                        <th>Room</th>
                        <th>Marks Entry Access</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ex.schedules.map((sc) => (
                        <tr key={sc.scheduleId}>
                          <td className="small">
                            <strong>{sc.examDate}</strong>
                            <div className="text-secondary">{String(sc.startTime || '').slice(0, 5)} – {String(sc.endTime || '').slice(0, 5)}</div>
                          </td>
                          <td className="small">{sc.className}</td>
                          <td className="small fw-semibold text-navy">{sc.subjectName}</td>
                          <td className="small">{sc.maxMarks} / {sc.passingMarks}</td>
                          <td className="small">{sc.roomNumber || '—'}</td>
                          <td><StatusBadge status={sc.canEnterMarks ? 'ACTIVE' : 'PENDING'} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TeacherMarksGradesPage() {
  useDocumentTitle('Marks & Grades | Teacher Portal');
  const [exams, setExams] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [examId, setExamId] = useState('');
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [sheet, setSheet] = useState(null);
  const [rows, setRows] = useState([]);
  const [confirmSave, setConfirmSave] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    Promise.all([
      apiClient.get('/teacher-portal/examinations'),
      apiClient.get('/teacher-portal/classes'),
    ])
      .then(([exRes, clsRes]) => {
        const exList = exRes.data?.data || [];
        const allocs = clsRes.data?.data || [];
        setExams(exList);
        setAllocations(allocs);
        if (exList.length > 0) setExamId(exList[0].id);
        if (allocs.length > 0) {
          setClassId(allocs[0].classId);
          setSubjectId(allocs[0].subjectId);
        }
      })
      .catch((err) => setError(extractErrorMessage(err, 'Failed to initialize marks sheet')))
      .finally(() => setLoading(false));
  }, []);

  const uniqueClasses = useMemo(() => {
    const m = new Map();
    allocations.forEach((a) => { if (!m.has(a.classId)) m.set(a.classId, a.className); });
    return Array.from(m.entries()).map(([id, name]) => ({ id, name }));
  }, [allocations]);

  const subjectsForClass = allocations.filter((a) => a.classId === classId);

  const loadMarksSheet = async (eId = examId, cId = classId, sId = subjectId) => {
    if (!eId || !cId || !sId) return;
    setError('');
    try {
      const res = await apiClient.get(`/teacher-portal/examinations/${eId}/marks-sheet`, {
        params: { classId: cId, subjectId: sId },
      });
      const data = res.data?.data;
      setSheet(data);
      setRows((data?.rows || []).map((r) => ({ ...r })));
    } catch (err) {
      setSheet(null);
      setRows([]);
      setError(extractErrorMessage(err, 'Unable to load marks sheet for selected class/subject'));
    }
  };

  useEffect(() => {
    if (examId && classId && subjectId) {
      loadMarksSheet(examId, classId, subjectId);
    }
  }, [examId, classId, subjectId]);

  const computeGrade = (total, max) => {
    if (!max || max <= 0) return '—';
    const pct = (total * 100) / max;
    const scales = sheet?.gradeScales || [];
    for (const gs of scales) {
      if (pct >= Number(gs.minPercentage) && pct <= Number(gs.maxPercentage)) return gs.grade;
    }
    return pct >= 35 ? 'PASS' : 'E';
  };

  const updateRowField = (studentId, field, value) => {
    setRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, [field]: value } : r))
    );
  };

  const validateRows = () => {
    for (const r of rows) {
      if (r.absent) continue;
      const th = Number(r.theoryMarks || 0);
      const pr = Number(r.practicalMarks || 0);
      const inM = Number(r.internalMarks || 0);
      const maxM = Number(r.maxMarks || sheet?.defaultMaxMarks || 100);
      if (th < 0 || pr < 0 || inM < 0) {
        return `Negative marks are not permitted for ${r.studentName}.`;
      }
      if (th + pr + inM > maxM) {
        return `Total marks (${th + pr + inM}) exceed maximum (${maxM}) for ${r.studentName}.`;
      }
    }
    return '';
  };

  const saveMarks = async (submitForApproval) => {
    const validationError = validateRows();
    if (validationError) {
      setConfirmSave(false);
      setError(validationError);
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const payload = rows.map((r) => ({
        studentId: r.studentId,
        subjectId,
        theoryMarks: r.absent ? 0 : Number(r.theoryMarks || 0),
        practicalMarks: r.absent ? 0 : Number(r.practicalMarks || 0),
        internalMarks: r.absent ? 0 : Number(r.internalMarks || 0),
        maxMarks: Number(r.maxMarks || sheet?.defaultMaxMarks || 100),
        absent: Boolean(r.absent),
        verified: Boolean(submitForApproval),
        remarks: r.remarks || '',
      }));
      await apiClient.post(`/examinations/${examId}/marks`, payload);
      setConfirmSave(false);
      setSuccess(submitForApproval ? 'Marks submitted for Academic Approval & Publication!' : 'Draft marks saved successfully.');
      await loadMarksSheet();
    } catch (err) {
      setConfirmSave(false);
      setError(extractErrorMessage(err, 'Failed to save marks'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div>
      <PageHeader
        title="Marks & Grades Entry"
        subtitle="Enter theory, practical, and internal assessment scores for assigned subjects with live percentage & grade computation."
      />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="card-enterprise p-3 mb-4">
        <div className="row g-2 align-items-end">
          <div className="col-md-4">
            <label className="form-label small fw-semibold mb-1">Examination</label>
            <select className="form-select form-select-sm" value={examId} onChange={(e) => setExamId(e.target.value)}>
              {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.name}</option>)}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold mb-1">Class</label>
            <select className="form-select form-select-sm" value={classId} onChange={(e) => {
              const cid = e.target.value;
              setClassId(cid);
              setSubjectId(allocations.find((a) => a.classId === cid)?.subjectId || '');
            }}>
              {uniqueClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold mb-1">Assigned Subject</label>
            <select className="form-select form-select-sm" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              {subjectsForClass.map((s) => <option key={s.subjectId} value={s.subjectId}>{s.subjectName}</option>)}
            </select>
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No mark entries loaded" description="Select an examination, class, and your assigned subject above." />
      ) : (
        <div className="card-enterprise p-0 overflow-hidden">
          <div className="p-3 border-bottom d-flex flex-wrap justify-content-between align-items-center gap-2 surface-soft">
            <div className="small fw-bold text-navy">
              {sheet?.examinationName} • Max Marks: {sheet?.defaultMaxMarks}
              {sheet?.published && <span className="badge bg-gold-soft text-navy ms-2">Published Results (Locked)</span>}
            </div>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill px-3" disabled={saving || sheet?.published} onClick={() => saveMarks(false)}>
                Save Draft Marks
              </button>
              <button type="button" className="btn btn-sm btn-royal rounded-pill px-4 d-inline-flex align-items-center gap-1" disabled={saving || sheet?.published} onClick={() => setConfirmSave(true)}>
                <CheckCircle2 size={14} /> Submit for Approval
              </button>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Student</th>
                  <th style={{ width: 95 }}>Theory</th>
                  <th style={{ width: 95 }}>Practical</th>
                  <th style={{ width: 95 }}>Internal</th>
                  <th style={{ width: 85 }}>Max</th>
                  <th>Total / %</th>
                  <th>Grade</th>
                  <th>Absent</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const total = r.absent ? 0 : Number(r.theoryMarks || 0) + Number(r.practicalMarks || 0) + Number(r.internalMarks || 0);
                  const maxM = Number(r.maxMarks || sheet?.defaultMaxMarks || 100);
                  const pct = maxM > 0 ? ((total * 100) / maxM).toFixed(1) : '0.0';
                  const grade = r.absent ? 'AB' : computeGrade(total, maxM);
                  return (
                    <tr key={r.studentId}>
                      <td className="small">
                        <div className="fw-semibold text-navy">{r.studentName}</div>
                        <div className="text-secondary">{r.admissionNumber}</div>
                      </td>
                      <td>
                        <input type="number" min="0" step="0.5" disabled={r.absent} className="form-control form-control-sm" value={r.theoryMarks} onChange={(e) => updateRowField(r.studentId, 'theoryMarks', e.target.value)} />
                      </td>
                      <td>
                        <input type="number" min="0" step="0.5" disabled={r.absent} className="form-control form-control-sm" value={r.practicalMarks} onChange={(e) => updateRowField(r.studentId, 'practicalMarks', e.target.value)} />
                      </td>
                      <td>
                        <input type="number" min="0" step="0.5" disabled={r.absent} className="form-control form-control-sm" value={r.internalMarks} onChange={(e) => updateRowField(r.studentId, 'internalMarks', e.target.value)} />
                      </td>
                      <td>
                        <input type="number" min="1" className="form-control form-control-sm" value={r.maxMarks} onChange={(e) => updateRowField(r.studentId, 'maxMarks', e.target.value)} />
                      </td>
                      <td className="small fw-bold text-navy">{total} / {maxM} ({pct}%)</td>
                      <td><span className="badge bg-gold-soft text-navy">{grade}</span></td>
                      <td>
                        <input type="checkbox" className="form-check-input" checked={Boolean(r.absent)} onChange={(e) => updateRowField(r.studentId, 'absent', e.target.checked)} />
                      </td>
                      <td style={{ minWidth: 140 }}>
                        <input className="form-control form-control-sm" value={r.remarks || ''} onChange={(e) => updateRowField(r.studentId, 'remarks', e.target.value)} placeholder="Remarks..." />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {confirmSave && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex="-1" role="dialog">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4 border-0 shadow-lg">
              <div className="modal-header">
                <h2 className="h5 fw-bold mb-0">Confirm Marks Submission</h2>
                <button type="button" className="btn-close" onClick={() => setConfirmSave(false)} />
              </div>
              <div className="modal-body small">
                Submit marks for <strong>{rows.length}</strong> students in <strong>{sheet?.examinationName}</strong> for academic verification?
                Students only view results after Principal/Admin publication.
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill" onClick={() => setConfirmSave(false)}>Cancel</button>
                <button type="button" className="btn btn-sm btn-royal rounded-pill px-4" disabled={saving} onClick={() => saveMarks(true)}>
                  <Save size={14} className="me-1" /> {saving ? 'Submitting...' : 'Confirm & Submit'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function TeacherAnalyticsPages({ mode = 'CLASS' }) {
  const isStudentMode = mode === 'STUDENT';
  useDocumentTitle(isStudentMode ? 'Student Progress | Teacher Portal' : 'Class Performance | Teacher Portal');
  const [classes, setClasses] = useState([]);
  const [exams, setExams] = useState([]);
  const [classId, setClassId] = useState('');
  const [examId, setExamId] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async (cid = classId, eid = examId) => {
    setLoading(true);
    try {
      const [clsRes, exRes] = await Promise.all([
        classes.length ? Promise.resolve({ data: { data: classes } }) : apiClient.get('/academics/my-classes'),
        exams.length ? Promise.resolve({ data: { data: exams } }) : apiClient.get('/teacher-portal/examinations'),
      ]);
      const cls = clsRes.data?.data || [];
      const exs = exRes.data?.data || [];
      setClasses(cls);
      setExams(exs);
      const effectiveCid = cid || cls[0]?.id || '';
      const effectiveEid = eid || exs[0]?.id || '';
      if (!cid && effectiveCid) setClassId(effectiveCid);
      if (!eid && effectiveEid) setExamId(effectiveEid);

      const res = await apiClient.get('/teacher-portal/analytics', {
        params: {
          ...(effectiveCid ? { classId: effectiveCid } : {}),
          ...(effectiveEid ? { examinationId: effectiveEid } : {}),
        },
      });
      setAnalytics(res.data?.data || null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load performance analytics'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load('', ''); }, []);

  const downloadExport = async (format) => {
    setError('');
    try {
      const res = await apiClient.get(`/teacher-portal/analytics/export.${format}`, {
        params: {
          ...(classId ? { classId } : {}),
          ...(examId ? { examinationId: examId } : {}),
        },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `class-performance.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, `Failed to export ${format.toUpperCase()} report`));
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  const students = (analytics?.students || []).filter((s) =>
    !search.trim() || s.studentName.toLowerCase().includes(search.trim().toLowerCase()) || s.admissionNumber.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div>
      <PageHeader
        title={isStudentMode ? 'Individual Student Progress Tracker' : 'Class Academic Performance Analytics'}
        subtitle={isStudentMode ? 'Compare attendance, assignment completion, and examination scores per learner.' : 'Real database metrics across attendance, homework submission, and subject exam scores.'}
        actions={
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill d-inline-flex align-items-center gap-1" onClick={() => downloadExport('csv')}>
              <Download size={14} /> Excel / CSV
            </button>
            <button type="button" className="btn btn-sm btn-royal rounded-pill d-inline-flex align-items-center gap-1" onClick={() => downloadExport('pdf')}>
              <Download size={14} /> PDF Report
            </button>
          </div>
        }
      />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      <div className="card-enterprise p-3 mb-4">
        <div className="row g-2 align-items-center">
          <div className="col-md-4">
            <select className="form-select form-select-sm" value={classId} onChange={(e) => { setClassId(e.target.value); load(e.target.value, examId); }}>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="col-md-4">
            <select className="form-select form-select-sm" value={examId} onChange={(e) => { setExamId(e.target.value); load(classId, e.target.value); }}>
              {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.name}</option>)}
            </select>
          </div>
          <div className="col-md-4">
            <input className="form-control form-control-sm" placeholder="Filter student..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="row g-3 mb-4">
        <div className="col-6 col-md-3"><div className="card-enterprise p-3"><div className="small text-secondary">Students</div><div className="h4 fw-bold text-navy mb-0">{analytics?.totalStudents || 0}</div></div></div>
        <div className="col-6 col-md-3"><div className="card-enterprise p-3"><div className="small text-secondary">Avg Attendance</div><div className="h4 fw-bold text-success mb-0">{analytics?.averageAttendancePercentage || 0}%</div></div></div>
        <div className="col-6 col-md-3"><div className="card-enterprise p-3"><div className="small text-secondary">Homework Rate</div><div className="h4 fw-bold text-warning mb-0">{analytics?.averageHomeworkCompletionPercentage || 0}%</div></div></div>
        <div className="col-6 col-md-3"><div className="card-enterprise p-3"><div className="small text-secondary">Avg Exam Score</div><div className="h4 fw-bold text-primary mb-0">{analytics?.averageExamPercentage || 0}%</div></div></div>
      </div>

      {/* Charts */}
      <div className="row g-4 mb-4">
        {!isStudentMode && (analytics?.subjectAverages || []).length > 0 && (
          <div className="col-lg-6">
            <div className="card-enterprise p-4 h-100">
              <h2 className="h6 fw-bold text-navy mb-3 d-flex align-items-center gap-2"><BarChart3 size={16} className="text-primary" /> Subject Average (%)</h2>
              <div style={{ width: '100%', height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={analytics.subjectAverages}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="subjectName" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Bar dataKey="averagePercentage" name="Average %" fill="#1E5EFF" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        <div className={!isStudentMode && (analytics?.subjectAverages || []).length > 0 ? 'col-lg-6' : 'col-12'}>
          <div className="card-enterprise p-4 h-100">
            <h2 className="h6 fw-bold text-navy mb-3 d-flex align-items-center gap-2"><TrendingUp size={16} className="text-success" /> Student Comparison (Attendance vs Exam %)</h2>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={students.slice(0, 12)}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="studentName" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="attendancePercentage" name="Attendance %" fill="#16A36A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="examPercentage" name="Exam %" fill="#D6B978" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Student Breakdown Table */}
      <div className="card-enterprise p-0 overflow-hidden">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr>
                <th>Student</th>
                <th>Adm / Roll No</th>
                <th>Attendance %</th>
                <th>Homework Rate</th>
                <th>Submitted</th>
                <th>Exam Score %</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.studentId}>
                  <td className="fw-semibold small text-navy">{s.studentName}</td>
                  <td className="small text-secondary">{s.admissionNumber} (Roll {s.rollNumber || '—'})</td>
                  <td className="small fw-semibold text-success">{s.attendancePercentage}%</td>
                  <td className="small fw-semibold text-primary">{s.homeworkCompletionPercentage}%</td>
                  <td className="small">{s.submittedAssignments} / {s.totalAssignments}</td>
                  <td className="small fw-bold text-navy">{s.examPercentage}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
