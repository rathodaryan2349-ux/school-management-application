import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import PublicLayout from './layouts/PublicLayout';
import ErpLayout from './layouts/ErpLayout';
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
