import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import TeacherLayout from '../layouts/TeacherLayout';
import TeacherDashboardPage from '../teacher/TeacherDashboardPage';
import TeacherProfilePage from '../teacher/TeacherProfilePage';
import { TeacherClassesPage, TeacherStudentsPage } from '../teacher/TeacherClassesStudentsPages';
import TeacherAttendancePage from '../teacher/TeacherAttendancePage';
import {
  TeacherTimetablePage,
  TeacherHomeworkPage,
  TeacherEvaluationPage,
  TeacherStudyMaterialsPage,
  TeacherLessonPlanningPage,
} from '../teacher/TeacherAcademicOpsPages';
import {
  TeacherExaminationsPage,
  TeacherMarksGradesPage,
  TeacherAnalyticsPages,
} from '../teacher/TeacherExamsMarksAnalyticsPages';
import {
  TeacherCommunicationPage,
  TeacherAnnouncementsPage,
  TeacherEventsCalendarPage,
  TeacherLeaveApplicationPage,
  TeacherSalaryPayslipsPage,
  TeacherNotificationsPage,
  TeacherSupportPage,
  TeacherSettingsPage,
} from '../teacher/TeacherCommsPersonalPages';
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
    Legend: () => null,
    CartesianGrid: () => null,
  };
});

vi.mock('../api/client', () => {
  const mockDataByPath = {
    '/teacher-portal/dashboard': {
      staffId: 'stf-1',
      employeeCode: 'TCH-1001',
      fullName: 'Arjun Patel',
      designation: 'Senior Mathematics Educator',
      departmentName: 'Mathematics',
      photoUrl: null,
      assignedSubjects: ['Mathematics'],
      assignedClasses: ['Grade 10'],
      todayDate: '2026-12-29',
      totalAssignedStudents: 1,
      todayClassesCount: 1,
      pendingAssignmentsToReview: 1,
      pendingAttendanceCount: 0,
      upcomingExaminationsCount: 1,
      unreadNotifications: 2,
      todayTimetable: [{ id: 'tt-1', classId: 'c10', className: 'Grade 10', sectionName: 'A', subjectId: 's-mth', subjectName: 'Mathematics', dayOfWeek: 'TUE', periodNumber: 1, startTime: '08:30:00', endTime: '09:15:00', roomNumber: '401' }],
      weeklyTimetable: [{ id: 'tt-1', classId: 'c10', className: 'Grade 10', sectionName: 'A', subjectId: 's-mth', subjectName: 'Mathematics', dayOfWeek: 'MON', periodNumber: 1, startTime: '08:30:00', endTime: '09:15:00', roomNumber: '401' }],
      pendingEvaluations: [{ submissionId: 'sub-1', homeworkId: 'hw-1', homeworkTitle: 'Trig Worksheet', className: 'Grade 10', subjectName: 'Mathematics', studentName: 'Aarav Rao', admissionNumber: 'AIA-2026-001', status: 'SUBMITTED', maxScore: 20 }],
      upcomingExaminations: [{ id: 'ex-1', name: 'Half-Yearly 2026', examType: 'TERM', startDate: '2026-10-12', endDate: '2026-10-20' }],
      recentAnnouncements: [{ id: 'ann-1', title: 'PTM Schedule', content: 'Parent meeting Friday', priority: 'HIGH', audienceRole: 'ALL', publishedAt: '2026-12-28T08:00:00Z' }],
      recentMessages: [{ id: 'm-1', senderId: 'u-p1', senderName: 'Vikram Rao', subject: 'Progress Inquiry', body: 'Hello Sir', read: false }],
      upcomingEvents: [{ id: 'ev-1', title: 'Maths Olympiad', eventType: 'ACADEMIC', venue: 'Auditorium', startDatetime: '2027-01-12T04:00:00Z' }],
    },
    '/teacher-portal/profile': {
      staffId: 'stf-1',
      employeeCode: 'TCH-1001',
      fullName: 'Arjun Patel',
      email: 'teacher@aurelia.example.edu',
      phone: '+91-9811223344',
      designation: 'Senior Mathematics Educator',
      departmentName: 'Mathematics',
      qualification: 'M.Sc. Mathematics, B.Ed.',
      experienceYears: 8,
      employmentType: 'FULL_TIME',
      joiningDate: '2022-06-01',
      address: 'Bengaluru',
      emergencyContact: '9800000001',
      bio: 'Mathematics & Olympiad mentor',
      subjectsSummary: 'Mathematics',
      photoUrl: null,
      assignedSubjects: ['Mathematics'],
      assignedClasses: ['Grade 10'],
    },
    '/teacher-portal/classes': [{
      allocationId: 'alloc-1', classId: 'c10', classCode: 'G10', className: 'Grade 10',
      sectionId: 'sec-a', sectionName: 'A', roomNumber: '401',
      subjectId: 's-mth', subjectCode: 'MTH', subjectName: 'Mathematics',
      periodsPerWeek: 6, totalStudents: 1, classTeacherName: 'Arjun Patel',
    }],
    '/academics/my-classes': [{ id: 'c10', code: 'G10', name: 'Grade 10' }],
    '/academics/sections': [{ id: 'sec-a', classId: 'c10', name: 'A' }],
    '/academics/subjects': [{ id: 's-mth', code: 'MTH', name: 'Mathematics' }],
    '/teacher-portal/students': [{
      id: 'stu-1', admissionNumber: 'AIA-2026-001', rollNumber: '10A-01', fullName: 'Aarav Rao',
      gender: 'MALE', classId: 'c10', className: 'Grade 10', sectionId: 'sec-a', sectionName: 'A',
      status: 'ACTIVE', photoUrl: null, attendancePercentage: 94.5, academicPercentage: 92.0,
      guardianName: 'Vikram Rao', guardianPhone: '+91-9000000010',
    }],
    '/teacher-portal/students/stu-1/overview': {
      id: 'stu-1', admissionNumber: 'AIA-2026-001', rollNumber: '10A-01', fullName: 'Aarav Rao',
      className: 'Grade 10', sectionName: 'A', status: 'ACTIVE',
      guardians: [{ id: 'g-1', fullName: 'Vikram Rao', relationType: 'FATHER', phone: '+91-9000000010' }],
      presentDays: 18, absentDays: 1, lateDays: 0, leaveDays: 1,
      homeworkHistory: [{ homeworkId: 'hw-1', title: 'Trig Worksheet', subjectName: 'Mathematics', dueDate: '2027-01-05', status: 'SUBMITTED', score: 18, maxScore: 20 }],
      examResults: [],
    },
    '/attendance/class/c10': [],
    '/teacher-portal/homework': [{
      id: 'hw-1', classId: 'c10', className: 'Grade 10', subjectId: 's-mth', subjectName: 'Mathematics',
      title: 'Trig Worksheet', description: 'Prove identities', assignedDate: '2026-12-27', dueDate: '2027-01-05',
      maxScore: 20, status: 'PUBLISHED', totalClassStudents: 1, submittedCount: 1, evaluatedCount: 0,
    }],
    '/teacher-portal/evaluations': [{
      submissionId: 'sub-1', homeworkId: 'hw-1', homeworkTitle: 'Trig Worksheet',
      classId: 'c10', className: 'Grade 10', subjectId: 's-mth', subjectName: 'Mathematics',
      maxScore: 20, dueDate: '2027-01-05', studentId: 'stu-1', studentName: 'Aarav Rao',
      admissionNumber: 'AIA-2026-001', submissionText: 'Completed proofs', attachmentUrl: null,
      submittedAt: '2026-12-28T10:00:00Z', score: null, status: 'SUBMITTED', resubmissionAllowed: false,
    }],
    '/academics/materials': [{
      id: 'mat-1', classId: 'c10', subjectId: 's-mth', title: 'Trigonometric Formula Pack',
      chapterName: 'Chapter 8', resourceType: 'PDF_NOTES', description: 'Complete identity formulas', status: 'PUBLISHED',
    }],
    '/teacher-portal/lesson-plans': [{
      id: 'lp-1', classId: 'c10', className: 'Grade 10', subjectId: 's-mth', subjectName: 'Mathematics',
      chapterName: 'Chapter 8: Trigonometry', topic: 'Standard Identities', learningObjectives: 'Apply sin^2+cos^2=1',
      teachingMethodology: 'Smart-board demo', requiredResources: 'Unit circle chart', plannedDate: '2026-12-29',
      planScope: 'DAILY', status: 'IN_PROGRESS', teacherNotes: 'Focus on proofs',
    }],
    '/teacher-portal/examinations': [{
      id: 'ex-1', name: 'Half-Yearly 2026', examType: 'TERM', startDate: '2026-10-12', endDate: '2026-10-20', published: true,
      schedules: [{ scheduleId: 'sc-1', classId: 'c10', className: 'Grade 10', subjectId: 's-mth', subjectName: 'Mathematics', examDate: '2026-10-14', startTime: '09:00:00', endTime: '12:00:00', maxMarks: 100, passingMarks: 35, roomNumber: 'Hall A', canEnterMarks: true }],
    }],
    '/teacher-portal/examinations/ex-1/marks-sheet': {
      examinationId: 'ex-1', examinationName: 'Half-Yearly 2026', published: false, classId: 'c10', subjectId: 's-mth',
      defaultMaxMarks: 100, gradeScales: [{ grade: 'A1', minPercentage: 91, maxPercentage: 100 }],
      rows: [{ studentId: 'stu-1', admissionNumber: 'AIA-2026-001', rollNumber: '10A-01', studentName: 'Aarav Rao', theoryMarks: 75, practicalMarks: 10, internalMarks: 10, totalMarks: 95, maxMarks: 100, grade: 'A1', absent: false, verified: true, remarks: 'Excellent' }],
    },
    '/teacher-portal/analytics': {
      classId: 'c10', className: 'Grade 10', examinationId: 'ex-1', examinationName: 'Half-Yearly 2026',
      totalStudents: 1, averageAttendancePercentage: 94.5, averageExamPercentage: 95.0, averageHomeworkCompletionPercentage: 100.0,
      subjectAverages: [{ subjectId: 's-mth', subjectName: 'Mathematics', averagePercentage: 95.0, entriesCount: 1 }],
      students: [{ studentId: 'stu-1', admissionNumber: 'AIA-2026-001', rollNumber: '10A-01', studentName: 'Aarav Rao', attendancePercentage: 94.5, homeworkCompletionPercentage: 100.0, examPercentage: 95.0, submittedAssignments: 1, totalAssignments: 1 }],
    },
    '/teacher-portal/recipients': [{ userId: 'u-p1', fullName: 'Vikram Rao', category: 'PARENT', detail: 'Parent of Aarav Rao' }, { userId: 'u-pr1', fullName: 'Dr. Kavita Menon', category: 'STAFF', detail: 'PRINCIPAL' }],
    '/messages': [{ id: 'm-1', recipientId: 'u-t1', senderId: 'u-p1', subject: 'Parent Check-in', body: 'How is Aarav doing?', read: false, createdAt: '2026-12-28T09:00:00Z' }],
    '/announcements': [{ id: 'ann-1', title: 'PTM Notice', content: 'Scheduled Friday', audienceRole: 'ALL', priority: 'HIGH', publishedAt: '2026-12-28T08:00:00Z' }],
    '/events': [{ id: 'ev-1', title: 'Science & Math Fair', eventType: 'ACADEMIC', venue: 'Main Hall', startDatetime: '2027-01-12T04:00:00Z' }],
    '/leaves': [{ id: 'lv-1', leaveType: 'CASUAL', startDate: '2026-12-10', endDate: '2026-12-10', reason: 'Personal errand', status: 'APPROVED', reviewRemarks: 'Approved by Principal' }],
    '/payroll/my-payslips/summary': {
      staffId: 'stf-1', employeeCode: 'TCH-1001', employeeName: 'Arjun Patel', designation: 'Senior Mathematics Educator',
      structure: { basicSalary: 62000, hraAllowance: 15000, transportAllowance: 4000, otherAllowances: 3500, pfDeduction: 6500, taxDeduction: 4200, otherDeductions: 300, bankAccountMasked: 'XXXX-4821', effectiveFrom: '2025-04-01' },
      latestNetSalary: 73500, totalCreditedNet: 147000,
      payslips: [{ id: 'pay-1', payslipNumber: 'PAY-202611-STF1', periodLabel: 'November 2026', workingDays: 26, presentDays: 26, grossSalary: 84500, totalAllowances: 22500, totalDeductions: 11000, netSalary: 73500, status: 'PAID' }],
    },
    '/notifications': [{ id: 'n-1', title: 'Evaluation Alert', message: '1 homework submission awaits evaluation', read: false, createdAt: '2026-12-29T06:00:00Z' }],
  };

  return {
    default: {
      get: vi.fn((url) => {
        if (url === '/auth/me') return Promise.resolve({ data: { data: { id: 'u-t1', username: 'teacher1', fullName: 'Arjun Patel', email: 'teacher@aurelia.example.edu', roles: ['TEACHER'] } } });
        if (url.includes('/pdf') || url.includes('/export.')) {
          return Promise.resolve({ data: new Blob(['mock-file'], { type: 'application/pdf' }) });
        }
        return Promise.resolve({ data: { data: mockDataByPath[url] ?? [] } });
      }),
      post: vi.fn(() => Promise.resolve({ data: { data: { id: 'ok-1' } } })),
      put: vi.fn(() => Promise.resolve({ data: { data: mockDataByPath['/teacher-portal/profile'] } })),
      patch: vi.fn(() => Promise.resolve({ data: { data: { status: 'CHECKED' } } })),
      delete: vi.fn(() => Promise.resolve({ data: { data: null } })),
    },
    tokenStorage: {
      getAccess: () => 'fake-token',
      getRefresh: () => 'fake-refresh',
      getUser: () => ({ id: 'u-t1', username: 'teacher1', fullName: 'Arjun Patel', roles: ['TEACHER'] }),
      setSession: vi.fn(),
      clear: vi.fn(),
    },
    extractErrorMessage: (err, fallback) => err?.message || fallback,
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

describe('Teacher Portal Full QA Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    window.URL.revokeObjectURL = vi.fn();
  });

  it('renders TeacherLayout with all 23 required navigation items', async () => {
    wrap(<TeacherLayout />);
    const nav = await screen.findByRole('navigation', { name: /Teacher Portal Navigation/i });
    const requiredLabels = [
      'Dashboard', 'My Profile', 'My Classes', 'My Students',
      'Attendance Management', 'Timetable', 'Homework & Assignments', 'Assignment Evaluation',
      'Examinations', 'Marks & Grades', 'Study Materials', 'Lesson Planning',
      'Class Performance', 'Student Progress', 'Communication', 'Announcements',
      'Events & Calendar', 'Leave Application', 'My Salary & Payslips',
      'Notifications', 'Help & Support', 'Settings',
    ];
    for (const label of requiredLabels) {
      expect(within(nav).getByText(label)).toBeInTheDocument();
    }
    expect(screen.getAllByText('Logout').length).toBeGreaterThanOrEqual(1);
  });

  it('renders TeacherDashboardPage and TeacherProfilePage and allows saving contact updates', async () => {
    const d = wrap(<TeacherDashboardPage />);
    expect(await screen.findByText(/Welcome, Arjun Patel/i)).toBeInTheDocument();
    expect(screen.getByText(/Assigned Students/i)).toBeInTheDocument();
    d.unmount();

    const p = wrap(<TeacherProfilePage />);
    expect(await screen.findByDisplayValue('+91-9811223344')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Save Contact Information/i }));
    await waitFor(() => expect(apiClient.put).toHaveBeenCalledWith('/teacher-portal/profile', expect.any(Object)));
    p.unmount();
  });

  it('handles Attendance confirmation + submit and Marks validation', async () => {
    const a = wrap(<TeacherAttendancePage />);
    expect(await screen.findByText(/Aarav Rao/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Submit Attendance/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Confirm & Save/i }));
    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith('/attendance/students/bulk', expect.objectContaining({ preventDuplicate: true })));
    fireEvent.click(screen.getByRole('button', { name: /Load Summary/i }));
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/attendance/class/c10/monthly', expect.any(Object)));
    a.unmount();

    const m = wrap(<TeacherMarksGradesPage />);
    expect(await screen.findByText(/Aarav Rao/i)).toBeInTheDocument();
    const numInputs = m.container.querySelectorAll('input[type="number"]');
    fireEvent.change(numInputs[0], { target: { value: '-10' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Draft Marks/i }));
    expect(await screen.findByText(/Negative marks are not permitted/i)).toBeInTheDocument();
    m.unmount();
  });

  it('renders and tests interactive actions across all remaining 18 Teacher Portal routes', async () => {
    const c = wrap(<TeacherClassesPage />);
    expect((await screen.findAllByText(/Grade 10/i)).length).toBeGreaterThanOrEqual(1);
    c.unmount();

    const s = wrap(<TeacherStudentsPage />);
    fireEvent.click(await screen.findByRole('button', { name: /Profile/i }));
    expect(await screen.findByText(/Homework Progress/i)).toBeInTheDocument();
    s.unmount();

    const t = wrap(<TeacherTimetablePage />);
    expect(await screen.findByText(/My Teaching Timetable/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Daily View/i }));
    t.unmount();

    const hw = wrap(<TeacherHomeworkPage />);
    expect((await screen.findAllByText(/Trig Worksheet/i)).length).toBeGreaterThanOrEqual(1);
    hw.unmount();

    const ev = wrap(<TeacherEvaluationPage />);
    fireEvent.click(await screen.findByRole('button', { name: /^Evaluate$/i }));
    expect(await screen.findByRole('button', { name: /Publish Evaluation/i })).toBeInTheDocument();
    ev.unmount();

    const ex = wrap(<TeacherExaminationsPage />);
    expect((await screen.findAllByText(/Half-Yearly 2026/i)).length).toBeGreaterThanOrEqual(1);
    ex.unmount();

    const mat = wrap(<TeacherStudyMaterialsPage />);
    expect(await screen.findByText(/Trigonometric Formula Pack/i)).toBeInTheDocument();
    mat.unmount();

    const lp = wrap(<TeacherLessonPlanningPage />);
    expect(await screen.findByText(/Standard Identities/i)).toBeInTheDocument();
    lp.unmount();

    const cp = wrap(<TeacherAnalyticsPages mode="CLASS" />);
    expect(await screen.findByText(/Class Academic Performance Analytics/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /PDF Report/i }));
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/teacher-portal/analytics/export.pdf', expect.any(Object)));
    cp.unmount();

    const sp = wrap(<TeacherAnalyticsPages mode="STUDENT" />);
    expect(await screen.findByText(/Individual Student Progress Tracker/i)).toBeInTheDocument();
    sp.unmount();

    const com = wrap(<TeacherCommunicationPage />);
    expect(await screen.findByText(/Parent Check-in/i)).toBeInTheDocument();
    com.unmount();

    const ann = wrap(<TeacherAnnouncementsPage />);
    expect(await screen.findByText(/PTM Notice/i)).toBeInTheDocument();
    ann.unmount();

    const cal = wrap(<TeacherEventsCalendarPage />);
    expect(await screen.findByText(/Science & Math Fair/i)).toBeInTheDocument();
    cal.unmount();

    const lv = wrap(<TeacherLeaveApplicationPage />);
    expect(await screen.findByText(/Personal errand/i)).toBeInTheDocument();
    lv.unmount();

    const sal = wrap(<TeacherSalaryPayslipsPage />);
    fireEvent.click(await screen.findByRole('button', { name: /Download PDF/i }));
    await waitFor(() => expect(apiClient.get).toHaveBeenCalledWith('/payroll/my-payslips/pay-1/pdf', { responseType: 'blob' }));
    sal.unmount();

    const notif = wrap(<TeacherNotificationsPage />);
    fireEvent.click(await screen.findByRole('button', { name: /^Read$/i }));
    await waitFor(() => expect(apiClient.patch).toHaveBeenCalledWith('/notifications/n-1/read'));
    notif.unmount();

    const sup = wrap(<TeacherSupportPage />);
    expect(await screen.findByText(/Faculty Help & IT Support/i)).toBeInTheDocument();
    sup.unmount();

    const set = wrap(<TeacherSettingsPage />);
    expect(await screen.findByText(/Portal Settings & Security/i)).toBeInTheDocument();
    set.unmount();
  });
});
