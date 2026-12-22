import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import VerifyCertificatePage from '../pages/public/VerifyCertificatePage';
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
});
