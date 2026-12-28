import React, { useEffect, useState } from 'react';
import apiClient, { extractErrorMessage } from '../api/client';
import { LoadingSkeleton, PageHeader, StatusAlert } from '../components/UiComponents';
import BookTour3D from '../components/BookTour3D';

export default function TourAdminModule() {
  const [locations, setLocations] = useState([]);
  const [bookConfig, setBookConfig] = useState({
    bookTitle: 'DISCOVER OUR SCHOOL',
    bookSubtitle: 'A Journey Through Learning, Innovation & Excellence',
    coverImageUrl: '/images/school-entrance.jpg',
    published: true,
  });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [panoWarning, setPanoWarning] = useState('');

  const [form, setForm] = useState({
    id: '',
    name: '',
    slug: '',
    subtitle: '',
    shortDescription: '',
    facilitiesText: '',
    mediaMode: 'PHOTO',
    published: true,
    sortOrder: 1,
  });
  const [createMode, setCreateMode] = useState(false);
  const [galleryMeta, setGalleryMeta] = useState({ caption: '', aspectType: 'WIDE_ANGLE' });
  const [hotspotForm, setHotspotForm] = useState({
    title: '',
    description: '',
    hotspotType: 'NAVIGATE',
    targetLocationId: '',
    posX: 50,
    posY: 50,
  });

  const populateForm = (loc) => {
    setCreateMode(false);
    setSelectedId(loc.id);
    setForm({
      id: loc.id,
      name: loc.name || '',
      slug: loc.slug || '',
      subtitle: loc.subtitle || '',
      shortDescription: loc.shortDescription || '',
      facilitiesText: (loc.facilities || []).join(', '),
      mediaMode: loc.mediaMode || 'PHOTO',
      published: Boolean(loc.published),
      sortOrder: loc.sortOrder || 1,
    });
  };

  const load = async (keepId = null) => {
    setLoading(true);
    try {
      const [res, cfgRes] = await Promise.all([
        apiClient.get('/tour/locations'),
        apiClient.get('/tour/book-config'),
      ]);
      const list = res.data?.data || [];
      setLocations(list);
      if (cfgRes.data?.data) setBookConfig(cfgRes.data.data);
      const target = list.find((l) => l.id === (keepId || selectedId)) || list[0];
      if (target) populateForm(target);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load virtual tour locations'));
    } finally {
      setLoading(false);
    }
  };

  const saveBookSettings = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiClient.put('/tour/book-config', bookConfig);
      if (res.data?.data) setBookConfig(res.data.data);
      setSuccess('Book cover and tour publish settings saved');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save book settings'));
    } finally {
      setBusy(false);
    }
  };

  const uploadCover = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiClient.post('/tour/book-config/cover', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.data) setBookConfig(res.data.data);
      setSuccess('Hardcover album cover photograph updated');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to upload cover image'));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { load(); }, []);

  const currentLoc = locations.find((l) => l.id === selectedId) || null;

  const startNewLocation = () => {
    setCreateMode(true);
    setForm({
      id: '',
      name: '',
      slug: '',
      subtitle: '',
      shortDescription: '',
      facilitiesText: '',
      mediaMode: 'PHOTO',
      published: true,
      sortOrder: locations.length + 1,
    });
  };

  const saveLocation = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const payload = {
        name: form.name,
        slug: form.slug || undefined,
        subtitle: form.subtitle,
        shortDescription: form.shortDescription,
        facilities: form.facilitiesText.split(',').map((s) => s.trim()).filter(Boolean),
        mediaMode: form.mediaMode,
        published: form.published,
        sortOrder: Number(form.sortOrder) || 1,
      };
      let res;
      if (createMode || !form.id) {
        res = await apiClient.post('/tour/locations', payload);
        setSuccess('New campus tour location created');
      } else {
        res = await apiClient.put(`/tour/locations/${form.id}`, payload);
        setSuccess('Location details updated');
      }
      await load(res.data?.data?.id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save location'));
    } finally {
      setBusy(false);
    }
  };

  const moveSequence = async (index, delta) => {
    const swapIdx = index + delta;
    if (swapIdx < 0 || swapIdx >= locations.length) return;
    const reordered = [...locations];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(swapIdx, 0, moved);
    setBusy(true);
    try {
      await apiClient.patch('/tour/locations/reorder', { orderedIds: reordered.map((x) => x.id) });
      setSuccess('Walkthrough sequence updated');
      await load(moved.id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to reorder sequence'));
    } finally {
      setBusy(false);
    }
  };

  const deleteLocation = async () => {
    if (!currentLoc) return;
    setBusy(true);
    try {
      await apiClient.delete(`/tour/locations/${currentLoc.id}`);
      setSuccess(`Deleted ${currentLoc.name}`);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete location'));
    } finally {
      setBusy(false);
    }
  };

  const validatePanoramaAspect = (file) => new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const ratio = img.width / Math.max(img.height, 1);
      URL.revokeObjectURL(url);
      resolve({ width: img.width, height: img.height, ratio });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });

  const handleFileUpload = async (file, assetRole) => {
    if (!file || !currentLoc) return;
    setError('');
    setSuccess('');
    setPanoWarning('');
    if (assetRole === 'PANORAMA_360') {
      const dims = await validatePanoramaAspect(file);
      if (dims && Math.abs(dims.ratio - 2.0) > 0.25) {
        setPanoWarning(
          `Uploaded image is ${dims.width}x${dims.height} (ratio ${dims.ratio.toFixed(2)}:1). True 360° equirectangular panoramas should be 2:1 aspect ratio so imagery is not distorted.`
        );
      }
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('assetRole', assetRole);
      if (assetRole === 'GALLERY') {
        fd.append('caption', galleryMeta.caption || currentLoc.name);
        fd.append('aspectType', galleryMeta.aspectType);
      }
      await apiClient.post(`/tour/locations/${currentLoc.id}/upload`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccess(`${assetRole.replace('_', ' ')} uploaded and published for ${currentLoc.name}`);
      if (assetRole === 'GALLERY') setGalleryMeta({ caption: '', aspectType: 'WIDE_ANGLE' });
      await load(currentLoc.id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Media upload failed'));
    } finally {
      setBusy(false);
    }
  };

  const removePhoto = async (photoId) => {
    setBusy(true);
    try {
      await apiClient.delete(`/tour/photos/${photoId}`);
      setSuccess('Gallery photograph removed');
      await load(currentLoc?.id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to remove photograph'));
    } finally {
      setBusy(false);
    }
  };

  const addHotspot = async (e) => {
    e.preventDefault();
    if (!currentLoc) return;
    setBusy(true);
    try {
      await apiClient.post(`/tour/locations/${currentLoc.id}/hotspots`, {
        ...hotspotForm,
        targetLocationId: hotspotForm.hotspotType === 'NAVIGATE' && hotspotForm.targetLocationId ? hotspotForm.targetLocationId : null,
      });
      setSuccess('Interactive hotspot saved');
      setHotspotForm({ title: '', description: '', hotspotType: 'NAVIGATE', targetLocationId: '', posX: 50, posY: 50 });
      await load(currentLoc.id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to add hotspot'));
    } finally {
      setBusy(false);
    }
  };

  const removeHotspot = async (hotspotId) => {
    setBusy(true);
    try {
      await apiClient.delete(`/tour/hotspots/${hotspotId}`);
      setSuccess('Hotspot deleted');
      await load(currentLoc?.id);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete hotspot'));
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100);
    const y = Math.round(((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100);
    setHotspotForm((prev) => ({ ...prev, posX: x, posY: y }));
  };

  if (loading) return <LoadingSkeleton rows={5} />;

  return (
    <div>
      <PageHeader
        title="Virtual Tour & Real Photography Manager"
        subtitle="Upload authentic school photographs, 2:1 360° panoramas, GLB models, room details, and interactive hotspots."
        actions={
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setPreviewOpen(true)}>
              <i className="bi bi-book-half me-1" />Preview 3D Book
            </button>
            <button type="button" className="btn btn-royal btn-sm" onClick={startNewLocation}>
              <i className="bi bi-plus-lg me-1" />Add New Page
            </button>
          </div>
        }
      />

      {/* Hardcover Album Cover & Publish Settings */}
      <div className="card-enterprise p-4 mb-4">
        <h2 className="h5 fw-bold mb-3">Hardcover Book Cover &amp; Tour Publication</h2>
        <form onSubmit={saveBookSettings} className="row g-3 align-items-end">
          <div className="col-md-4">
            <label className="form-label small fw-semibold">Cover Title</label>
            <input className="form-control form-control-sm" required value={bookConfig.bookTitle} onChange={(e) => setBookConfig({ ...bookConfig, bookTitle: e.target.value })} />
          </div>
          <div className="col-md-5">
            <label className="form-label small fw-semibold">Cover Subtitle</label>
            <input className="form-control form-control-sm" required value={bookConfig.bookSubtitle} onChange={(e) => setBookConfig({ ...bookConfig, bookSubtitle: e.target.value })} />
          </div>
          <div className="col-md-3">
            <div className="form-check mb-1">
              <input id="bookPublished" type="checkbox" className="form-check-input" checked={Boolean(bookConfig.published)} onChange={(e) => setBookConfig({ ...bookConfig, published: e.target.checked })} />
              <label htmlFor="bookPublished" className="form-check-label small fw-semibold">Publish Book Tour</label>
            </div>
          </div>
          <div className="col-md-6">
            <label className="form-label small fw-semibold">Upload Cover Photograph</label>
            <input type="file" accept=".jpg,.jpeg,.png,.webp" className="form-control form-control-sm" disabled={busy} onChange={(e) => uploadCover(e.target.files?.[0])} />
          </div>
          <div className="col-md-6 d-flex justify-content-md-end">
            <button type="submit" className="btn btn-royal btn-sm px-4" disabled={busy}>Save Book Cover Settings</button>
          </div>
        </form>
      </div>

      {previewOpen && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 p-3 d-flex flex-column"
          style={{ backgroundColor: 'rgba(5, 11, 22, 0.94)', zIndex: 1090 }}
        >
          <div className="d-flex justify-content-between align-items-center text-white mb-2">
            <span className="fw-bold">Live 3D School Book Preview</span>
            <button type="button" className="btn btn-sm btn-outline-light rounded-pill px-3" onClick={() => setPreviewOpen(false)}>Close Preview</button>
          </div>
          <div className="flex-grow-1 overflow-hidden rounded-4">
            <BookTour3D schoolName="Aurelia International Academy" bookConfig={bookConfig} pages={locations.filter((l) => l.published)} />
          </div>
        </div>
      )}

      <StatusAlert error={error} success={success} onDismiss={() => { setError(''); setSuccess(''); }} />
      {panoWarning && (
        <div className="alert alert-warning small">
          <i className="bi bi-exclamation-triangle me-2" />{panoWarning}
        </div>
      )}

      <div className="row g-4">
        {/* Left Sequence Rail */}
        <div className="col-lg-4">
          <div className="card-enterprise p-3">
            <div className="d-flex justify-content-between align-items-center mb-2 px-1">
              <h2 className="h6 fw-bold mb-0">Tour Walkthrough Sequence ({locations.length})</h2>
            </div>
            <div className="d-flex flex-column gap-2">
              {locations.map((loc, idx) => {
                const active = !createMode && loc.id === selectedId;
                return (
                  <div
                    key={loc.id}
                    className={`p-2 rounded-3 border d-flex align-items-center justify-content-between gap-2 ${active ? 'border-primary surface-soft' : ''}`}
                  >
                    <button
                      type="button"
                      className="btn btn-link text-start text-decoration-none p-0 flex-grow-1 min-w-0"
                      onClick={() => populateForm(loc)}
                    >
                      <div className="fw-semibold small text-navy text-truncate">
                        {String(idx + 1).padStart(2, '0')}. {loc.name}
                      </div>
                      <div className="d-flex flex-wrap gap-1 mt-1">
                        <span className="badge text-bg-light border text-secondary" style={{ fontSize: '0.65rem' }}>
                          {loc.mediaMode}
                        </span>
                        {loc.demoAsset && (
                          <span className="badge text-bg-warning" style={{ fontSize: '0.65rem' }}>Demo</span>
                        )}
                        {!loc.published && (
                          <span className="badge text-bg-secondary" style={{ fontSize: '0.65rem' }}>Unpublished</span>
                        )}
                      </div>
                    </button>
                    <div className="btn-group btn-group-sm flex-shrink-0">
                      <button type="button" className="btn btn-outline-secondary py-0 px-1" disabled={idx === 0 || busy} onClick={() => moveSequence(idx, -1)} title="Move Up">
                        <i className="bi bi-arrow-up" />
                      </button>
                      <button type="button" className="btn btn-outline-secondary py-0 px-1" disabled={idx === locations.length - 1 || busy} onClick={() => moveSequence(idx, 1)} title="Move Down">
                        <i className="bi bi-arrow-down" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Editor & Upload Workspace */}
        <div className="col-lg-8 d-flex flex-column gap-4">
          <div className="card-enterprise p-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="h5 fw-bold mb-0">
                {createMode ? 'Create New Location' : `Location Details: ${currentLoc?.name || ''}`}
              </h2>
              {!createMode && currentLoc && (
                <button type="button" className="btn btn-outline-danger btn-sm" onClick={deleteLocation} disabled={busy}>
                  <i className="bi bi-trash me-1" />Delete
                </button>
              )}
            </div>
            <form onSubmit={saveLocation} className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Location Name *</label>
                <input className="form-control form-control-sm" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Subtitle</label>
                <input className="form-control form-control-sm" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-semibold">Active Display Mode</label>
                <select className="form-select form-select-sm" value={form.mediaMode} onChange={(e) => setForm({ ...form, mediaMode: e.target.value })}>
                  <option value="PHOTO">Architectural Photo</option>
                  <option value="PANORAMA_360">360° Equirectangular Panorama</option>
                  <option value="GLB_3D">GLB / GLTF 3D Model</option>
                </select>
              </div>
              <div className="col-md-4">
                <label className="form-label small fw-semibold">Sequence Order</label>
                <input type="number" min="1" className="form-control form-control-sm" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
              </div>
              <div className="col-md-4 d-flex align-items-end">
                <div className="form-check mb-1">
                  <input id="locPublished" type="checkbox" className="form-check-input" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
                  <label htmlFor="locPublished" className="form-check-label small fw-semibold">Published on Public Tour</label>
                </div>
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold">Short Description *</label>
                <textarea className="form-control form-control-sm" rows="2" required value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} />
              </div>
              <div className="col-12">
                <label className="form-label small fw-semibold">Facilities Available (comma-separated)</label>
                <input className="form-control form-control-sm" placeholder="e.g. Smartboard, Natural Lighting, Microscopes" value={form.facilitiesText} onChange={(e) => setForm({ ...form, facilitiesText: e.target.value })} />
              </div>
              <div className="col-12">
                <button type="submit" className="btn btn-royal btn-sm px-4" disabled={busy}>
                  {createMode ? 'Create Location' : 'Save Location Details'}
                </button>
              </div>
            </form>
          </div>

          {!createMode && currentLoc && (
            <>
              {/* Media Upload Panel */}
              <div className="card-enterprise p-4">
                <h2 className="h5 fw-bold mb-3">Photographic, 360° &amp; 3D Assets</h2>
                <div className="row g-3">
                  <div className="col-md-4">
                    <div className="p-3 rounded-3 border surface-soft h-100">
                      <div className="fw-bold small text-navy mb-1">1. Primary Wide-Angle Photo</div>
                      <p className="text-secondary mb-2" style={{ fontSize: '0.75rem' }}>
                        Upload an authentic landscape/wide-angle photo (JPG/PNG/WebP). Replaces demonstration image.
                      </p>
                      <input type="file" accept=".jpg,.jpeg,.png,.webp" className="form-control form-control-sm" disabled={busy} onChange={(e) => handleFileUpload(e.target.files?.[0], 'PRIMARY')} />
                    </div>
                  </div>
                  <div className="col-md-4">
                    <div className="p-3 rounded-3 border surface-soft h-100">
                      <div className="fw-bold small text-navy mb-1">2. 360° Equirectangular Panorama</div>
                      <p className="text-secondary mb-2" style={{ fontSize: '0.75rem' }}>
                        Ideal 2:1 aspect ratio equirectangular image for true interactive drag &amp; zoom 360° viewing.
                      </p>
                      <input type="file" accept=".jpg,.jpeg,.png,.webp" className="form-control form-control-sm" disabled={busy} onChange={(e) => handleFileUpload(e.target.files?.[0], 'PANORAMA_360')} />
                    </div>
                  </div>
                  <div className="col-md-4">
                    <div className="p-3 rounded-3 border surface-soft h-100">
                      <div className="fw-bold small text-navy mb-1">3. 3D GLB / GLTF Scan</div>
                      <p className="text-secondary mb-2" style={{ fontSize: '0.75rem' }}>
                        Optional architectural `.glb` or `.gltf` scan rendered in Three.js Orbit view.
                      </p>
                      <input type="file" accept=".glb,.gltf" className="form-control form-control-sm" disabled={busy} onChange={(e) => handleFileUpload(e.target.files?.[0], 'GLB_3D')} />
                    </div>
                  </div>
                </div>

                {/* Multi-Photo Room Gallery Upload */}
                <div className="mt-4 pt-3 border-top">
                  <div className="fw-bold small text-navy mb-2">Additional Location Gallery Photographs ({currentLoc.photos?.length || 0})</div>
                  <div className="row g-2 align-items-end mb-3">
                    <div className="col-md-4">
                      <input className="form-control form-control-sm" placeholder="Photo caption" value={galleryMeta.caption} onChange={(e) => setGalleryMeta({ ...galleryMeta, caption: e.target.value })} />
                    </div>
                    <div className="col-md-4">
                      <select className="form-select form-select-sm" value={galleryMeta.aspectType} onChange={(e) => setGalleryMeta({ ...galleryMeta, aspectType: e.target.value })}>
                        <option value="WIDE_ANGLE">Interior Wide-Angle</option>
                        <option value="EXTERIOR_LANDSCAPE">Exterior Landscape</option>
                        <option value="GALLERY">Detail / Gallery</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <input type="file" accept=".jpg,.jpeg,.png,.webp" className="form-control form-control-sm" disabled={busy} onChange={(e) => handleFileUpload(e.target.files?.[0], 'GALLERY')} />
                    </div>
                  </div>
                  {(currentLoc.photos || []).length > 0 && (
                    <div className="row g-2">
                      {currentLoc.photos.map((ph) => (
                        <div className="col-6 col-md-3" key={ph.id}>
                          <div className="border rounded-3 overflow-hidden position-relative">
                            <img src={ph.imageUrl} alt={ph.caption || currentLoc.name} className="w-100" style={{ height: 90, objectFit: 'cover' }} />
                            <button type="button" className="btn btn-danger btn-sm position-absolute top-0 end-0 m-1 py-0 px-1" onClick={() => removePhoto(ph.id)} disabled={busy}>
                              <i className="bi bi-x" />
                            </button>
                            <div className="p-1 text-truncate" style={{ fontSize: '0.7rem' }}>{ph.caption}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Interactive Hotspot Placement Panel */}
              <div className="card-enterprise p-4">
                <h2 className="h5 fw-bold mb-2">Interactive Hotspots ({currentLoc.hotspots?.length || 0})</h2>
                <p className="small text-secondary mb-3">
                  Click anywhere on the preview image below to pick coordinates (X%, Y%), then save a navigation link or info pin.
                </p>
                {currentLoc.primaryImageUrl && (
                  <div
                    className="position-relative rounded-3 overflow-hidden border mb-3"
                    style={{ height: 220, cursor: 'crosshair' }}
                    onClick={handlePreviewClick}
                  >
                    <img src={currentLoc.primaryImageUrl} alt={currentLoc.name} className="w-100 h-100" style={{ objectFit: 'cover' }} />
                    {(currentLoc.hotspots || []).map((hs) => (
                      <span
                        key={hs.id}
                        className="badge bg-primary position-absolute translate-middle"
                        style={{ left: `${hs.posX}%`, top: `${hs.posY}%` }}
                      >
                        {hs.title}
                      </span>
                    ))}
                    <span
                      className="badge bg-warning text-dark position-absolute translate-middle"
                      style={{ left: `${hotspotForm.posX}%`, top: `${hotspotForm.posY}%` }}
                    >
                      New ({hotspotForm.posX}%, {hotspotForm.posY}%)
                    </span>
                  </div>
                )}

                <form onSubmit={addHotspot} className="row g-2 mb-3">
                  <div className="col-md-4">
                    <input className="form-control form-control-sm" placeholder="Hotspot title *" required value={hotspotForm.title} onChange={(e) => setHotspotForm({ ...hotspotForm, title: e.target.value })} />
                  </div>
                  <div className="col-md-3">
                    <select className="form-select form-select-sm" value={hotspotForm.hotspotType} onChange={(e) => setHotspotForm({ ...hotspotForm, hotspotType: e.target.value })}>
                      <option value="NAVIGATE">Navigate to Room</option>
                      <option value="INFO">Room Feature Info</option>
                    </select>
                  </div>
                  {hotspotForm.hotspotType === 'NAVIGATE' && (
                    <div className="col-md-5">
                      <select className="form-select form-select-sm" value={hotspotForm.targetLocationId} onChange={(e) => setHotspotForm({ ...hotspotForm, targetLocationId: e.target.value })}>
                        <option value="">Select destination room...</option>
                        {locations.filter((l) => l.id !== currentLoc.id).map((l) => (
                          <option key={l.id} value={l.id}>{l.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="col-md-6">
                    <input className="form-control form-control-sm" placeholder="Short description" value={hotspotForm.description} onChange={(e) => setHotspotForm({ ...hotspotForm, description: e.target.value })} />
                  </div>
                  <div className="col-3 col-md-2">
                    <input type="number" min="2" max="98" className="form-control form-control-sm" value={hotspotForm.posX} onChange={(e) => setHotspotForm({ ...hotspotForm, posX: Number(e.target.value) })} title="X %" />
                  </div>
                  <div className="col-3 col-md-2">
                    <input type="number" min="4" max="94" className="form-control form-control-sm" value={hotspotForm.posY} onChange={(e) => setHotspotForm({ ...hotspotForm, posY: Number(e.target.value) })} title="Y %" />
                  </div>
                  <div className="col-6 col-md-2">
                    <button type="submit" className="btn btn-royal btn-sm w-100" disabled={busy}>Add Pin</button>
                  </div>
                </form>

                {(currentLoc.hotspots || []).map((hs) => (
                  <div key={hs.id} className="d-flex justify-content-between align-items-center py-2 border-top small">
                    <div>
                      <span className={`badge me-2 ${hs.hotspotType === 'NAVIGATE' ? 'text-bg-primary' : 'text-bg-warning'}`}>{hs.hotspotType}</span>
                      <strong>{hs.title}</strong>
                      <span className="text-secondary ms-2">({hs.posX}%, {hs.posY}%)</span>
                    </div>
                    <button type="button" className="btn btn-outline-danger btn-sm py-0" onClick={() => removeHotspot(hs.id)} disabled={busy}>
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
