import React, { useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';

export default function PayrollModule() {
  const { hasAnyRole } = useAuth();
  const [structures, setStructures] = useState([]);
  const [runs, setRuns] = useState([]);
  const [payslips, setPayslips] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [salForm, setSalForm] = useState({ staffId: '', basicSalary: 45000, hraAllowance: 9000, transportAllowance: 3000, pfDeduction: 1800, taxDeduction: 2000 });
  const [runForm, setRunForm] = useState({ month: new Date().getMonth() + 1, year: new Date().getFullYear() });

  const canManage = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT', 'HR_MANAGER');

  const load = async () => {
    setLoading(true);
    try {
      const reqs = [apiClient.get('/payroll/my-payslips')];
      if (canManage) {
        reqs.push(apiClient.get('/payroll/salary-structures'));
        reqs.push(apiClient.get('/payroll/runs'));
        reqs.push(apiClient.get('/staff', { params: { size: 100 } }));
      }
      const [slipRes, strRes, runRes, stfRes] = await Promise.all(reqs);
      setPayslips(slipRes.data?.data || []);
      if (strRes) setStructures(strRes.data?.data || []);
      if (runRes) setRuns(runRes.data?.data || []);
      if (stfRes) setStaff(stfRes.data?.data?.content || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load payroll'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const saveSalary = async (e) => {
    e.preventDefault();
    try {
      await apiClient.put('/payroll/salary-structures', salForm);
      setSuccess('Salary structure saved');
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save salary structure'));
    }
  };

  const runPayroll = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/payroll/runs', runForm);
      setSuccess(`Payroll processed for ${runForm.month}/${runForm.year}`);
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Payroll run failed'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="HR & Payroll" subtitle="Salary structures, allowances, deductions, monthly payroll runs, and payslips." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {canManage && (
        <div className="row g-4 mb-4">
          <div className="col-lg-7">
            <div className="card-enterprise p-4 h-100">
              <h2 className="h5 fw-bold mb-3">Configure Salary Structure</h2>
              <form onSubmit={saveSalary} className="row g-2">
                <div className="col-md-6">
                  <label className="form-label small">Staff Member *</label>
                  <select className="form-select form-select-sm" required value={salForm.staffId} onChange={(e) => setSalForm({ ...salForm, staffId: e.target.value })}>
                    <option value="">Select Staff...</option>
                    {staff.map((s) => <option key={s.id} value={s.id}>{s.fullName} ({s.employeeCode})</option>)}
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="form-label small">Basic *</label>
                  <input type="number" className="form-control form-control-sm" required value={salForm.basicSalary} onChange={(e) => setSalForm({ ...salForm, basicSalary: Number(e.target.value) })} />
                </div>
                <div className="col-md-3">
                  <label className="form-label small">HRA</label>
                  <input type="number" className="form-control form-control-sm" value={salForm.hraAllowance} onChange={(e) => setSalForm({ ...salForm, hraAllowance: Number(e.target.value) })} />
                </div>
                <div className="col-md-4">
                  <label className="form-label small">Transport Allow.</label>
                  <input type="number" className="form-control form-control-sm" value={salForm.transportAllowance} onChange={(e) => setSalForm({ ...salForm, transportAllowance: Number(e.target.value) })} />
                </div>
                <div className="col-md-4">
                  <label className="form-label small">PF Deduction</label>
                  <input type="number" className="form-control form-control-sm" value={salForm.pfDeduction} onChange={(e) => setSalForm({ ...salForm, pfDeduction: Number(e.target.value) })} />
                </div>
                <div className="col-md-4">
                  <label className="form-label small">Tax Deduction</label>
                  <input type="number" className="form-control form-control-sm" value={salForm.taxDeduction} onChange={(e) => setSalForm({ ...salForm, taxDeduction: Number(e.target.value) })} />
                </div>
                <div className="col-12 mt-2">
                  <button className="btn btn-royal btn-sm" type="submit">Save Structure</button>
                </div>
              </form>
              <div className="small text-secondary mt-3">Configured structures: {structures.length}</div>
            </div>
          </div>

          <div className="col-lg-5">
            <div className="card-enterprise p-4 h-100">
              <h2 className="h5 fw-bold mb-3">Run Monthly Payroll</h2>
              <form onSubmit={runPayroll} className="row g-2 mb-3">
                <div className="col-4">
                  <input type="number" min="1" max="12" className="form-control form-control-sm" value={runForm.month} onChange={(e) => setRunForm({ ...runForm, month: Number(e.target.value) })} />
                </div>
                <div className="col-4">
                  <input type="number" className="form-control form-control-sm" value={runForm.year} onChange={(e) => setRunForm({ ...runForm, year: Number(e.target.value) })} />
                </div>
                <div className="col-4 d-grid">
                  <button className="btn btn-royal btn-sm" type="submit">Process</button>
                </div>
              </form>
              {runs.map((r) => (
                <div key={r.id} className="small py-2 border-top d-flex justify-content-between">
                  <span>{r.payMonth}/{r.payYear} &bull; Net: <strong>{r.totalNet}</strong></span>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="card-enterprise p-4">
        <h2 className="h5 fw-bold mb-3">My Payslips</h2>
        {payslips.length === 0 ? (
          <p className="small text-secondary mb-0">No payslips generated for your employee record yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-enterprise mb-0">
              <thead><tr><th>Payslip No.</th><th>Gross</th><th>Allowances</th><th>Deductions</th><th>Net Salary</th><th>Status</th></tr></thead>
              <tbody>
                {payslips.map((p) => (
                  <tr key={p.id}>
                    <td className="fw-semibold text-navy">{p.payslipNumber}</td>
                    <td>{p.grossSalary}</td>
                    <td>{p.totalAllowances}</td>
                    <td>{p.totalDeductions}</td>
                    <td className="fw-bold text-success">{p.netSalary}</td>
                    <td><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
