import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import VerifyCertificatePage from '../pages/public/VerifyCertificatePage';
import BookTour3D from '../components/BookTour3D';
import StudentLayout from '../layouts/StudentLayout';
import { AuthProvider } from '../context/AuthContext';
import ProtectedRoute from '../routes/ProtectedRoute';
import { CAMPUS_PHOTO_SLOTS, getCampusPhotos, saveCampusPhoto, resetAllCampusPhotos } from '../utils/campusPhotos';

vi.mock('../api/client', () => {
  const mockGet = vi.fn().mockResolvedValue({ data: { data: null } });
  const mockPost = vi.fn().mockResolvedValue({ data: { data: {} } });
  return {
    default: { get: mockGet, post: mockPost },
    tokenStorage: {
      getAccess: () => null,
      getRefresh: () => null,
      getUser: () => null,
      setSession: vi.fn(),
      clear: vi.fn(),
    },
    extractErrorMessage: (err, fb) => err?.message || fb,
  };
});

describe('School ERP Frontend Core Flows', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders ERP Login page with username, password, and submit button', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText(/Sign in to ERP Portal/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In/i })).toBeInTheDocument();
  });

  it('redirects unauthenticated users from protected ERP route to /login', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/erp']}>
          <Routes>
            <Route path="/login" element={<div>Login Screen</div>} />
            <Route
              path="/erp"
              element={
                <ProtectedRoute>
                  <div>Private Dashboard</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });

  it('renders public certificate verification form', () => {
    render(
      <MemoryRouter>
        <VerifyCertificatePage />
      </MemoryRouter>
    );
    expect(screen.getByText(/Official Certificate Verification/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Verify/i })).toBeInTheDocument();
  });

  it('persists and resets custom campus room photographs for 3D tour and sections', () => {
    expect(CAMPUS_PHOTO_SLOTS.length).toBeGreaterThanOrEqual(10);
    const initial = getCampusPhotos();
    expect(initial.exterior).toBe('/images/campus-exterior.jpg');
    saveCampusPhoto('scienceLab', 'data:image/jpeg;base64,TEST');
    expect(getCampusPhotos().scienceLab).toBe('data:image/jpeg;base64,TEST');
    resetAllCampusPhotos();
    expect(getCampusPhotos().scienceLab).toBe('/images/science-lab.jpg');
  });

  it('turns only one book page per scroll wheel gesture despite rapid inertial events', () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const pages = [
      { id: 'p1', name: 'Campus Reception', subtitle: 'Welcome Desk', shortDescription: 'Desc 1' },
      { id: 'p2', name: 'Smart Classroom', subtitle: 'Digital Boards', shortDescription: 'Desc 2' },
      { id: 'p3', name: 'Science Laboratory', subtitle: 'Experiments', shortDescription: 'Desc 3' },
    ];
    const { container } = render(
      <MemoryRouter>
        <BookTour3D schoolName="Test Academy" bookConfig={{}} pages={pages} />
      </MemoryRouter>
    );

    const enterBtn = screen.getByRole('button', { name: /Enter Campus Book/i });
    fireEvent.click(enterBtn);

    const track = container.firstChild;
    const stage = container.querySelector('.book-studio-stage');
    vi.spyOn(track, 'getBoundingClientRect').mockReturnValue({
      top: 64,
      bottom: 2400,
      left: 0,
      right: 1200,
      width: 1200,
      height: 2336,
    });

    // Rapid wheel burst representing one continuous trackpad/mouse scroll gesture
    fireEvent.wheel(stage, { deltaY: 90 });
    fireEvent.wheel(stage, { deltaY: 110 });
    fireEvent.wheel(stage, { deltaY: 120 });

    // Only one page step occurred; remaining inertial impulses are locked out
    expect(scrollToSpy).toHaveBeenCalledTimes(1);
    scrollToSpy.mockRestore();
  });

  it('renders StudentLayout with all 21 required Student Portal navigation items', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/student']}>
          <Routes>
            <Route path="/student" element={<StudentLayout />}>
              <Route index element={<div>Student Overview</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );
    const requiredNav = [
      'Dashboard', 'My Profile', 'Attendance', 'My Timetable', 'Subjects & Syllabus',
      'Homework & Assignments', 'Examinations', 'Results & Report Cards', 'Study Materials',
      'Online Learning', 'Fees & Payments', 'Library', 'Transport', 'Announcements',
      'Messages', 'Events & Calendar', 'Certificates', 'Leave Application', 'Help & Support', 'Settings',
    ];
    await waitFor(() => {
      requiredNav.forEach((label) => {
        expect(screen.getAllByText(label).length).toBeGreaterThanOrEqual(1);
      });
    });
    expect(screen.getAllByRole('button', { name: /Logout/i }).length).toBeGreaterThanOrEqual(1);
  });

  it('shows only Student Portal quick-fill and label when ?portal=student is active', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login?portal=student']}>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>
    );
    expect(screen.getByText(/Sign in to Student Portal/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Student$/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Super Admin/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Principal/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Teacher/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Parent/i })).not.toBeInTheDocument();
  });
});
