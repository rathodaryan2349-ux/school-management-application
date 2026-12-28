import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export default function GlbModelViewer({ modelUrl, title = '3D Architectural Model' }) {
  const hostRef = useRef(null);
  const [status, setStatus] = useState({ loading: true, error: '' });

  useEffect(() => {
    const el = hostRef.current;
    if (!el || !modelUrl) return undefined;

    setStatus({ loading: true, error: '' });
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth, Math.max(el.clientHeight, 360));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeef2f7);

    const camera = new THREE.PerspectiveCamera(45, el.clientWidth / Math.max(el.clientHeight, 360), 0.1, 500);
    camera.position.set(6, 4, 8);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 1.4);
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.6);
    sun.position.set(12, 20, 14);
    const fill = new THREE.DirectionalLight(0xe0f2fe, 0.7);
    fill.position.set(-10, 8, -12);
    scene.add(hemi, sun, fill);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;

    const loader = new GLTFLoader();
    let disposed = false;
    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 1);
        const scale = 6 / maxDim;
        root.scale.setScalar(scale);
        root.position.sub(center.multiplyScalar(scale));
        scene.add(root);
        controls.target.set(0, 0, 0);
        controls.update();
        setStatus({ loading: false, error: '' });
      },
      undefined,
      () => {
        if (!disposed) {
          setStatus({ loading: false, error: 'Unable to load the uploaded 3D GLB/GLTF model.' });
        }
      }
    );

    const handleResize = () => {
      if (!el) return;
      const w = el.clientWidth;
      const h = Math.max(el.clientHeight, 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
    };
  }, [modelUrl]);

  return (
    <div className="position-relative w-100 h-100" style={{ minHeight: '100%' }}>
      <div ref={hostRef} className="w-100 h-100" aria-label={title} />
      {status.loading && (
        <div className="position-absolute top-50 start-50 translate-middle badge bg-navy text-white px-3 py-2">
          Loading 3D Architectural Model...
        </div>
      )}
      {status.error && (
        <div className="position-absolute top-50 start-50 translate-middle alert alert-warning small">
          {status.error}
        </div>
      )}
    </div>
  );
}
