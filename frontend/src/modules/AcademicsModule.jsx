import React, { useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, PageHeader, StatusAlert } from '../components/UiComponents';

export default function AcademicsModule() {
  const { hasAnyRole } = useAuth();
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [timetable, setTimetable] = useState([]);
  const [syllabus, setSyllabus] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [classForm, setClassForm] = useState({ code: '', name: '', gradeOrder: 1, description: '' });
  const [slotForm, setSlotForm] = useState({
    classId: '', subjectId: '', teacherId: '', dayOfWeek: 'MONDAY', periodNumber: 1, startTime: '09:00', endTime: '09:45', roomNumber: '',
  });

  const canManage = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL');

  const load = async () => {
    setLoading(true);
    try {
      const [clsRes, secRes, subRes, tchRes, ttRes, sylRes] = await Promise.all([
        apiClient.get('/academics/classes'),
        apiClient.get('/academics/sections'),
        apiClient.get('/academics/subjects'),
        apiClient.get('/teachers'),
        apiClient.get('/timetable', { params: { classId: selectedClassId || undefined } }),
        apiClient.get('/academics/syllabus', { params: { classId: selectedClassId || undefined } }),
      ]);
      const cls = clsRes.data?.data || [];
      setClasses(cls);
      setSections(secRes.data?.data || []);
      setSubjects(subRes.data?.data || []);
      setTeachers(tchRes.data?.data || []);
      setTimetable(ttRes.data?.data || []);
      setSyllabus(sylRes.data?.data || []);
      if (!slotForm.classId && cls.length > 0) {
        setSlotForm((f) => ({ ...f, classId: cls[0].id }));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load academic setup'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [selectedClassId]);

  const createClass = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post('/academics/classes', classForm);
      setSuccess('Class added');
      setClassForm({ code: '', name: '', gradeOrder: 1, description: '' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to add class'));
    }
  };

  const addTimetableSlot = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post('/timetable', { ...slotForm, teacherId: slotForm.teacherId || null });
      setSuccess('Timetable period saved');
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to add timetable slot'));
    }
  };

  const nameById = (list, id) => list.find((i) => i.id === id)?.name || list.find((i) => i.id === id)?.fullName || '—';

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Academics, Classes & Timetable" subtitle="Classes, sections, subjects, teacher allocations, syllabus, and weekly period timetable." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="row g-4 mb-4">
        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <h2 className="h5 fw-bold mb-3">Classes &amp; Sections ({classes.length})</h2>
            <div className="d-flex flex-wrap gap-2 mb-3">
              {classes.map((c) => (
                <button
                  key={c.id}
                  className={`btn btn-sm ${selectedClassId === c.id ? 'btn-royal' : 'btn-outline-primary'}`}
                  onClick={() => setSelectedClassId(selectedClassId === c.id ? '' : c.id)}
                >
                  {c.name} ({sections.filter((s) => s.classId === c.id).map((s) => s.name).join(', ') || 'No sections'})
                </button>
              ))}
            </div>
            {canManage && (
              <form onSubmit={createClass} className="row g-2 pt-2 border-top">
                <div className="col-3">
                  <input className="form-control form-control-sm" placeholder="Code" required value={classForm.code} onChange={(e) => setClassForm({ ...classForm, code: e.target.value })} />
                </div>
                <div className="col-5">
                  <input className="form-control form-control-sm" placeholder="Class Name" required value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} />
                </div>
                <div className="col-2">
                  <input type="number" className="form-control form-control-sm" value={classForm.gradeOrder} onChange={(e) => setClassForm({ ...classForm, gradeOrder: Number(e.target.value) })} />
                </div>
                <div className="col-2 d-grid">
                  <button className="btn btn-royal btn-sm" type="submit">Add</button>
                </div>
              </form>
            )}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="card-enterprise p-4 h-100">
            <h2 className="h5 fw-bold mb-3">Subjects Catalog ({subjects.length})</h2>
            <div className="d-flex flex-wrap gap-2">
              {subjects.map((sub) => (
                <span key={sub.id} className="badge surface-soft border text-navy p-2">
                  {sub.code} — {sub.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {canManage && (
        <div className="card-enterprise p-4 mb-4">
          <h2 className="h5 fw-bold mb-3">Add Timetable Period</h2>
          <form onSubmit={addTimetableSlot} className="row g-2 align-items-end">
            <div className="col-md-2">
              <label className="form-label small">Class *</label>
              <select className="form-select form-select-sm" required value={slotForm.classId} onChange={(e) => setSlotForm({ ...slotForm, classId: e.target.value })}>
                <option value="">Class...</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small">Subject *</label>
              <select className="form-select form-select-sm" required value={slotForm.subjectId} onChange={(e) => setSlotForm({ ...slotForm, subjectId: e.target.value })}>
                <option value="">Subject...</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small">Teacher</label>
              <select className="form-select form-select-sm" value={slotForm.teacherId} onChange={(e) => setSlotForm({ ...slotForm, teacherId: e.target.value })}>
                <option value="">Optional...</option>
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small">Day</label>
              <select className="form-select form-select-sm" value={slotForm.dayOfWeek} onChange={(e) => setSlotForm({ ...slotForm, dayOfWeek: e.target.value })}>
                {['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'].map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="col-md-1">
              <label className="form-label small">Period</label>
              <input type="number" className="form-control form-control-sm" value={slotForm.periodNumber} onChange={(e) => setSlotForm({ ...slotForm, periodNumber: Number(e.target.value) })} />
            </div>
            <div className="col-md-1">
              <label className="form-label small">Start</label>
              <input type="time" className="form-control form-control-sm" value={slotForm.startTime} onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })} />
            </div>
            <div className="col-md-1">
              <label className="form-label small">End</label>
              <input type="time" className="form-control form-control-sm" value={slotForm.endTime} onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })} />
            </div>
            <div className="col-md-1 d-grid">
              <button className="btn btn-royal btn-sm" type="submit">Save</button>
            </div>
          </form>
        </div>
      )}

      <div className="card-enterprise overflow-hidden">
        <div className="p-3 border-bottom surface-soft fw-bold small text-navy">Weekly Timetable</div>
        {timetable.length === 0 ? (
          <div className="p-4 text-secondary small">No timetable periods configured for this filter yet.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-enterprise mb-0">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Period</th>
                  <th>Time</th>
                  <th>Class</th>
                  <th>Subject</th>
                  <th>Teacher</th>
                  <th>Room</th>
                </tr>
              </thead>
              <tbody>
                {timetable.map((slot) => (
                  <tr key={slot.id}>
                    <td className="fw-semibold text-navy">{slot.dayOfWeek}</td>
                    <td>#{slot.periodNumber}</td>
                    <td className="small">{slot.startTime} - {slot.endTime}</td>
                    <td>{nameById(classes, slot.classId)}</td>
                    <td>{nameById(subjects, slot.subjectId)}</td>
                    <td className="small text-secondary">{nameById(teachers, slot.teacherId)}</td>
                    <td className="small">{slot.roomNumber || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {syllabus.length > 0 && (
        <div className="card-enterprise p-4 mt-4">
          <h2 className="h5 fw-bold mb-3">Syllabus Progress</h2>
          {syllabus.map((item) => (
            <div className="mb-2" key={item.id}>
              <div className="d-flex justify-content-between small fw-semibold">
                <span>Unit {item.unitNumber}: {item.title}</span>
                <span>{item.completionPercent}%</span>
              </div>
              <div className="progress" style={{ height: 6 }}>
                <div className="progress-bar bg-primary" style={{ width: `${item.completionPercent}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
