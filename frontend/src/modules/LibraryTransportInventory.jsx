import React, { useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, PageHeader, StatusAlert, StatusBadge } from '../components/UiComponents';

export function LibraryModule() {
  const { hasAnyRole } = useAuth();
  const [books, setBooks] = useState([]);
  const [issues, setIssues] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [bookForm, setBookForm] = useState({ title: '', author: '', category: 'ACADEMIC', isbn: '', totalCopies: 5 });
  const [issueForm, setIssueForm] = useState({ bookId: '', borrowerUserId: '' });

  const isLibrarian = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'LIBRARIAN');

  const load = async () => {
    setLoading(true);
    try {
      const reqs = [apiClient.get('/library/books'), apiClient.get('/library/issues')];
      if (isLibrarian) reqs.push(apiClient.get('/users', { params: { size: 100 } }));
      const [bRes, iRes, uRes] = await Promise.all(reqs);
      setBooks(bRes.data?.data || []);
      setIssues(iRes.data?.data || []);
      if (uRes) setUsers(uRes.data?.data?.content || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load library'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const addBook = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/library/books', bookForm);
      setSuccess('Book added to catalog');
      setBookForm({ title: '', author: '', category: 'ACADEMIC', isbn: '', totalCopies: 5 });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to add book'));
    }
  };

  const issueBook = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/library/issues', issueForm);
      setSuccess('Book issued');
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Issue failed'));
    }
  };

  const returnBook = async (issueId) => {
    try {
      await apiClient.patch(`/library/issues/${issueId}/return`);
      setSuccess('Book returned');
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Return failed'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Library Management" subtitle="Book catalog, copy availability, issuing, returns, and overdue fine tracking." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {isLibrarian && (
        <div className="row g-4 mb-4">
          <div className="col-lg-6">
            <div className="card-enterprise p-4 h-100">
              <h2 className="h5 fw-bold mb-3">Add Book</h2>
              <form onSubmit={addBook} className="row g-2">
                <div className="col-md-6"><input className="form-control form-control-sm" placeholder="Title *" required value={bookForm.title} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} /></div>
                <div className="col-md-6"><input className="form-control form-control-sm" placeholder="Author *" required value={bookForm.author} onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })} /></div>
                <div className="col-md-4"><input className="form-control form-control-sm" placeholder="Category *" required value={bookForm.category} onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })} /></div>
                <div className="col-md-4"><input className="form-control form-control-sm" placeholder="ISBN" value={bookForm.isbn} onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })} /></div>
                <div className="col-md-2"><input type="number" min="1" className="form-control form-control-sm" value={bookForm.totalCopies} onChange={(e) => setBookForm({ ...bookForm, totalCopies: Number(e.target.value) })} /></div>
                <div className="col-md-2 d-grid"><button className="btn btn-royal btn-sm" type="submit">Add</button></div>
              </form>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="card-enterprise p-4 h-100">
              <h2 className="h5 fw-bold mb-3">Issue Book</h2>
              <form onSubmit={issueBook} className="row g-2">
                <div className="col-md-5">
                  <select className="form-select form-select-sm" required value={issueForm.bookId} onChange={(e) => setIssueForm({ ...issueForm, bookId: e.target.value })}>
                    <option value="">Select Book...</option>
                    {books.filter((b) => b.availableCopies > 0).map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
                  </select>
                </div>
                <div className="col-md-5">
                  <select className="form-select form-select-sm" required value={issueForm.borrowerUserId} onChange={(e) => setIssueForm({ ...issueForm, borrowerUserId: e.target.value })}>
                    <option value="">Borrower...</option>
                    {users.map((u) => <option key={u.id} value={u.id}>{u.fullName} ({u.username})</option>)}
                  </select>
                </div>
                <div className="col-md-2 d-grid"><button className="btn btn-royal btn-sm" type="submit">Issue</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      <div className="card-enterprise overflow-hidden mb-4">
        <div className="p-3 border-bottom surface-soft fw-bold small text-navy">Book Catalog ({books.length})</div>
        <div className="table-responsive">
          <table className="table table-enterprise mb-0">
            <thead><tr><th>Title</th><th>Author</th><th>Category</th><th>Available / Total</th></tr></thead>
            <tbody>
              {books.length === 0 ? <tr><td colSpan="4" className="text-center text-secondary py-3">No books in catalog yet.</td></tr> :
                books.map((b) => (
                  <tr key={b.id}>
                    <td className="fw-semibold text-navy">{b.title}</td>
                    <td className="small">{b.author}</td>
                    <td><span className="badge surface-soft border text-navy">{b.category}</span></td>
                    <td>{b.availableCopies} / {b.totalCopies}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card-enterprise overflow-hidden">
        <div className="p-3 border-bottom surface-soft fw-bold small text-navy">Book Issues ({issues.length})</div>
        <div className="table-responsive">
          <table className="table table-enterprise mb-0">
            <thead><tr><th>Issue Date</th><th>Due Date</th><th>Fine</th><th>Status</th>{isLibrarian && <th className="text-end">Action</th>}</tr></thead>
            <tbody>
              {issues.length === 0 ? <tr><td colSpan="5" className="text-center text-secondary py-3">No active or past issues.</td></tr> :
                issues.map((i) => (
                  <tr key={i.id}>
                    <td>{i.issueDate}</td>
                    <td>{i.dueDate}</td>
                    <td>{i.fineAmount}</td>
                    <td><StatusBadge status={i.status} /></td>
                    {isLibrarian && (
                      <td className="text-end">
                        {i.status === 'ISSUED' && <button className="btn btn-outline-success btn-sm" onClick={() => returnBook(i.id)}>Return</button>}
                      </td>
                    )}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function TransportModule() {
  const { hasAnyRole } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [allocations, setAllocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [vehForm, setVehForm] = useState({ registrationNumber: '', capacity: 40, driverName: '', driverPhone: '' });
  const [routeForm, setRouteForm] = useState({ routeCode: '', routeName: '', vehicleId: '', monthlyFee: 1500 });

  const canManage = hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'TRANSPORT_MANAGER');

  const load = async () => {
    setLoading(true);
    try {
      const [vRes, rRes, aRes] = await Promise.all([
        apiClient.get('/transport/vehicles'),
        apiClient.get('/transport/routes'),
        apiClient.get('/transport/allocations'),
      ]);
      setVehicles(vRes.data?.data || []);
      setRoutes(rRes.data?.data || []);
      setAllocations(aRes.data?.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load transport'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const createVehicle = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/transport/vehicles', vehForm);
      setSuccess('Vehicle registered');
      setVehForm({ registrationNumber: '', capacity: 40, driverName: '', driverPhone: '' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Vehicle creation failed'));
    }
  };

  const createRoute = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/transport/routes', { ...routeForm, vehicleId: routeForm.vehicleId || null });
      setSuccess('Route created');
      setRouteForm({ routeCode: '', routeName: '', vehicleId: '', monthlyFee: 1500 });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Route creation failed'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Transport Management" subtitle="Fleet vehicles, drivers, routes, stops, and student commute allocations." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      {canManage && (
        <div className="row g-4 mb-4">
          <div className="col-lg-6">
            <div className="card-enterprise p-4 h-100">
              <h2 className="h5 fw-bold mb-3">Register Vehicle</h2>
              <form onSubmit={createVehicle} className="row g-2">
                <div className="col-md-4"><input className="form-control form-control-sm" placeholder="Reg No. *" required value={vehForm.registrationNumber} onChange={(e) => setVehForm({ ...vehForm, registrationNumber: e.target.value })} /></div>
                <div className="col-md-4"><input className="form-control form-control-sm" placeholder="Driver Name *" required value={vehForm.driverName} onChange={(e) => setVehForm({ ...vehForm, driverName: e.target.value })} /></div>
                <div className="col-md-4"><input className="form-control form-control-sm" placeholder="Driver Phone *" required value={vehForm.driverPhone} onChange={(e) => setVehForm({ ...vehForm, driverPhone: e.target.value })} /></div>
                <div className="col-12 mt-2"><button className="btn btn-royal btn-sm" type="submit">Add Vehicle</button></div>
              </form>
            </div>
          </div>
          <div className="col-lg-6">
            <div className="card-enterprise p-4 h-100">
              <h2 className="h5 fw-bold mb-3">Create Route</h2>
              <form onSubmit={createRoute} className="row g-2">
                <div className="col-md-3"><input className="form-control form-control-sm" placeholder="Code *" required value={routeForm.routeCode} onChange={(e) => setRouteForm({ ...routeForm, routeCode: e.target.value })} /></div>
                <div className="col-md-5"><input className="form-control form-control-sm" placeholder="Route Name *" required value={routeForm.routeName} onChange={(e) => setRouteForm({ ...routeForm, routeName: e.target.value })} /></div>
                <div className="col-md-4"><input type="number" className="form-control form-control-sm" placeholder="Monthly Fee" value={routeForm.monthlyFee} onChange={(e) => setRouteForm({ ...routeForm, monthlyFee: Number(e.target.value) })} /></div>
                <div className="col-12 mt-2"><button className="btn btn-royal btn-sm" type="submit">Add Route</button></div>
              </form>
            </div>
          </div>
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="card-enterprise p-4">
            <h2 className="h5 fw-bold mb-3">Fleet ({vehicles.length})</h2>
            {vehicles.map((v) => (
              <div key={v.id} className="small py-2 border-top d-flex justify-content-between">
                <div><strong>{v.registrationNumber}</strong> — Driver: {v.driverName} ({v.driverPhone})</div>
                <StatusBadge status={v.status} />
              </div>
            ))}
          </div>
        </div>
        <div className="col-lg-6">
          <div className="card-enterprise p-4">
            <h2 className="h5 fw-bold mb-3">Routes ({routes.length}) &amp; Allocations ({allocations.length})</h2>
            {routes.map((r) => (
              <div key={r.id} className="small py-2 border-top d-flex justify-content-between">
                <span><strong>{r.routeCode}</strong> — {r.routeName}</span>
                <span>Fee: {r.monthlyFee}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function InventoryModule() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ itemCode: '', name: '', category: 'LAB_EQUIPMENT', quantity: 10, reorderLevel: 2, location: '' });

  const load = () => {
    setLoading(true);
    apiClient.get('/inventory/items')
      .then((r) => setItems(r.data?.data || []))
      .catch((e) => setError(extractErrorMessage(e, 'Failed to load inventory')))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const addItem = async (e) => {
    e.preventDefault();
    try {
      await apiClient.post('/inventory/items', form);
      setSuccess('Inventory item saved');
      setForm({ itemCode: '', name: '', category: 'LAB_EQUIPMENT', quantity: 10, reorderLevel: 2, location: '' });
      load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save item'));
    }
  };

  if (loading) return <LoadingSkeleton rows={4} />;

  return (
    <div>
      <PageHeader title="Inventory & Assets" subtitle="Track furniture, computers, laboratory gear, sports equipment, and stationery stock." />
      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />

      <div className="card-enterprise p-4 mb-4">
        <h2 className="h5 fw-bold mb-3">Register Asset / Stock Item</h2>
        <form onSubmit={addItem} className="row g-2">
          <div className="col-md-2"><input className="form-control form-control-sm" placeholder="Code *" required value={form.itemCode} onChange={(e) => setForm({ ...form, itemCode: e.target.value })} /></div>
          <div className="col-md-3"><input className="form-control form-control-sm" placeholder="Item Name *" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="col-md-2"><input className="form-control form-control-sm" placeholder="Category *" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
          <div className="col-md-2"><input type="number" className="form-control form-control-sm" placeholder="Qty" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} /></div>
          <div className="col-md-2"><input className="form-control form-control-sm" placeholder="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
          <div className="col-md-1 d-grid"><button className="btn btn-royal btn-sm" type="submit">Add</button></div>
        </form>
      </div>

      <div className="card-enterprise overflow-hidden">
        <div className="table-responsive">
          <table className="table table-enterprise mb-0">
            <thead><tr><th>Code</th><th>Item</th><th>Category</th><th>Quantity</th><th>Location</th><th>Condition</th></tr></thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id}>
                  <td className="fw-semibold text-navy">{it.itemCode}</td>
                  <td>{it.name}</td>
                  <td className="small">{it.category}</td>
                  <td className={it.quantity <= it.reorderLevel ? 'text-danger fw-bold' : ''}>{it.quantity} {it.unit}</td>
                  <td className="small text-secondary">{it.location || '—'}</td>
                  <td><StatusBadge status={it.conditionStatus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
