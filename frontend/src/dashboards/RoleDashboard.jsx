import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import apiClient, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton, PageHeader, StatCard, StatusAlert, StatusBadge } from '../components/UiComponents';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function RoleDashboard() {
  useDocumentTitle('Dashboard | Aurelia School ERP');
  const { user, hasAnyRole } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [execSummary, setExecSummary] = useState(null);
  const [myStudents, setMyStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [studentAttendance, setStudentAttendance] = useState(null);
  const [studentInvoices, setStudentInvoices] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  const isExecutiveOrStaff = hasAnyRole(
    'SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT', 'HR_MANAGER', 'RECEPTIONIST', 'LIBRARIAN', 'TRANSPORT_MANAGER'
  );
  const isParentOrStudent = hasAnyRole('PARENT', 'STUDENT');

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const requests = [apiClient.get('/announcements')];
        if (isExecutiveOrStaff) {
          requests.push(apiClient.get('/reports/executive-summary'));
        }
        if (isParentOrStudent) {
          requests.push(apiClient.get('/students/my'));
        }
        const results = await Promise.all(requests);
        if (!mounted) return;
        setAnnouncements(results[0].data?.data || []);
        let idx = 1;
        if (isExecutiveOrStaff) {
          setExecSummary(results[idx++]?.data?.data || null);
        }
        if (isParentOrStudent) {
          const kids = results[idx]?.data?.data || [];
          setMyStudents(kids);
          if (kids.length > 0) {
            setSelectedStudentId(kids[0].id);
          }
        }
      } catch (err) {
        if (mounted) setError(extractErrorMessage(err, 'Failed to load dashboard'));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [isExecutiveOrStaff, isParentOrStudent]);

  useEffect(() => {
    if (!selectedStudentId) return;
    let active = true;
    Promise.all([
      apiClient.get(`/attendance/student/${selectedStudentId}`),
      apiClient.get('/fees/invoices', { params: { studentId: selectedStudentId } }),
    ])
      .then(([attRes, invRes]) => {
        if (!active) return;
        setStudentAttendance(attRes.data?.data || null);
        setStudentInvoices(invRes.data?.data || []);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [selectedStudentId]);

  if (loading) return <LoadingSkeleton rows={5} />;

  const financeChartData = execSummary
    ? [
        { name: 'Billed Fees', amount: Number(execSummary.totalBilledFees || 0) },
        { name: 'Collected', amount: Number(execSummary.totalCollectedFees || 0) },
        { name: 'Outstanding', amount: Number(execSummary.totalOutstandingFees || 0) },
        { name: 'Expenses', amount: Number(execSummary.totalExpenses || 0) },
      ]
    : [];

  const downloadCsv = async (path, filename) => {
    try {
      const res = await apiClient.get(path, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractErrorMessage(err, 'Export failed'));
    }
  };

  return (
    <div>
      <PageHeader
        title={`Welcome, ${user?.fullName || user?.username}`}
        subtitle={`Active Roles: ${user?.roles?.join(', ')}`}
        actions={
          hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL', 'ACCOUNTANT') && (
            <>
              {hasAnyRole('SUPER_ADMIN', 'SCHOOL_ADMIN', 'PRINCIPAL') && (
                <button className="btn btn-outline-primary btn-sm" onClick={() => downloadCsv('/reports/export/students.csv', 'students-report.csv')}>
                  <i className="bi bi-download me-1" />Export Students CSV
                </button>
              )}
              <button className="btn btn-outline-secondary btn-sm" onClick={() => downloadCsv('/reports/export/fees.csv', 'fees-report.csv')}>
                <i className="bi bi-file-earmark-spreadsheet me-1" />Export Fees CSV
              </button>
            </>
          )
        }
      />

      <StatusAlert error={error} onDismiss={() => setError('')} />

      {/* Executive / Admin / Accountant / Staff Overview */}
      {execSummary && (
        <>
          <div className="row g-3 mb-4">
            <div className="col-6 col-lg-3">
              <StatCard title="Total Students" value={execSummary.totalStudents} icon="bi-mortarboard-fill" tone="primary" />
            </div>
            <div className="col-6 col-lg-3">
              <StatCard title="Faculty / Staff" value={`${execSummary.totalTeachers} / ${execSummary.totalStaff}`} icon="bi-people-fill" tone="navy" />
            </div>
            <div className="col-6 col-lg-3">
              <StatCard title="Pending Admissions" value={execSummary.pendingApplications} subtitle={`${execSummary.openEnquiries} open enquiries`} icon="bi-person-plus-fill" tone="warning" />
            </div>
            <div className="col-6 col-lg-3">
              <StatCard
                title="Today Attendance"
                value={execSummary.todayAttendanceMarked > 0 ? `${execSummary.todayAttendancePresent}/${execSummary.todayAttendanceMarked}` : 'Not marked'}
                icon="bi-calendar-check-fill"
                tone="success"
              />
            </div>
          </div>

          <div className="row g-4 mb-4">
            <div className="col-lg-7">
              <div className="card-enterprise p-4 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h2 className="h5 fw-bold mb-0">Financial Overview</h2>
                  <Link to="/erp/fees" className="small fw-semibold text-decoration-none">Open Finance</Link>
                </div>
                <div style={{ width: '100%', height: 250 }}>
                  <ResponsiveContainer>
                    <BarChart data={financeChartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="amount" fill="#1E5EFF" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="card-enterprise p-4 h-100">
                <h2 className="h5 fw-bold mb-3">Operational Queues</h2>
                <div className="d-flex flex-column gap-3">
                  <div className="d-flex justify-content-between align-items-center p-3 rounded-3 border surface-soft">
                    <div>
                      <div className="fw-semibold small text-navy">Leave Requests Pending</div>
                      <div className="text-secondary" style={{ fontSize: '0.78rem' }}>Staff &amp; student requests</div>
                    </div>
                    <Link to="/erp/staff" className="badge text-bg-warning text-decoration-none fs-6">{execSummary.pendingLeaves}</Link>
                  </div>
                  <div className="d-flex justify-content-between align-items-center p-3 rounded-3 border surface-soft">
                    <div>
                      <div className="fw-semibold small text-navy">Library Catalog &amp; Active Issues</div>
                      <div className="text-secondary" style={{ fontSize: '0.78rem' }}>{execSummary.totalBookTitles} book titles</div>
                    </div>
                    <Link to="/erp/library" className="badge text-bg-primary text-decoration-none fs-6">{execSummary.activeBookIssues}</Link>
                  </div>
                  <div className="d-flex justify-content-between align-items-center p-3 rounded-3 border surface-soft">
                    <div>
                      <div className="fw-semibold small text-navy">Transport Fleet</div>
                      <div className="text-secondary" style={{ fontSize: '0.78rem' }}>Registered buses &amp; vans</div>
                    </div>
                    <Link to="/erp/transport" className="badge text-bg-success text-decoration-none fs-6">{execSummary.totalVehicles}</Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Teacher Quick Workspace */}
      {hasAnyRole('TEACHER') && !execSummary && (
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <Link to="/erp/attendance" className="text-decoration-none">
              <StatCard title="Mark Attendance" value="Daily Register" subtitle="Class & subject attendance" icon="bi-calendar-check" tone="success" />
            </Link>
          </div>
          <div className="col-md-4">
            <Link to="/erp/homework" className="text-decoration-none">
              <StatCard title="Homework & Grading" value="Assignments" subtitle="Create & check submissions" icon="bi-pencil-square" tone="primary" />
            </Link>
          </div>
          <div className="col-md-4">
            <Link to="/erp/examinations" className="text-decoration-none">
              <StatCard title="Marks Entry" value="Examinations" subtitle="Enter & verify subject scores" icon="bi-award" tone="warning" />
            </Link>
          </div>
        </div>
      )}

      {/* Parent / Student Portal with Multi-Child Switcher */}
      {isParentOrStudent && (
        <div className="mb-4">
          {myStudents.length > 1 && (
            <div className="card-enterprise p-3 mb-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
              <span className="fw-semibold small text-navy">Select Child Profile:</span>
              <div className="d-flex flex-wrap gap-2">
                {myStudents.map((kid) => (
                  <button
                    key={kid.id}
                    className={`btn btn-sm ${selectedStudentId === kid.id ? 'btn-royal' : 'btn-outline-primary'}`}
                    onClick={() => setSelectedStudentId(kid.id)}
                  >
                    {kid.firstName} {kid.lastName} ({kid.admissionNumber})
                  </button>
                ))}
              </div>
            </div>
          )}

          {myStudents.length === 0 ? (
            <div className="card-enterprise p-4 small text-secondary">No linked student profile found for this account yet.</div>
          ) : (
            <div className="row g-3">
              <div className="col-md-4">
                <StatCard
                  title="Attendance Rate"
                  value={studentAttendance ? `${studentAttendance.percentage}%` : '—'}
                  subtitle={studentAttendance ? `${studentAttendance.presentDays}/${studentAttendance.totalDays} days present` : ''}
                  icon="bi-calendar-check"
                  tone={studentAttendance?.lowAttendanceAlert ? 'danger' : 'success'}
                />
              </div>
              <div className="col-md-4">
                <StatCard
                  title="Open Fee Invoices"
                  value={studentInvoices.filter((i) => i.status !== 'PAID').length}
                  subtitle="View receipts & pay in Fees tab"
                  icon="bi-receipt"
                  tone="warning"
                />
              </div>
              <div className="col-md-4">
                <StatCard
                  title="Student Status"
                  value={myStudents.find((s) => s.id === selectedStudentId)?.status || 'ACTIVE'}
                  subtitle={`Adm No: ${myStudents.find((s) => s.id === selectedStudentId)?.admissionNumber || ''}`}
                  icon="bi-mortarboard"
                  tone="primary"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Recent School Notices */}
      <div className="card-enterprise p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="h5 fw-bold mb-0">Recent Notices &amp; Circulars</h2>
          <Link to="/erp/communication" className="small fw-semibold text-decoration-none">View All</Link>
        </div>
        {announcements.length === 0 ? (
          <p className="text-secondary small mb-0">No active notices right now.</p>
        ) : (
          <div className="list-group list-group-flush">
            {announcements.slice(0, 5).map((a) => (
              <div className="list-group-item px-0 py-3" key={a.id}>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="fw-bold text-navy">{a.title}</span>
                  <StatusBadge status={a.priority} />
                </div>
                <p className="small text-secondary mb-0 mt-1">{a.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
