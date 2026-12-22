import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingSkeleton } from '../components/UiComponents';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading, hasAnyRole } = useAuth();

  if (loading) {
    return (
      <div className="container py-5">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (roles && roles.length > 0 && !hasAnyRole(...roles)) {
    return <Navigate to="/erp" replace />;
  }
  return children;
}
