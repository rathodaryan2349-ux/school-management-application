import React, { useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';

export default function FeesModule() {
  const { hasAnyRole } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [students, setStudents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [invForm, setInvForm] = useState({ studentId: '', billingPeriod: 'Term 1 2026', dueDate: '', categoryId: '', description: 'Tuition Fee', amount: 5000 });
  const [expForm, setExpForm] = useState({ category: 'UTILITIES', vendorName: '', description: '', amount: '' });

  const isAccountant = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT');

  const load = async () => {
    setLoading(true);
    try {
      const reqs = [
        apiClient.get('/fees/invoices'),
        apiClient.get('/payments'),
        apiClient.get('/fees/categories'),
      ];
      if (isAccountant) {
        reqs.push(apiClient.get('/students', { params: { size: 100 } }));
        reqs.push(apiClient.get('/fees/expenses'));
      }
      const [invRes, payRes, catRes, stuRes, expRes] = await Promise.all(reqs);
      setInvoices(invRes.data?.data || []);
      setPayments(payRes.data?.data || []);
      setCategories(catRes.data?.data || []);
      if (stuRes) setStudents(stuRes.data?.data?.content || []);
      if (expRes) setExpenses(expRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load finance records'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const createInvoice = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiClient.post('/fees/invoices', {
        studentId: invForm.studentId,
        billingPeriod: invForm.billingPeriod,
        dueDate: invForm.dueDate,
        discountAmount: 0,
        scholarshipAmount: 0,
        items: [{
          categoryId: invForm.categoryId || null,
          description: invForm.description,
          amount: Number(invForm.amount),
        }],
      });
      setSuccess('Fee invoice generated');
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to generate invoice'));
    }
  };

  const recordOfflinePayment = async (invoice) => {
    const remaining = Number(invoice.totalAmount) - Number(invoice.paidAmount);
    setError('');
    try {
      await apiClient.post('/payments/offline', {
        invoiceId: invoice.id,
        amount: remaining,
        paymentMethod: 'UPI',
        transactionReference: `DESK-${Date.now()}`,
        remarks: 'Recorded at school accounts desk',
      });
      setSuccess(`Payment of ${remaining} recorded for ${invoice.invoiceNumber}`);
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Payment recording failed'));
    }
  };

  const initiateGateway = async (invoiceId) => {
    setError('');
    try {
      const res = await apiClient.post(`/payments/online/initiate/${invoiceId}`);
      setSuccess(`Gateway order initiated: ${res.data?.data?.orderId}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Online gateway unavailable'));
    }
  };

  const downloadReceipt = async (paymentId) => {
    try {
      const res = await apiClient.get(`/payments/${paymentId}/receipt`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fee-receipt-${paymentId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not download PDF receipt'));
    }
  };

  const recordExpense = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/fees/expenses', { ...expForm, amount: Number(expForm.amount) });
      setSuccess('Expense recorded');
      setExpForm({ category: 'UTILITIES', vendorName: '', description: '', amount: '' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Expense failed'));
    }
  };

  const runFeeDueMobileReminders = async () => {
    setError('');
    try {
      const res = await apiClient.post('/communications/alerts/run-fee-due');
      setSuccess(res.data?.message || 'Fee due-date mobile alerts processed');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to send fee due-date mobile alerts'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader
        title="Fees, Invoices & Finance"
        subtitle="Fee billing, backend-verified payments, PDF receipts, automatic parent due-date alerts, and school expenses."
        actions={
          isAccountant && (
            <button className="btn btn-outline-primary btn-sm" onClick={runFeeDueMobileReminders}>
              <i className="bi bi-phone-vibrate me-1" />Send Due-Date Mobile Alerts
            </button>
          )
        }
      />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {isAccountant && (
        <div className="card-enterprise p-4 mb-4">
          <h2 className="h5 fw-bold mb-3">Generate Student Fee Invoice</h2>
          <form onSubmit={createInvoice} className="row g-2 align-items-end">
            <div className="col-md-3">
              <label className="form-label small">Student *</label>
              <select className="form-select form-select-sm" required value={invForm.studentId} onChange={(e) => setInvForm({ ...invForm, studentId: e.target.value })}>
                <option value="">Select Student...</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.admissionNumber})</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small">Period *</label>
              <input className="form-control form-control-sm" required value={invForm.billingPeriod} onChange={(e) => setInvForm({ ...invForm, billingPeriod: e.target.value })} />
            </div>
            <div className="col-md-2">
              <label className="form-label small">Due Date *</label>
              <input type="date" className="form-control form-control-sm" required value={invForm.dueDate} onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })} />
            </div>
            <div className="col-md-2">
              <label className="form-label small">Category</label>
              <select className="form-select form-select-sm" value={invForm.categoryId} onChange={(e) => setInvForm({ ...invForm, categoryId: e.target.value })}>
                <option value="">Select...</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small">Amount *</label>
              <input type="number" className="form-control form-control-sm" required value={invForm.amount} onChange={(e) => setInvForm({ ...invForm, amount: e.target.value })} />
            </div>
            <div className="col-md-1 d-grid">
              <button className="btn btn-royal btn-sm" type="submit">Bill</button>
            </div>
          </form>
        </div>
      )}

      <div className="card-enterprise overflow-hidden mb-4">
        <div className="p-3 border-bottom surface-soft fw-bold small text-navy">Fee Invoices ({invoices.length})</div>
        {invoices.length === 0 ? (
          <div className="p-4 small text-secondary">No invoices generated yet.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-enterprise mb-0">
              <thead><tr><th>Invoice No.</th><th>Period</th><th>Due Date</th><th>Total</th><th>Paid</th><th>Status</th><th className="text-end">Action</th></tr></thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="fw-semibold text-navy">{inv.invoiceNumber}</td>
                    <td>{inv.billingPeriod}</td>
                    <td className="small">{inv.dueDate}</td>
                    <td className="fw-semibold">{inv.totalAmount}</td>
                    <td>{inv.paidAmount}</td>
                    <td><StatusBadge status={inv.status} /></td>
                    <td className="text-end">
                      {inv.status !== 'PAID' && (
                        <div className="btn-group btn-group-sm">
                          {isAccountant && (
                            <button className="btn btn-outline-success" onClick={() => recordOfflinePayment(inv)}>Record Desk Payment</button>
                          )}
                          <button className="btn btn-outline-primary" onClick={() => initiateGateway(inv.id)}>Pay Online</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card-enterprise overflow-hidden mb-4">
        <div className="p-3 border-bottom surface-soft fw-bold small text-navy">Payment Receipts ({payments.length})</div>
        {payments.length === 0 ? (
          <div className="p-4 small text-secondary">No payment transactions recorded yet.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-enterprise mb-0">
              <thead><tr><th>Receipt No.</th><th>Amount</th><th>Method</th><th>Status</th><th className="text-end">PDF</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="fw-semibold text-navy">{p.receiptNumber}</td>
                    <td className="fw-semibold">{p.amount}</td>
                    <td>{p.paymentMethod}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td className="text-end">
                      <button className="btn btn-outline-secondary btn-sm" onClick={() => downloadReceipt(p.id)}>
                        <i className="bi bi-file-earmark-pdf me-1" />Receipt PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isAccountant && (
        <div className="card-enterprise p-4">
          <h2 className="h5 fw-bold mb-3">School Expenses ({expenses.length})</h2>
          <form onSubmit={recordExpense} className="row g-2 mb-3">
            <div className="col-md-2">
              <input className="form-control form-control-sm" placeholder="Category" required value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} />
            </div>
            <div className="col-md-3">
              <input className="form-control form-control-sm" placeholder="Vendor" value={expForm.vendorName} onChange={(e) => setExpForm({ ...expForm, vendorName: e.target.value })} />
            </div>
            <div className="col-md-4">
              <input className="form-control form-control-sm" placeholder="Description *" required value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} />
            </div>
            <div className="col-md-2">
              <input type="number" className="form-control form-control-sm" placeholder="Amount *" required value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} />
            </div>
            <div className="col-md-1 d-grid">
              <button className="btn btn-royal btn-sm" type="submit">Add</button>
            </div>
          </form>
          {expenses.map((ex) => (
            <div key={ex.id} className="small text-secondary py-1 border-top">
              <strong>{ex.expenseNumber}</strong> ({ex.category}) — {ex.description}: <strong>{ex.amount}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
