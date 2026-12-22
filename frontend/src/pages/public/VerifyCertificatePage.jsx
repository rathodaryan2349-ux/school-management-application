import React, { useState } from 'react';
import apiClient, { extractErrorMessage } from '../../api/client';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export default function VerifyCertificatePage() {
  useDocumentTitle('Verify Certificate | Aurelia International Academy');
  const [code, setCode] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const verify = async (e) => {
    e.preventDefault();
    setError('');
    setData(null);
    try {
      const res = await apiClient.get(`/certificates/verify/${encodeURIComponent(code.trim())}`);
      setData(res.data?.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Certificate verification code not found'));
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-6">
          <h1 className="h2 fw-bold mb-2">Official Certificate Verification</h1>
          <p className="text-secondary small mb-4">Enter the verification code printed on a Bonafide, Transfer, Character, or Study certificate.</p>
          <div className="card-enterprise p-4">
            {error && <div className="alert alert-danger small">{error}</div>}
            <form onSubmit={verify} className="d-flex gap-2">
              <input
                className="form-control"
                placeholder="e.g. VRF-XXXXXXXXXXXX"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <button className="btn btn-royal px-4" type="submit">Verify</button>
            </form>
            {data && (
              <div className="mt-4 p-3 rounded-3 bg-success bg-opacity-10 border border-success">
                <div className="fw-bold text-success mb-1"><i className="bi bi-patch-check-fill me-2" />Verified Authentic Document</div>
                <div className="small"><strong>Certificate No:</strong> {data.certificateNumber}</div>
                <div className="small"><strong>Type:</strong> {data.certificateType}</div>
                <div className="small"><strong>Student:</strong> {data.studentName} ({data.admissionNumber})</div>
                <div className="small"><strong>Issue Date:</strong> {data.issueDate}</div>
                <div className="small"><strong>Status:</strong> {data.status}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
