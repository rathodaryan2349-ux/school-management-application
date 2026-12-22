import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import apiClient, { extractErrorMessage } from '../../api/client';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export function AdmissionsPage() {
  useDocumentTitle('Admissions | Aurelia International Academy');
  return (
    <div>
      <section className="hero-academy py-5">
        <div className="container py-2">
          <span className="badge bg-gold-soft text-gold mb-2">Admissions</span>
          <h1 className="display-6 fw-bold mb-2">Admissions &amp; Enrollment</h1>
          <p className="text-white-50 mb-0">Transparent online applications, document verification, and real-time tracking.</p>
        </div>
      </section>
      <div className="container py-5">
        <div className="row g-4">
          {[
            { step: '01', title: 'Submit Online Application', desc: 'Complete the online admission form and receive an application number.' },
            { step: '02', title: 'Document Verification', desc: 'Admissions office reviews birth certificate, transfer certificate, and academic records.' },
            { step: '03', title: 'Interaction / Assessment', desc: 'Age-appropriate entrance interaction scheduled via the ERP portal.' },
            { step: '04', title: 'Enrollment Confirmation', desc: 'Approved applicants receive student & parent portal credentials automatically.' },
          ].map((s) => (
            <div className="col-md-6 col-lg-3" key={s.step}>
              <div className="card-enterprise p-4 h-100">
                <div className="fs-3 fw-bold text-primary mb-2">{s.step}</div>
                <h2 className="h5 fw-bold">{s.title}</h2>
                <p className="small text-secondary mb-0">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 d-flex flex-wrap gap-3">
          <Link to="/admissions/apply" className="btn btn-royal btn-lg">Start Online Application</Link>
          <Link to="/admissions/track" className="btn btn-outline-primary btn-lg">Track Existing Application</Link>
        </div>
      </div>
    </div>
  );
}

export function AdmissionRequirementsPage() {
  useDocumentTitle('Admission Requirements | Aurelia International Academy');
  return (
    <div>
      <section className="hero-academy py-5">
        <div className="container py-2">
          <span className="badge bg-gold-soft text-gold mb-2">Checklist</span>
          <h1 className="display-6 fw-bold mb-2">Admission Requirements &amp; Documents</h1>
          <p className="text-white-50 mb-0">Essential records required during online application and campus verification.</p>
        </div>
      </section>
      <div className="container py-5">
        <div className="card-enterprise p-4 p-md-5">
          <ul className="mb-4 d-flex flex-column gap-3 text-secondary list-unstyled">
            {[
              'Official Birth Certificate of the student',
              'Previous school report card / academic transcript (for Grade 2 and above)',
              'Transfer Certificate / Leaving Certificate (where applicable)',
              'Passport-size photographs of student and parents/guardians',
              'Residential address proof and emergency contact details',
            ].map((item) => (
              <li key={item} className="d-flex align-items-center gap-2">
                <i className="bi bi-check-circle-fill text-success" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <Link to="/admissions/apply" className="btn btn-royal rounded-pill px-4">Proceed to Online Application</Link>
        </div>
      </div>
    </div>
  );
}

export function FeeInformationPage() {
  useDocumentTitle('Fee Information | Aurelia International Academy');
  return (
    <div>
      <section className="hero-academy py-5">
        <div className="container py-2">
          <span className="badge bg-gold-soft text-gold mb-2">Tuition &amp; Billing</span>
          <h1 className="display-6 fw-bold mb-2">Fee Information &amp; Billing Schedule</h1>
          <p className="text-white-50 mb-0">Transparent itemized fee structures, instant digital receipts, and automated parent due-date reminders.</p>
        </div>
      </section>
      <div className="container py-5">
        <div className="row g-4 mb-4">
          {[
            { wing: 'Primary Wing (Grades 1–5)', fee: 'Rs. 14,000 / Quarter', note: 'Includes foundational labs & activity commons' },
            { wing: 'Middle School (Grades 6–8)', fee: 'Rs. 16,500 / Quarter', note: 'Includes STEM & AI computing lab access' },
            { wing: 'Senior Secondary (Grades 9–12)', fee: 'Rs. 18,000 / Quarter', note: 'Includes specialized Science/AI lab & board prep' },
          ].map((tier) => (
            <div className="col-md-4" key={tier.wing}>
              <div className="card-enterprise bento-card p-4 h-100">
                <span className="badge bg-gold-soft text-navy mb-2">{tier.wing}</span>
                <div className="fs-4 fw-bold text-primary mb-2">{tier.fee}</div>
                <p className="small text-secondary mb-0">{tier.note}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="card-enterprise p-4">
          <p className="text-secondary mb-3">
            Tuition, laboratory, examination, and optional transport fee structures are configured per academic session and grade in the Finance ERP module. Parents receive automatic mobile reminders on due dates and can download official PDF receipts inside the Parent Portal.
          </p>
          <Link to="/admissions/apply" className="btn btn-royal btn-sm rounded-pill px-4">Apply for Admission</Link>
        </div>
      </div>
    </div>
  );
}

export function ScholarshipsPage() {
  useDocumentTitle('Scholarships | Aurelia International Academy');
  return (
    <div className="container py-5">
      <h1 className="h2 fw-bold mb-3">Scholarships &amp; Fee Concessions</h1>
      <div className="card-enterprise p-4">
        <p className="text-secondary mb-0">
          Merit scholarships, sibling concessions, and need-based financial aid are administered by the Principal &amp; Accounts Committee and applied directly to student fee invoices in the ERP.
        </p>
      </div>
    </div>
  );
}

export function OnlineAdmissionApplyPage() {
  useDocumentTitle('Online Admission Application | Aurelia International Academy');
  const [classes, setClasses] = useState([]);
  const [submittedApp, setSubmittedApp] = useState(null);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  useEffect(() => {
    apiClient.get('/public/academics/classes').then((r) => setClasses(r.data?.data || [])).catch(() => {});
  }, []);

  const onSubmit = async (data) => {
    setError('');
    try {
      const selectedClass = classes.find((c) => c.id === data.applyingClassId);
      const res = await apiClient.post('/public/admissions', {
        ...data,
        applyingClassId: data.applyingClassId || null,
        applyingClassName: selectedClass ? selectedClass.name : data.applyingClassName,
      });
      setSubmittedApp(res.data?.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to submit application'));
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <h1 className="h2 fw-bold mb-2">Online Admission Application</h1>
          <p className="text-secondary mb-4">Complete all required student and guardian details below.</p>

          {submittedApp ? (
            <div className="card-enterprise p-4 p-md-5 border-start border-4 border-success">
              <span className="badge text-bg-success mb-2">Application Submitted</span>
              <h2 className="h4 fw-bold">Application Number: {submittedApp.applicationNumber}</h2>
              <p className="text-secondary small">
                Please save this application number along with your registered guardian phone number ({submittedApp.guardianPhone}) to track verification updates online.
              </p>
              <Link to="/admissions/track" className="btn btn-royal">Track Application Status</Link>
            </div>
          ) : (
            <div className="card-enterprise p-4 p-md-5">
              {error && <div className="alert alert-danger small">{error}</div>}
              <form onSubmit={handleSubmit(onSubmit)} className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Student First Name *</label>
                  <input className="form-control" {...register('studentFirstName', { required: 'First name is required' })} />
                  {errors.studentFirstName && <div className="text-danger small">{errors.studentFirstName.message}</div>}
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Student Last Name</label>
                  <input className="form-control" {...register('studentLastName')} />
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Date of Birth *</label>
                  <input type="date" className="form-control" {...register('dateOfBirth', { required: 'Date of birth is required' })} />
                  {errors.dateOfBirth && <div className="text-danger small">{errors.dateOfBirth.message}</div>}
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Gender *</label>
                  <select className="form-select" {...register('gender', { required: 'Select gender' })}>
                    <option value="">Choose...</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label small fw-semibold">Applying For Grade *</label>
                  <select className="form-select" {...register('applyingClassId', { required: 'Select grade' })}>
                    <option value="">Select Grade...</option>
                    {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Previous School (if applicable)</label>
                  <input className="form-control" {...register('previousSchool')} />
                </div>
                <hr className="my-2" />
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Parent / Guardian Full Name *</label>
                  <input className="form-control" {...register('guardianName', { required: 'Guardian name is required' })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Relationship</label>
                  <select className="form-select" {...register('guardianRelation')}>
                    <option value="PARENT">Parent</option>
                    <option value="FATHER">Father</option>
                    <option value="MOTHER">Mother</option>
                    <option value="GUARDIAN">Legal Guardian</option>
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Guardian Email *</label>
                  <input type="email" className="form-control" {...register('guardianEmail', { required: 'Email is required' })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Guardian Phone *</label>
                  <input className="form-control" {...register('guardianPhone', { required: 'Phone is required' })} />
                </div>
                <div className="col-12">
                  <label className="form-label small fw-semibold">Residential Address</label>
                  <textarea className="form-control" rows="2" {...register('address')} />
                </div>
                <div className="col-12 pt-2">
                  <button className="btn btn-royal btn-lg px-4" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Submitting...' : 'Submit Online Application'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function TrackApplicationPage() {
  useDocumentTitle('Track Application | Aurelia International Academy');
  const [applicationNumber, setApplicationNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const search = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    try {
      const res = await apiClient.get('/public/admissions/track', { params: { applicationNumber, phone } });
      setResult(res.data?.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Application not found'));
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-6">
          <h1 className="h2 fw-bold mb-3">Track Admission Application</h1>
          <div className="card-enterprise p-4">
            {error && <div className="alert alert-danger small">{error}</div>}
            <form onSubmit={search} className="d-flex flex-column gap-3">
              <div>
                <label className="form-label small fw-semibold">Application Number *</label>
                <input className="form-control" placeholder="e.g. APP-..." required value={applicationNumber} onChange={(e) => setApplicationNumber(e.target.value)} />
              </div>
              <div>
                <label className="form-label small fw-semibold">Registered Guardian Phone *</label>
                <input className="form-control" required value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <button className="btn btn-royal" type="submit">Check Status</button>
            </form>
            {result && (
              <div className="mt-4 p-3 rounded-3 surface-soft border">
                <div className="fw-bold text-navy">{result.studentName} ({result.applicationNumber})</div>
                <div className="small text-secondary mt-1">Status: <span className="badge text-bg-primary">{result.status}</span></div>
                <div className="small text-secondary mt-1">Documents Verified: {result.documentsVerified ? 'Yes' : 'Pending'}</div>
                {result.entranceExamDate && <div className="small text-secondary mt-1">Entrance Interaction Date: {result.entranceExamDate}</div>}
                {result.remarks && <div className="small text-secondary mt-1">Remarks: {result.remarks}</div>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
