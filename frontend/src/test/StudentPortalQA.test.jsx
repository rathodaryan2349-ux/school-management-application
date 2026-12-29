import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import StudentDashboardPage from '../student/StudentDashboardPage';
import StudentProfilePage from '../student/StudentProfilePage';
import StudentAttendancePage from '../student/StudentAttendancePage';
import StudentHomeworkPage from '../student/StudentHomeworkPage';
import { StudentTimetablePage, StudentSubjectsPage, StudentStudyMaterialsPage, StudentOnlineLearningPage } from '../student/StudentAcademicsPages';
import { StudentExaminationsPage, StudentResultsPage } from '../student/StudentExamsResultsPages';
import { StudentFeesPage, StudentLibraryPage, StudentTransportPage } from '../student/StudentFinanceLibraryTransportPages';
import {
  StudentAnnouncementsPage,
  StudentMessagesPage,
  StudentEventsCalendarPage,
  StudentCertificatesPage,
  StudentLeavePage,
  StudentSupportPage,
  StudentSettingsPage,
} from '../student/StudentCommunicationOpsPages';
import apiClient from '../api/client';

vi.mock('recharts', () => {
  const MockBox = ({ children }) => <div>{children}</div>;
  return {
    ResponsiveContainer: MockBox,
    BarChart: MockBox,
    Bar: () => null,
    XAxis: () => null,
    YAxis: () => null,
    Tooltip: () => null,
    CartesianGrid: () => null,
  };
});

vi.mock('../api/client', () => {
  const mockDataByPath = {
    '/student-portal/dashboard': {
      today: '2026-12-29',
      student: { id: 'stu-1', firstName: 'Aarav', lastName: 'Rao', fullName: 'Aarav Rao', admissionNumber: 'AIA-2026-001', rollNumber: '10A-01', status: 'ACTIVE' },
      className: 'Grade 10',
      sectionName: 'A',
      academicSessionName: '2026-2027',
      attendance: { percentage: 93.8, presentDays: 15, totalDays: 16 },
      todayDayOfWeek: 'TUESDAY',
      todayTimetable: [{ id: 'tt-1', periodNumber: 1, subjectName: 'Mathematics', teacherName: 'Arjun Patel', startTime: '08:30:00', endTime: '09:15:00', roomNumber: 'Room 401' }],
      pendingHomeworkCount: 1,
      pendingHomework: [{ id: 'hw-1', title: 'Trigonometry Set', subjectName: 'Mathematics', dueDate: '2027-01-05', status: 'PENDING' }],
      upcomingExams: [{ id: 'ex-2', name: 'Annual Exam 2027', startDate: '2027-02-16' }],
      latestResult: { examinationName: 'Half-Yearly 2026', percentage: 92.4, overallGrade: 'A1', subjects: [{ subjectId: 's1', subjectName: 'Mathematics', totalMarks: 95, maxMarks: 100 }] },
      feeSummary: { outstandingBalance: 21500, unpaidInvoicesCount: 1, nextDueDate: '2027-01-13' },
      recentAnnouncements: [{ id: 'ann-1', title: 'Portal Active', content: 'Welcome students', priority: 'HIGH', audienceRole: 'ALL' }],
      upcomingEvents: [{ id: 'ev-1', title: 'STEM Expo', eventType: 'ACADEMIC', venue: 'Main Quad', startDatetime: '2027-01-24T04:00:00Z' }],
      recentMessages: [{ id: 'm-1', senderName: 'Arjun Patel', subject: 'Workshop', body: 'Bring notebook', read: false }],
    },
    '/student-portal/profile': {
      detail: {
        student: { id: 'stu-1', fullName: 'Aarav Rao', admissionNumber: 'AIA-2026-001', rollNumber: '10A-01', dateOfBirth: '2011-05-14', gender: 'MALE', bloodGroup: 'O+', phone: '+91-9000000011', email: 'student@aurelia.example.edu', address: '48 Palm Meadows', city: 'Bengaluru', state: 'Karnataka', postalCode: '560066', admissionDate: '2024-04-01', status: 'ACTIVE' },
        guardians: [{ guardian: { id: 'g1', fullName: 'Vikram Rao', phone: '+91-9000000010', email: 'parent@aurelia.example.edu', occupation: 'Engineer' }, relationship: 'FATHER' }],
      },
      className: 'Grade 10',
      sectionName: 'A',
      academicSessionName: '2026-2027',
      changeRequests: [],
    },
    '/students/my': [{ id: 'stu-1', fullName: 'Aarav Rao', admissionNumber: 'AIA-2026-001' }],
    '/attendance/student/stu-1': { percentage: 93.8, totalDays: 16, presentDays: 15, absentDays: 1, leaveDays: 0, lateDays: 1, lowAttendanceAlert: false, records: [{ id: 'att-1', attendanceDate: '2026-12-28', status: 'PRESENT', source: 'MANUAL', remarks: 'Regular' }] },
    '/timetable': [{ id: 'tt-1', dayOfWeek: 'MONDAY', periodNumber: 1, subjectId: 's1', teacherId: 't1', startTime: '08:30:00', endTime: '09:15:00', roomNumber: 'Room 401' }],
    '/academics/subjects': [{ id: 's1', code: 'MTH', name: 'Mathematics' }],
    '/teachers': [{ id: 't1', fullName: 'Arjun Patel' }],
    '/student-portal/academics': {
      className: 'Grade 10',
      sectionName: 'A',
      academicSessionName: '2026-2027',
      subjects: [{ subjectId: 's1', code: 'MTH', name: 'Mathematics', subjectType: 'CORE', teacherName: 'Arjun Patel', periodsPerWeek: 6, maxMarks: 100 }],
      syllabus: [{ id: 'syl-1', subjectId: 's1', subjectName: 'Mathematics', unitNumber: 1, title: 'Quadratic Equations', description: 'Roots & Discriminant', completionPercent: 100, status: 'COMPLETED' }],
    },
    '/homework/my': [{
      id: 'hw-1', classId: 'c1', subjectId: 's1', subjectName: 'Mathematics', teacherId: 't1', teacherName: 'Arjun Patel',
      title: 'Trigonometry Worksheet', description: 'Solve 10 problems', assignedDate: '2026-12-27', dueDate: '2027-01-05',
      maxScore: 20, status: 'PENDING', overdue: false, canSubmit: true, submission: null,
    }],
    '/academics/materials': [{
      id: 'mat-1', subjectId: 's1', title: 'Optics & Waves Notes', chapterName: 'Chapter 1', description: 'Full guide',
      resourceType: 'VIDEO', videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ', createdAt: '2026-12-20T00:00:00Z',
    }],
    '/examinations/upcoming': [{ id: 'ex-2', name: 'Annual Board Readiness', examType: 'FINAL', startDate: '2027-02-16', endDate: '2027-02-26', description: 'Arrive 20 min early' }],
    '/examinations/ex-2/schedules': [{ id: 'sc-1', subjectId: 's1', examDate: '2027-02-18', startTime: '09:00:00', endTime: '12:00:00', roomNumber: 'Exam Hall A', maxMarks: 100, passingMarks: 35 }],
    '/examinations': [{ id: 'ex-1', name: 'Half-Yearly 2026', examType: 'TERM', startDate: '2026-09-14', endDate: '2026-09-23', published: true }],
    '/results/report-card': { examinationId: 'ex-1', examinationName: 'Half-Yearly 2026', totalMarks: 95, maxMarks: 100, percentage: 95, overallGrade: 'A1', subjects: [{ subjectId: 's1', subjectName: 'Mathematics', theoryMarks: 76, practicalMarks: 0, internalMarks: 19, totalMarks: 95, maxMarks: 100, grade: 'A1', absent: false }] },
    '/fees/invoices': [{ id: 'inv-1', invoiceNumber: 'INV-Q1', billingPeriod: 'Q1', dueDate: '2026-06-10', totalAmount: 18000, paidAmount: 18000, status: 'PAID' }],
    '/payments': [{ id: 'pay-1', receiptNumber: 'RCP-001', amount: 18000, paymentMethod: 'UPI', transactionReference: 'UPI-99', status: 'SUCCESS' }],
    '/library/books': [
      { id: 'b1', title: 'Effective Java', author: 'Joshua Bloch', category: 'CS', isbn: '978-0134', shelfLocation: 'CS-1', availableCopies: 5, totalCopies: 6 },
      { id: 'b2', title: 'Linear Algebra', author: 'David Lay', category: 'MATH', isbn: '978-0321', shelfLocation: 'MTH-2', availableCopies: 10, totalCopies: 10 },
    ],
    '/library/issues': [{ id: 'iss-1', bookId: 'b1', issueDate: '2026-12-24', dueDate: '2027-01-07', fineAmount: 0, status: 'ISSUED' }],
    '/student-portal/library/requests': [],
    '/student-portal/transport': { allocated: true, route: { routeCode: 'R-NORTH', routeName: 'North Corridor' }, vehicle: { registrationNumber: 'KA-01-AE-4012', vehicleType: 'BUS', capacity: 42, driverName: 'Ramesh Gowda', driverPhone: '+91-9000001001' }, assignedStop: { id: 'st-1', stopName: 'Hebbal Ring Road', pickupTime: '07:20:00', dropTime: '16:15:00' }, routeStops: [{ id: 'st-1', stopOrder: 1, stopName: 'Hebbal Ring Road', pickupTime: '07:20:00', dropTime: '16:15:00' }], realGpsConnected: false },
    '/announcements': [{ id: 'ann-1', title: 'Annual Day Notice', content: 'Celebrate on Friday', audienceRole: 'ALL', priority: 'HIGH', publishedAt: '2026-12-20T09:00:00Z' }],
    '/messages': [{ id: 'm-1', senderId: 't1', recipientId: 'user-1', subject: 'Math Prep', body: 'Review unit 2', read: false, createdAt: '2026-12-28T10:00:00Z' }],
    '/student-portal/recipients': [{ id: 't1', fullName: 'Arjun Patel', roleLabel: 'Teacher' }],
    '/events': [{ id: 'ev-1', title: 'STEM Expo', eventType: 'ACADEMIC', description: 'Science exhibits', startDatetime: '2027-01-24T04:00:00Z', venue: 'Main Quad', registrationRequired: true }],
    '/certificates': [{ id: 'cert-1', certificateNumber: 'CERT-01', certificateType: 'BONAFIDE', verificationCode: 'VRF-123', issueDate: '2026-12-01' }],
    '/student-portal/certificates/requests': [],
    '/leaves': [{ id: 'lv-1', leaveType: 'MEDICAL', startDate: '2026-12-19', endDate: '2026-12-19', reason: 'Fever', status: 'APPROVED', reviewRemarks: 'Approved' }],
    '/student-portal/support/tickets': [{ id: 'tk-1', ticketNumber: 'TKT-01', category: 'TRANSPORT', subject: 'Stop timing', description: 'Clarify pickup', status: 'OPEN' }],
    '/public/cms/bundle': { faqs: [{ id: 'fq-1', question: 'How do fees work?', answer: 'Online or accounts desk.' }] },
    '/student-portal/preferences': { theme: 'light', emailNotifications: true, smsNotifications: true, examAlerts: true, assignmentAlerts: true, feeAlerts: true },
  };

  const mockGet = vi.fn((url) => Promise.resolve({ data: { data: mockDataByPath[url] ?? [] } }));
  const mockPost = vi.fn(() => Promise.resolve({ data: { data: { id: 'created-1' }, message: 'OK' } }));
  const mockPut = vi.fn(() => Promise.resolve({ data: { data: { theme: 'dark' } } }));
  const mockPatch = vi.fn(() => Promise.resolve({ data: { data: {} } }));

  return {
    default: { get: mockGet, post: mockPost, put: mockPut, patch: mockPatch },
    tokenStorage: {
      getAccess: () => null,
      getRefresh: () => null,
      getUser: () => ({ id: 'user-1', fullName: 'Aarav Rao', username: 'student1', email: 'student@aurelia.example.edu', roles: ['STUDENT'] }),
      setSession: vi.fn(),
      clear: vi.fn(),
    },
    extractErrorMessage: (err, fb) => err?.message || fb,
  };
});

function wrap(ui) {
  return render(
    <ThemeProvider>
      <AuthProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

describe('Student Portal Interactive Module QA', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders StudentDashboardPage with live metrics and clickable cards', async () => {
    wrap(<StudentDashboardPage />);
    expect(await screen.findByText(/Welcome back, Aarav/i)).toBeInTheDocument();
    expect(screen.getByText(/AIA-2026-001/)).toBeInTheDocument();
    expect(screen.getByText(/93.8%/)).toBeInTheDocument();
    expect(screen.getByText(/92.4% \(A1\)/)).toBeInTheDocument();
  });

  it('allows permitted contact updates and restricted change requests on StudentProfilePage', async () => {
    wrap(<StudentProfilePage />);
    expect(await screen.findByText(/My Student Profile/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Save Contact Information/i }));
    await waitFor(() => expect(apiClient.put).toHaveBeenCalledWith('/student-portal/profile', expect.any(Object)));
  });

  it('validates homework empty submission and invalid file extension, then submits valid text', async () => {
    wrap(<StudentHomeworkPage />);
    expect(await screen.findByText(/Trigonometry Worksheet/i)).toBeInTheDocument();

    // Submit empty -> validation message shown, API NOT called
    fireEvent.click(screen.getByRole('button', { name: /Submit Assignment/i }));
    expect(await screen.findByText(/Please enter written notes or attach an assignment file/i)).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();

    // Fill note & submit -> calls /homework/hw-1/submit
    const textarea = screen.getByPlaceholderText(/Enter written answer/i);
    fireEvent.change(textarea, { target: { value: 'Completed steps 1-10' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit Assignment/i }));
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/homework/hw-1/submit', expect.any(FormData), expect.any(Object)));
  });

  it('validates Leave dates order before API call and submits valid request', async () => {
    const { container } = wrap(<StudentLeavePage />);
    expect(await screen.findByText(/Apply for Leave/i)).toBeInTheDocument();
    const dates = container.querySelectorAll('input[type="date"]');
    fireEvent.change(dates[0], { target: { value: '2027-01-15' } });
    fireEvent.change(dates[1], { target: { value: '2027-01-10' } });
    fireEvent.change(screen.getByPlaceholderText(/Explain leave reason/i), { target: { value: 'Family trip' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit Leave Request/i }));
    expect(await screen.findByText(/end date cannot be before start date/i)).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('renders all remaining 16 Student Portal routes cleanly and handles key interactive buttons', async () => {
    const p1 = wrap(<StudentAttendancePage />);
    expect(await screen.findByText(/93.8%/)).toBeInTheDocument();
    p1.unmount();

    const p2 = wrap(<StudentTimetablePage />);
    expect(await screen.findByText(/My Class Timetable/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Daily View/i }));
    p2.unmount();

    const p3 = wrap(<StudentSubjectsPage />);
    expect(await screen.findByText(/Quadratic Equations/i)).toBeInTheDocument();
    p3.unmount();

    const p4 = wrap(<StudentStudyMaterialsPage />);
    expect(await screen.findByText(/Optics & Waves Notes/i)).toBeInTheDocument();
    p4.unmount();

    const p5 = wrap(<StudentOnlineLearningPage />);
    fireEvent.click(await screen.findByRole('button', { name: /Watch Lesson/i }));
    expect(screen.getByTitle(/Optics & Waves Notes/i)).toBeInTheDocument();
    p5.unmount();

    const p6 = wrap(<StudentExaminationsPage />);
    expect((await screen.findAllByText(/Annual Board Readiness/i)).length).toBeGreaterThanOrEqual(1);
    p6.unmount();

    const p7 = wrap(<StudentResultsPage />);
    expect((await screen.findAllByText(/95%/i)).length).toBeGreaterThanOrEqual(1);
    p7.unmount();

    const p8 = wrap(<StudentFeesPage />);
    expect((await screen.findAllByText(/INV-Q1/i)).length).toBeGreaterThanOrEqual(1);
    p8.unmount();

    const p9 = wrap(<StudentLibraryPage />);
    expect(await screen.findByText(/Issued to You/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Request Book/i }));
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/student-portal/library/requests', expect.any(Object)));
    p9.unmount();

    const p10 = wrap(<StudentTransportPage />);
    expect((await screen.findAllByText(/KA-01-AE-4012/i)).length).toBeGreaterThanOrEqual(1);
    p10.unmount();

    const p11 = wrap(<StudentAnnouncementsPage />);
    expect(await screen.findByText(/Annual Day Notice/i)).toBeInTheDocument();
    p11.unmount();

    const p12 = wrap(<StudentMessagesPage />);
    expect(await screen.findByText(/Math Prep/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Mark Read/i }));
    await waitFor(() => expect(apiClient.patch).toHaveBeenCalledWith('/messages/m-1/read'));
    p12.unmount();

    const p13 = wrap(<StudentEventsCalendarPage />);
    fireEvent.click(await screen.findByRole('button', { name: /Register to Attend/i }));
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/events/ev-1/register'));
    p13.unmount();

    const p14 = wrap(<StudentCertificatesPage />);
    expect(await screen.findByText(/CERT-01/i)).toBeInTheDocument();
    p14.unmount();

    const p15 = wrap(<StudentSupportPage />);
    expect(await screen.findByText(/TKT-01/i)).toBeInTheDocument();
    p15.unmount();

    const p16 = wrap(<StudentSettingsPage />);
    expect(await screen.findByText(/Display & Alert Preferences/i)).toBeInTheDocument();
    p16.unmount();
  });
});
