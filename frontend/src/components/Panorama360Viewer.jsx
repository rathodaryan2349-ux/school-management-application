import React, { useEffect, useRef } from 'react';
import { Viewer } from '@photo-sphere-viewer/core';
import { MarkersPlugin } from '@photo-sphere-viewer/markers-plugin';
import '@photo-sphere-viewer/core/index.css';
import '@photo-sphere-viewer/markers-plugin/index.css';

function percentToSpherical(posX = 50, posY = 50) {
  const yaw = ((Number(posX) - 50) / 50) * Math.PI;
  const pitch = ((50 - Number(posY)) / 50) * 0.45;
  return { yaw, pitch };
}

export default function Panorama360Viewer({ panoramaUrl, hotspots = [], title = '360° Panorama', onHotspotSelect }) {
  const hostRef = useRef(null);
  const viewerRef = useRef(null);
  const onHotspotRef = useRef(onHotspotSelect);
  onHotspotRef.current = onHotspotSelect;

  useEffect(() => {
    const el = hostRef.current;
    if (!el || !panoramaUrl) return undefined;

    const markers = (hotspots || []).map((hs) => {
      const { yaw, pitch } = percentToSpherical(hs.posX, hs.posY);
      const isNav = hs.hotspotType === 'NAVIGATE';
      return {
        id: hs.id,
        position: { yaw, pitch },
        html: `<button type="button" class="vt-psv-pin ${isNav ? 'vt-psv-pin--nav' : 'vt-psv-pin--info'}" title="${hs.title}">
                 <span class="vt-psv-dot"></span>
                 <span class="vt-psv-label">${hs.title}</span>
               </button>`,
        anchor: 'center center',
        tooltip: hs.description || hs.title,
        data: hs,
      };
    });

    const viewer = new Viewer({
      container: el,
      panorama: panoramaUrl,
      caption: `${title} — Interactive 360° Equirectangular Panorama (Drag to look, scroll/pinch to zoom)`,
      defaultZoomLvl: 45,
      minFov: 35,
      maxFov: 95,
      mousewheel: true,
      touchmoveTwoFingers: false,
      navbar: ['zoom', 'move', 'caption', 'fullscreen'],
      plugins: [
        [MarkersPlugin, { markers }],
      ],
    });

    viewerRef.current = viewer;
    const markersPlugin = viewer.getPlugin(MarkersPlugin);
    if (markersPlugin) {
      markersPlugin.addEventListener('select-marker', ({ marker }) => {
        if (marker?.data && onHotspotRef.current) {
          onHotspotRef.current(marker.data);
        }
      });
    }

    return () => {
      viewerRef.current = null;
      viewer.destroy();
    };
  }, [panoramaUrl, title, hotspots]);

  return (
    <div
      ref={hostRef}
      className="w-100 h-100"
      style={{ minHeight: '100%' }}
      aria-label={`${title} 360 degree interactive panorama`}
    />
  );
}
