import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Bus,
  CreditCard,
  Download,
  Library,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
} from 'lucide-react';
import apiClient, { extractErrorMessage } from '../api/client';
import { EmptyState, LoadingSkeleton, PageHeader, StatCard, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function StudentFeesPage() {
  useDocumentTitle('Fees & Payments | Student Portal');
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [pendingOrder, setPendingOrder] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [iRes, pRes] = await Promise.all([apiClient.get('/fees/invoices'), apiClient.get('/payments')]);
      setInvoices(iRes.data?.data || []);
      setPayments(pRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load fee statements'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const totalFees = invoices.reduce((acc, i) => acc + Number(i.totalAmount || 0), 0);
  const paidAmount = invoices.reduce((acc, i) => acc + Number(i.paidAmount || 0), 0);
  const balance = Math.max(0, totalFees - paidAmount);
  const nextDue = invoices.filter((i) => i.status !== 'PAID' && i.dueDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

  const initiateOnlinePayment = async (invoice) => {
    setError('');
    setSuccess('');
    setPendingOrder(null);
    try {
      const res = await apiClient.post(`/payments/online/initiate/${invoice.id}`);
      setPendingOrder({ invoice, order: res.data?.data });
    } catch (err) {
      setError(extractErrorMessage(err, 'Online payment gateway is not currently enabled on the server.'));
    }
  };

  const downloadReceipt = async (payment) => {
    try {
      const res = await apiClient.get(`/payments/${payment.id}/receipt`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${payment.receiptNumber || payment.id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, 'Receipt PDF download failed'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Fees & Payments" subtitle="Academic fee summary, upcoming due dates, verified online checkout, and official PDF receipts." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="row g-3 mb-4">
        <div className="col-6 col-md-4"><StatCard title="Total Academic Fees" value={`Rs. ${totalFees.toLocaleString()}`} icon="bi-cash-stack" tone="navy" /></div>
        <div className="col-6 col-md-4"><StatCard title="Paid Amount" value={`Rs. ${paidAmount.toLocaleString()}`} icon="bi-check-circle" tone="success" /></div>
        <div className="col-12 col-md-4">
          <StatCard
            title="Outstanding Balance"
            value={`Rs. ${balance.toLocaleString()}`}
            subtitle={nextDue ? `Next due date: ${nextDue.dueDate}` : 'No pending dues'}
            icon="bi-receipt"
            tone={balance > 0 ? 'warning' : 'success'}
          />
        </div>
      </div>

      {pendingOrder && (
        <div className="card-enterprise p-4 mb-4 border-primary">
          <div className="d-flex justify-content-between align-items-start gap-2">
            <div>
              <span className="badge text-bg-primary mb-2">Gateway Order Created ({pendingOrder.order?.provider})</span>
              <h2 className="h6 fw-bold mb-1">Order ID: {pendingOrder.order?.orderId}</h2>
              <p className="small text-secondary mb-2">
                Amount: <strong>Rs. {pendingOrder.order?.amount}</strong> for Invoice <strong>{pendingOrder.invoice?.invoiceNumber}</strong>.
                Complete verification via the configured Razorpay checkout script using backend signature verification before receipt issuance.
              </p>
            </div>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setPendingOrder(null)}>Dismiss</button>
          </div>
        </div>
      )}

      <div className="card-enterprise overflow-hidden mb-4">
        <div className="p-3 border-bottom surface-soft fw-bold small text-navy d-flex align-items-center gap-2">
          <CreditCard size={16} className="text-primary" /> Fee Invoices ({invoices.length})
        </div>
        <div className="table-responsive">
          <table className="table table-enterprise mb-0">
            <thead><tr><th>Invoice No.</th><th>Billing Period</th><th>Due Date</th><th>Total</th><th>Paid</th><th>Status</th><th className="text-end">Action</th></tr></thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr><td colSpan="7" className="text-center text-secondary small py-4">No fee invoices issued yet.</td></tr>
              ) : invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="fw-semibold text-navy">{inv.invoiceNumber}</td>
                  <td>{inv.billingPeriod}</td>
                  <td className="small">{inv.dueDate}</td>
                  <td className="fw-semibold">Rs. {Number(inv.totalAmount).toLocaleString()}</td>
                  <td>Rs. {Number(inv.paidAmount).toLocaleString()}</td>
                  <td><StatusBadge status={inv.status} /></td>
                  <td className="text-end">
                    {inv.status !== 'PAID' ? (
                      <button type="button" className="btn btn-royal btn-sm rounded-pill px-3" onClick={() => initiateOnlinePayment(inv)}>
                        Pay Online
                      </button>
                    ) : (
                      <span className="small text-success fw-semibold">Settled</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card-enterprise overflow-hidden">
        <div className="p-3 border-bottom surface-soft fw-bold small text-navy">Payment History &amp; Receipts ({payments.length})</div>
        <div className="table-responsive">
          <table className="table table-enterprise mb-0">
            <thead><tr><th>Receipt No.</th><th>Amount</th><th>Method</th><th>Reference</th><th>Status</th><th className="text-end">PDF Receipt</th></tr></thead>
            <tbody>
              {payments.length === 0 ? (
                <tr><td colSpan="6" className="text-center text-secondary small py-4">No completed payments yet.</td></tr>
              ) : payments.map((p) => (
                <tr key={p.id}>
                  <td className="fw-semibold text-navy">{p.receiptNumber}</td>
                  <td className="fw-bold">Rs. {Number(p.amount).toLocaleString()}</td>
                  <td className="small">{p.paymentMethod}</td>
                  <td className="small text-secondary">{p.transactionReference || p.gatewayPaymentId || '—'}</td>
                  <td><StatusBadge status={p.status} /></td>
                  <td className="text-end">
                    <button type="button" className="btn btn-outline-primary btn-sm rounded-pill px-3 d-inline-flex align-items-center gap-1" onClick={() => downloadReceipt(p)}>
                      <Download size={13} /> Receipt PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function StudentLibraryPage() {
  useDocumentTitle('Library | Student Portal');
  const [books, setBooks] = useState([]);
  const [issues, setIssues] = useState([]);
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [bRes, iRes, rRes] = await Promise.all([
        apiClient.get('/library/books'),
        apiClient.get('/library/issues', { params: { mine: true } }),
        apiClient.get('/student-portal/library/requests'),
      ]);
      setBooks(bRes.data?.data || []);
      setIssues(iRes.data?.data || []);
      setRequests(rRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load library catalog'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const requestBook = async (book) => {
    setError('');
    setSuccess('');
    try {
      await apiClient.post('/student-portal/library/requests', {
        bookId: book.id,
        notes: 'Requested via Student Portal',
      });
      setSuccess(`Book request for "${book.title}" sent to the school librarian.`);
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not submit book request'));
    }
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  const categories = ['ALL', ...Array.from(new Set(books.map((b) => b.category)))];
  const bookById = (id) => books.find((b) => b.id === id);
  const todayIso = new Date().toISOString().slice(0, 10);

  const filteredBooks = books.filter((b) => {
    const matchCat = category === 'ALL' || b.category === category;
    const q = search.trim().toLowerCase();
    const matchQ = !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || (b.isbn || '').toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <div>
      <PageHeader title="School Library" subtitle="Browse available books, view your active borrowings and due dates, or submit a borrow request." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {/* Issued Books */}
      <div className="card-enterprise overflow-hidden mb-4">
        <div className="p-3 border-bottom surface-soft fw-bold small text-navy d-flex align-items-center gap-2">
          <BookOpen size={16} className="text-primary" /> My Issued Books ({issues.length})
        </div>
        <div className="table-responsive">
          <table className="table table-enterprise mb-0">
            <thead><tr><th>Book Title &amp; Author</th><th>Issue Date</th><th>Due Date</th><th>Fine</th><th>Return Status</th></tr></thead>
            <tbody>
              {issues.length === 0 ? (
                <tr><td colSpan="5" className="text-center text-secondary small py-4">No books currently issued to your account.</td></tr>
              ) : issues.map((iss) => {
                const bk = bookById(iss.bookId);
                const overdue = iss.status === 'ISSUED' && iss.dueDate && iss.dueDate < todayIso;
                return (
                  <tr key={iss.id}>
                    <td>
                      <div className="fw-semibold text-navy">{bk?.title || 'Book Title'}</div>
                      <div className="text-secondary" style={{ fontSize: '0.74rem' }}>{bk?.author || ''}</div>
                    </td>
                    <td className="small">{iss.issueDate}</td>
                    <td className={`small ${overdue ? 'text-danger fw-bold' : ''}`}>
                      {iss.dueDate} {overdue && '(OVERDUE)'}
                    </td>
                    <td className="small fw-semibold">Rs. {iss.fineAmount || 0}</td>
                    <td><StatusBadge status={overdue ? 'OVERDUE' : iss.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Catalog Search */}
      <div className="card-enterprise overflow-hidden mb-4">
        <div className="p-3 border-bottom surface-soft d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span className="fw-bold small text-navy d-flex align-items-center gap-2">
            <Library size={16} className="text-primary" /> Available Library Catalog ({filteredBooks.length})
          </span>
          <div className="d-flex flex-wrap gap-2 align-items-center">
            <div className="input-group input-group-sm" style={{ width: 220 }}>
              <span className="input-group-text surface-soft"><Search size={13} /></span>
              <input className="form-control" placeholder="Search title, author, ISBN..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="form-select form-select-sm" style={{ width: 'auto' }} value={category} onChange={(e) => setCategory(e.target.value)}>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div className="table-responsive">
          <table className="table table-enterprise mb-0">
            <thead><tr><th>Title</th><th>Author</th><th>Category</th><th>Shelf</th><th>Available / Total</th><th className="text-end">Request</th></tr></thead>
            <tbody>
              {filteredBooks.length === 0 ? (
                <tr><td colSpan="6" className="text-center text-secondary small py-4">No matching books found.</td></tr>
              ) : filteredBooks.map((b) => (
                <tr key={b.id}>
                  <td><div className="fw-semibold text-navy">{b.title}</div><div className="text-muted" style={{ fontSize: '0.72rem' }}>ISBN: {b.isbn || '—'}</div></td>
                  <td className="small">{b.author}</td>
                  <td><span className="badge surface-soft border text-navy">{b.category}</span></td>
                  <td className="small">{b.shelfLocation || '—'}</td>
                  <td className="small fw-semibold">{b.availableCopies} / {b.totalCopies}</td>
                  <td className="text-end">
                    {issues.some((i) => i.bookId === b.id && i.status === 'ISSUED') ? (
                      <span className="badge text-bg-success">Issued to You</span>
                    ) : requests.some((r) => r.bookId === b.id && r.status === 'PENDING') ? (
                      <span className="badge text-bg-warning">Requested</span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm rounded-pill px-3"
                        disabled={b.availableCopies <= 0}
                        onClick={() => requestBook(b)}
                      >
                        {b.availableCopies > 0 ? 'Request Book' : 'Unavailable'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {requests.length > 0 && (
        <div className="card-enterprise overflow-hidden">
          <div className="p-3 border-bottom surface-soft fw-bold small text-navy">My Book Borrow Requests ({requests.length})</div>
          <div className="table-responsive">
            <table className="table table-enterprise mb-0">
              <thead><tr><th>Book</th><th>Requested On</th><th>Status</th></tr></thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td className="fw-semibold text-navy">{bookById(r.bookId)?.title || r.bookId}</td>
                    <td className="small">{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : ''}</td>
                    <td><StatusBadge status={r.status} /></td>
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

export function StudentTransportPage() {
  useDocumentTitle('Transport | Student Portal');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiClient.get('/student-portal/transport')
      .then((res) => setData(res.data?.data || null))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load transport details')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="School Transport & Route" subtitle="Assigned campus bus, route stops, pickup/drop timings, and verified driver contact details." />
      <StatusAlert error={error} onDismiss={() => setError('')} />

      {!data?.allocated ? (
        <EmptyState title="No Transport Route Allocated" description="You are not currently registered for school bus commute. Contact the Transport Desk if you wish to opt in." />
      ) : (
        <div className="row g-4">
          <div className="col-lg-5">
            <div className="card-enterprise p-4 h-100">
              <div className="d-flex align-items-center gap-2 mb-3">
                <Bus size={20} className="text-primary" />
                <h2 className="h5 fw-bold mb-0">{data.route?.routeName}</h2>
              </div>
              <div className="d-flex flex-column gap-2 small">
                <div className="d-flex justify-content-between"><span className="text-secondary">Route Code</span><strong>{data.route?.routeCode}</strong></div>
                <div className="d-flex justify-content-between"><span className="text-secondary">Bus Registration</span><span className="badge bg-gold-soft text-navy">{data.vehicle?.registrationNumber}</span></div>
                <div className="d-flex justify-content-between"><span className="text-secondary">Vehicle Type</span><strong>{data.vehicle?.vehicleType} ({data.vehicle?.capacity} seats)</strong></div>
                <div className="d-flex justify-content-between"><span className="text-secondary">Assigned Stop</span><strong>{data.assignedStop?.stopName || 'Main Stop'}</strong></div>
                <div className="d-flex justify-content-between"><span className="text-secondary">Pickup Time</span><strong className="text-success">{data.assignedStop?.pickupTime || '—'}</strong></div>
                <div className="d-flex justify-content-between"><span className="text-secondary">Drop-off Time</span><strong className="text-primary">{data.assignedStop?.dropTime || '—'}</strong></div>
              </div>

              <hr />
              <div className="small">
                <div className="fw-bold text-navy mb-1">Driver &amp; Fleet Contact</div>
                <div className="text-secondary">Driver: <strong className="text-navy">{data.vehicle?.driverName}</strong></div>
                <div className="text-secondary"><Phone size={13} className="me-1" />{data.vehicle?.driverPhone}</div>
                {data.vehicle?.conductorName && (
                  <div className="text-secondary mt-1">Attendant: {data.vehicle.conductorName} ({data.vehicle.conductorPhone})</div>
                )}
              </div>

              <div className="mt-3 p-2 px-3 rounded-3 surface-soft border small text-secondary d-flex align-items-start gap-2">
                {data.realGpsConnected ? (
                  <>
                    <ShieldCheck size={16} className="text-success flex-shrink-0 mt-1" />
                    <span>Telemetry Device Connected: {data.vehicle?.gpsDeviceId}</span>
                  </>
                ) : (
                  <>
                    <AlertCircle size={16} className="text-secondary flex-shrink-0 mt-1" />
                    <span>Live GPS hardware tracking is not enabled on this vehicle; scheduled stop timings are shown.</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="col-lg-7">
            <div className="card-enterprise p-4 h-100">
              <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2"><MapPin size={18} className="text-primary" /> Route Stops Schedule</h2>
              <div className="d-flex flex-column gap-2">
                {(data.routeStops || []).map((st) => {
                  const isMine = st.id === data.assignedStop?.id;
                  return (
                    <div key={st.id} className={`p-3 rounded-3 border d-flex flex-wrap justify-content-between align-items-center gap-2 ${isMine ? 'border-primary bg-primary bg-opacity-10' : 'surface-soft'}`}>
                      <div>
                        <div className="fw-bold small text-navy">
                          Stop #{st.stopOrder}: {st.stopName}
                          {isMine && <span className="badge text-bg-primary ms-2">Your Stop</span>}
                        </div>
                      </div>
                      <div className="small text-secondary">
                        Pickup: <strong>{st.pickupTime}</strong> &bull; Drop: <strong>{st.dropTime}</strong>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
