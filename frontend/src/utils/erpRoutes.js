const erpRouteImports = {
  '/erp': () => import('../dashboards/RoleDashboard'),
  '/erp/students': () => import('../modules/StudentsModule'),
  '/erp/admissions': () => import('../modules/AdmissionsModule'),
  '/erp/staff': () => import('../modules/StaffModule'),
  '/erp/academics': () => import('../modules/AcademicsModule'),
  '/erp/homework': () => import('../modules/HomeworkModule'),
  '/erp/attendance': () => import('../modules/AttendanceModule'),
  '/erp/examinations': () => import('../modules/ExaminationsModule'),
  '/erp/fees': () => import('../modules/FeesModule'),
  '/erp/payroll': () => import('../modules/PayrollModule'),
  '/erp/library': () => import('../modules/LibraryTransportInventory'),
  '/erp/transport': () => import('../modules/LibraryTransportInventory'),
  '/erp/inventory': () => import('../modules/LibraryTransportInventory'),
  '/erp/visitors': () => import('../modules/CampusOpsModules'),
  '/erp/certificates': () => import('../modules/CampusOpsModules'),
  '/erp/communication': () => import('../modules/CampusOpsModules'),
  '/erp/cms': () => import('../modules/AdminCmsModules'),
  '/erp/tour': () => import('../modules/TourAdminModule'),
  '/erp/admin': () => import('../modules/AdminCmsModules'),
  '/erp/profile': () => import('../modules/AdminCmsModules'),
};

const prefetchedRoutes = new Set();

export function prefetchErpRoute(path) {
  if (!path || prefetchedRoutes.has(path)) return;
  const loader = erpRouteImports[path];
  if (loader) {
    prefetchedRoutes.add(path);
    loader().catch(() => {
      prefetchedRoutes.delete(path);
    });
  }
}

export default erpRouteImports;
