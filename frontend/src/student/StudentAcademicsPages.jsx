import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  Clock3,
  Coffee,
  Download,
  ExternalLink,
  FolderDown,
  PlayCircle,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import apiClient, { extractErrorMessage } from '../api/client';
import { EmptyState, LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const DAYS_ORDER = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const BREAKS = [
  { afterPeriod: 2, label: 'Morning Recess Break', time: '10:05 – 10:25' },
  { afterPeriod: 4, label: 'Lunch Break', time: '12:00 – 12:40' },
];

export function StudentTimetablePage() {
  useDocumentTitle('My Timetable | Student Portal');
  const [slots, setSlots] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [viewMode, setViewMode] = useState('WEEKLY');
  const [selectedDay, setSelectedDay] = useState(() => {
    const dayIdx = new Date().getDay();
    return dayIdx >= 1 && dayIdx <= 6 ? DAYS_ORDER[dayIdx - 1] : 'MONDAY';
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.get('/timetable'),
      apiClient.get('/academics/subjects'),
      apiClient.get('/teachers'),
    ])
      .then(([tRes, sRes, tchRes]) => {
        if (!active) return;
        setSlots(tRes.data?.data || []);
        setSubjects(sRes.data?.data || []);
        setTeachers(tchRes.data?.data || []);
      })
      .catch((err) => { if (active) setError(extractErrorMessage(err, 'Failed to load timetable')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const todayName = useMemo(() => {
    const d = new Date().getDay();
    return d >= 1 && d <= 6 ? DAYS_ORDER[d - 1] : null;
  }, []);

  const nowTimeStr = useMemo(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:00`;
  }, []);

  const nextSlotId = useMemo(() => {
    if (!todayName) return null;
    const upcoming = slots
      .filter((s) => s.dayOfWeek === todayName && String(s.endTime) >= nowTimeStr)
      .sort((a, b) => a.periodNumber - b.periodNumber);
    return upcoming[0]?.id || null;
  }, [slots, todayName, nowTimeStr]);

  const subjectName = (id) => subjects.find((s) => s.id === id)?.name || 'Subject';
  const teacherName = (id) => teachers.find((t) => t.id === id)?.fullName || 'Assigned Faculty';

  if (loading) return <LoadingSkeleton rows={5} />;

  const daysToRender = viewMode === 'DAILY' ? [selectedDay] : DAYS_ORDER;

  return (
    <div>
      <PageHeader
        title="My Class Timetable"
        subtitle="Monday to Saturday period schedule with room allocations, break timings, and next-class indicator."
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
            <button key={day} type="button" className={`filter-pill ${selectedDay === day ? 'active' : ''}`} onClick={() => setSelectedDay(day)}>
              {day === todayName ? `${day} (Today)` : day}
            </button>
          ))}
        </div>
      )}

      {slots.length === 0 ? (
        <EmptyState
          title="No Timetable Published Yet"
          description="Your class timetable will appear here as soon as the Academic Office publishes periods for your section."
        />
      ) : (
        <div className="row g-3">
          {daysToRender.map((day) => {
            const daySlots = slots.filter((s) => s.dayOfWeek === day).sort((a, b) => a.periodNumber - b.periodNumber);
            const isToday = day === todayName;
            return (
              <div className={viewMode === 'DAILY' ? 'col-12' : 'col-md-6 col-xl-4'} key={day}>
                <div className={`card-enterprise p-3 h-100 ${isToday ? 'border-primary border-2' : ''}`}>
                  <div className="d-flex justify-content-between align-items-center pb-2 mb-2 border-bottom">
                    <span className="fw-bold text-navy d-flex align-items-center gap-2">
                      <Clock3 size={16} className="text-primary" /> {day}
                    </span>
                    {isToday && <span className="badge text-bg-primary">Today</span>}
                  </div>
                  {daySlots.length === 0 ? (
                    <div className="small text-secondary py-3 text-center">No scheduled periods.</div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {daySlots.map((slot) => {
                        const brk = BREAKS.find((b) => b.afterPeriod === slot.periodNumber);
                        const isNext = slot.id === nextSlotId;
                        return (
                          <React.Fragment key={slot.id}>
                            <div className={`p-2 px-3 rounded-3 border ${isNext ? 'bg-primary bg-opacity-10 border-primary' : 'surface-soft'}`}>
                              <div className="d-flex justify-content-between align-items-center">
                                <span className="fw-bold small text-navy">Period {slot.periodNumber} &bull; {subjectName(slot.subjectId)}</span>
                                {isNext && <span className="badge text-bg-warning">Next Class</span>}
                              </div>
                              <div className="small text-secondary mt-1 d-flex flex-wrap justify-content-between gap-1" style={{ fontSize: '0.75rem' }}>
                                <span>{teacherName(slot.teacherId)}</span>
                                <span>{String(slot.startTime).slice(0, 5)}–{String(slot.endTime).slice(0, 5)} &bull; {slot.roomNumber || 'Room'}</span>
                              </div>
                            </div>
                            {brk && (
                              <div className="px-3 py-1 rounded-pill surface-soft border text-secondary d-flex justify-content-between align-items-center" style={{ fontSize: '0.72rem' }}>
                                <span className="d-inline-flex align-items-center gap-1"><Coffee size={12} /> {brk.label}</span>
                                <span>{brk.time}</span>
                              </div>
                            )}
                          </React.Fragment>
                        );
                      })}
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

export function StudentSubjectsPage() {
  useDocumentTitle('Subjects & Syllabus | Student Portal');
  const [data, setData] = useState(null);
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient.get('/student-portal/academics')
      .then((res) => setData(res.data?.data || null))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load subjects and syllabus')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton rows={5} />;

  const subjects = data?.subjects || [];
  const syllabus = (data?.syllabus || []).filter((u) => subjectFilter === 'ALL' || u.subjectId === subjectFilter);

  return (
    <div>
      <PageHeader
        title="Subjects & Syllabus"
        subtitle={`${data?.className || ''} (Section ${data?.sectionName || ''}) curriculum, assigned faculty, and unit-wise syllabus completion.`}
      />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      <div className="row g-3 mb-4">
        {subjects.length === 0 ? (
          <div className="col-12"><EmptyState title="No subjects mapped" description="Assigned subjects for your class will display here." /></div>
        ) : subjects.map((sub) => (
          <div className="col-md-6 col-xl-4" key={sub.subjectId}>
            <div className="card-enterprise p-4 h-100">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="badge bg-gold-soft text-navy">{sub.code}</span>
                <span className="badge surface-soft border text-navy">{sub.subjectType}</span>
              </div>
              <h2 className="h5 fw-bold mb-1 d-flex align-items-center gap-2">
                <BookOpenCheck size={18} className="text-primary flex-shrink-0" /> {sub.name}
              </h2>
              <div className="small text-secondary mb-2 d-flex align-items-center gap-1">
                <User size={14} /> Faculty: <strong className="text-navy">{sub.teacherName}</strong>
              </div>
              <div className="small text-muted">{sub.periodsPerWeek} periods/week &bull; Max Marks: {sub.maxMarks}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card-enterprise p-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h2 className="h5 fw-bold mb-0">Syllabus Breakdown ({syllabus.length})</h2>
          <div className="d-flex flex-wrap gap-1">
            <button type="button" className={`filter-pill ${subjectFilter === 'ALL' ? 'active' : ''}`} onClick={() => setSubjectFilter('ALL')}>All Subjects</button>
            {subjects.map((sub) => (
              <button key={sub.subjectId} type="button" className={`filter-pill ${subjectFilter === sub.subjectId ? 'active' : ''}`} onClick={() => setSubjectFilter(sub.subjectId)}>
                {sub.code}
              </button>
            ))}
          </div>
        </div>
        {syllabus.length === 0 ? (
          <div className="small text-secondary py-3">No syllabus units recorded for this selection.</div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {syllabus.map((item) => (
              <div key={item.id} className="p-3 rounded-3 border surface-soft">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                  <div className="fw-bold text-navy">{item.subjectName} — Unit {item.unitNumber}: {item.title}</div>
                  <StatusBadge status={item.status} />
                </div>
                {item.description && <p className="small text-secondary mb-2">{item.description}</p>}
                <div className="d-flex align-items-center gap-3">
                  <div className="progress flex-grow-1" style={{ height: 8 }}>
                    <div className="progress-bar bg-primary" style={{ width: `${item.completionPercent}%` }} />
                  </div>
                  <span className="small fw-bold text-navy">{item.completionPercent}%</span>
                </div>
                {item.targetDate && <div className="text-muted mt-1" style={{ fontSize: '0.73rem' }}>Target completion: {item.targetDate}</div>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function useStudyResources() {
  const [materials, setMaterials] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([apiClient.get('/academics/materials'), apiClient.get('/academics/subjects')])
      .then(([mRes, sRes]) => {
        setMaterials(mRes.data?.data || []);
        setSubjects(sRes.data?.data || []);
      })
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load learning library')))
      .finally(() => setLoading(false));
  }, []);

  const downloadResource = async (mat) => {
    try {
      const res = await apiClient.get(`/academics/materials/${mat.id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${mat.title.replace(/[^a-zA-Z0-9_-]+/g, '_')}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not download resource'));
    }
  };

  return { materials, subjects, loading, error, setError, downloadResource };
}

export function StudentStudyMaterialsPage() {
  useDocumentTitle('Study Materials | Student Portal');
  const { materials, subjects, loading, error, setError, downloadResource } = useStudyResources();
  const [search, setSearch] = useState('');
  const [subjectId, setSubjectId] = useState('ALL');

  if (loading) return <LoadingSkeleton rows={4} />;

  const subjectName = (id) => subjects.find((s) => s.id === id)?.name || 'Subject';
  const filtered = materials.filter((m) => {
    const matchSub = subjectId === 'ALL' || m.subjectId === subjectId;
    const q = search.trim().toLowerCase();
    const matchQ = !q || m.title.toLowerCase().includes(q) || (m.chapterName || '').toLowerCase().includes(q) || (m.description || '').toLowerCase().includes(q);
    return matchSub && matchQ;
  });

  return (
    <div>
      <PageHeader title="Study Materials" subtitle="Class-authorized notes, chapter compendiums, and downloadable PDF resources." />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      <div className="card-enterprise p-3 mb-4">
        <div className="row g-2 align-items-center">
          <div className="col-md-5">
            <div className="input-group input-group-sm">
              <span className="input-group-text surface-soft"><Search size={14} /></span>
              <input className="form-control" placeholder="Search by chapter, topic, or title..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="col-md-7 d-flex flex-wrap gap-1">
            <button type="button" className={`filter-pill ${subjectId === 'ALL' ? 'active' : ''}`} onClick={() => setSubjectId('ALL')}>All</button>
            {subjects.map((s) => (
              <button key={s.id} type="button" className={`filter-pill ${subjectId === s.id ? 'active' : ''}`} onClick={() => setSubjectId(s.id)}>{s.code}</button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No study materials found" description="Try clearing filters or check back when your faculty uploads new resources." />
      ) : (
        <div className="row g-3">
          {filtered.map((m, i) => (
            <div className="col-md-6" key={m.id}>
              <div className="card-enterprise p-4 h-100 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="badge bg-gold-soft text-navy">{subjectName(m.subjectId)}</span>
                    <div className="d-flex align-items-center gap-1">
                      {i < 2 && <span className="badge text-bg-success d-inline-flex align-items-center gap-1"><Sparkles size={11} /> Recent</span>}
                      <span className="badge surface-soft border text-navy">{m.resourceType}</span>
                    </div>
                  </div>
                  <h3 className="h5 fw-bold mb-1 d-flex align-items-center gap-2"><FolderDown size={17} className="text-primary" /> {m.title}</h3>
                  {m.chapterName && <div className="small fw-semibold text-primary mb-1">{m.chapterName}</div>}
                  <p className="small text-secondary mb-3">{m.description}</p>
                </div>
                <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                  <span className="text-muted" style={{ fontSize: '0.73rem' }}>{m.createdAt ? new Date(m.createdAt).toLocaleDateString() : ''}</span>
                  <button type="button" className="btn btn-royal btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1" onClick={() => downloadResource(m)}>
                    <Download size={14} /> Download PDF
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

export function StudentOnlineLearningPage() {
  useDocumentTitle('Online Learning | Student Portal');
  const { materials, subjects, loading, error, setError, downloadResource } = useStudyResources();
  const [activeVideo, setActiveVideo] = useState(null);

  if (loading) return <LoadingSkeleton rows={4} />;

  const videoResources = materials.filter((m) => Boolean(m.videoUrl) || m.resourceType === 'VIDEO');
  const subjectName = (id) => subjects.find((s) => s.id === id)?.name || 'Subject';

  return (
    <div>
      <PageHeader title="Online Learning & Video Lectures" subtitle="Faculty-recorded lessons and companion chapter notes for your class." />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      {activeVideo && (
        <div className="card-enterprise p-4 mb-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <span className="badge bg-gold-soft text-navy me-2">{subjectName(activeVideo.subjectId)}</span>
              <strong className="text-navy">{activeVideo.title}</strong>
            </div>
            <button type="button" className="btn btn-outline-secondary btn-sm rounded-pill px-3" onClick={() => setActiveVideo(null)}>Close Player</button>
          </div>
          <div className="ratio ratio-16x9 rounded-3 overflow-hidden border bg-dark">
            <iframe src={activeVideo.videoUrl} title={activeVideo.title} allowFullScreen />
          </div>
          <div className="small text-secondary mt-2">
            If embedded video is restricted on your network, click <strong>Open Video</strong> or download <strong>Notes PDF</strong> below.
          </div>
        </div>
      )}

      {videoResources.length === 0 ? (
        <EmptyState title="No video lessons posted yet" description="Recorded classroom sessions linked by your teachers will appear here." />
      ) : (
        <div className="row g-3">
          {videoResources.map((m) => (
            <div className="col-md-6" key={m.id}>
              <div className="card-enterprise p-4 h-100 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="badge bg-gold-soft text-navy">{subjectName(m.subjectId)}</span>
                    <span className="badge text-bg-primary">Video Lesson</span>
                  </div>
                  <h3 className="h5 fw-bold mb-1">{m.title}</h3>
                  {m.chapterName && <div className="small text-primary fw-semibold mb-1">{m.chapterName}</div>}
                  <p className="small text-secondary">{m.description}</p>
                </div>
                <div className="d-flex flex-wrap gap-2 pt-2 border-top">
                  {m.videoUrl && (
                    <button type="button" className="btn btn-royal btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1" onClick={() => setActiveVideo(m)}>
                      <PlayCircle size={15} /> Watch Lesson
                    </button>
                  )}
                  {m.videoUrl && (
                    <a href={m.videoUrl} target="_blank" rel="noreferrer" className="btn btn-outline-secondary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1">
                      <ExternalLink size={14} /> Open Video
                    </a>
                  )}
                  <button type="button" className="btn btn-outline-primary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1" onClick={() => downloadResource(m)}>
                    <Download size={14} /> Notes PDF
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
