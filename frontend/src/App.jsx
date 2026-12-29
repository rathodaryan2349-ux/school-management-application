import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import PublicLayout from './layouts/PublicLayout';
import ErpLayout from './layouts/ErpLayout';
import StudentLayout from './layouts/StudentLayout';
import TeacherLayout from './layouts/TeacherLayout';
import ProtectedRoute from './routes/ProtectedRoute';
import { LoadingSkeleton } from './components/UiComponents';
import HomePage from './pages/public/HomePage';
import erpRouteImports from './utils/erpRoutes';

const lazyNamed = (importer, exportName) =>
  lazy(() => importer().then((m) => ({ default: m[exportName] })));

const loadPublicPages = () => import('./pages/public/PublicPages');
const loadAdmissionsPages = () => import('./pages/public/AdmissionsPages');

const AboutPage = lazyNamed(loadPublicPages, 'AboutPage');
const AcademicCalendarPage = lazyNamed(loadPublicPages, 'AcademicCalendarPage');
const AcademicsPage = lazyNamed(loadPublicPages, 'AcademicsPage');
const AchievementsPage = lazyNamed(loadPublicPages, 'AchievementsPage');
const CampusPage = lazyNamed(loadPublicPages, 'CampusPage');
const CareersPage = lazyNamed(loadPublicPages, 'CareersPage');
const ClassesGradesPage = lazyNamed(loadPublicPages, 'ClassesGradesPage');
const ContactPage = lazyNamed(loadPublicPages, 'ContactPage');
const CurriculumPage = lazyNamed(loadPublicPages, 'CurriculumPage');
const EventsPublicPage = lazyNamed(loadPublicPages, 'EventsPublicPage');
const FacultyPage = lazyNamed(loadPublicPages, 'FacultyPage');
const GalleryPage = lazyNamed(loadPublicPages, 'GalleryPage');
const HistoryPage = lazyNamed(loadPublicPages, 'HistoryPage');
const LaboratoriesPage = lazyNamed(loadPublicPages, 'LaboratoriesPage');
const LibraryPublicPage = lazyNamed(loadPublicPages, 'LibraryPublicPage');
const ManagementPage = lazyNamed(loadPublicPages, 'ManagementPage');
const NewsPage = lazyNamed(loadPublicPages, 'NewsPage');
const PrincipalMessagePage = lazyNamed(loadPublicPages, 'PrincipalMessagePage');
const PrivacyPolicyPage = lazyNamed(loadPublicPages, 'PrivacyPolicyPage');
const SportsPage = lazyNamed(loadPublicPages, 'SportsPage');
const StudentLifePage = lazyNamed(loadPublicPages, 'StudentLifePage');
const TermsPage = lazyNamed(loadPublicPages, 'TermsPage');
const TransportationPublicPage = lazyNamed(loadPublicPages, 'TransportationPublicPage');
const VisionMissionPage = lazyNamed(loadPublicPages, 'VisionMissionPage');

const AdmissionRequirementsPage = lazyNamed(loadAdmissionsPages, 'AdmissionRequirementsPage');
const AdmissionsPage = lazyNamed(loadAdmissionsPages, 'AdmissionsPage');
const FeeInformationPage = lazyNamed(loadAdmissionsPages, 'FeeInformationPage');
const OnlineAdmissionApplyPage = lazyNamed(loadAdmissionsPages, 'OnlineAdmissionApplyPage');
const ScholarshipsPage = lazyNamed(loadAdmissionsPages, 'ScholarshipsPage');
const TrackApplicationPage = lazyNamed(loadAdmissionsPages, 'TrackApplicationPage');

const VerifyCertificatePage = lazy(() => import('./pages/public/VerifyCertificatePage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));

const RoleDashboard = lazy(erpRouteImports['/erp']);

const loadStudentAcademics = () => import('./student/StudentAcademicsPages');
const loadStudentExamsResults = () => import('./student/StudentExamsResultsPages');
const loadStudentFinanceLibraryTransport = () => import('./student/StudentFinanceLibraryTransportPages');
const loadStudentCommunicationOps = () => import('./student/StudentCommunicationOpsPages');

const StudentDashboardPage = lazy(() => import('./student/StudentDashboardPage'));
const StudentProfilePage = lazy(() => import('./student/StudentProfilePage'));
const StudentAttendancePage = lazy(() => import('./student/StudentAttendancePage'));
const StudentTimetablePage = lazyNamed(loadStudentAcademics, 'StudentTimetablePage');
const StudentSubjectsPage = lazyNamed(loadStudentAcademics, 'StudentSubjectsPage');
const StudentStudyMaterialsPage = lazyNamed(loadStudentAcademics, 'StudentStudyMaterialsPage');
const StudentOnlineLearningPage = lazyNamed(loadStudentAcademics, 'StudentOnlineLearningPage');
const StudentHomeworkPage = lazy(() => import('./student/StudentHomeworkPage'));
const StudentExaminationsPage = lazyNamed(loadStudentExamsResults, 'StudentExaminationsPage');
const StudentResultsPage = lazyNamed(loadStudentExamsResults, 'StudentResultsPage');
const StudentFeesPage = lazyNamed(loadStudentFinanceLibraryTransport, 'StudentFeesPage');
const StudentLibraryPage = lazyNamed(loadStudentFinanceLibraryTransport, 'StudentLibraryPage');
const StudentTransportPage = lazyNamed(loadStudentFinanceLibraryTransport, 'StudentTransportPage');
const StudentAnnouncementsPage = lazyNamed(loadStudentCommunicationOps, 'StudentAnnouncementsPage');
const StudentMessagesPage = lazyNamed(loadStudentCommunicationOps, 'StudentMessagesPage');
const StudentEventsCalendarPage = lazyNamed(loadStudentCommunicationOps, 'StudentEventsCalendarPage');
const StudentCertificatesPage = lazyNamed(loadStudentCommunicationOps, 'StudentCertificatesPage');
const StudentLeavePage = lazyNamed(loadStudentCommunicationOps, 'StudentLeavePage');
const StudentSupportPage = lazyNamed(loadStudentCommunicationOps, 'StudentSupportPage');
const StudentSettingsPage = lazyNamed(loadStudentCommunicationOps, 'StudentSettingsPage');

const loadTeacherClassesStudents = () => import('./teacher/TeacherClassesStudentsPages');
const loadTeacherAcademicOps = () => import('./teacher/TeacherAcademicOpsPages');
const loadTeacherExamsAnalytics = () => import('./teacher/TeacherExamsMarksAnalyticsPages');
const loadTeacherCommsPersonal = () => import('./teacher/TeacherCommsPersonalPages');

const TeacherDashboardPage = lazy(() => import('./teacher/TeacherDashboardPage'));
const TeacherProfilePage = lazy(() => import('./teacher/TeacherProfilePage'));
const TeacherClassesPage = lazyNamed(loadTeacherClassesStudents, 'TeacherClassesPage');
const TeacherStudentsPage = lazyNamed(loadTeacherClassesStudents, 'TeacherStudentsPage');
const TeacherAttendancePage = lazy(() => import('./teacher/TeacherAttendancePage'));
const TeacherTimetablePage = lazyNamed(loadTeacherAcademicOps, 'TeacherTimetablePage');
const TeacherHomeworkPage = lazyNamed(loadTeacherAcademicOps, 'TeacherHomeworkPage');
const TeacherEvaluationPage = lazyNamed(loadTeacherAcademicOps, 'TeacherEvaluationPage');
const TeacherStudyMaterialsPage = lazyNamed(loadTeacherAcademicOps, 'TeacherStudyMaterialsPage');
const TeacherLessonPlanningPage = lazyNamed(loadTeacherAcademicOps, 'TeacherLessonPlanningPage');
const TeacherExaminationsPage = lazyNamed(loadTeacherExamsAnalytics, 'TeacherExaminationsPage');
const TeacherMarksGradesPage = lazyNamed(loadTeacherExamsAnalytics, 'TeacherMarksGradesPage');
const TeacherAnalyticsPages = lazyNamed(loadTeacherExamsAnalytics, 'TeacherAnalyticsPages');
const TeacherCommunicationPage = lazyNamed(loadTeacherCommsPersonal, 'TeacherCommunicationPage');
const TeacherAnnouncementsPage = lazyNamed(loadTeacherCommsPersonal, 'TeacherAnnouncementsPage');
const TeacherEventsCalendarPage = lazyNamed(loadTeacherCommsPersonal, 'TeacherEventsCalendarPage');
const TeacherLeaveApplicationPage = lazyNamed(loadTeacherCommsPersonal, 'TeacherLeaveApplicationPage');
const TeacherSalaryPayslipsPage = lazyNamed(loadTeacherCommsPersonal, 'TeacherSalaryPayslipsPage');
const TeacherNotificationsPage = lazyNamed(loadTeacherCommsPersonal, 'TeacherNotificationsPage');
const TeacherSupportPage = lazyNamed(loadTeacherCommsPersonal, 'TeacherSupportPage');
const TeacherSettingsPage = lazyNamed(loadTeacherCommsPersonal, 'TeacherSettingsPage');
const StudentsModule = lazy(erpRouteImports['/erp/students']);
const AdmissionsModule = lazy(erpRouteImports['/erp/admissions']);
const StaffModule = lazy(erpRouteImports['/erp/staff']);
const AcademicsModule = lazy(erpRouteImports['/erp/academics']);
const HomeworkModule = lazy(erpRouteImports['/erp/homework']);
const AttendanceModule = lazy(erpRouteImports['/erp/attendance']);
const ExaminationsModule = lazy(erpRouteImports['/erp/examinations']);
const FeesModule = lazy(erpRouteImports['/erp/fees']);
const PayrollModule = lazy(erpRouteImports['/erp/payroll']);
const LibraryModule = lazyNamed(erpRouteImports['/erp/library'], 'LibraryModule');
const TransportModule = lazyNamed(erpRouteImports['/erp/transport'], 'TransportModule');
const InventoryModule = lazyNamed(erpRouteImports['/erp/inventory'], 'InventoryModule');
const VisitorsModule = lazyNamed(erpRouteImports['/erp/visitors'], 'VisitorsModule');
const CertificatesModule = lazyNamed(erpRouteImports['/erp/certificates'], 'CertificatesModule');
const CommunicationModule = lazyNamed(erpRouteImports['/erp/communication'], 'CommunicationModule');
const CmsModule = lazyNamed(erpRouteImports['/erp/cms'], 'CmsModule');
const TourAdminModule = lazy(erpRouteImports['/erp/tour']);
const SystemAdminModule = lazyNamed(erpRouteImports['/erp/admin'], 'SystemAdminModule');
const ProfileModule = lazyNamed(erpRouteImports['/erp/profile'], 'ProfileModule');

function LazyWrap({ children }) {
  return <Suspense fallback={<LoadingSkeleton rows={5} />}>{children}</Suspense>;
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
      <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Product A: Public School Website (30 Pages + Verification) */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<LazyWrap><AboutPage /></LazyWrap>} />
            <Route path="/about/history" element={<LazyWrap><HistoryPage /></LazyWrap>} />
            <Route path="/about/principal-message" element={<LazyWrap><PrincipalMessagePage /></LazyWrap>} />
            <Route path="/about/vision-mission" element={<LazyWrap><VisionMissionPage /></LazyWrap>} />
            <Route path="/about/management" element={<LazyWrap><ManagementPage /></LazyWrap>} />
            <Route path="/academics" element={<LazyWrap><AcademicsPage /></LazyWrap>} />
            <Route path="/academics/curriculum" element={<LazyWrap><CurriculumPage /></LazyWrap>} />
            <Route path="/academics/classes" element={<LazyWrap><ClassesGradesPage /></LazyWrap>} />
            <Route path="/academics/faculty" element={<LazyWrap><FacultyPage /></LazyWrap>} />
            <Route path="/admissions" element={<LazyWrap><AdmissionsPage /></LazyWrap>} />
            <Route path="/admissions/requirements" element={<LazyWrap><AdmissionRequirementsPage /></LazyWrap>} />
            <Route path="/admissions/apply" element={<LazyWrap><OnlineAdmissionApplyPage /></LazyWrap>} />
            <Route path="/admissions/track" element={<LazyWrap><TrackApplicationPage /></LazyWrap>} />
            <Route path="/admissions/fees" element={<LazyWrap><FeeInformationPage /></LazyWrap>} />
            <Route path="/admissions/scholarships" element={<LazyWrap><ScholarshipsPage /></LazyWrap>} />
            <Route path="/campus" element={<LazyWrap><CampusPage /></LazyWrap>} />
            <Route path="/campus/laboratories" element={<LazyWrap><LaboratoriesPage /></LazyWrap>} />
            <Route path="/campus/library" element={<LazyWrap><LibraryPublicPage /></LazyWrap>} />
            <Route path="/campus/sports" element={<LazyWrap><SportsPage /></LazyWrap>} />
            <Route path="/campus/transportation" element={<LazyWrap><TransportationPublicPage /></LazyWrap>} />
            <Route path="/student-life" element={<LazyWrap><StudentLifePage /></LazyWrap>} />
            <Route path="/student-life/achievements" element={<LazyWrap><AchievementsPage /></LazyWrap>} />
            <Route path="/news" element={<LazyWrap><NewsPage /></LazyWrap>} />
            <Route path="/events" element={<LazyWrap><EventsPublicPage /></LazyWrap>} />
            <Route path="/calendar" element={<LazyWrap><AcademicCalendarPage /></LazyWrap>} />
            <Route path="/gallery" element={<LazyWrap><GalleryPage /></LazyWrap>} />
            <Route path="/careers" element={<LazyWrap><CareersPage /></LazyWrap>} />
            <Route path="/contact" element={<LazyWrap><ContactPage /></LazyWrap>} />
            <Route path="/privacy-policy" element={<LazyWrap><PrivacyPolicyPage /></LazyWrap>} />
            <Route path="/terms" element={<LazyWrap><TermsPage /></LazyWrap>} />
            <Route path="/verify-certificate" element={<LazyWrap><VerifyCertificatePage /></LazyWrap>} />
          </Route>

          <Route path="/login" element={<LazyWrap><LoginPage /></LazyWrap>} />

          {/* Dedicated Premium Student Portal (21 Navigation Modules) */}
          <Route
            path="/student"
            element={
              <ProtectedRoute roles={['STUDENT']}>
                <StudentLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<LazyWrap><StudentDashboardPage /></LazyWrap>} />
            <Route path="profile" element={<LazyWrap><StudentProfilePage /></LazyWrap>} />
            <Route path="attendance" element={<LazyWrap><StudentAttendancePage /></LazyWrap>} />
            <Route path="timetable" element={<LazyWrap><StudentTimetablePage /></LazyWrap>} />
            <Route path="subjects" element={<LazyWrap><StudentSubjectsPage /></LazyWrap>} />
            <Route path="homework" element={<LazyWrap><StudentHomeworkPage /></LazyWrap>} />
            <Route path="examinations" element={<LazyWrap><StudentExaminationsPage /></LazyWrap>} />
            <Route path="results" element={<LazyWrap><StudentResultsPage /></LazyWrap>} />
            <Route path="materials" element={<LazyWrap><StudentStudyMaterialsPage /></LazyWrap>} />
            <Route path="online-learning" element={<LazyWrap><StudentOnlineLearningPage /></LazyWrap>} />
            <Route path="fees" element={<LazyWrap><StudentFeesPage /></LazyWrap>} />
            <Route path="library" element={<LazyWrap><StudentLibraryPage /></LazyWrap>} />
            <Route path="transport" element={<LazyWrap><StudentTransportPage /></LazyWrap>} />
            <Route path="announcements" element={<LazyWrap><StudentAnnouncementsPage /></LazyWrap>} />
            <Route path="messages" element={<LazyWrap><StudentMessagesPage /></LazyWrap>} />
            <Route path="events" element={<LazyWrap><StudentEventsCalendarPage /></LazyWrap>} />
            <Route path="certificates" element={<LazyWrap><StudentCertificatesPage /></LazyWrap>} />
            <Route path="leave" element={<LazyWrap><StudentLeavePage /></LazyWrap>} />
            <Route path="support" element={<LazyWrap><StudentSupportPage /></LazyWrap>} />
            <Route path="settings" element={<LazyWrap><StudentSettingsPage /></LazyWrap>} />
          </Route>

          {/* Dedicated Premium Teacher Portal (23 Sidebar Navigation Modules + Logout) */}
          <Route
            path="/teacher"
            element={
              <ProtectedRoute roles={['TEACHER']}>
                <TeacherLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<LazyWrap><TeacherDashboardPage /></LazyWrap>} />
            <Route path="profile" element={<LazyWrap><TeacherProfilePage /></LazyWrap>} />
            <Route path="classes" element={<LazyWrap><TeacherClassesPage /></LazyWrap>} />
            <Route path="students" element={<LazyWrap><TeacherStudentsPage /></LazyWrap>} />
            <Route path="attendance" element={<LazyWrap><TeacherAttendancePage /></LazyWrap>} />
            <Route path="timetable" element={<LazyWrap><TeacherTimetablePage /></LazyWrap>} />
            <Route path="homework" element={<LazyWrap><TeacherHomeworkPage /></LazyWrap>} />
            <Route path="evaluations" element={<LazyWrap><TeacherEvaluationPage /></LazyWrap>} />
            <Route path="examinations" element={<LazyWrap><TeacherExaminationsPage /></LazyWrap>} />
            <Route path="marks" element={<LazyWrap><TeacherMarksGradesPage /></LazyWrap>} />
            <Route path="materials" element={<LazyWrap><TeacherStudyMaterialsPage /></LazyWrap>} />
            <Route path="lessons" element={<LazyWrap><TeacherLessonPlanningPage /></LazyWrap>} />
            <Route path="performance" element={<LazyWrap><TeacherAnalyticsPages mode="CLASS" /></LazyWrap>} />
            <Route path="progress" element={<LazyWrap><TeacherAnalyticsPages mode="STUDENT" /></LazyWrap>} />
            <Route path="communication" element={<LazyWrap><TeacherCommunicationPage /></LazyWrap>} />
            <Route path="announcements" element={<LazyWrap><TeacherAnnouncementsPage /></LazyWrap>} />
            <Route path="events" element={<LazyWrap><TeacherEventsCalendarPage /></LazyWrap>} />
            <Route path="leave" element={<LazyWrap><TeacherLeaveApplicationPage /></LazyWrap>} />
            <Route path="salary" element={<LazyWrap><TeacherSalaryPayslipsPage /></LazyWrap>} />
            <Route path="notifications" element={<LazyWrap><TeacherNotificationsPage /></LazyWrap>} />
            <Route path="support" element={<LazyWrap><TeacherSupportPage /></LazyWrap>} />
            <Route path="settings" element={<LazyWrap><TeacherSettingsPage /></LazyWrap>} />
          </Route>

          {/* Product B & C: School Management ERP & Responsive Portals */}
          <Route
            path="/erp"
            element={
              <ProtectedRoute>
                <ErpLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<LazyWrap><RoleDashboard /></LazyWrap>} />
            <Route path="students" element={<LazyWrap><StudentsModule /></LazyWrap>} />
            <Route path="admissions" element={<LazyWrap><AdmissionsModule /></LazyWrap>} />
            <Route path="staff" element={<LazyWrap><StaffModule /></LazyWrap>} />
            <Route path="academics" element={<LazyWrap><AcademicsModule /></LazyWrap>} />
            <Route path="homework" element={<LazyWrap><HomeworkModule /></LazyWrap>} />
            <Route path="attendance" element={<LazyWrap><AttendanceModule /></LazyWrap>} />
            <Route path="examinations" element={<LazyWrap><ExaminationsModule /></LazyWrap>} />
            <Route path="fees" element={<LazyWrap><FeesModule /></LazyWrap>} />
            <Route path="payroll" element={<LazyWrap><PayrollModule /></LazyWrap>} />
            <Route path="library" element={<LazyWrap><LibraryModule /></LazyWrap>} />
            <Route path="transport" element={<LazyWrap><TransportModule /></LazyWrap>} />
            <Route path="inventory" element={<LazyWrap><InventoryModule /></LazyWrap>} />
            <Route path="visitors" element={<LazyWrap><VisitorsModule /></LazyWrap>} />
            <Route path="certificates" element={<LazyWrap><CertificatesModule /></LazyWrap>} />
            <Route path="communication" element={<LazyWrap><CommunicationModule /></LazyWrap>} />
            <Route path="cms" element={<LazyWrap><CmsModule /></LazyWrap>} />
            <Route path="tour" element={<LazyWrap><TourAdminModule /></LazyWrap>} />
            <Route path="admin" element={<LazyWrap><SystemAdminModule /></LazyWrap>} />
            <Route path="profile" element={<LazyWrap><ProfileModule /></LazyWrap>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
