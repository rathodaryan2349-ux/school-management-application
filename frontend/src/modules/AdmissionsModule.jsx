import React, { useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { EmptyState, LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';

export default function AdmissionsModule() {
  const { hasAnyRole } = useAuth();
  const canReviewApplications = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL');
  const [tab, setTab] = useState('applications');
  const [applications, setApplications] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [appRes, enqRes, clsRes] = await Promise.all([
        apiClient.get('/admissions/applications', { params: { size: 50 } }),
        apiClient.get('/admissions/enquiries', { params: { size: 50 } }),
        apiClient.get('/academics/classes'),
      ]);
      setApplications(appRes.data?.data?.content || []);
      setEnquiries(enqRes.data?.data?.content || []);
      setClasses(clsRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load admissions'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const reviewApp = async (app, nextStatus) => {
    setError('');
    setSuccess('');
    try {
      await apiClient.patch(`/admissions/applications/${app.id}/review`, {
        status: nextStatus,
        documentsVerified: nextStatus === 'APPROVED' ? true : app.documentsVerified,
        targetClassId: app.applyingClassId || classes[0]?.id || null,
        reviewRemarks: `Updated to ${nextStatus} via Admissions Console`,
      });
      setSuccess(`Application ${app.applicationNumber} marked ${nextStatus}`);
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Review action failed'));
    }
  };

  const updateEnquiry = async (id, status) => {
    try {
      await apiClient.patch(`/admissions/enquiries/${id}`, null, { params: { status } });
      setSuccess(`Enquiry updated to ${status}`);
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Update failed'));
    }
  };

  return (
    <div>
      <PageHeader title="Admission Management" subtitle="Review online applications, verify documents, approve enrollments, and follow up on enquiries." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button className={`nav-link ${tab === 'applications' ? 'active fw-bold' : ''}`} onClick={() => setTab('applications')}>
            Applications ({applications.length})
          </button>
        </li>
        <li className="nav-item">
          <button className={`nav-link ${tab === 'enquiries' ? 'active fw-bold' : ''}`} onClick={() => setTab('enquiries')}>
            Enquiries ({enquiries.length})
          </button>
        </li>
      </ul>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : tab === 'applications' ? (
        applications.length === 0 ? (
          <EmptyState title="No admission applications yet" description="Applications submitted from the public website appear here." />
        ) : (
          <div className="card-enterprise overflow-hidden">
            <div className="table-responsive">
              <table className="table table-enterprise mb-0">
                <thead>
                  <tr>
                    <th>App No.</th>
                    <th>Applicant</th>
                    <th>Guardian</th>
                    <th>Grade</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((a) => (
                    <tr key={a.id}>
                      <td className="fw-semibold text-navy">{a.applicationNumber}</td>
                      <td>{a.studentFirstName} {a.studentLastName}</td>
                      <td className="small">{a.guardianName}<div className="text-secondary">{a.guardianPhone}</div></td>
                      <td>{a.applyingClassName || '—'}</td>
                      <td><StatusBadge status={a.status} /></td>
                      <td className="text-end">
                        {a.status !== 'APPROVED' && canReviewApplications ? (
                          <div className="btn-group btn-group-sm">
                            <button className="btn btn-outline-success" onClick={() => reviewApp(a, 'APPROVED')}>Approve &amp; Enroll</button>
                            <button className="btn btn-outline-warning" onClick={() => reviewApp(a, 'WAITLISTED')}>Waitlist</button>
                            <button className="btn btn-outline-danger" onClick={() => reviewApp(a, 'REJECTED')}>Reject</button>
                          </div>
                        ) : a.status !== 'APPROVED' ? (
                          <span className="small text-secondary">Pending Principal/Admin review</span>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : enquiries.length === 0 ? (
        <EmptyState title="No enquiries yet" description="Enquiries submitted from the contact form appear here." />
      ) : (
        <div className="card-enterprise overflow-hidden">
          <div className="table-responsive">
            <table className="table table-enterprise mb-0">
              <thead>
                <tr>
                  <th>Enquiry No.</th>
                  <th>Student / Parent</th>
                  <th>Phone / Email</th>
                  <th>Notes</th>
                  <th>Status</th>
                  <th className="text-end">Follow Up</th>
                </tr>
              </thead>
              <tbody>
                {enquiries.map((e) => (
                  <tr key={e.id}>
                    <td className="fw-semibold text-navy">{e.enquiryNumber}</td>
                    <td>{e.studentName}<div className="small text-secondary">Parent: {e.parentName}</div></td>
                    <td className="small">{e.phone}<div className="text-secondary">{e.email}</div></td>
                    <td className="small text-secondary">{e.notes || '—'}</td>
                    <td><StatusBadge status={e.status} /></td>
                    <td className="text-end">
                      <div className="btn-group btn-group-sm">
                        <button className="btn btn-outline-primary" onClick={() => updateEnquiry(e.id, 'CONTACTED')}>Contacted</button>
                        <button className="btn btn-outline-success" onClick={() => updateEnquiry(e.id, 'CONVERTED')}>Converted</button>
                      </div>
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
