import React, { useEffect, useState } from 'react';
import apiClient from '../api/client';

export default function StudentAuthImage({ photoUrl, name, size = 56, className = '', roundedCircle = true }) {
  const [blobSrc, setBlobSrc] = useState('');

  useEffect(() => {
    if (!photoUrl) {
      setBlobSrc('');
      return undefined;
    }
    if (photoUrl.startsWith('data:') || photoUrl.startsWith('http')) {
      setBlobSrc(photoUrl);
      return undefined;
    }
    let active = true;
    let objectUrl = '';
    const apiPath = photoUrl.startsWith('/api/v1') ? photoUrl.replace('/api/v1', '') : photoUrl;
    apiClient.get(apiPath, { responseType: 'blob' })
      .then((res) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(res.data);
        setBlobSrc(objectUrl);
      })
      .catch(() => {
        if (active) setBlobSrc('');
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoUrl]);

  const initials = (name || 'ST')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'ST';

  if (blobSrc) {
    return (
      <img
        src={blobSrc}
        alt={name || 'Student Photograph'}
        width={size}
        height={size}
        className={`${roundedCircle ? 'rounded-circle' : 'rounded-3'} object-fit-cover flex-shrink-0 border ${className}`}
        style={{ width: size, height: size, borderColor: 'rgba(214, 185, 120, 0.55)' }}
      />
    );
  }

  return (
    <div
      className={`${roundedCircle ? 'rounded-circle' : 'rounded-3'} d-inline-flex align-items-center justify-content-center fw-bold flex-shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(12, Math.round(size * 0.36)),
        background: 'linear-gradient(135deg, #1e5eff 0%, #102744 100%)',
        color: '#ffffff',
        border: '2px solid rgba(214, 185, 120, 0.65)',
      }}
      aria-label={name || 'Student'}
    >
      {initials}
    </div>
  );
}
