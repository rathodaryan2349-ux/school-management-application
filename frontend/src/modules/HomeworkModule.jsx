import React, { useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EmptyState, LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';

export default function HomeworkModule() {
  const { hasAnyRole } = useAuth();
  const [homeworkList, setHomeworkList] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [activeHomeworkId, setActiveHomeworkId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [hwForm, setHwForm] = useState({ classId: '', subjectId: '', title: '', description: '', dueDate: '' });
  const [subTextMap, setSubTextMap] = useState({});
  const [subFileMap, setSubFileMap] = useState({});

  const canPublish = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TEACHER');
  const isStudent = hasAnyRole('STUDENT');

  const load = async () => {
    setLoading(true);
    try {
      const [hwRes, matRes, clsRes, subRes] = await Promise.all([
        apiClient.get('/homework'),
        apiClient.get('/academics/materials'),
        apiClient.get('/academics/classes'),
        apiClient.get('/academics/subjects'),
      ]);
      setHomeworkList(hwRes.data?.data || []);
      setMaterials(matRes.data?.data || []);
      setClasses(clsRes.data?.data || []);
      setSubjects(subRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load homework'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const createHomework = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post('/homework', hwForm);
      setSuccess('Homework published to class');
      setHwForm({ classId: '', subjectId: '', title: '', description: '', dueDate: '' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to create homework'));
    }
  };

  const viewSubmissions = async (homeworkId) => {
    setActiveHomeworkId(homeworkId);
    try {
      const res = await apiClient.get(`/homework/${homeworkId}/submissions`);
      setSubmissions(res.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load submissions'));
    }
  };

  const submitWork = async (e, homeworkId) => {
    e.preventDefault();
    setError('');
    try {
      const fd = new FormData();
      const textVal = subTextMap[homeworkId] || '';
      const fileVal = subFileMap[homeworkId] || null;
      if (textVal) fd.append('submissionText', textVal);
      if (fileVal) fd.append('file', fileVal);
      await apiClient.post(`/homework/${homeworkId}/submit`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccess('Assignment submitted');
      setSubTextMap((prev) => ({ ...prev, [homeworkId]: '' }));
      setSubFileMap((prev) => ({ ...prev, [homeworkId]: null }));
      e.target.reset();
    } catch (err) {
      setError(extractErrorMessage(err, 'Submission failed'));
    }
  };

  const gradeSubmission = async (submissionId) => {
    try {
      await apiClient.patch(`/homework/submissions/${submissionId}/grade`, { score: 10, feedback: 'Well done' });
      setSuccess('Submission graded');
      if (activeHomeworkId) viewSubmissions(activeHomeworkId);
    } catch (err) {
      setError(extractErrorMessage(err, 'Grading failed'));
    }
  };

  const nameById = (list, id) => list.find((i) => i.id === id)?.name || '—';

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Homework, Assignments & Study Materials" subtitle="Publish assignments, collect student submissions, and share learning resources." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {canPublish && (
        <div className="card-enterprise p-4 mb-4">
          <h2 className="h5 fw-bold mb-3">Assign Homework</h2>
          <form onSubmit={createHomework} className="row g-3">
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Class *</label>
              <select className="form-select" required value={hwForm.classId} onChange={(e) => setHwForm({ ...hwForm, classId: e.target.value })}>
                <option value="">Select Class...</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Subject *</label>
              <select className="form-select" required value={hwForm.subjectId} onChange={(e) => setHwForm({ ...hwForm, subjectId: e.target.value })}>
                <option value="">Select Subject...</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Title *</label>
              <input className="form-control" required value={hwForm.title} onChange={(e) => setHwForm({ ...hwForm, title: e.target.value })} />
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Due Date *</label>
              <input type="date" className="form-control" required value={hwForm.dueDate} onChange={(e) => setHwForm({ ...hwForm, dueDate: e.target.value })} />
            </div>
            <div className="col-12">
              <label className="form-label small fw-semibold">Instructions *</label>
              <textarea className="form-control" rows="2" required value={hwForm.description} onChange={(e) => setHwForm({ ...hwForm, description: e.target.value })} />
            </div>
            <div className="col-12">
              <button className="btn btn-royal" type="submit">Publish Homework</button>
            </div>
          </form>
        </div>
      )}

      {homeworkList.length === 0 ? (
        <EmptyState title="No homework assigned" description="Published class assignments will appear here." />
      ) : (
        <div className="row g-3">
          {homeworkList.map((hw) => (
            <div className="col-md-6" key={hw.id}>
              <div className="card-enterprise p-4 h-100">
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <span className="badge bg-gold-soft text-navy">{nameById(classes, hw.classId)} &bull; {nameById(subjects, hw.subjectId)}</span>
                  <StatusBadge status={hw.status} />
                </div>
                <h3 className="h5 fw-bold">{hw.title}</h3>
                <p className="small text-secondary">{hw.description}</p>
                <div className="small text-muted mb-3">Due: {hw.dueDate} | Max Score: {hw.maxScore}</div>

                {canPublish && (
                  <button className="btn btn-outline-primary btn-sm" onClick={() => viewSubmissions(hw.id)}>
                    View Submissions
                  </button>
                )}

                {isStudent && (
                  <form onSubmit={(e) => submitWork(e, hw.id)} className="pt-2 border-top d-flex flex-column gap-2">
                    <textarea
                      className="form-control form-control-sm"
                      placeholder="Your answer or notes..."
                      value={subTextMap[hw.id] || ''}
                      onChange={(e) => setSubTextMap((prev) => ({ ...prev, [hw.id]: e.target.value }))}
                    />
                    <input
                      type="file"
                      className="form-control form-control-sm"
                      onChange={(e) => setSubFileMap((prev) => ({ ...prev, [hw.id]: e.target.files?.[0] || null }))}
                    />
                    <button className="btn btn-royal btn-sm align-self-start" type="submit">Submit Assignment</button>
                  </form>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeHomeworkId && (
        <div className="card-enterprise p-4 mt-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h5 fw-bold mb-0">Student Submissions ({submissions.length})</h2>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => setActiveHomeworkId(null)}>Close</button>
          </div>
          {submissions.length === 0 ? (
            <div className="small text-secondary">No submissions received yet.</div>
          ) : (
            <div className="list-group list-group-flush">
              {submissions.map((sub) => (
                <div className="list-group-item px-0 d-flex justify-content-between align-items-center" key={sub.id}>
                  <div>
                    <div className="fw-semibold small">Student ID: {sub.studentId} <StatusBadge status={sub.status} /></div>
                    <div className="small text-secondary">{sub.submissionText}</div>
                  </div>
                  {sub.status !== 'CHECKED' && (
                    <button className="btn btn-outline-success btn-sm" onClick={() => gradeSubmission(sub.id)}>Mark Checked (10/10)</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {materials.length > 0 && (
        <div className="card-enterprise p-4 mt-4">
          <h2 className="h5 fw-bold mb-3">Study Materials</h2>
          <div className="row g-2">
            {materials.map((m) => (
              <div className="col-md-4" key={m.id}>
                <div className="p-3 rounded-3 border surface-soft">
                  <div className="fw-semibold small text-navy">{m.title}</div>
                  <div className="small text-secondary">{m.resourceType}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
