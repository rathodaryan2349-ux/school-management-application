import React, { useEffect, useState } from 'react';
import { Award, Calendar, CheckCircle2, ClipboardList, Download, Search, Upload, User } from 'lucide-react';
import apiClient, { extractErrorMessage } from '../api/client';
import { EmptyState, LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const ALLOWED_EXT_RE = /\.(pdf|docx?|png|jpe?g)$/i;

export default function StudentHomeworkPage() {
  useDocumentTitle('Homework & Assignments | Student Portal');
  const [assignments, setAssignments] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [textMap, setTextMap] = useState({});
  const [fileMap, setFileMap] = useState({});
  const [submittingId, setSubmittingId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [hwRes, subRes] = await Promise.all([
        apiClient.get('/homework/my'),
        apiClient.get('/academics/subjects'),
      ]);
      const list = hwRes.data?.data || [];
      setAssignments(list);
      setSubjects(subRes.data?.data || []);
      const txt = {};
      list.forEach((h) => {
        if (h.submission?.submissionText) txt[h.id] = h.submission.submissionText;
      });
      setTextMap(txt);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load assignments'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleFilePick = (hwId, e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setFileMap((p) => ({ ...p, [hwId]: null }));
      return;
    }
    if (!ALLOWED_EXT_RE.test(file.name)) {
      setError('Allowed formats: PDF, DOC, DOCX, PNG, JPG, JPEG.');
      e.target.value = '';
      setFileMap((p) => ({ ...p, [hwId]: null }));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Attachment file size must not exceed 10MB.');
      e.target.value = '';
      setFileMap((p) => ({ ...p, [hwId]: null }));
      return;
    }
    setFileMap((p) => ({ ...p, [hwId]: file }));
  };

  const handleSubmit = async (e, hw) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const textVal = (textMap[hw.id] || '').trim();
    const fileVal = fileMap[hw.id] || null;
    if (!textVal && !fileVal) {
      setError('Please enter written notes or attach an assignment file (PDF, DOCX, or Image).');
      return;
    }
    setSubmittingId(hw.id);
    try {
      const fd = new FormData();
      if (textVal) fd.append('submissionText', textVal);
      if (fileVal) fd.append('file', fileVal);
      await apiClient.post(`/homework/${hw.id}/submit`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccess(`Assignment "${hw.title}" submitted cleanly.`);
      setEditingId(null);
      setFileMap((p) => ({ ...p, [hw.id]: null }));
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Assignment submission failed'));
    } finally {
      setSubmittingId(null);
    }
  };

  const downloadBlob = async (url, filename) => {
    try {
      const res = await apiClient.get(url, { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setError(extractErrorMessage(err, 'Attachment download failed'));
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  const filtered = assignments.filter((hw) => {
    const matchStatus = statusFilter === 'ALL' || hw.status === statusFilter;
    const matchSubject = subjectFilter === 'ALL' || hw.subjectId === subjectFilter;
    const q = search.trim().toLowerCase();
    const matchQ = !q || hw.title.toLowerCase().includes(q) || hw.description.toLowerCase().includes(q) || hw.subjectName.toLowerCase().includes(q);
    return matchStatus && matchSubject && matchQ;
  });

  return (
    <div>
      <PageHeader title="Homework & Assignments" subtitle="Track class deadlines, submit documents or photos, and view teacher marks & feedback." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="card-enterprise p-3 mb-4">
        <div className="row g-2 align-items-center">
          <div className="col-md-4">
            <div className="input-group input-group-sm">
              <span className="input-group-text surface-soft"><Search size={14} /></span>
              <input className="form-control" placeholder="Search assignments..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="col-md-4 d-flex flex-wrap gap-1">
            {['ALL', 'PENDING', 'SUBMITTED', 'CHECKED', 'OVERDUE'].map((st) => (
              <button key={st} type="button" className={`filter-pill ${statusFilter === st ? 'active' : ''}`} onClick={() => setStatusFilter(st)}>
                {st}
              </button>
            ))}
          </div>
          <div className="col-md-4">
            <select className="form-select form-select-sm" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
              <option value="ALL">All Subjects</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No assignments match filters" description="Adjust status or subject filters to view other homework." />
      ) : (
        <div className="row g-3">
          {filtered.map((hw) => {
            const sub = hw.submission;
            const showForm = !sub || editingId === hw.id || sub.resubmissionAllowed;
            return (
              <div className="col-lg-6" key={hw.id}>
                <div className="card-enterprise p-4 h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <span className="badge bg-gold-soft text-navy">{hw.subjectName}</span>
                      <StatusBadge status={hw.status} />
                    </div>
                    <h2 className="h5 fw-bold mb-1 d-flex align-items-center gap-2">
                      <ClipboardList size={18} className="text-primary flex-shrink-0" /> {hw.title}
                    </h2>
                    <div className="d-flex flex-wrap gap-3 small text-secondary mb-2">
                      <span><User size={13} className="me-1" />{hw.teacherName}</span>
                      <span><Calendar size={13} className="me-1" />Issued: {hw.assignedDate}</span>
                      <span className={hw.overdue ? 'text-danger fw-bold' : ''}>Due: {hw.dueDate}</span>
                    </div>
                    <p className="small text-secondary mb-3">{hw.description}</p>

                    {hw.attachmentUrl && (
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm rounded-pill mb-3 d-inline-flex align-items-center gap-1"
                        onClick={() => downloadBlob(`/homework/${hw.id}/download`, `assignment-${hw.id}`)}
                      >
                        <Download size={13} /> Download Question Attachment
                      </button>
                    )}
                  </div>

                  <div className="pt-3 border-top">
                    {sub && (
                      <div className="p-3 rounded-3 surface-soft border mb-3 small">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="fw-bold text-success d-inline-flex align-items-center gap-1">
                            <CheckCircle2 size={14} /> Submitted {sub.submittedAt ? new Date(sub.submittedAt).toLocaleString() : ''}
                          </span>
                          <StatusBadge status={sub.status} />
                        </div>
                        {sub.submissionText && <div className="text-navy mb-1"><strong>Your Note:</strong> {sub.submissionText}</div>}
                        {sub.attachmentUrl && (
                          <button
                            type="button"
                            className="btn btn-link btn-sm p-0 text-decoration-none d-inline-flex align-items-center gap-1"
                            onClick={() => downloadBlob(`/homework/submissions/${sub.id}/download`, `my-submission-${sub.id}`)}
                          >
                            <Download size={13} /> Download My Submitted File
                          </button>
                        )}
                        {sub.score != null && (
                          <div className="mt-2 pt-2 border-top d-flex flex-wrap justify-content-between gap-2">
                            <span className="fw-bold text-primary d-inline-flex align-items-center gap-1">
                              <Award size={14} /> Score: {sub.score} / {hw.maxScore}
                            </span>
                            {sub.resubmissionAllowed && <span className="badge text-bg-warning">Resubmission Authorized</span>}
                          </div>
                        )}
                        {sub.teacherFeedback && (
                          <div className="mt-1 text-secondary"><strong>Teacher Feedback:</strong> {sub.teacherFeedback}</div>
                        )}
                        {hw.canSubmit && !showForm && (
                          <button type="button" className="btn btn-outline-primary btn-sm rounded-pill mt-2" onClick={() => setEditingId(hw.id)}>
                            Edit Submission Before Deadline
                          </button>
                        )}
                      </div>
                    )}

                    {hw.canSubmit && showForm && (
                      <form onSubmit={(e) => handleSubmit(e, hw)} className="d-flex flex-column gap-2">
                        <textarea
                          rows="2"
                          className="form-control form-control-sm"
                          placeholder="Enter written answer or submission notes..."
                          value={textMap[hw.id] || ''}
                          onChange={(e) => setTextMap((p) => ({ ...p, [hw.id]: e.target.value }))}
                        />
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                          <label className="small text-secondary d-flex align-items-center gap-2 mb-0">
                            <Upload size={14} className="text-primary" />
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                              className="form-control form-control-sm"
                              onChange={(e) => handleFilePick(hw.id, e)}
                            />
                          </label>
                          <div className="d-flex gap-2">
                            {editingId === hw.id && (
                              <button type="button" className="btn btn-outline-secondary btn-sm rounded-pill" onClick={() => setEditingId(null)}>
                                Cancel
                              </button>
                            )}
                            <button type="submit" className="btn btn-royal btn-sm rounded-pill px-3" disabled={submittingId === hw.id}>
                              {submittingId === hw.id ? 'Uploading...' : (sub ? 'Update Submission' : 'Submit Assignment')}
                            </button>
                          </div>
                        </div>
                        <div className="text-muted" style={{ fontSize: '0.7rem' }}>Accepted: PDF, DOC, DOCX, PNG, JPG (max 10MB)</div>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
