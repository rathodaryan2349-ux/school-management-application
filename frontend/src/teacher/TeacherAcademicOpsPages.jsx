import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BookMarked,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  Download,
  Edit3,
  FileUp,
  FolderUp,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import apiClient, { extractErrorMessage } from '../api/client';
import { EmptyState, LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const DAYS_ORDER = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

export function TeacherTimetablePage() {
  useDocumentTitle('Timetable | Teacher Portal');
  const [dashboard, setDashboard] = useState(null);
  const [viewMode, setViewMode] = useState('WEEKLY');
  const [selectedDay, setSelectedDay] = useState(() => {
    const d = new Date().getDay();
    return d >= 1 && d <= 6 ? DAYS_ORDER[d - 1] : 'MONDAY';
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient.get('/teacher-portal/dashboard')
      .then((res) => setDashboard(res.data?.data || null))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load teaching timetable')))
      .finally(() => setLoading(false));
  }, []);

  const todayFull = useMemo(() => {
    const d = new Date().getDay();
    return d >= 1 && d <= 6 ? DAYS_ORDER[d - 1] : null;
  }, []);

  if (loading) return <LoadingSkeleton rows={5} />;

  const slots = dashboard?.weeklyTimetable || [];
  const daysToRender = viewMode === 'DAILY' ? [selectedDay] : DAYS_ORDER;

  return (
    <div>
      <PageHeader
        title="My Teaching Timetable"
        subtitle="Monday to Saturday assigned class schedule with room allocations."
        actions={
          <div className="btn-group btn-group-sm">
            <button type="button" className={`btn ${viewMode === 'WEEKLY' ? 'btn-royal' : 'btn-outline-secondary'}`} onClick={() => setViewMode('WEEKLY')}>
              Weekly View
            </button>
            <button type="button" className={`btn ${viewMode === 'DAILY' ? 'btn-royal' : 'btn-outline-secondary'}`} onClick={() => setViewMode('DAILY')}>
              Daily View
            </button>
          </div>
        }
      />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      {viewMode === 'DAILY' && (
        <div className="d-flex flex-wrap gap-2 mb-3">
          {DAYS_ORDER.map((day) => (
            <button
              key={day}
              type="button"
              className={`filter-pill ${selectedDay === day ? 'active' : ''}`}
              onClick={() => setSelectedDay(day)}
            >
              {day.slice(0, 3)}
            </button>
          ))}
        </div>
      )}

      {slots.length === 0 ? (
        <EmptyState title="No timetable slots assigned" description="Your class schedule will appear once published by the academic office." />
      ) : (
        <div className="row g-4">
          {daysToRender.map((day) => {
            const daySlots = slots
              .filter((s) => String(s.dayOfWeek).toUpperCase().startsWith(day.slice(0, 3)))
              .sort((a, b) => a.periodNumber - b.periodNumber);
            const isToday = day === todayFull;
            return (
              <div key={day} className={viewMode === 'DAILY' ? 'col-12' : 'col-md-6 col-xl-4'}>
                <div className={`card-enterprise p-4 h-100 ${isToday ? 'border border-primary border-2' : ''}`}>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h2 className="h6 fw-bold mb-0 text-navy">{day}</h2>
                    {isToday && <span className="badge bg-royal text-white">Today</span>}
                  </div>
                  {daySlots.length === 0 ? (
                    <div className="small text-secondary py-3 surface-soft rounded-3 text-center">No lectures scheduled</div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {daySlots.map((slot) => (
                        <div key={slot.id} className="p-3 rounded-3 surface-soft border d-flex justify-content-between align-items-center">
                          <div>
                            <div className="fw-semibold small text-navy">{slot.subjectName}</div>
                            <div className="text-secondary" style={{ fontSize: '0.75rem' }}>
                              {slot.className} • Sec {slot.sectionName} • Room {slot.roomNumber || '—'}
                            </div>
                          </div>
                          <div className="text-end">
                            <span className="badge bg-primary bg-opacity-10 text-primary mb-1">P{slot.periodNumber}</span>
                            <div className="small fw-semibold text-navy" style={{ fontSize: '0.76rem' }}>
                              {String(slot.startTime).slice(0, 5)}–{String(slot.endTime).slice(0, 5)}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function TeacherHomeworkPage() {
  useDocumentTitle('Homework & Assignments | Teacher Portal');
  const [allocations, setAllocations] = useState([]);
  const [homeworks, setHomeworks] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    classId: '',
    subjectId: '',
    title: '',
    description: '',
    assignedDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
    maxScore: '20',
    status: 'PUBLISHED',
  });
  const [file, setFile] = useState(null);
  const hwFileRef = React.useRef(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [clsRes, hwRes] = await Promise.all([
        apiClient.get('/teacher-portal/classes'),
        apiClient.get('/teacher-portal/homework'),
      ]);
      const allocs = clsRes.data?.data || [];
      setAllocations(allocs);
      setHomeworks(hwRes.data?.data || []);
      if (!form.classId && allocs.length > 0) {
        setForm((prev) => ({
          ...prev,
          classId: allocs[0].classId,
          subjectId: allocs[0].subjectId,
        }));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load homework assignments'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const uniqueClasses = useMemo(() => {
    const map = new Map();
    allocations.forEach((a) => {
      if (!map.has(a.classId)) map.set(a.classId, a.className);
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [allocations]);

  const subjectsForClass = useMemo(() => {
    return allocations.filter((a) => a.classId === form.classId);
  }, [allocations, form.classId]);

  const resetForm = () => {
    setEditingId(null);
    setFile(null);
    if (hwFileRef.current) hwFileRef.current.value = '';
    setForm((prev) => ({
      ...prev,
      title: '',
      description: '',
      assignedDate: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      maxScore: '20',
      status: 'PUBLISHED',
    }));
  };

  const handleHwFilePick = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) { setFile(null); return; }
    if (!/\.(pdf|docx?|png|jpe?g|webp)$/i.test(picked.name)) {
      setError('Allowed assignment attachment formats: PDF, DOC, DOCX, PNG, JPG, JPEG, WebP.');
      e.target.value = '';
      setFile(null);
      return;
    }
    if (picked.size > 10 * 1024 * 1024) {
      setError('Assignment attachment must not exceed 10MB.');
      e.target.value = '';
      setFile(null);
      return;
    }
    setFile(picked);
  };

  const handleSave = async (e, targetStatus = form.status) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (form.assignedDate && form.dueDate && form.dueDate < form.assignedDate) {
      setError('Submission deadline cannot be before issue date.');
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('classId', form.classId);
      fd.append('subjectId', form.subjectId);
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('assignedDate', form.assignedDate);
      fd.append('dueDate', form.dueDate);
      fd.append('maxScore', form.maxScore || '20');
      fd.append('status', targetStatus);
      if (file) fd.append('file', file);

      if (editingId) {
        await apiClient.put(`/homework/${editingId}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        setSuccess('Assignment updated cleanly.');
      } else {
        await apiClient.post('/homework/with-attachment', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
        setSuccess(targetStatus === 'DRAFT' ? 'Saved as draft.' : 'Assignment published to class students!');
      }
      resetForm();
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save assignment'));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (hw, nextStatus) => {
    setError('');
    setSuccess('');
    try {
      await apiClient.patch(`/homework/${hw.id}/status`, null, { params: { status: nextStatus } });
      setSuccess(`Assignment status updated to ${nextStatus}.`);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to change assignment status'));
    }
  };

  const startEdit = (hw) => {
    setEditingId(hw.id);
    setForm({
      classId: hw.classId,
      subjectId: hw.subjectId,
      title: hw.title,
      description: hw.description,
      assignedDate: hw.assignedDate || new Date().toISOString().slice(0, 10),
      dueDate: hw.dueDate,
      maxScore: String(hw.maxScore || 20),
      status: hw.status || 'PUBLISHED',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filtered = homeworks.filter((h) => statusFilter === 'ALL' || h.status === statusFilter);

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div>
      <PageHeader
        title="Homework & Assignments"
        subtitle="Create, draft, publish with PDF/DOCX/image attachments, and track class submission rates."
      />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {/* Assignment Form */}
      <form className="card-enterprise p-4 mb-4" onSubmit={(e) => handleSave(e, form.status)}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="h5 fw-bold mb-0 d-flex align-items-center gap-2">
            <Plus size={18} className="text-primary" /> {editingId ? 'Edit Assignment' : 'Create New Assignment'}
          </h2>
          {editingId && (
            <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill" onClick={resetForm}>Cancel Edit</button>
          )}
        </div>
        <div className="row g-3">
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Class *</label>
            <select
              className="form-select"
              required
              value={form.classId}
              onChange={(e) => {
                const nextCls = e.target.value;
                const firstSub = allocations.find((a) => a.classId === nextCls)?.subjectId || '';
                setForm({ ...form, classId: nextCls, subjectId: firstSub });
              }}
            >
              {uniqueClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Subject *</label>
            <select className="form-select" required value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
              {subjectsForClass.map((s) => <option key={s.subjectId} value={s.subjectId}>{s.subjectName}</option>)}
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label small fw-semibold">Assignment Title *</label>
            <input className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Coordinate Geometry Worksheet #4" />
          </div>
          <div className="col-md-12">
            <label className="form-label small fw-semibold">Detailed Instructions *</label>
            <textarea className="form-control" rows={3} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Issue Date</label>
            <input type="date" className="form-control" value={form.assignedDate} onChange={(e) => setForm({ ...form, assignedDate: e.target.value })} />
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Submission Deadline *</label>
            <input type="date" className="form-control" required value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </div>
          <div className="col-md-2">
            <label className="form-label small fw-semibold">Max Marks</label>
            <input type="number" min="1" max="500" className="form-control" value={form.maxScore} onChange={(e) => setForm({ ...form, maxScore: e.target.value })} />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">Attach Brief (PDF/DOCX/Image)</label>
            <input ref={hwFileRef} type="file" className="form-control" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp" onChange={handleHwFilePick} />
          </div>
        </div>
        <div className="mt-3 d-flex flex-wrap justify-content-end gap-2">
          <button type="button" className="btn btn-outline-secondary rounded-pill px-3" disabled={saving} onClick={(e) => handleSave(e, 'DRAFT')}>
            Save as Draft
          </button>
          <button type="submit" className="btn btn-royal rounded-pill px-4 d-inline-flex align-items-center gap-2" disabled={saving}>
            <FileUp size={15} /> {saving ? 'Saving...' : editingId ? 'Update & Publish' : 'Publish Assignment'}
          </button>
        </div>
      </form>

      {/* Filters & List */}
      <div className="d-flex flex-wrap gap-2 mb-3">
        {['ALL', 'PUBLISHED', 'DRAFT', 'ARCHIVED'].map((st) => (
          <button key={st} type="button" className={`filter-pill ${statusFilter === st ? 'active' : ''}`} onClick={() => setStatusFilter(st)}>
            {st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No assignments match this filter" description="Create a new assignment above or switch filters." />
      ) : (
        <div className="d-flex flex-column gap-3">
          {filtered.map((hw) => (
            <div key={hw.id} className="card-enterprise p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                <div>
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                    <span className="badge bg-primary bg-opacity-10 text-primary">{hw.className} • {hw.subjectName}</span>
                    <StatusBadge status={hw.status} />
                  </div>
                  <h3 className="h5 fw-bold text-navy mb-0">{hw.title}</h3>
                </div>
                <div className="text-end small">
                  <div><strong>Due:</strong> {hw.dueDate}</div>
                  <div className="text-secondary">Submissions: {hw.submittedCount}/{hw.totalClassStudents} • Evaluated: {hw.evaluatedCount}</div>
                </div>
              </div>
              <p className="small text-secondary mb-3">{hw.description}</p>
              <div className="d-flex flex-wrap gap-2">
                <button type="button" className="btn btn-sm btn-outline-primary rounded-pill d-inline-flex align-items-center gap-1" onClick={() => startEdit(hw)}>
                  <Edit3 size={13} /> Edit
                </button>
                {hw.status === 'DRAFT' && (
                  <button type="button" className="btn btn-sm btn-outline-success rounded-pill" onClick={() => toggleStatus(hw, 'PUBLISHED')}>
                    Publish Now
                  </button>
                )}
                {hw.status !== 'ARCHIVED' && (
                  <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill d-inline-flex align-items-center gap-1" onClick={() => toggleStatus(hw, 'ARCHIVED')}>
                    <Archive size={13} /> Archive
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TeacherEvaluationPage() {
  useDocumentTitle('Assignment Evaluation | Teacher Portal');
  const [queue, setQueue] = useState([]);
  const [classes, setClasses] = useState([]);
  const [classFilter, setClassFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [activeEval, setActiveEval] = useState(null);
  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [resubmissionAllowed, setResubmissionAllowed] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async (cid = classFilter, st = statusFilter) => {
    setLoading(true);
    try {
      const [clsRes, qRes] = await Promise.all([
        classes.length ? Promise.resolve({ data: { data: classes } }) : apiClient.get('/academics/my-classes'),
        apiClient.get('/teacher-portal/evaluations', {
          params: {
            ...(cid ? { classId: cid } : {}),
            ...(st ? { status: st } : {}),
          },
        }),
      ]);
      setClasses(clsRes.data?.data || []);
      setQueue(qRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load submission queue'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load('', ''); }, []);

  const openModal = (item) => {
    setActiveEval(item);
    setScore(item.score != null ? String(item.score) : '');
    setFeedback(item.teacherFeedback || '');
    setResubmissionAllowed(Boolean(item.resubmissionAllowed));
  };

  const downloadSubmission = async (item) => {
    setError('');
    try {
      const res = await apiClient.get(`/homework/submissions/${item.submissionId}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `submission-${item.admissionNumber}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, 'No file attachment available or failed to download'));
    }
  };

  const submitEvaluation = async (e) => {
    e.preventDefault();
    if (!activeEval) return;
    const numeric = Number(score);
    const maxVal = Number(activeEval.maxScore || 100);
    if (Number.isNaN(numeric) || numeric < 0 || numeric > maxVal) {
      setError(`Score must be between 0 and ${maxVal}.`);
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await apiClient.patch(`/homework/submissions/${activeEval.submissionId}/grade`, {
        score: numeric,
        feedback,
        resubmissionAllowed,
      });
      setActiveEval(null);
      setSuccess(resubmissionAllowed ? 'Resubmission requested and student notified.' : 'Submission evaluated and graded cleanly.');
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save evaluation'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Assignment Evaluation Queue"
        subtitle="Inspect student submissions, download uploaded work, assign scores, and request resubmissions."
      />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="card-enterprise p-3 mb-4 d-flex flex-wrap gap-2 align-items-center">
        <select className="form-select form-select-sm" style={{ maxWidth: 220 }} value={classFilter} onChange={(e) => { setClassFilter(e.target.value); load(e.target.value, statusFilter); }}>
          <option value="">All Classes</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <div className="d-flex flex-wrap gap-1">
          {[
            { v: '', label: 'All' },
            { v: 'SUBMITTED', label: 'Pending Review' },
            { v: 'CHECKED', label: 'Evaluated' },
            { v: 'RESUBMIT_REQUESTED', label: 'Resubmit Requested' },
          ].map((opt) => (
            <button key={opt.v || 'ALL'} type="button" className={`filter-pill ${statusFilter === opt.v ? 'active' : ''}`} onClick={() => { setStatusFilter(opt.v); load(classFilter, opt.v); }}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : queue.length === 0 ? (
        <EmptyState title="No submissions in queue" description="Student assignment submissions will appear here for evaluation." />
      ) : (
        <div className="card-enterprise p-0 overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Assignment</th>
                  <th>Submitted At</th>
                  <th>Status</th>
                  <th>Marks</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((item) => (
                  <tr key={item.submissionId}>
                    <td className="small">
                      <div className="fw-semibold text-navy">{item.studentName}</div>
                      <div className="text-secondary">{item.admissionNumber}</div>
                    </td>
                    <td className="small">
                      <div className="fw-semibold">{item.homeworkTitle}</div>
                      <div className="text-secondary">{item.className} • {item.subjectName}</div>
                    </td>
                    <td className="small text-secondary">{item.submittedAt ? new Date(item.submittedAt).toLocaleString() : '—'}</td>
                    <td><StatusBadge status={item.status} /></td>
                    <td className="small fw-bold">{item.score != null ? `${item.score}/${item.maxScore}` : `— / ${item.maxScore}`}</td>
                    <td className="text-end d-flex justify-content-end gap-2">
                      {item.attachmentUrl && (
                        <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill" onClick={() => downloadSubmission(item)}>
                          <Download size={13} />
                        </button>
                      )}
                      <button type="button" className="btn btn-sm btn-royal rounded-pill px-3" onClick={() => openModal(item)}>
                        Evaluate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeEval && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex="-1" role="dialog">
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content rounded-4 border-0 shadow-lg" onSubmit={submitEvaluation}>
              <div className="modal-header">
                <div>
                  <h2 className="h5 fw-bold mb-0">{activeEval.studentName}</h2>
                  <div className="small text-secondary">{activeEval.homeworkTitle} (Max {activeEval.maxScore})</div>
                </div>
                <button type="button" className="btn-close" onClick={() => setActiveEval(null)} />
              </div>
              <div className="modal-body d-flex flex-column gap-3">
                {activeEval.submissionText && (
                  <div className="p-3 rounded-3 surface-soft border small">
                    <div className="text-secondary mb-1 fw-semibold">Student Response Notes:</div>
                    {activeEval.submissionText}
                  </div>
                )}
                <div>
                  <label className="form-label small fw-semibold">Score (Max {activeEval.maxScore}) *</label>
                  <input type="number" step="0.5" min="0" max={activeEval.maxScore} required className="form-control" value={score} onChange={(e) => setScore(e.target.value)} />
                </div>
                <div>
                  <label className="form-label small fw-semibold">Teacher Feedback</label>
                  <textarea className="form-control" rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Constructive review remarks..." />
                </div>
                <div className="form-check">
                  <input id="resubmitCheck" type="checkbox" className="form-check-input" checked={resubmissionAllowed} onChange={(e) => setResubmissionAllowed(e.target.checked)} />
                  <label htmlFor="resubmitCheck" className="form-check-label small fw-semibold">
                    Allow / Request Student Resubmission
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill" onClick={() => setActiveEval(null)}>Cancel</button>
                <button type="submit" className="btn btn-sm btn-royal rounded-pill px-4" disabled={saving}>
                  {saving ? 'Saving...' : 'Publish Evaluation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function TeacherStudyMaterialsPage() {
  useDocumentTitle('Study Materials | Teacher Portal');
  const [allocations, setAllocations] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [form, setForm] = useState({
    classId: '',
    subjectId: '',
    title: '',
    chapterName: '',
    resourceType: 'PDF_NOTES',
    videoUrl: '',
    description: '',
  });
  const [file, setFile] = useState(null);
  const matFileRef = React.useRef(null);
  const [matSearch, setMatSearch] = useState('');
  const [matStatusFilter, setMatStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [clsRes, matRes] = await Promise.all([
        apiClient.get('/teacher-portal/classes'),
        apiClient.get('/academics/materials'),
      ]);
      const allocs = clsRes.data?.data || [];
      setAllocations(allocs);
      setMaterials(matRes.data?.data || []);
      if (!form.classId && allocs.length > 0) {
        setForm((prev) => ({ ...prev, classId: allocs[0].classId, subjectId: allocs[0].subjectId }));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load study materials'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const uniqueClasses = useMemo(() => {
    const m = new Map();
    allocations.forEach((a) => { if (!m.has(a.classId)) m.set(a.classId, a.className); });
    return Array.from(m.entries()).map(([id, name]) => ({ id, name }));
  }, [allocations]);

  const subjectsForClass = allocations.filter((a) => a.classId === form.classId);

  const handleMaterialFilePick = (e) => {
    const picked = e.target.files?.[0];
    if (!picked) { setFile(null); return; }
    if (!/\.(pdf|docx?|png|jpe?g|webp)$/i.test(picked.name)) {
      setError('Allowed study material formats: PDF, DOC, DOCX, PNG, JPG, JPEG, WebP.');
      e.target.value = '';
      setFile(null);
      return;
    }
    if (picked.size > 10 * 1024 * 1024) {
      setError('Study material file must not exceed 10MB.');
      e.target.value = '';
      setFile(null);
      return;
    }
    setFile(picked);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF, DOCX, or image resource file.');
      return;
    }
    setUploading(true);
    setError('');
    setSuccess('');
    try {
      const fd = new FormData();
      fd.append('classId', form.classId);
      fd.append('subjectId', form.subjectId);
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('resourceType', form.resourceType);
      fd.append('chapterName', form.chapterName);
      fd.append('videoUrl', form.videoUrl);
      fd.append('file', file);
      await apiClient.post('/academics/materials', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setSuccess('Study material uploaded and published to Student Portal.');
      setForm((prev) => ({ ...prev, title: '', chapterName: '', videoUrl: '', description: '' }));
      setFile(null);
      if (matFileRef.current) matFileRef.current.value = '';
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Upload failed'));
    } finally {
      setUploading(false);
    }
  };

  const toggleArchive = async (m) => {
    const next = m.status === 'ARCHIVED' ? 'PUBLISHED' : 'ARCHIVED';
    try {
      await apiClient.put(`/academics/materials/${m.id}`, { status: next });
      setSuccess(`Resource marked as ${next}.`);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Update failed'));
    }
  };

  const handleDownload = async (m) => {
    try {
      const res = await apiClient.get(`/academics/materials/${m.id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${m.title.replace(/\s+/g, '_')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, 'Download failed'));
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div>
      <PageHeader
        title="Study Materials & Digital Notes"
        subtitle="Upload chapter-wise PDF notes, DOCX sheets, images, and recorded lecture links directly to Student Portals."
      />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <form className="card-enterprise p-4 mb-4" onSubmit={handleUpload}>
        <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><FolderUp size={18} className="text-primary" /> Upload New Study Resource</h2>
        <div className="row g-3">
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Class *</label>
            <select className="form-select" required value={form.classId} onChange={(e) => {
              const cid = e.target.value;
              setForm({ ...form, classId: cid, subjectId: allocations.find((a) => a.classId === cid)?.subjectId || '' });
            }}>
              {uniqueClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Subject *</label>
            <select className="form-select" required value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
              {subjectsForClass.map((s) => <option key={s.subjectId} value={s.subjectId}>{s.subjectName}</option>)}
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label small fw-semibold">Material Title *</label>
            <input className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Quadratic Formula Reference Guide" />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">Chapter Name</label>
            <input className="form-control" value={form.chapterName} onChange={(e) => setForm({ ...form, chapterName: e.target.value })} placeholder="Chapter 4: Quadratics" />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">Resource Type</label>
            <select className="form-select" value={form.resourceType} onChange={(e) => setForm({ ...form, resourceType: e.target.value })}>
              <option value="PDF_NOTES">PDF Notes</option>
              <option value="WORKSHEET">Worksheet / DOCX</option>
              <option value="VIDEO_LECTURE">Video Lecture + Notes</option>
              <option value="IMAGE">Diagram / Image</option>
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">Optional Lecture URL</label>
            <input type="url" className="form-control" value={form.videoUrl} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} placeholder="https://..." />
          </div>
          <div className="col-md-8">
            <label className="form-label small fw-semibold">Description / Learning Guide</label>
            <input className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">Document File (PDF/DOCX/Image) *</label>
            <input ref={matFileRef} type="file" required className="form-control" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp" onChange={handleMaterialFilePick} />
          </div>
        </div>
        <div className="mt-3 d-flex justify-content-end">
          <button type="submit" className="btn btn-royal rounded-pill px-4" disabled={uploading}>
            {uploading ? 'Uploading...' : 'Publish Material'}
          </button>
        </div>
      </form>

      <div className="card-enterprise p-3 mb-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div className="d-flex flex-wrap gap-1">
          {['ALL', 'PUBLISHED', 'ARCHIVED'].map((st) => (
            <button key={st} type="button" className={`filter-pill ${matStatusFilter === st ? 'active' : ''}`} onClick={() => setMatStatusFilter(st)}>{st}</button>
          ))}
        </div>
        <input className="form-control form-control-sm" style={{ maxWidth: 260 }} placeholder="Search study materials..." value={matSearch} onChange={(e) => setMatSearch(e.target.value)} />
      </div>

      {materials.filter((m) => (matStatusFilter === 'ALL' || (m.status || 'PUBLISHED') === matStatusFilter) && (!matSearch.trim() || m.title.toLowerCase().includes(matSearch.trim().toLowerCase()) || (m.chapterName || '').toLowerCase().includes(matSearch.trim().toLowerCase()))).length === 0 ? (
        <EmptyState title="No study materials match" description="Upload notes above or clear search filters." />
      ) : (
        <div className="row g-3">
          {materials.filter((m) => (matStatusFilter === 'ALL' || (m.status || 'PUBLISHED') === matStatusFilter) && (!matSearch.trim() || m.title.toLowerCase().includes(matSearch.trim().toLowerCase()) || (m.chapterName || '').toLowerCase().includes(matSearch.trim().toLowerCase()))).map((m) => (
            <div key={m.id} className="col-md-6">
              <div className="card-enterprise p-4 h-100 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="badge bg-primary bg-opacity-10 text-primary">{m.resourceType}</span>
                    <StatusBadge status={m.status || 'PUBLISHED'} />
                  </div>
                  <h3 className="h6 fw-bold text-navy mb-1">{m.title}</h3>
                  {m.chapterName && <div className="small text-primary fw-semibold mb-1">{m.chapterName}</div>}
                  <p className="small text-secondary mb-3">{m.description || 'Resource document'}</p>
                </div>
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-sm btn-outline-primary rounded-pill d-inline-flex align-items-center gap-1" onClick={() => handleDownload(m)}>
                    <Download size={13} /> Download
                  </button>
                  <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill" onClick={() => toggleArchive(m)}>
                    {m.status === 'ARCHIVED' ? 'Republish' : 'Archive'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function TeacherLessonPlanningPage() {
  useDocumentTitle('Lesson Planning | Teacher Portal');
  const [allocations, setAllocations] = useState([]);
  const [plans, setPlans] = useState([]);
  const [scopeFilter, setScopeFilter] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    classId: '',
    subjectId: '',
    chapterName: '',
    topic: '',
    learningObjectives: '',
    teachingMethodology: '',
    requiredResources: '',
    plannedDate: new Date().toISOString().slice(0, 10),
    planScope: 'DAILY',
    status: 'PLANNED',
    teacherNotes: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async (scope = scopeFilter) => {
    setLoading(true);
    try {
      const [clsRes, lpRes] = await Promise.all([
        apiClient.get('/teacher-portal/classes'),
        apiClient.get('/teacher-portal/lesson-plans', { params: scope ? { scope } : {} }),
      ]);
      const allocs = clsRes.data?.data || [];
      setAllocations(allocs);
      setPlans(lpRes.data?.data || []);
      if (!form.classId && allocs.length > 0) {
        setForm((prev) => ({ ...prev, classId: allocs[0].classId, subjectId: allocs[0].subjectId }));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load lesson plans'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(''); }, []);

  const uniqueClasses = useMemo(() => {
    const m = new Map();
    allocations.forEach((a) => { if (!m.has(a.classId)) m.set(a.classId, a.className); });
    return Array.from(m.entries()).map(([id, name]) => ({ id, name }));
  }, [allocations]);

  const subjectsForClass = allocations.filter((a) => a.classId === form.classId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      if (editingId) {
        await apiClient.put(`/teacher-portal/lesson-plans/${editingId}`, form);
        setSuccess('Lesson plan updated.');
      } else {
        await apiClient.post('/teacher-portal/lesson-plans', form);
        setSuccess('Lesson plan created cleanly.');
      }
      setEditingId(null);
      setForm((prev) => ({ ...prev, chapterName: '', topic: '', learningObjectives: '', teachingMethodology: '', requiredResources: '', teacherNotes: '' }));
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save lesson plan'));
    } finally {
      setSaving(false);
    }
  };

  const removePlan = async (id) => {
    try {
      await apiClient.delete(`/teacher-portal/lesson-plans/${id}`);
      setSuccess('Lesson plan deleted.');
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not delete lesson plan'));
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div>
      <PageHeader
        title="Lesson Planning Workspace"
        subtitle="Manage daily, weekly, and monthly chapter delivery plans, objectives, and resources."
      />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <form className="card-enterprise p-4 mb-4" onSubmit={handleSubmit}>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="h5 fw-bold mb-0 d-flex align-items-center gap-2"><BookMarked size={18} className="text-primary" /> {editingId ? 'Edit Lesson Plan' : 'Create Lesson Plan'}</h2>
          {editingId && <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill" onClick={() => setEditingId(null)}>Cancel</button>}
        </div>
        <div className="row g-3">
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Class *</label>
            <select className="form-select" required value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value, subjectId: allocations.find((a) => a.classId === e.target.value)?.subjectId || '' })}>
              {uniqueClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Subject *</label>
            <select className="form-select" required value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
              {subjectsForClass.map((s) => <option key={s.subjectId} value={s.subjectId}>{s.subjectName}</option>)}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Scope</label>
            <select className="form-select" value={form.planScope} onChange={(e) => setForm({ ...form, planScope: e.target.value })}>
              <option value="DAILY">Daily</option>
              <option value="WEEKLY">Weekly</option>
              <option value="MONTHLY">Monthly</option>
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-semibold">Planned Date *</label>
            <input type="date" className="form-control" required value={form.plannedDate} onChange={(e) => setForm({ ...form, plannedDate: e.target.value })} />
          </div>
          <div className="col-md-6">
            <label className="form-label small fw-semibold">Chapter Name *</label>
            <input className="form-control" required value={form.chapterName} onChange={(e) => setForm({ ...form, chapterName: e.target.value })} />
          </div>
          <div className="col-md-4">
            <label className="form-label small fw-semibold">Topic *</label>
            <input className="form-control" required value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} />
          </div>
          <div className="col-md-2">
            <label className="form-label small fw-semibold">Status</label>
            <select className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="PLANNED">Planned</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label small fw-semibold">Learning Objectives *</label>
            <textarea className="form-control" rows={2} required value={form.learningObjectives} onChange={(e) => setForm({ ...form, learningObjectives: e.target.value })} />
          </div>
          <div className="col-md-6">
            <label className="form-label small fw-semibold">Teaching Methodology</label>
            <textarea className="form-control" rows={2} value={form.teachingMethodology} onChange={(e) => setForm({ ...form, teachingMethodology: e.target.value })} />
          </div>
          <div className="col-md-6">
            <label className="form-label small fw-semibold">Required Learning Resources</label>
            <input className="form-control" value={form.requiredResources} onChange={(e) => setForm({ ...form, requiredResources: e.target.value })} />
          </div>
          <div className="col-md-6">
            <label className="form-label small fw-semibold">Teacher Reflection Notes</label>
            <input className="form-control" value={form.teacherNotes} onChange={(e) => setForm({ ...form, teacherNotes: e.target.value })} />
          </div>
        </div>
        <div className="mt-3 d-flex justify-content-end">
          <button type="submit" className="btn btn-royal rounded-pill px-4" disabled={saving}>
            {saving ? 'Saving...' : editingId ? 'Update Lesson Plan' : 'Save Lesson Plan'}
          </button>
        </div>
      </form>

      <div className="d-flex flex-wrap gap-2 mb-3">
        {['', 'DAILY', 'WEEKLY', 'MONTHLY'].map((sc) => (
          <button key={sc || 'ALL'} type="button" className={`filter-pill ${scopeFilter === sc ? 'active' : ''}`} onClick={() => { setScopeFilter(sc); load(sc); }}>
            {sc || 'ALL SCOPES'}
          </button>
        ))}
      </div>

      {plans.length === 0 ? (
        <EmptyState title="No lesson plans created" description="Add your first structured lesson plan above." />
      ) : (
        <div className="d-flex flex-column gap-3">
          {plans.map((lp) => (
            <div key={lp.id} className="card-enterprise p-4">
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                <div>
                  <div className="d-flex flex-wrap gap-2 mb-1">
                    <span className="badge bg-primary bg-opacity-10 text-primary">{lp.className} • {lp.subjectName}</span>
                    <span className="badge bg-gold-soft text-navy">{lp.planScope}</span>
                    <StatusBadge status={lp.status} />
                  </div>
                  <h3 className="h5 fw-bold text-navy mb-0">{lp.chapterName} — {lp.topic}</h3>
                </div>
                <span className="small fw-semibold text-secondary">Planned: {lp.plannedDate}</span>
              </div>
              <p className="small text-secondary mb-2"><strong>Objectives:</strong> {lp.learningObjectives}</p>
              {lp.teachingMethodology && <p className="small text-secondary mb-2"><strong>Methodology:</strong> {lp.teachingMethodology}</p>}
              {lp.teacherNotes && <p className="small text-muted mb-3"><em>Notes: {lp.teacherNotes}</em></p>}
              <div className="d-flex gap-2">
                <button type="button" className="btn btn-sm btn-outline-primary rounded-pill" onClick={() => { setEditingId(lp.id); setForm({ ...lp }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                  <Edit3 size={13} className="me-1" /> Edit
                </button>
                <button type="button" className="btn btn-sm btn-outline-danger rounded-pill" onClick={() => removePlan(lp.id)}>
                  <Trash2 size={13} className="me-1" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
