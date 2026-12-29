import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Camera, Lock, Mail, MapPin, Phone, ShieldAlert, UserCheck } from 'lucide-react';
import apiClient, { extractErrorMessage } from '../api/client';
import { LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import StudentAuthImage from './StudentAuthImage';

const RESTRICTED_FIELD_LABELS = [
  { value: 'FIRST_NAME', label: 'First Name (Official Record)' },
  { value: 'LAST_NAME', label: 'Last Name (Official Record)' },
  { value: 'DATE_OF_BIRTH', label: 'Date of Birth (YYYY-MM-DD)' },
  { value: 'BLOOD_GROUP', label: 'Blood Group' },
  { value: 'GUARDIAN_NAME', label: 'Parent / Guardian Name' },
  { value: 'GUARDIAN_PHONE', label: 'Parent / Guardian Mobile Number' },
];

export default function StudentProfilePage() {
  useDocumentTitle('My Profile | Student Portal');
  const outletCtx = useOutletContext() || {};
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const [contactForm, setContactForm] = useState({ phone: '', email: '', address: '', city: '', state: '', postalCode: '' });
  const [changeForm, setChangeForm] = useState({ fieldName: 'BLOOD_GROUP', requestedValue: '', reason: '' });

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/student-portal/profile');
      const d = res.data?.data;
      setProfile(d);
      const s = d?.detail?.student || {};
      setContactForm({
        phone: s.phone || '',
        email: s.email || '',
        address: s.address || '',
        city: s.city || '',
        state: s.state || '',
        postalCode: s.postalCode || '',
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load student profile'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setSuccess('');
    if (!/\.(jpe?g|png|webp)$/i.test(file.name)) {
      setError('Profile photo must be JPG, JPEG, PNG, or WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Profile photo size cannot exceed 5MB.');
      return;
    }
    try {
      const fd = new FormData();
      fd.append('file', file);
      await apiClient.post('/student-portal/profile/photo', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccess('Profile photograph updated successfully');
      await load();
      outletCtx.refreshHeader?.();
    } catch (err) {
      setError(extractErrorMessage(err, 'Photo upload failed'));
    }
  };

  const savePermittedContact = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      await apiClient.put('/student-portal/profile', contactForm);
      setSuccess('Permitted contact and address information updated.');
      await load();
      outletCtx.refreshHeader?.();
    } catch (err) {
      setError(extractErrorMessage(err, 'Update failed'));
    } finally {
      setSaving(false);
    }
  };

  const submitChangeRequest = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiClient.post('/student-portal/profile/change-requests', changeForm);
      setSuccess('Restricted field change request submitted for School Administrator approval.');
      setChangeForm({ fieldName: 'BLOOD_GROUP', requestedValue: '', reason: '' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not submit change request'));
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  const st = profile?.detail?.student || {};
  const guardians = profile?.detail?.guardians || [];
  const requests = profile?.changeRequests || [];

  return (
    <div>
      <PageHeader
        title="My Student Profile"
        subtitle="View official academic records, update permitted contact details, or request administrator verification for restricted fields."
      />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="row g-4">
        {/* Identity Summary & Restricted Institutional Records */}
        <div className="col-lg-5">
          <div className="card-enterprise p-4 mb-4">
            <div className="d-flex align-items-center gap-3 pb-3 border-bottom">
              <StudentAuthImage photoUrl={st.photoUrl} name={st.fullName} size={82} />
              <div>
                <h2 className="h5 fw-bold mb-1">{st.fullName}</h2>
                <div className="small text-secondary mb-2">
                  Adm No: <strong>{st.admissionNumber}</strong> &bull; {profile?.className} ({profile?.sectionName})
                </div>
                <label className="btn btn-outline-primary btn-sm rounded-pill d-inline-flex align-items-center gap-1" style={{ cursor: 'pointer' }}>
                  <Camera size={14} /> Update Photo
                  <input type="file" accept=".jpg,.jpeg,.png,.webp" className="d-none" onChange={handlePhotoUpload} />
                </label>
              </div>
            </div>

            <div className="pt-3 d-flex flex-column gap-2 small">
              <div className="d-flex justify-content-between"><span className="text-secondary">Academic Session</span><strong>{profile?.academicSessionName}</strong></div>
              <div className="d-flex justify-content-between"><span className="text-secondary">Roll Number</span><strong>{st.rollNumber || '—'}</strong></div>
              <div className="d-flex justify-content-between"><span className="text-secondary">Date of Birth</span><strong>{st.dateOfBirth || '—'}</strong></div>
              <div className="d-flex justify-content-between"><span className="text-secondary">Gender</span><strong>{st.gender || '—'}</strong></div>
              <div className="d-flex justify-content-between"><span className="text-secondary">Blood Group</span><strong>{st.bloodGroup || '—'}</strong></div>
              <div className="d-flex justify-content-between"><span className="text-secondary">Admission Date</span><strong>{st.admissionDate || '—'}</strong></div>
              <div className="d-flex justify-content-between"><span className="text-secondary">Enrollment Status</span><StatusBadge status={st.status} /></div>
            </div>
            <div className="mt-3 p-2 px-3 rounded-3 surface-soft border small text-secondary d-flex align-items-center gap-2">
              <Lock size={15} className="text-warning flex-shrink-0" />
              <span>Name, DOB, Class/Section, and Blood Group are protected institutional fields.</span>
            </div>
          </div>

          <div className="card-enterprise p-4">
            <h2 className="h6 fw-bold mb-3 d-flex align-items-center gap-2">
              <UserCheck size={17} className="text-primary" /> Parent / Guardian Information
            </h2>
            {guardians.length === 0 ? (
              <div className="small text-secondary">No linked guardian records on file.</div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {guardians.map((gLink, idx) => (
                  <div key={gLink.guardian?.id || idx} className="p-3 rounded-3 border surface-soft small">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <strong className="text-navy">{gLink.guardian?.fullName}</strong>
                      <span className="badge bg-gold-soft text-navy">{gLink.relationship}</span>
                    </div>
                    <div className="text-secondary"><Phone size={12} className="me-1" />{gLink.guardian?.phone}</div>
                    {gLink.guardian?.email && <div className="text-secondary"><Mail size={12} className="me-1" />{gLink.guardian?.email}</div>}
                    {gLink.guardian?.occupation && <div className="text-secondary">Occupation: {gLink.guardian.occupation}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Permitted Contact Editing + Restricted Change Requests */}
        <div className="col-lg-7">
          <div className="card-enterprise p-4 mb-4">
            <h2 className="h5 fw-bold mb-1 d-flex align-items-center gap-2">
              <MapPin size={18} className="text-primary" /> Edit Permitted Contact &amp; Address
            </h2>
            <p className="small text-secondary mb-3">You may update your student email, phone, and residential address directly.</p>
            <form onSubmit={savePermittedContact} className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Phone Number</label>
                <input className="form-control" value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Student Email</label>
                <input type="email" className="form-control" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} />
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold">Residential Address</label>
                <textarea rows="2" className="form-control" value={contactForm.address} onChange={(e) => setContactForm({ ...contactForm, address: e.target.value })} />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-semibold">City</label>
                <input className="form-control" value={contactForm.city} onChange={(e) => setContactForm({ ...contactForm, city: e.target.value })} />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-semibold">State</label>
                <input className="form-control" value={contactForm.state} onChange={(e) => setContactForm({ ...contactForm, state: e.target.value })} />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-semibold">Postal Code</label>
                <input className="form-control" value={contactForm.postalCode} onChange={(e) => setContactForm({ ...contactForm, postalCode: e.target.value })} />
              </div>
              <div className="col-12">
                <button className="btn btn-royal rounded-pill px-4" type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Contact Information'}
                </button>
              </div>
            </form>
          </div>

          <div className="card-enterprise p-4 mb-4">
            <h2 className="h5 fw-bold mb-1 d-flex align-items-center gap-2">
              <ShieldAlert size={18} className="text-warning" /> Request Official Record Correction
            </h2>
            <p className="small text-secondary mb-3">Corrections to protected fields require administrator verification and approval.</p>
            <form onSubmit={submitChangeRequest} className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Restricted Field *</label>
                <select className="form-select" value={changeForm.fieldName} onChange={(e) => setChangeForm({ ...changeForm, fieldName: e.target.value })}>
                  {RESTRICTED_FIELD_LABELS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Requested New Value *</label>
                <input className="form-control" required value={changeForm.requestedValue} onChange={(e) => setChangeForm({ ...changeForm, requestedValue: e.target.value })} placeholder="Enter corrected value" />
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold">Supporting Reason</label>
                <input className="form-control" value={changeForm.reason} onChange={(e) => setChangeForm({ ...changeForm, reason: e.target.value })} placeholder="e.g. Updated birth certificate or blood test report" />
              </div>
              <div className="col-12">
                <button className="btn btn-outline-primary rounded-pill px-4" type="submit">Submit for Admin Approval</button>
              </div>
            </form>
          </div>

          <div className="card-enterprise overflow-hidden">
            <div className="p-3 border-bottom surface-soft fw-bold small text-navy">Record Correction Requests ({requests.length})</div>
            <div className="table-responsive">
              <table className="table table-enterprise mb-0">
                <thead><tr><th>Field</th><th>Requested Value</th><th>Status</th><th>Admin Remarks</th></tr></thead>
                <tbody>
                  {requests.length === 0 ? (
                    <tr><td colSpan="4" className="text-center text-secondary small py-3">No correction requests submitted.</td></tr>
                  ) : requests.map((r) => (
                    <tr key={r.id}>
                      <td className="fw-semibold small">{r.fieldName}</td>
                      <td className="small">{r.requestedValue}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td className="small text-secondary">{r.reviewRemarks || 'Awaiting review'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
