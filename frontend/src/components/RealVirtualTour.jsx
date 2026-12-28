import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/client';
import { useLanguage } from '../context/LanguageContext';

const Panorama360Viewer = lazy(() => import('./Panorama360Viewer'));
const GlbModelViewer = lazy(() => import('./GlbModelViewer'));

export default function RealVirtualTour({ locations = [], initialLocationSlug, onLocationsLoaded }) {
  const { t } = useLanguage();
  const stageWrapRef = useRef(null);
  const [items, setItems] = useState(locations);
  const [loading, setLoading] = useState(locations.length === 0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [infoOpen, setInfoOpen] = useState(true);
  const [selectedHotspot, setSelectedHotspot] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);
  const dragStateRef = useRef({ active: false, startX: 0, startY: 0, baseX: 0, baseY: 0 });

  useEffect(() => {
    if (locations.length > 0) {
      setItems(locations);
      setLoading(false);
      return;
    }
    let mounted = true;
    apiClient.get('/public/tour/locations')
      .then((res) => {
        if (!mounted) return;
        const loaded = res.data?.data || [];
        setItems(loaded);
        if (onLocationsLoaded) onLocationsLoaded(loaded);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, [locations, onLocationsLoaded]);

  useEffect(() => {
    if (initialLocationSlug && items.length > 0) {
      const idx = items.findIndex((x) => x.slug === initialLocationSlug);
      if (idx >= 0) setActiveIndex(idx);
    }
  }, [initialLocationSlug, items]);

  const current = items[activeIndex] || null;
  const nextLoc = items.length > 0 ? items[(activeIndex + 1) % items.length] : null;

  const goToIndex = useCallback((idx) => {
    if (items.length === 0) return;
    const bounded = ((idx % items.length) + items.length) % items.length;
    setActiveIndex(bounded);
    setSelectedHotspot(null);
    setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
  }, [items.length]);

  const goToLocationId = useCallback((locId) => {
    const idx = items.findIndex((x) => x.id === locId);
    if (idx >= 0) goToIndex(idx);
  }, [items, goToIndex]);

  const handleHotspotClick = useCallback((hs) => {
    if (hs.hotspotType === 'NAVIGATE' && hs.targetLocationId) {
      goToLocationId(hs.targetLocationId);
      return;
    }
    setSelectedHotspot(hs);
    setInfoOpen(true);
  }, [goToLocationId]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight') goToIndex(activeIndex + 1);
      else if (e.key === 'ArrowLeft') goToIndex(activeIndex - 1);
      else if (e.key === 'Escape') setLightboxPhoto(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, goToIndex]);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  const toggleFullscreen = async () => {
    const el = stageWrapRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // Fullscreen optional per browser policy
    }
  };

  const handlePointerDown = (e) => {
    if (zoomLevel <= 1) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      baseX: panOffset.x,
      baseY: panOffset.y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragStateRef.current.active || zoomLevel <= 1) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    setPanOffset({
      x: Math.max(-220, Math.min(220, dragStateRef.current.baseX + dx)),
      y: Math.max(-140, Math.min(140, dragStateRef.current.baseY + dy)),
    });
  };

  const stopDrag = () => { dragStateRef.current.active = false; };

  if (loading) {
    return (
      <div className="vt-stage-shell d-flex align-items-center justify-content-center surface-section rounded-4 border p-5">
        <div className="text-center">
          <div className="spinner-border text-primary mb-3" role="status" />
          <div className="fw-semibold text-navy">Loading Architectural Campus Walkthrough...</div>
        </div>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="card-enterprise p-5 text-center text-secondary">
        No published campus tour locations are configured yet.
      </div>
    );
  }

  const isPano = current.mediaMode === 'PANORAMA_360' && Boolean(current.panoramaUrl);
  const isGlb = current.mediaMode === 'GLB_3D' && Boolean(current.modelUrl);
  const photoUrl = current.primaryImageUrl;
  const galleryPhotos = [
    ...(photoUrl ? [{ id: 'primary', imageUrl: photoUrl, caption: `${current.name} — Main Architectural View`, aspectType: 'WIDE_ANGLE', demoAsset: current.demoAsset }] : []),
    ...(current.photos || []),
  ];

  return (
    <div id="virtual-tour-stage" ref={stageWrapRef} className={`vt-stage-shell ${isFullscreen ? 'vt-stage-shell--fs' : ''}`}>
      {/* Top Location Sequence Strip */}
      <div className="vt-sequence-bar d-flex align-items-center gap-2 px-3 py-2">
        <span className="small fw-bold text-uppercase text-navy flex-shrink-0 me-1" style={{ letterSpacing: '0.07em', fontSize: '0.72rem' }}>
          {t.walkthroughCountLabel} ({activeIndex + 1}/{items.length})
        </span>
        <div className="d-flex align-items-center gap-1 overflow-auto flex-grow-1 pb-1 pb-md-0 vt-pill-scroll">
          {items.map((loc, idx) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => goToIndex(idx)}
              className={`vt-stop-pill ${idx === activeIndex ? 'active' : ''}`}
            >
              <span className="vt-stop-num">{String(idx + 1).padStart(2, '0')}</span>
              <span>{loc.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Viewport: Real 360° Panorama OR GLB Model OR Aspect-Preserved Architectural Photo */}
      <div
        className="vt-viewport position-relative"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDrag}
        onPointerLeave={stopDrag}
      >
        {/* Top-Left Authenticity / Media Mode Status Badge */}
        <div className="position-absolute top-0 start-0 m-3 d-flex flex-wrap align-items-center gap-2" style={{ zIndex: 12 }}>
          <span className="vt-glass-chip">
            <i className={`bi ${isPano ? 'bi-globe2 text-info' : isGlb ? 'bi-box text-warning' : 'bi-camera text-gold'} me-1`} />
            {isPano ? t.modePano : isGlb ? t.modeGlb : t.modePhoto}
          </span>
          {current.demoAsset && (
            <span className="vt-glass-chip vt-glass-chip--demo" title="Demonstration architectural sample until authentic school media is uploaded via Admin Tour Manager">
              <i className="bi bi-info-circle me-1" />{t.demoBadge}
            </span>
          )}
        </div>

        {/* Top-Right Viewer Controls */}
        <div className="position-absolute top-0 end-0 m-3 d-flex align-items-center gap-2" style={{ zIndex: 12 }}>
          {!isPano && !isGlb && photoUrl && (
            <>
              <button
                type="button"
                className="btn btn-sm vt-ctrl-btn"
                onClick={() => {
                  const nextZoom = Math.min(2, Number((zoomLevel + 0.25).toFixed(2)));
                  setZoomLevel(nextZoom);
                }}
                aria-label="Zoom in photograph"
                title="Zoom In"
              >
                <i className="bi bi-zoom-in" />
              </button>
              <button
                type="button"
                className="btn btn-sm vt-ctrl-btn"
                onClick={() => {
                  const nextZoom = Math.max(1, Number((zoomLevel - 0.25).toFixed(2)));
                  setZoomLevel(nextZoom);
                  if (nextZoom === 1) setPanOffset({ x: 0, y: 0 });
                }}
                aria-label="Zoom out photograph"
                title="Zoom Out"
              >
                <i className="bi bi-zoom-out" />
              </button>
            </>
          )}
          <button
            type="button"
            className={`btn btn-sm vt-ctrl-btn ${infoOpen ? 'active' : ''}`}
            onClick={() => setInfoOpen((v) => !v)}
            title="Toggle Room Information Panel"
          >
            <i className="bi bi-card-text me-1" />
            <span className="d-none d-sm-inline">{t.roomInfo}</span>
          </button>
          <button
            type="button"
            className="btn btn-sm vt-ctrl-btn"
            onClick={toggleFullscreen}
            aria-label="Toggle Fullscreen"
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            <i className={`bi ${isFullscreen ? 'bi-fullscreen-exit' : 'bi-arrows-fullscreen'}`} />
          </button>
        </div>

        {/* Viewport Content */}
        {isPano ? (
          <Suspense fallback={<div className="d-flex h-100 align-items-center justify-content-center text-white">Initializing 360° Equirectangular Sphere...</div>}>
            <Panorama360Viewer
              panoramaUrl={current.panoramaUrl}
              hotspots={current.hotspots || []}
              title={current.name}
              onHotspotSelect={handleHotspotClick}
            />
          </Suspense>
        ) : isGlb ? (
          <Suspense fallback={<div className="d-flex h-100 align-items-center justify-content-center text-white">Loading 3D GLB Scene...</div>}>
            <GlbModelViewer modelUrl={current.modelUrl} title={current.name} />
          </Suspense>
        ) : photoUrl ? (
          <div className="w-100 h-100 position-relative overflow-hidden vt-photo-stage">
            <img
              key={current.id}
              src={photoUrl}
              alt={`${current.name} — ${current.subtitle || 'Campus View'}`}
              className={`w-100 h-100 vt-photo-img ${zoomLevel === 1 ? 'vt-ken-burns' : ''}`}
              style={{
                objectFit: 'cover',
                cursor: zoomLevel > 1 ? 'grab' : 'default',
                transform: zoomLevel > 1 ? `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoomLevel})` : undefined,
              }}
            />

            {/* Interactive Hotspots on Architectural Photograph */}
            {(current.hotspots || []).map((hs) => {
              const isNav = hs.hotspotType === 'NAVIGATE';
              return (
                <button
                  key={hs.id}
                  type="button"
                  className={`vt-hotspot-pin ${isNav ? 'vt-hotspot-pin--nav' : 'vt-hotspot-pin--info'}`}
                  style={{ left: `${hs.posX}%`, top: `${hs.posY}%`, zIndex: 11 }}
                  onClick={() => handleHotspotClick(hs)}
                >
                  <span className="vt-hotspot-pulse" />
                  <span className="vt-hotspot-dot">
                    <i className={`bi ${isNav ? 'bi-arrow-up-right-circle-fill' : 'bi-info-circle-fill'}`} />
                  </span>
                  <span className="vt-hotspot-tag">{hs.title}</span>
                </button>
              );
            })}
          </div>
        ) : (
          /* Respectful Honest Placeholder when client hasn't supplied real corridor / canteen photos yet */
          <div className="w-100 h-100 d-flex align-items-center justify-content-center p-4 vt-blueprint-empty">
            <div className="card-enterprise p-4 p-md-5 text-center" style={{ maxWidth: 560 }}>
              <span className="badge bg-gold-soft text-navy mb-2 px-3 py-2">
                Demonstration Stop {String(activeIndex + 1).padStart(2, '0')} — Awaiting Authentic School Photo
              </span>
              <h3 className="h4 fw-bold text-navy mb-2">{current.name}</h3>
              <p className="small text-secondary mb-4">{current.shortDescription}</p>
              <div className="d-flex flex-wrap justify-content-center gap-2">
                <Link to="/erp/tour" className="btn btn-outline-primary btn-sm rounded-pill px-3">
                  <i className="bi bi-cloud-upload me-1" />Upload Photo / 360° Panorama in Admin
                </Link>
                {nextLoc && (
                  <button type="button" className="btn btn-royal btn-sm rounded-pill px-3" onClick={() => goToIndex(activeIndex + 1)}>
                    Continue to {nextLoc.name} <i className="bi bi-arrow-right ms-1" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Non-Blocking Glass Room Information Panel */}
        {infoOpen && (
          <aside className="vt-info-drawer" aria-label="Room details">
            <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
              <div>
                <div className="text-gold text-uppercase fw-bold" style={{ fontSize: '0.68rem', letterSpacing: '0.1em' }}>
                  Stop {String(activeIndex + 1).padStart(2, '0')} &bull; {current.subtitle || 'Campus Wing'}
                </div>
                <h2 className="h5 fw-bold text-white mb-0 mt-1">{current.name}</h2>
              </div>
              <button
                type="button"
                className="btn btn-sm text-white-50 p-1"
                onClick={() => setInfoOpen(false)}
                aria-label="Hide room info"
              >
                <i className="bi bi-x-lg" />
              </button>
            </div>

            {selectedHotspot ? (
              <div className="p-2 rounded-3 mb-2" style={{ background: 'rgba(216, 185, 120, 0.16)', border: '1px solid rgba(216, 185, 120, 0.35)' }}>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <strong className="small text-gold">{selectedHotspot.title}</strong>
                  <button type="button" className="btn btn-link btn-sm text-white-50 p-0 small" onClick={() => setSelectedHotspot(null)}>Clear</button>
                </div>
                <p className="small text-white-50 mb-0">{selectedHotspot.description}</p>
              </div>
            ) : (
              <p className="small text-white-50 mb-3">{current.shortDescription}</p>
            )}

            {current.facilities && current.facilities.length > 0 && (
              <div className="mb-3">
                <div className="text-white-50 fw-semibold mb-1" style={{ fontSize: '0.72rem' }}>{t.facilitiesTitle}</div>
                <div className="d-flex flex-wrap gap-1">
                  {current.facilities.map((fac) => (
                    <span key={fac} className="vt-facility-chip">{fac}</span>
                  ))}
                </div>
              </div>
            )}

            {galleryPhotos.length > 0 && (
              <div className="mb-3">
                <div className="text-white-50 fw-semibold mb-1" style={{ fontSize: '0.72rem' }}>
                  {t.locationPhotosTitle} ({galleryPhotos.length})
                </div>
                <div className="d-flex gap-2 overflow-auto pb-1">
                  {galleryPhotos.map((ph) => (
                    <button
                      key={ph.id}
                      type="button"
                      className="p-0 border-0 rounded-2 overflow-hidden flex-shrink-0 vt-thumb-btn"
                      onClick={() => setLightboxPhoto(ph)}
                      title={ph.caption || current.name}
                    >
                      <img src={ph.imageUrl} alt={ph.caption || current.name} style={{ width: 64, height: 44, objectFit: 'cover' }} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top border-light border-opacity-10">
              <button
                type="button"
                className="btn btn-sm btn-outline-light rounded-pill px-3"
                onClick={() => goToIndex(activeIndex - 1)}
              >
                <i className="bi bi-arrow-left me-1" />{t.prevBtn}
              </button>
              {nextLoc && (
                <button
                  type="button"
                  className="btn btn-sm btn-gold rounded-pill px-3 flex-grow-1"
                  onClick={() => goToIndex(activeIndex + 1)}
                >
                  {t.nextPrefix}: {nextLoc.name} <i className="bi bi-arrow-right ms-1" />
                </button>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* High-Resolution Photograph Lightbox */}
      {lightboxPhoto && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
          style={{ backgroundColor: 'rgba(6, 12, 24, 0.9)', zIndex: 1080 }}
          onClick={() => setLightboxPhoto(null)}
        >
          <div className="card-enterprise overflow-hidden" style={{ maxWidth: 960, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <img src={lightboxPhoto.imageUrl} alt={lightboxPhoto.caption || current.name} className="w-100" style={{ maxHeight: '72vh', objectFit: 'contain', background: '#0b1526' }} />
            <div className="p-3 p-md-4 d-flex justify-content-between align-items-center gap-3">
              <div>
                <div className="fw-bold text-navy">{current.name}</div>
                <div className="small text-secondary">{lightboxPhoto.caption || 'Architectural Room Photograph'}</div>
              </div>
              <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill px-3" onClick={() => setLightboxPhoto(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
