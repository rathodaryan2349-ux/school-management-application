import React, { useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';

export default function ExaminationsModule() {
  const { hasAnyRole } = useAuth();
  const [exams, setExams] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [reportCard, setReportCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [examForm, setExamForm] = useState({ name: '', examType: 'TERM', startDate: '', endDate: '', description: '' });
  const [markForm, setMarkForm] = useState({ studentId: '', subjectId: '', theoryMarks: 0, practicalMarks: 0, internalMarks: 0, maxMarks: 100 });

  const canManageExams = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL');
  const canEnterMarks = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER');

  const load = async () => {
    setLoading(true);
    try {
      const reqs = [
        apiClient.get('/examinations'),
        apiClient.get('/academics/subjects'),
        canEnterMarks ? apiClient.get('/students', { params: { size: 100 } }) : apiClient.get('/students/my'),
      ];
      const [examRes, subRes, stuRes] = await Promise.all(reqs);
      const examList = examRes.data?.data || [];
      setExams(examList);
      setSubjects(subRes.data?.data || []);
      const stuList = canEnterMarks ? (stuRes.data?.data?.content || []) : (stuRes.data?.data || []);
      setStudents(stuList);
      if (examList.length > 0 && !selectedExamId) setSelectedExamId(examList[0].id);
      if (stuList.length > 0 && !selectedStudentId) setSelectedStudentId(stuList[0].id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load examinations'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const createExam = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post('/examinations', examForm);
      setSuccess('Examination created');
      setExamForm({ name: '', examType: 'TERM', startDate: '', endDate: '', description: '' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to create examination'));
    }
  };

  const togglePublish = async (exam) => {
    try {
      await apiClient.patch(`/examinations/${exam.id}/publish`, null, { params: { published: !exam.published } });
      setSuccess(`Results ${!exam.published ? 'published' : 'unpublished'}`);
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update publication status'));
    }
  };

  const saveMark = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post(`/examinations/${selectedExamId}/marks`, [
        { ...markForm, absent: false, verified: true, remarks: 'Recorded via ERP' },
      ]);
      setSuccess('Marks recorded and grade calculated');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save marks'));
    }
  };

  const loadReportCard = async () => {
    if (!selectedExamId || !selectedStudentId) return;
    setError('');
    setReportCard(null);
    try {
      const res = await apiClient.get('/results/report-card', {
        params: { examinationId: selectedExamId, studentId: selectedStudentId },
      });
      setReportCard(res.data?.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load report card'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Examinations, Marks & Report Cards" subtitle="Schedule examinations, enter subject marks, verify grades, and publish student report cards." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {canManageExams && (
        <div className="card-enterprise p-4 mb-4">
          <h2 className="h5 fw-bold mb-3">Create Examination</h2>
          <form onSubmit={createExam} className="row g-2 align-items-end">
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Exam Name *</label>
              <input className="form-control form-control-sm" required placeholder="e.g. Mid-Term Assessment 2026" value={examForm.name} onChange={(e) => setExamForm({ ...examForm, name: e.target.value })} />
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Type</label>
              <select className="form-select form-select-sm" value={examForm.examType} onChange={(e) => setExamForm({ ...examForm, examType: e.target.value })}>
                <option value="TERM">Term</option>
                <option value="UNIT">Unit Test</option>
                <option value="FINAL">Final</option>
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Start *</label>
              <input type="date" className="form-control form-control-sm" required value={examForm.startDate} onChange={(e) => setExamForm({ ...examForm, startDate: e.target.value })} />
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">End *</label>
              <input type="date" className="form-control form-control-sm" required value={examForm.endDate} onChange={(e) => setExamForm({ ...examForm, endDate: e.target.value })} />
            </div>
            <div className="col-md-2 d-grid">
              <button className="btn btn-royal btn-sm" type="submit">Create</button>
            </div>
          </form>
        </div>
      )}

      {/* Examinations List */}
      <div className="card-enterprise overflow-hidden mb-4">
        <div className="p-3 border-bottom surface-soft fw-bold small text-navy">Examinations</div>
        {exams.length === 0 ? (
          <div className="p-4 text-secondary small">No examinations scheduled yet.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-enterprise mb-0">
              <thead><tr><th>Name</th><th>Type</th><th>Dates</th><th>Status</th>{canManageExams && <th className="text-end">Action</th>}</tr></thead>
              <tbody>
                {exams.map((ex) => (
                  <tr key={ex.id}>
                    <td className="fw-semibold text-navy">{ex.name}</td>
                    <td>{ex.examType}</td>
                    <td className="small">{ex.startDate} to {ex.endDate}</td>
                    <td><StatusBadge status={ex.published ? 'PUBLISHED' : 'DRAFT'} /></td>
                    {canManageExams && (
                      <td className="text-end">
                        <button className="btn btn-outline-primary btn-sm" onClick={() => togglePublish(ex)}>
                          {ex.published ? 'Unpublish' : 'Publish Results'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Marks Entry */}
      {canEnterMarks && exams.length > 0 && (
        <div className="card-enterprise p-4 mb-4">
          <h2 className="h5 fw-bold mb-3">Marks Entry</h2>
          <form onSubmit={saveMark} className="row g-2 align-items-end">
            <div className="col-md-3">
              <label className="form-label small">Student *</label>
              <select className="form-select form-select-sm" required value={markForm.studentId} onChange={(e) => setMarkForm({ ...markForm, studentId: e.target.value })}>
                <option value="">Student...</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.admissionNumber})</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small">Subject *</label>
              <select className="form-select form-select-sm" required value={markForm.subjectId} onChange={(e) => setMarkForm({ ...markForm, subjectId: e.target.value })}>
                <option value="">Subject...</option>
                {subjects.map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
              </select>
            </div>
            <div className="col-md-1">
              <label className="form-label small">Theory</label>
              <input type="number" className="form-control form-control-sm" value={markForm.theoryMarks} onChange={(e) => setMarkForm({ ...markForm, theoryMarks: Number(e.target.value) })} />
            </div>
            <div className="col-md-1">
              <label className="form-label small">Practical</label>
              <input type="number" className="form-control form-control-sm" value={markForm.practicalMarks} onChange={(e) => setMarkForm({ ...markForm, practicalMarks: Number(e.target.value) })} />
            </div>
            <div className="col-md-1">
              <label className="form-label small">Internal</label>
              <input type="number" className="form-control form-control-sm" value={markForm.internalMarks} onChange={(e) => setMarkForm({ ...markForm, internalMarks: Number(e.target.value) })} />
            </div>
            <div className="col-md-1">
              <label className="form-label small">Max</label>
              <input type="number" className="form-control form-control-sm" value={markForm.maxMarks} onChange={(e) => setMarkForm({ ...markForm, maxMarks: Number(e.target.value) })} />
            </div>
            <div className="col-md-2 d-grid">
              <button className="btn btn-royal btn-sm" type="submit">Save Marks</button>
            </div>
          </form>
        </div>
      )}

      {/* Report Card Viewer */}
      <div className="card-enterprise p-4">
        <h2 className="h5 fw-bold mb-3">Report Card Viewer</h2>
        <div className="row g-2 align-items-end mb-3">
          <div className="col-md-5">
            <label className="form-label small">Examination</label>
            <select className="form-select form-select-sm" value={selectedExamId} onChange={(e) => setSelectedExamId(e.target.value)}>
              <option value="">Select Exam...</option>
              {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.name}</option>)}
            </select>
          </div>
          <div className="col-md-5">
            <label className="form-label small">Student</label>
            <select className="form-select form-select-sm" value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}>
              <option value="">Select Student...</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.admissionNumber})</option>)}
            </select>
          </div>
          <div className="col-md-2 d-grid">
            <button className="btn btn-outline-primary btn-sm" onClick={loadReportCard}>Load Card</button>
          </div>
        </div>

        {reportCard && (
          <div className="border rounded-3 p-3 surface-soft">
            <div className="d-flex justify-content-between flex-wrap gap-2 mb-3">
              <div>
                <div className="fw-bold text-navy">{reportCard.studentName} ({reportCard.admissionNumber})</div>
                <div className="small text-secondary">{reportCard.examinationName}</div>
              </div>
              <div className="text-end">
                <div className="fw-bold text-primary fs-5">{reportCard.percentage}% ({reportCard.overallGrade})</div>
                <div className="small text-secondary">Total: {reportCard.totalMarks} / {reportCard.maxMarks}</div>
              </div>
            </div>
            <table className="table table-sm table-enterprise mb-0">
              <thead><tr><th>Subject</th><th>Theory</th><th>Practical</th><th>Internal</th><th>Total</th><th>Grade</th></tr></thead>
              <tbody>
                {reportCard.subjects.map((sub) => (
                  <tr key={sub.subjectId}>
                    <td className="fw-semibold">{sub.subjectName}</td>
                    <td>{sub.theoryMarks}</td>
                    <td>{sub.practicalMarks}</td>
                    <td>{sub.internalMarks}</td>
                    <td className="fw-bold">{sub.totalMarks}/{sub.maxMarks}</td>
                    <td><span className="badge text-bg-primary">{sub.grade}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
