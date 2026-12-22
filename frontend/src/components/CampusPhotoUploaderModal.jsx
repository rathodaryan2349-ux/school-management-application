import React, { useState } from 'react';
import {
  CAMPUS_PHOTO_SLOTS,
  compressImageFile,
  resetAllCampusPhotos,
  resetCampusPhoto,
  saveCampusPhoto,
} from '../utils/campusPhotos';

export default function CampusPhotoUploaderModal({ isOpen, onClose, photos, focusKey = null }) {
  const [busyKey, setBusyKey] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  if (!isOpen) return null;

  const handleFileChange = async (key, label, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyKey(key);
    setStatusMsg('');
    try {
      const dataUrl = await compressImageFile(file);
      const ok = saveCampusPhoto(key, dataUrl);
      if (ok) {
        setStatusMsg(`Updated "${label}" photo — applied live to the 3D Virtual Tour and website sections.`);
      } else {
        setStatusMsg('Storage limit reached. Try resetting unused slots or using a smaller image.');
      }
    } catch {
      setStatusMsg('Could not read that image file. Please choose a valid JPG, PNG, or WebP photo.');
    } finally {
      setBusyKey(null);
      e.target.value = '';
    }
  };

  const orderedSlots = focusKey
    ? [
        ...CAMPUS_PHOTO_SLOTS.filter((s) => s.key === focusKey),
        ...CAMPUS_PHOTO_SLOTS.filter((s) => s.key !== focusKey),
      ]
    : CAMPUS_PHOTO_SLOTS;

  return (
    <div
      className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
      style={{ backgroundColor: 'rgba(8, 16, 30, 0.8)', zIndex: 1070 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Upload and Replace Campus Photographs"
    >
      <div
        className="card-enterprise p-4 p-md-5 overflow-auto"
        style={{ maxWidth: 920, width: '100%', maxHeight: '88vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
          <div>
            <span className="section-eyebrow">Campus Media Customizer</span>
            <h2 className="h4 fw-bold mb-1">Upload School &amp; Room Photographs</h2>
            <p className="small text-secondary mb-0">
              Replace any exterior or room image below. Uploaded photos immediately update both the 3D Virtual Tour textures and website Facilities/Gallery sections.
            </p>
          </div>
          <div className="d-flex gap-2">
            <button
              type="button"
              className="btn btn-outline-danger btn-sm rounded-pill"
              onClick={() => {
                resetAllCampusPhotos();
                setStatusMsg('All campus photographs reset to defaults.');
              }}
            >
              Reset All
            </button>
            <button type="button" className="btn btn-outline-secondary btn-sm rounded-pill" onClick={onClose}>
              Done
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="alert alert-success small py-2 mb-3 d-flex justify-content-between align-items-center">
            <span>{statusMsg}</span>
            <button type="button" className="btn-close btn-sm" onClick={() => setStatusMsg('')} aria-label="Dismiss" />
          </div>
        )}

        <div className="row g-3">
          {orderedSlots.map((slot) => {
            const currentSrc = photos[slot.key] || slot.defaultUrl;
            const isCustom = currentSrc.startsWith('data:');
            const isHighlighted = focusKey === slot.key;
            return (
              <div className="col-sm-6 col-lg-4" key={slot.key}>
                <div className={`card-enterprise p-3 h-100 d-flex flex-column ${isHighlighted ? 'border-primary border-2' : ''}`}>
                  <div className="rounded-3 overflow-hidden mb-2 position-relative" style={{ height: 130 }}>
                    <img src={currentSrc} alt={slot.label} className="w-100 h-100" style={{ objectFit: 'cover' }} />
                    {isCustom && (
                      <span className="badge text-bg-success position-absolute top-0 end-0 m-2" style={{ fontSize: '0.68rem' }}>
                        Uploaded
                      </span>
                    )}
                  </div>
                  <div className="fw-bold small text-navy mb-2">{slot.label}</div>
                  <div className="d-flex gap-2 mt-auto">
                    <label className="btn btn-royal btn-sm flex-grow-1 mb-0 rounded-pill" style={{ cursor: 'pointer' }}>
                      <i className="bi bi-cloud-upload me-1" />
                      {busyKey === slot.key ? 'Saving...' : 'Upload Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="d-none"
                        disabled={busyKey === slot.key}
                        onChange={(e) => handleFileChange(slot.key, slot.label, e)}
                      />
                    </label>
                    {isCustom && (
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm rounded-pill"
                        title="Reset to default"
                        onClick={() => resetCampusPhoto(slot.key)}
                      >
                        <i className="bi bi-arrow-counterclockwise" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
