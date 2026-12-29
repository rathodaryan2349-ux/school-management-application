import React, { useEffect, useState } from 'react';
import { Award, Calendar, Clock, Download, FileCheck2, Info, MapPin } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import apiClient, { extractErrorMessage } from '../api/client';
import { EmptyState, LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function StudentExaminationsPage() {
  useDocumentTitle('Examinations | Student Portal');
  const [exams, setExams] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [schedules, setSchedules] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiClient.get('/examinations/upcoming'),
      apiClient.get('/academics/subjects'),
      apiClient.get('/announcements'),
    ])
      .then(([exRes, subRes, annRes]) => {
        const list = exRes.data?.data || [];
        setExams(list);
        setSubjects(subRes.data?.data || []);
        setNotices((annRes.data?.data || []).slice(0, 4));
        if (list.length > 0) setSelectedExamId(list[0].id);
      })
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load examinations')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedExamId) return;
    apiClient.get(`/examinations/${selectedExamId}/schedules`)
      .then((res) => setSchedules(res.data?.data || []))
      .catch((err) => setError(extractErrorMessage(err, 'Could not load examination timetable')));
  }, [selectedExamId]);

  if (loading) return <LoadingSkeleton rows={4} />;

  const activeExam = exams.find((e) => e.id === selectedExamId);
  const subjectName = (id) => subjects.find((s) => s.id === id)?.name || 'Subject';

  return (
    <div>
      <PageHeader title="Examinations & Date Sheets" subtitle="Upcoming examination calendar, subject timetables, room numbers, and official instructions." />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      {exams.length === 0 ? (
        <EmptyState title="No upcoming examinations" description="Scheduled examination timetables will appear once published by the examination cell." />
      ) : (
        <>
          <div className="d-flex flex-wrap gap-2 mb-4">
            {exams.map((ex) => (
              <button
                key={ex.id}
                type="button"
                className={`btn btn-sm rounded-pill px-3 ${selectedExamId === ex.id ? 'btn-royal' : 'btn-outline-primary'}`}
                onClick={() => setSelectedExamId(ex.id)}
              >
                {ex.name} ({ex.startDate})
              </button>
            ))}
          </div>

          {activeExam && (
            <div className="card-enterprise p-4 mb-4">
              <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                <div>
                  <span className="badge bg-gold-soft text-navy mb-1">{activeExam.examType} EXAMINATION</span>
                  <h2 className="h5 fw-bold mb-0">{activeExam.name}</h2>
                </div>
                <div className="small text-secondary"><Calendar size={14} className="me-1" />{activeExam.startDate} to {activeExam.endDate}</div>
              </div>
              {activeExam.description && (
                <div className="p-3 rounded-3 surface-soft border small text-navy mt-2 d-flex align-items-start gap-2">
                  <Info size={16} className="text-primary flex-shrink-0 mt-1" />
                  <div><strong>Exam Instructions:</strong> {activeExam.description}</div>
                </div>
              )}
            </div>
          )}

          <div className="card-enterprise overflow-hidden mb-4">
            <div className="p-3 border-bottom surface-soft fw-bold small text-navy d-flex align-items-center gap-2">
              <FileCheck2 size={16} className="text-primary" /> Subject-Wise Examination Timetable ({schedules.length})
            </div>
            <div className="table-responsive">
              <table className="table table-enterprise mb-0">
                <thead><tr><th>Date</th><th>Subject</th><th>Timing</th><th>Room</th><th>Max / Pass Marks</th></tr></thead>
                <tbody>
                  {schedules.length === 0 ? (
                    <tr><td colSpan="5" className="text-center text-secondary small py-4">No subject date-sheet rows added for this class yet.</td></tr>
                  ) : schedules.map((sc) => (
                    <tr key={sc.id}>
                      <td className="fw-semibold text-navy">{sc.examDate}</td>
                      <td className="fw-semibold">{subjectName(sc.subjectId)}</td>
                      <td className="small"><Clock size={13} className="me-1" />{String(sc.startTime || '').slice(0, 5)} – {String(sc.endTime || '').slice(0, 5)}</td>
                      <td className="small"><MapPin size={13} className="me-1" />{sc.roomNumber || 'Exam Hall'}</td>
                      <td className="small">{sc.maxMarks} / {sc.passingMarks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {notices.length > 0 && (
        <div className="card-enterprise p-4">
          <h3 className="h6 fw-bold mb-3">Recent Examination &amp; School Notices</h3>
          <div className="d-flex flex-column gap-2">
            {notices.map((n) => (
              <div key={n.id} className="p-2 px-3 rounded-3 border surface-soft small">
                <div className="d-flex justify-content-between"><strong className="text-navy">{n.title}</strong><StatusBadge status={n.priority} /></div>
                <div className="text-secondary mt-1">{n.content}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function StudentResultsPage() {
  useDocumentTitle('Results & Report Cards | Student Portal');
  const [publishedExams, setPublishedExams] = useState([]);
  const [student, setStudent] = useState(null);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [reportCard, setReportCard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiClient.get('/examinations', { params: { publishedOnly: true } }),
      apiClient.get('/students/my'),
    ])
      .then(([exRes, stRes]) => {
        const exams = exRes.data?.data || [];
        const st = (stRes.data?.data || [])[0] || null;
        setPublishedExams(exams);
        setStudent(st);
        if (exams.length > 0) setSelectedExamId(exams[0].id);
      })
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load published results')))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedExamId || !student?.id) return;
    setError('');
    apiClient.get('/results/report-card', {
      params: { examinationId: selectedExamId, studentId: student.id },
    })
      .then((res) => setReportCard(res.data?.data || null))
      .catch((err) => {
        setReportCard(null);
        setError(extractErrorMessage(err, 'No marks recorded for this examination yet'));
      });
  }, [selectedExamId, student?.id]);

  const downloadPdf = async () => {
    if (!selectedExamId || !student?.id) return;
    try {
      const res = await apiClient.get('/results/report-card/pdf', {
        params: { examinationId: selectedExamId, studentId: student.id },
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report-card-${student.admissionNumber}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, 'Report Card PDF download failed'));
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  const chartData = (reportCard?.subjects || []).map((s) => ({
    name: s.subjectName.length > 14 ? `${s.subjectName.slice(0, 12)}…` : s.subjectName,
    Obtained: Number(s.totalMarks || 0),
  }));

  return (
    <div>
      <PageHeader
        title="Results & Official Report Cards"
        subtitle="Only officially verified and published examination results are displayed here."
        actions={
          reportCard && (
            <button type="button" className="btn btn-royal btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1" onClick={downloadPdf}>
              <Download size={15} /> Download Report Card PDF
            </button>
          )
        }
      />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      {publishedExams.length === 0 ? (
        <EmptyState title="No published results yet" description="Results will unlock here once officially published by the Principal / Examination Office." />
      ) : (
        <>
          <div className="d-flex flex-wrap gap-2 mb-4">
            {publishedExams.map((ex) => (
              <button
                key={ex.id}
                type="button"
                className={`btn btn-sm rounded-pill px-3 ${selectedExamId === ex.id ? 'btn-royal' : 'btn-outline-primary'}`}
                onClick={() => setSelectedExamId(ex.id)}
              >
                {ex.name}
              </button>
            ))}
          </div>

          {reportCard && (
            <>
              <div className="row g-3 mb-4">
                <div className="col-md-4">
                  <div className="card-enterprise p-4">
                    <div className="small text-secondary fw-semibold">Overall Percentage</div>
                    <div className="h2 fw-bold text-primary mb-0">{reportCard.percentage}%</div>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="card-enterprise p-4">
                    <div className="small text-secondary fw-semibold">Total Marks Obtained</div>
                    <div className="h2 fw-bold text-navy mb-0">{reportCard.totalMarks} / {reportCard.maxMarks}</div>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="card-enterprise p-4">
                    <div className="small text-secondary fw-semibold">Overall Grade</div>
                    <div className="h2 fw-bold text-success mb-0 d-flex align-items-center gap-2">
                      <Award size={26} /> {reportCard.overallGrade}
                    </div>
                  </div>
                </div>
              </div>

              <div className="row g-4">
                <div className="col-lg-7">
                  <div className="card-enterprise overflow-hidden h-100">
                    <div className="p-3 border-bottom surface-soft fw-bold small text-navy">Subject-Wise Marks Statement</div>
                    <div className="table-responsive">
                      <table className="table table-enterprise mb-0">
                        <thead><tr><th>Subject</th><th>Theory</th><th>Prac.</th><th>Int.</th><th>Total / Max</th><th>Grade</th></tr></thead>
                        <tbody>
                          {(reportCard.subjects || []).map((s) => (
                            <tr key={s.subjectId}>
                              <td className="fw-semibold text-navy">{s.subjectName}</td>
                              <td>{s.theoryMarks}</td>
                              <td>{s.practicalMarks}</td>
                              <td>{s.internalMarks}</td>
                              <td className="fw-bold">{s.absent ? 'AB' : `${s.totalMarks} / ${s.maxMarks}`}</td>
                              <td><span className="badge bg-gold-soft text-navy">{s.grade}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
                <div className="col-lg-5">
                  <div className="card-enterprise p-4 h-100">
                    <h2 className="h6 fw-bold mb-3">Subject Score Comparison</h2>
                    <div style={{ width: '100%', height: 260 }}>
                      <ResponsiveContainer>
                        <BarChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="Obtained" fill="#1E5EFF" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
