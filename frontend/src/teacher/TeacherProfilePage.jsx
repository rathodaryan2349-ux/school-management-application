import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Camera, Lock, Mail, Phone, Save, ShieldCheck } from 'lucide-react';
import apiClient, { extractErrorMessage } from '../api/client';
import { LoadingSkeleton, PageHeader, StatusAlert } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import StudentAuthImage from '../student/StudentAuthImage';

export default function TeacherProfilePage() {
  useDocumentTitle('My Profile | Teacher Portal');
  const outletCtx = useOutletContext() || {};
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ phone: '', address: '', emergencyContact: '', bio: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/teacher-portal/profile');
      const d = res.data?.data;
      setProfile(d);
      setForm({
        phone: d?.phone || '',
        address: d?.address || '',
        emergencyContact: d?.emergencyContact || '',
        bio: d?.bio || '',
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load profile'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError('');
    setSuccess('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiClient.post('/teacher-portal/profile/photo', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProfile(res.data?.data);
      setSuccess('Profile photograph updated');
      outletCtx.refreshHeader?.();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to upload profile photo'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const res = await apiClient.put('/teacher-portal/profile', form);
      setProfile(res.data?.data);
      setSuccess('Contact details and faculty bio updated');
      outletCtx.refreshHeader?.();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not update profile'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;
  if (!profile) return <StatusAlert error={error || 'Profile unavailable'} />;

  return (
    <div>
      <PageHeader
        title="My Educator Profile"
        subtitle="Verified faculty credentials, academic assignments, and permitted contact details."
      />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card-enterprise p-4 text-center">
            <div className="mx-auto mb-3 d-inline-block position-relative">
              <StudentAuthImage photoUrl={profile.photoUrl} name={profile.fullName} size={112} />
            </div>
            <h2 className="h5 fw-bold mb-1 text-navy">{profile.fullName}</h2>
            <div className="text-secondary small mb-2">{profile.designation}</div>
            <span className="badge bg-gold-soft text-navy mb-3">{profile.employeeCode} • {profile.departmentName}</span>

            <label className="btn btn-outline-primary btn-sm rounded-pill w-100 d-inline-flex align-items-center justify-content-center gap-2 mb-3">
              <Camera size={15} />
              <span>{uploadingPhoto ? 'Uploading...' : 'Change Profile Photo'}</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" className="d-none" onChange={handlePhotoUpload} disabled={uploadingPhoto} />
            </label>

            <div className="text-start border-top pt-3 small d-flex flex-column gap-2">
              <div className="d-flex align-items-center gap-2 text-secondary">
                <Mail size={14} className="text-primary" /> {profile.email}
              </div>
              <div className="d-flex align-items-center gap-2 text-secondary">
                <Phone size={14} className="text-primary" /> {profile.phone || 'Not set'}
              </div>
              <div className="d-flex align-items-center gap-2 text-success">
                <ShieldCheck size={14} /> Active Educator Status
              </div>
            </div>
          </div>

          <div className="card-enterprise p-4 mt-4">
            <h3 className="h6 fw-bold text-navy mb-3">Academic Allocations</h3>
            <div className="mb-3">
              <div className="small text-secondary mb-1">Assigned Classes</div>
              <div className="d-flex flex-wrap gap-1">
                {(profile.assignedClasses || []).map((c) => (
                  <span key={c} className="badge bg-primary bg-opacity-10 text-primary">{c}</span>
                ))}
              </div>
            </div>
            <div>
              <div className="small text-secondary mb-1">Assigned Subjects</div>
              <div className="d-flex flex-wrap gap-1">
                {(profile.assignedSubjects || []).map((s) => (
                  <span key={s} className="badge bg-gold-soft text-navy">{s}</span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="card-enterprise p-4 mb-4">
            <h3 className="h6 fw-bold text-navy mb-3 d-flex align-items-center gap-2">
              <Lock size={16} className="text-secondary" /> Protected HR & Employment Details
            </h3>
            <p className="text-secondary small mb-3">
              Employment ID, designation, qualifications, and joining records are verified by School HR & Administration.
            </p>
            <div className="row g-3 small">
              <div className="col-md-4"><span className="text-secondary d-block">Employee ID</span><strong>{profile.employeeCode}</strong></div>
              <div className="col-md-4"><span className="text-secondary d-block">Department</span><strong>{profile.departmentName}</strong></div>
              <div className="col-md-4"><span className="text-secondary d-block">Joining Date</span><strong>{profile.joiningDate}</strong></div>
              <div className="col-md-4"><span className="text-secondary d-block">Qualification</span><strong>{profile.qualification || '—'}</strong></div>
              <div className="col-md-4"><span className="text-secondary d-block">Experience</span><strong>{profile.experienceYears ?? 0} Years</strong></div>
              <div className="col-md-4"><span className="text-secondary d-block">Employment Type</span><strong>{profile.employmentType}</strong></div>
            </div>
          </div>

          <form className="card-enterprise p-4" onSubmit={handleSave}>
            <h3 className="h6 fw-bold text-navy mb-3">Editable Contact & Faculty Bio</h3>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Phone Number</label>
                <input
                  className="form-control"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91-98XXXXXXXX"
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Emergency Contact</label>
                <input
                  className="form-control"
                  value={form.emergencyContact}
                  onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
                  placeholder="Name & phone number"
                />
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold">Residential Address</label>
                <input
                  className="form-control"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold">Academic Bio & Mentoring Focus</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                />
              </div>
            </div>
            <div className="mt-4 d-flex justify-content-end">
              <button type="submit" className="btn btn-royal rounded-pill px-4 d-inline-flex align-items-center gap-2" disabled={saving}>
                <Save size={15} /> {saving ? 'Saving...' : 'Save Contact Information'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
