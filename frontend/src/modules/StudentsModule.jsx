import React, { useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EmptyState, LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';

export default function StudentsModule() {
  const { hasAnyRole } = useAuth();
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [changeRequests, setChangeRequests] = useState([]);

  const [form, setForm] = useState({
    firstName: '', lastName: '', dateOfBirth: '', gender: 'MALE',
    email: '', phone: '', classId: '', sectionId: '', address: '',
    guardianName: '', guardianRelation: 'PARENT', guardianEmail: '', guardianPhone: '',
    createPortalAccount: true, createParentAccount: true,
  });

  const canWrite = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'RECEPTIONIST');
  const canApproveChanges = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL');

  const loadData = async () => {
    setLoading(true);
    try {
      const reqs = [
        apiClient.get('/students', { params: { search: search || undefined, classId: classFilter || undefined, size: 50 } }),
        apiClient.get('/academics/classes'),
        apiClient.get('/academics/sections'),
      ];
      if (canApproveChanges) {
        reqs.push(apiClient.get('/student-portal/admin/profile/change-requests'));
      }
      const [stuRes, clsRes, secRes, chRes] = await Promise.all(reqs);
      setStudents(stuRes.data?.data?.content || []);
      setClasses(clsRes.data?.data || []);
      setSections(secRes.data?.data || []);
      if (chRes) setChangeRequests(chRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load students'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [classFilter]);

  const registerStudent = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiClient.post('/students', {
        ...form,
        classId: form.classId || null,
        sectionId: form.sectionId || null,
      });
      setSuccess('Student registered successfully');
      setShowForm(false);
      setForm({
        firstName: '', lastName: '', dateOfBirth: '', gender: 'MALE',
        email: '', phone: '', classId: '', sectionId: '', address: '',
        guardianName: '', guardianRelation: 'PARENT', guardianEmail: '', guardianPhone: '',
        createPortalAccount: true, createParentAccount: true,
      });
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed'));
    }
  };

  const viewDetail = async (id) => {
    try {
      const res = await apiClient.get(`/students/${id}`);
      setSelectedDetail(res.data?.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not load student profile'));
    }
  };

  const classNameById = (id) => classes.find((c) => c.id === id)?.name || 'Unassigned';

  return (
    <div>
      <PageHeader
        title="Student Management"
        subtitle="Admissions, class allocation, guardian linking, documents, and alumni records."
        actions={
          canWrite && (
            <button className="btn btn-royal btn-sm" onClick={() => setShowForm((v) => !v)}>
              <i className="bi bi-plus-lg me-1" />{showForm ? 'Close Form' : 'Register Student'}
            </button>
          )
        }
      />

      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {showForm && (
        <div className="card-enterprise p-4 mb-4">
          <h2 className="h5 fw-bold mb-3">Register New Student &amp; Guardian</h2>
          <form onSubmit={registerStudent} className="row g-3">
            <div className="col-md-4">
              <label className="form-label small fw-semibold">First Name *</label>
              <input className="form-control" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Last Name</label>
              <input className="form-control" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">DOB *</label>
              <input type="date" className="form-control" required value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Gender *</label>
              <select className="form-select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Class</label>
              <select className="form-select" value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
                <option value="">Select Class...</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Section</label>
              <select className="form-select" value={form.sectionId} onChange={(e) => setForm({ ...form, sectionId: e.target.value })}>
                <option value="">Select Section...</option>
                {sections.filter((s) => !form.classId || s.classId === form.classId).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Student Email</label>
              <input type="email" className="form-control" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="col-md-3">
              <label className="form-label small fw-semibold">Student Phone</label>
              <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Primary Guardian Name</label>
              <input className="form-control" value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Guardian Phone</label>
              <input className="form-control" value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Guardian Email</label>
              <input type="email" className="form-control" value={form.guardianEmail} onChange={(e) => setForm({ ...form, guardianEmail: e.target.value })} />
            </div>
            <div className="col-12">
              <button className="btn btn-royal" type="submit">Save Student Record</button>
            </div>
          </form>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="card-enterprise p-3 mb-4">
        <form
          className="row g-2 align-items-center"
          onSubmit={(e) => { e.preventDefault(); loadData(); }}
        >
          <div className="col-md-5">
            <input
              className="form-control form-control-sm"
              placeholder="Search by name or admission number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="col-md-4">
            <select className="form-select form-select-sm" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
              <option value="">All Classes</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="col-md-3 d-grid">
            <button className="btn btn-outline-primary btn-sm" type="submit">Search</button>
          </div>
        </form>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : students.length === 0 ? (
        <EmptyState icon="bi-mortarboard" title="No students found" description="Register a student or adjust your search filter." />
      ) : (
        <div className="card-enterprise overflow-hidden">
          <div className="table-responsive">
            <table className="table table-enterprise mb-0">
              <thead>
                <tr>
                  <th>Adm No.</th>
                  <th>Student Name</th>
                  <th>Class</th>
                  <th>Gender</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th className="text-end">Profile</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="fw-semibold text-navy">{s.admissionNumber}</td>
                    <td>{s.firstName} {s.lastName}</td>
                    <td>{classNameById(s.currentClassId)}</td>
                    <td className="small text-secondary">{s.gender}</td>
                    <td className="small text-secondary">{s.phone || s.email || '—'}</td>
                    <td><StatusBadge status={s.status} /></td>
                    <td className="text-end">
                      <button className="btn btn-outline-primary btn-sm" onClick={() => viewDetail(s.id)}>View</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedDetail && (
        <div className="card-enterprise p-4 mt-4 border-start border-4 border-primary">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h2 className="h5 fw-bold mb-0">
              {selectedDetail.student.firstName} {selectedDetail.student.lastName} ({selectedDetail.student.admissionNumber})
            </h2>
            <button className="btn btn-sm btn-outline-secondary" onClick={() => setSelectedDetail(null)}>Close</button>
          </div>
          <div className="row g-3 small">
            <div className="col-md-6">
              <strong>DOB:</strong> {selectedDetail.student.dateOfBirth} &bull; <strong>Status:</strong> {selectedDetail.student.status}
              <div className="mt-1"><strong>Address:</strong> {selectedDetail.student.address || '—'}</div>
            </div>
            <div className="col-md-6">
              <strong>Linked Guardians:</strong>
              <ul className="mb-0 mt-1">
                {selectedDetail.guardians.map((g, i) => (
                  <li key={i}>{g.guardian.fullName} ({g.relationship}) — {g.guardian.phone}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {canApproveChanges && changeRequests.length > 0 && (
        <div className="card-enterprise overflow-hidden mt-4">
          <div className="p-3 border-bottom surface-soft fw-bold small text-navy">
            Student Profile Correction Requests ({changeRequests.filter((r) => r.status === 'PENDING').length} pending)
          </div>
          <div className="table-responsive">
            <table className="table table-enterprise mb-0">
              <thead><tr><th>Field</th><th>Current</th><th>Requested</th><th>Reason</th><th>Status</th><th className="text-end">Action</th></tr></thead>
              <tbody>
                {changeRequests.map((cr) => (
                  <tr key={cr.id}>
                    <td className="fw-semibold small">{cr.fieldName}</td>
                    <td className="small text-secondary">{cr.currentValue || '—'}</td>
                    <td className="small fw-semibold text-navy">{cr.requestedValue}</td>
                    <td className="small text-secondary">{cr.reason || '—'}</td>
                    <td><StatusBadge status={cr.status} /></td>
                    <td className="text-end">
                      {cr.status === 'PENDING' && (
                        <div className="btn-group btn-group-sm">
                          <button
                            type="button"
                            className="btn btn-outline-success"
                            onClick={async () => {
                              await apiClient.patch(`/student-portal/admin/profile/change-requests/${cr.id}/review`, {
                                approved: true, remarks: 'Approved by administration',
                              });
                              setSuccess('Profile correction approved and applied.');
                              loadData();
                            }}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger"
                            onClick={async () => {
                              await apiClient.patch(`/student-portal/admin/profile/change-requests/${cr.id}/review`, {
                                approved: false, remarks: 'Supporting proof required',
                              });
                              setSuccess('Request rejected.');
                              loadData();
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
