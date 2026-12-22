import React, { useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';

export default function StaffModule() {
  const { hasAnyRole } = useAuth();
  const [staffList, setStaffList] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '', designation: '',
    departmentId: '', qualification: '', subjectsSummary: '', teacher: true, showOnWebsite: false,
  });

  const [leaveForm, setLeaveForm] = useState({ leaveType: 'SICK', startDate: '', endDate: '', reason: '' });

  const canManage = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'HR_MANAGER');
  const canReviewLeave = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'HR_MANAGER');

  const load = async () => {
    setLoading(true);
    try {
      const reqs = [
        apiClient.get('/leaves', { params: { all: canReviewLeave } }),
        apiClient.get('/departments'),
      ];
      if (canManage || hasAnyRole('PRINCIPAL', 'ACCOUNTANT')) {
        reqs.push(apiClient.get('/staff', { params: { size: 50 } }));
      }
      const [leaveRes, deptRes, staffRes] = await Promise.all(reqs);
      setLeaves(leaveRes.data?.data || []);
      setDepartments(deptRes.data?.data || []);
      if (staffRes) setStaffList(staffRes.data?.data?.content || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load staff data'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const createStaff = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiClient.post('/staff', { ...form, departmentId: form.departmentId || null });
      setSuccess('Staff member registered');
      setShowAdd(false);
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not register staff'));
    }
  };

  const submitLeave = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post('/leaves', leaveForm);
      setSuccess('Leave request submitted');
      setLeaveForm({ leaveType: 'SICK', startDate: '', endDate: '', reason: '' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to submit leave'));
    }
  };

  const reviewLeave = async (id, approved) => {
    try {
      await apiClient.patch(`/leaves/${id}/review`, { approved, remarks: approved ? 'Approved' : 'Declined' });
      setSuccess(`Leave request ${approved ? 'approved' : 'rejected'}`);
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Review failed'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader
        title="Staff, Teachers & Leave Management"
        subtitle="Employee directory, faculty profiles, and leave approval workflows."
        actions={
          canManage && (
            <button className="btn btn-royal btn-sm" onClick={() => setShowAdd((v) => !v)}>
              <i className="bi bi-plus-lg me-1" />{showAdd ? 'Close Form' : 'Add Staff / Teacher'}
            </button>
          )
        }
      />

      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {showAdd && (
        <div className="card-enterprise p-4 mb-4">
          <h2 className="h5 fw-bold mb-3">Register Staff Member</h2>
          <form onSubmit={createStaff} className="row g-3">
            <div className="col-md-4">
              <label className="form-label small fw-semibold">First Name *</label>
              <input className="form-control" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Last Name</label>
              <input className="form-control" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Email *</label>
              <input type="email" className="form-control" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Designation *</label>
              <input className="form-control" required placeholder="e.g. Physics Teacher" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Department</label>
              <select className="form-select" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                <option value="">Select Department...</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-semibold">Qualification</label>
              <input className="form-control" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label small fw-semibold">Subjects Summary</label>
              <input className="form-control" value={form.subjectsSummary} onChange={(e) => setForm({ ...form, subjectsSummary: e.target.value })} />
            </div>
            <div className="col-md-6 d-flex align-items-end gap-4">
              <div className="form-check">
                <input className="form-check-input" type="checkbox" checked={form.teacher} onChange={(e) => setForm({ ...form, teacher: e.target.checked })} id="isTeacherCheck" />
                <label className="form-check-label small" htmlFor="isTeacherCheck">Teaching Faculty</label>
              </div>
              <div className="form-check">
                <input className="form-check-input" type="checkbox" checked={form.showOnWebsite} onChange={(e) => setForm({ ...form, showOnWebsite: e.target.checked })} id="showSiteCheck" />
                <label className="form-check-label small" htmlFor="showSiteCheck">Show on Public Website</label>
              </div>
            </div>
            <div className="col-12">
              <button className="btn btn-royal" type="submit">Create Staff Profile</button>
            </div>
          </form>
        </div>
      )}

      {staffList.length > 0 && (
        <div className="card-enterprise overflow-hidden mb-4">
          <div className="p-3 border-bottom surface-soft fw-bold small text-navy">Staff &amp; Faculty Directory</div>
          <div className="table-responsive">
            <table className="table table-enterprise mb-0">
              <thead>
                <tr>
                  <th>Emp Code</th>
                  <th>Name</th>
                  <th>Designation</th>
                  <th>Qualification</th>
                  <th>Faculty</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map((s) => (
                  <tr key={s.id}>
                    <td className="fw-semibold text-navy">{s.employeeCode}</td>
                    <td>{s.fullName}<div className="small text-secondary">{s.email}</div></td>
                    <td>{s.designation}</td>
                    <td className="small text-secondary">{s.qualification || '—'}</td>
                    <td>{s.teacher ? 'Teacher' : 'Staff'}</td>
                    <td><StatusBadge status={s.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card-enterprise p-4">
            <h2 className="h5 fw-bold mb-3">Apply for Leave</h2>
            <form onSubmit={submitLeave} className="d-flex flex-column gap-3">
              <div>
                <label className="form-label small fw-semibold">Leave Type</label>
                <select className="form-select" value={leaveForm.leaveType} onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}>
                  <option value="SICK">Sick Leave</option>
                  <option value="CASUAL">Casual Leave</option>
                  <option value="EARNED">Earned Leave</option>
                </select>
              </div>
              <div className="row g-2">
                <div className="col-6">
                  <label className="form-label small fw-semibold">From *</label>
                  <input type="date" className="form-control" required value={leaveForm.startDate} onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })} />
                </div>
                <div className="col-6">
                  <label className="form-label small fw-semibold">To *</label>
                  <input type="date" className="form-control" required value={leaveForm.endDate} onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="form-label small fw-semibold">Reason *</label>
                <textarea className="form-control" rows="2" required value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} />
              </div>
              <button className="btn btn-royal" type="submit">Submit Leave Request</button>
            </form>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card-enterprise overflow-hidden">
            <div className="p-3 border-bottom surface-soft fw-bold small text-navy">Leave Requests</div>
            {leaves.length === 0 ? (
              <div className="p-4 text-secondary small">No leave requests recorded.</div>
            ) : (
              <div className="table-responsive">
                <table className="table table-enterprise mb-0">
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Dates</th>
                      <th>Reason</th>
                      <th>Status</th>
                      {canReviewLeave && <th className="text-end">Action</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {leaves.map((l) => (
                      <tr key={l.id}>
                        <td className="fw-semibold">{l.leaveType}</td>
                        <td className="small">{l.startDate} to {l.endDate}</td>
                        <td className="small text-secondary">{l.reason}</td>
                        <td><StatusBadge status={l.status} /></td>
                        {canReviewLeave && (
                          <td className="text-end">
                            {l.status === 'PENDING' && (
                              <div className="btn-group btn-group-sm">
                                <button className="btn btn-outline-success" onClick={() => reviewLeave(l.id, true)}>Approve</button>
                                <button className="btn btn-outline-danger" onClick={() => reviewLeave(l.id, false)}>Reject</button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
