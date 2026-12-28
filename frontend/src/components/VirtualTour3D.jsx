import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { TOUR_STOPS } from '../utils/tourStops';

gsap.registerPlugin(ScrollTrigger);

export { TOUR_STOPS };

function checkWebGLSupport() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function createTextPlaqueTexture(text, subText = '') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0a1a32';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#f4d37e';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.fillStyle = '#ffe39a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 54px "Outfit", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(text.toUpperCase(), canvas.width / 2, subText ? 86 : canvas.height / 2);
  if (subText) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subText, canvas.width / 2, 152);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function VirtualTour3D({ schoolName, onSkipToSections }) {
  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const canvasHostRef = useRef(null);

  const [webglReady, setWebglReady] = useState(() => checkWebGLSupport());
  const [showHeroOverlay, setShowHeroOverlay] = useState(true);
  const [activeStopIndex, setActiveStopIndex] = useState(0);
  const [isPortraitMobile, setIsPortraitMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  const needsRenderRef = useRef(true);

    const scrollToProgress = (progressRatio) => {
    const el = containerRef.current;
    if (!el) return;
    const headerOffset = 64;
    const rect = el.getBoundingClientRect();
    const containerTop = window.scrollY + rect.top;
    const stageH = Math.max(window.innerHeight - headerOffset, 300);
    const scrollable = Math.max(el.offsetHeight - stageH, 1);
    window.scrollTo({
      top: Math.max(0, (containerTop - headerOffset) + scrollable * progressRatio),
      behavior: 'smooth',
    });
  };

  const scrollToStartExploring = () => scrollToProgress(0.245);

  const scrollToStop = (stopIndex) => {
    const clamped = Math.max(0, Math.min(TOUR_STOPS.length - 1, stopIndex));
    const stop = TOUR_STOPS[clamped];
    const targetP = clamped === TOUR_STOPS.length - 1
      ? 0.96
      : (stop.range[0] + stop.range[1]) * 0.5;
    scrollToProgress(targetP);
  };

  useEffect(() => {
    if (!webglReady) {
      return undefined;
    }

    const host = canvasHostRef.current;
    const container = containerRef.current;
    if (!host || !container) return undefined;

    const isMobile = window.innerWidth < 768;
    const isLowPower = isMobile || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isLowPower, powerPreference: 'high-performance' });
    } catch {
      setWebglReady(false);
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.15 : 1.5));
    renderer.setSize(host.clientWidth, Math.max(host.clientHeight, 1));
    renderer.shadowMap.enabled = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;

    const handleContextLost = (event) => {
      event.preventDefault();
      setWebglReady(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
    renderer.domElement.style.touchAction = 'pan-y';

    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x13274c);
    scene.fog = new THREE.FogExp2(0x1a3566, 0.0052);

    const getAdaptiveFov = (w, h) => {
      const aspect = w / Math.max(h, 1);
      if (aspect < 0.75) return 68;
      if (w < 992) return 56;
      return 48;
    };

    const camera = new THREE.PerspectiveCamera(
      getAdaptiveFov(host.clientWidth, host.clientHeight),
      host.clientWidth / Math.max(host.clientHeight, 1),
      0.1,
      260
    );

    const disposables = [];
    const track = (obj) => {
      disposables.push(obj);
      return obj;
    };

    // Sky Gradient Dome (Midnight Indigo -> Royal Azure -> Luminous Sky Blue, no muddy brown mix)
    const skyGeo = track(new THREE.SphereGeometry(180, isMobile ? 16 : 24, isMobile ? 12 : 16));
    const skyMat = track(new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x0b1736) },
        midColor: { value: new THREE.Color(0x1e4da8) },
        horizonColor: { value: new THREE.Color(0x7fb3e8) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
          vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.25, h));
          col = mix(col, topColor, smoothstep(0.25, 0.85, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }));
    scene.add(new THREE.Mesh(skyGeo, skyMat));

    const limestoneMat = track(new THREE.MeshStandardMaterial({ color: 0xf7f3eb, roughness: 0.65, metalness: 0.04 }));
    const navyMat = track(new THREE.MeshStandardMaterial({ color: 0x0f1e3a, roughness: 0.38, metalness: 0.32 }));
    const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xe0be72, roughness: 0.24, metalness: 0.82 }));
    const royalMat = track(new THREE.MeshStandardMaterial({ color: 0x245bdb, roughness: 0.3, metalness: 0.32 }));
    const woodMat = track(new THREE.MeshStandardMaterial({ color: 0x855033, roughness: 0.52, metalness: 0.08 }));
    const floorTileMat = track(new THREE.MeshStandardMaterial({ color: 0xeff4fa, roughness: 0.2, metalness: 0.16 }));
    const grassMat = track(new THREE.MeshStandardMaterial({ color: 0x1b834e, roughness: 0.84 }));
    const darkMetalMat = track(new THREE.MeshStandardMaterial({ color: 0x18243b, roughness: 0.35, metalness: 0.62 }));
    const glassMat = track(new THREE.MeshLambertMaterial({
      color: 0x9bd0ff,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }));

    const registerPhotoFrame = () => {};

    scene.add(new THREE.HemisphereLight(0xf1f6ff, 0x24344d, 2.0));

    const sunLight = new THREE.DirectionalLight(0xfff5de, 1.35);
    sunLight.position.set(22, 34, 42);
    const fillLight = new THREE.DirectionalLight(0xc7dfff, 0.65);
    fillLight.position.set(-18, 16, -54);
    scene.add(sunLight, fillLight);

    // 1. Exterior Grounds & School Building Facade
    const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(200, 140)), grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.02, 46);
    ground.receiveShadow = true;
    scene.add(ground);

    const walkway = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 0.08, 46)), floorTileMat);
    walkway.position.set(0, 0.02, 38);
    walkway.receiveShadow = true;
    scene.add(walkway);

    // Crisp navy stone curbs & golden bollard lights flanking the entrance promenade
    const bollardLightMat = track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 1.0 }));
    const curbGeo = track(new THREE.BoxGeometry(0.28, 0.14, 46));
    [-4.22, 4.22].forEach((cx) => {
      const curb = new THREE.Mesh(curbGeo, navyMat);
      curb.position.set(cx, 0.06, 38);
      scene.add(curb);
    });
    const bollardPostGeo = track(new THREE.CylinderGeometry(0.09, 0.11, 0.72, 10));
    const bollardCapGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 10));
    [24, 30, 36, 42].forEach((bz) => {
      [-4.22, 4.22].forEach((bx) => {
        const post = new THREE.Mesh(bollardPostGeo, darkMetalMat);
        post.position.set(bx, 0.44, bz);
        const cap = new THREE.Mesh(bollardCapGeo, bollardLightMat);
        cap.position.set(bx, 0.86, bz);
        scene.add(post, cap);
      });
    });

    for (let step = 0; step < 3; step++) {
      const s = new THREE.Mesh(track(new THREE.BoxGeometry(10.4 - step * 0.6, 0.16, 1.8)), floorTileMat);
      s.position.set(0, 0.08 + step * 0.14, 21.8 - step * 0.75);
      s.receiveShadow = true;
      scene.add(s);
    }

    const facadeLeft = new THREE.Mesh(track(new THREE.BoxGeometry(16.5, 11.4, 4)), limestoneMat);
    facadeLeft.position.set(-12.75, 5.7, 18);
    facadeLeft.castShadow = true;
    facadeLeft.receiveShadow = true;

    const facadeRight = new THREE.Mesh(track(new THREE.BoxGeometry(16.5, 11.4, 4)), limestoneMat);
    facadeRight.position.set(12.75, 5.7, 18);
    facadeRight.castShadow = true;
    facadeRight.receiveShadow = true;

    const facadeHeader = new THREE.Mesh(track(new THREE.BoxGeometry(10.5, 5.8, 4)), limestoneMat);
    facadeHeader.position.set(0, 8.5, 18);
    facadeHeader.castShadow = true;
    scene.add(facadeLeft, facadeRight, facadeHeader);

    [-3.3, 3.3].forEach((sx) => {
      const sidelight = new THREE.Mesh(track(new THREE.BoxGeometry(2.3, 5.4, 0.16)), glassMat);
      sidelight.position.set(sx, 2.7, 18.2);
      const mullion = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 5.5, 0.25)), goldMat);
      mullion.position.set(sx > 0 ? 4.4 : -4.4, 2.75, 18.2);
      scene.add(sidelight, mullion);
    });

    const signTex = track(createTextPlaqueTexture(schoolName, 'WELCOME TO OUR SCHOOL'));
    const signMat = track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.3 }));
    const signBoard = new THREE.Mesh(track(new THREE.BoxGeometry(9.2, 1.9, 0.26)), signMat);
    signBoard.position.set(0, 7.1, 20.1);
    scene.add(signBoard);

    const roofTrim = new THREE.Mesh(track(new THREE.BoxGeometry(44, 0.95, 4.8)), navyMat);
    roofTrim.position.set(0, 11.7, 18);
    const pediment = new THREE.Mesh(track(new THREE.ConeGeometry(8.5, 3.8, 4)), navyMat);
    pediment.rotation.y = Math.PI / 4;
    pediment.scale.set(1.25, 1, 0.45);
    pediment.position.set(0, 13.8, 18);
    const clockCrest = new THREE.Mesh(track(new THREE.CylinderGeometry(1.05, 1.05, 0.28, 28)), goldMat);
    clockCrest.rotation.x = Math.PI / 2;
    clockCrest.position.set(0, 10.2, 20.12);
    scene.add(roofTrim, pediment, clockCrest);

    [-4.8, -2.6, 2.6, 4.8].forEach((cx) => {
      const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.38, 6.2, 18)), limestoneMat);
      col.position.set(cx, 3.1, 20.8);
      col.castShadow = true;
      const cap = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.3, 0.92)), goldMat);
      cap.position.set(cx, 6.25, 20.8);
      scene.add(col, cap);
    });

    const windowGlowMat = track(new THREE.MeshStandardMaterial({
      color: 0xcce8ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.38,
      roughness: 0.16,
      metalness: 0.2,
    }));
    const winFrameGeo = track(new THREE.BoxGeometry(2.58, 2.48, 0.14));
    const winPaneGeo = track(new THREE.BoxGeometry(2.26, 2.16, 0.2));
    const winSillGeo = track(new THREE.BoxGeometry(2.74, 0.16, 0.32));
    const winBarHGeo = track(new THREE.BoxGeometry(2.3, 0.08, 0.24));
    const winBarVGeo = track(new THREE.BoxGeometry(0.08, 2.2, 0.24));
    [-16.8, -12.8, -8.8, 8.8, 12.8, 16.8].forEach((wx) => {
      [3.3, 7.8].forEach((wy) => {
        const frame = new THREE.Mesh(winFrameGeo, navyMat);
        frame.position.set(wx, wy, 19.99);
        const win = new THREE.Mesh(winPaneGeo, windowGlowMat);
        win.position.set(wx, wy, 20.04);
        const sill = new THREE.Mesh(winSillGeo, goldMat);
        sill.position.set(wx, wy - 1.24, 20.08);
        const barH = new THREE.Mesh(winBarHGeo, navyMat);
        barH.position.set(wx, wy, 20.06);
        const barV = new THREE.Mesh(winBarVGeo, navyMat);
        barV.position.set(wx, wy, 20.06);
        scene.add(frame, win, sill, barH, barV);
      });
    });

    const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.9 }));
    const foliageMat = track(new THREE.MeshStandardMaterial({ color: 0x167940, roughness: 0.82 }));
    const foliageBrightMat = track(new THREE.MeshStandardMaterial({ color: 0x229954, roughness: 0.78 }));
    const hedgeMat = track(new THREE.MeshStandardMaterial({ color: 0x156e3a, roughness: 0.85 }));
    const hedgeGeo = track(new THREE.BoxGeometry(3.8, 0.68, 0.95));
    [-7.2, 7.2].forEach((hx) => {
      const hedge = new THREE.Mesh(hedgeGeo, hedgeMat);
      hedge.position.set(hx, 0.34, 21.0);
      scene.add(hedge);
    });
    const trunkGeo = track(new THREE.CylinderGeometry(0.24, 0.34, 2.5, 10));
    const lowerCrownGeo = track(new THREE.SphereGeometry(1.75, 14, 12));
    const upperCrownGeo = track(new THREE.SphereGeometry(1.35, 14, 12));
    [[-12, 27], [12, 27], [-15, 37], [15, 37], [-9.5, 45], [9.5, 45]].forEach(([tx, tz]) => {
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(tx, 1.25, tz);
      const lowerCrown = new THREE.Mesh(lowerCrownGeo, foliageMat);
      lowerCrown.scale.set(1.05, 0.92, 1.05);
      lowerCrown.position.set(tx, 3.25, tz);
      const upperCrown = new THREE.Mesh(upperCrownGeo, foliageBrightMat);
      upperCrown.position.set(tx + 0.35, 4.35, tz - 0.25);
      scene.add(trunk, lowerCrown, upperCrown);
    });
    [-5.8, 5.8].forEach((fx) => {
      const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.07, 0.09, 8.5, 10)), goldMat);
      pole.position.set(fx, 4.25, 25);
      const flag = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.9, 0.06)), fx < 0 ? royalMat : goldMat);
      flag.position.set(fx + 0.78, 7.8, 25);
      scene.add(pole, flag);
    });

    registerPhotoFrame('exterior', 6.4, 3.8, -10.5, 3.2, 24.8, 0.52);
    registerPhotoFrame('entrance', 5.4, 3.3, 9.8, 3.1, 23.2, -0.48);

    const leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(-2.15, 0, 18.2);
    const leftDoorMesh = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 5.4, 0.14)), glassMat);
    leftDoorMesh.position.set(1.05, 2.7, 0);
    const leftDoorBar = new THREE.Mesh(track(new THREE.BoxGeometry(2.14, 0.18, 0.2)), goldMat);
    leftDoorBar.position.set(1.05, 5.3, 0);
    leftDoorPivot.add(leftDoorMesh, leftDoorBar);
    scene.add(leftDoorPivot);

    const rightDoorPivot = new THREE.Group();
    rightDoorPivot.position.set(2.15, 0, 18.2);
    const rightDoorMesh = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 5.4, 0.14)), glassMat);
    rightDoorMesh.position.set(-1.05, 2.7, 0);
    const rightDoorBar = new THREE.Mesh(track(new THREE.BoxGeometry(2.14, 0.18, 0.2)), goldMat);
    rightDoorBar.position.set(-1.05, 5.3, 0);
    rightDoorPivot.add(rightDoorMesh, rightDoorBar);
    scene.add(rightDoorPivot);

    // 2. Central Enclosed School Corridor (z = 18 down to -90)
    const corridorFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(8.8, 114)), floorTileMat);
    corridorFloor.rotation.x = -Math.PI / 2;
    corridorFloor.position.set(0, 0, -38);
    corridorFloor.receiveShadow = true;

    const corridorCeiling = new THREE.Mesh(track(new THREE.PlaneGeometry(8.8, 114)), limestoneMat);
    corridorCeiling.rotation.x = Math.PI / 2;
    corridorCeiling.position.set(0, 6.4, -38);
    scene.add(corridorFloor, corridorCeiling);

    // Entrance vestibule side walls (z = 14..18) and rear playground opposite corridor wall
    [-4.35, 4.35].forEach((wx) => {
      const vestWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 6.4, 4.4)), limestoneMat);
      vestWall.position.set(wx, 3.2, 16);
      scene.add(vestWall);
    });
    const westPlaygroundWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 6.4, 23)), limestoneMat);
    westPlaygroundWall.position.set(-4.35, 3.2, -79.5);
    const eastConnectorWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 6.4, 7)), limestoneMat);
    eastConnectorWall.position.set(4.35, 3.2, -88.5);
    scene.add(westPlaygroundWall, eastConnectorWall);

    for (let z = 14; z >= -82; z -= 14) {
      const archLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 6.4, 0.55)), navyMat);
      archLeft.position.set(-4.2, 3.2, z);
      const archRight = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 6.4, 0.55)), navyMat);
      archRight.position.set(4.2, 3.2, z);
      const archBeam = new THREE.Mesh(track(new THREE.BoxGeometry(8.8, 0.45, 0.55)), goldMat);
      archBeam.position.set(0, 6.2, z);
      scene.add(archLeft, archRight, archBeam);
    }

    // Shared Demo Substance Geometries & Materials (low draw-call / memory efficient)
    const trimWallMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.35 }));
    const cushionNavyMat = track(new THREE.MeshStandardMaterial({ color: 0x1e3a6d, roughness: 0.65 }));
    const cushionCreamMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }));
    const velvetRedMat = track(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 }));
    const deskOakMat = track(new THREE.MeshStandardMaterial({ color: 0xa1623b, roughness: 0.52 }));
    const chromeMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.85 }));
    const graniteMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.26, metalness: 0.2 }));
    const potMat = track(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.72 }));
    const lampGlowMat = track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde047, emissiveIntensity: 0.9 }));

    const sharedBookMats = [0x1d4ed8, 0xb91c1c, 0x047857, 0xd97706, 0x7c3aed].map((hex) =>
      track(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55 }))
    );

    const deskTopGeo = track(new THREE.BoxGeometry(1.25, 0.08, 0.78));
    const deskLegGeo = track(new THREE.BoxGeometry(0.07, 0.72, 0.72));
    const chairSeatGeo = track(new THREE.BoxGeometry(0.5, 0.08, 0.5));
    const chairBackGeo = track(new THREE.BoxGeometry(0.5, 0.48, 0.08));
    const chairPostGeo = track(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 8));
    const potGeo = track(new THREE.CylinderGeometry(0.28, 0.2, 0.52, 12));
    const plantLeafGeo = track(new THREE.SphereGeometry(0.42, 10, 8));
    const bookGeo = track(new THREE.BoxGeometry(0.11, 0.34, 0.26));
    const screenBoxGeo = track(new THREE.BoxGeometry(0.08, 0.52, 0.86));
    const monitorStandGeo = track(new THREE.CylinderGeometry(0.04, 0.14, 0.22, 10));

    // Helper: create crisp CanvasTexture for Smartboard & PC Displays
    const createDisplayTexture = (title, accentHex, lines) => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 320;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#091529';
      ctx.fillRect(0, 0, 512, 320);
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, 496, 304);
      ctx.fillStyle = accentHex;
      ctx.font = 'bold 34px "Outfit", sans-serif';
      ctx.fillText(title, 32, 66);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, 32, 126 + idx * 42);
      });
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const addPlant = (px, pz, scale = 1) => {
      const pot = new THREE.Mesh(potGeo, potMat);
      pot.position.set(px, 0.26 * scale, pz);
      pot.scale.setScalar(scale);
      const leaves = new THREE.Mesh(plantLeafGeo, foliageMat);
      leaves.position.set(px, 0.82 * scale, pz);
      leaves.scale.set(scale, scale * 1.25, scale);
      scene.add(pot, leaves);
    };

    const addChair = (cx, cz, facingRotY, mat = cushionNavyMat) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);
      cg.rotation.y = facingRotY;
      const post = new THREE.Mesh(chairPostGeo, darkMetalMat);
      post.position.y = 0.21;
      const seat = new THREE.Mesh(chairSeatGeo, mat);
      seat.position.y = 0.45;
      const back = new THREE.Mesh(chairBackGeo, mat);
      back.position.set(0, 0.72, -0.22);
      cg.add(post, seat, back);
      scene.add(cg);
    };

    const roomDoorAnimators = [];
    const registerDoorway = (zCenter, xPos, xSign, openAtT) => {
      // Wide 6.0m openable glass doorway + floor-to-ceiling storefront sidelights (full visibility into rooms!)
      const transom = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 1.45, 14.2)), limestoneMat);
      transom.position.set(xPos, 5.65, zCenter);
      [-5.05, 5.05].forEach((dz) => {
        const glassPane = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 4.9, 4.0)), glassMat);
        glassPane.position.set(xPos, 2.45, zCenter + dz);
        const mullion = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 5.0, 0.18)), navyMat);
        mullion.position.set(xPos, 2.5, zCenter + (dz > 0 ? 3.04 : -3.04));
        const sill = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.35, 4.0)), limestoneMat);
        sill.position.set(xPos, 0.18, zCenter + dz);
        scene.add(glassPane, mullion, sill);
      });
      scene.add(transom);

      // Animated wide double glass doors swinging open 95 deg into the room
      const doorLeafGeo = track(new THREE.BoxGeometry(0.1, 4.7, 2.95));
      const doorBarGeo = track(new THREE.BoxGeometry(0.14, 0.14, 2.95));

      const leftSwing = new THREE.Group();
      leftSwing.position.set(xPos, 0, zCenter - 2.98);
      const lGlass = new THREE.Mesh(doorLeafGeo, glassMat);
      lGlass.position.set(0, 2.35, 1.48);
      const lBar = new THREE.Mesh(doorBarGeo, goldMat);
      lBar.position.set(0, 4.65, 1.48);
      leftSwing.add(lGlass, lBar);

      const rightSwing = new THREE.Group();
      rightSwing.position.set(xPos, 0, zCenter + 2.98);
      const rGlass = new THREE.Mesh(doorLeafGeo, glassMat);
      rGlass.position.set(0, 2.35, -1.48);
      const rBar = new THREE.Mesh(doorBarGeo, goldMat);
      rBar.position.set(0, 4.65, -1.48);
      rightSwing.add(rGlass, rBar);

      scene.add(leftSwing, rightSwing);
      roomDoorAnimators.push({ leftSwing, rightSwing, xSign, openAtT });
    };

    const ceilingPanelGeo = track(new THREE.BoxGeometry(5.2, 0.12, 5.2));
    const roomCeilingPanelMat = track(new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    }));

    const buildRoomBay = (zCenter, side, plaqueLabel, openAtT) => {
      const xSign = side === 'right' ? 1 : -1;
      const roomX = xSign * 10.5;

      const bayFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(13, 14.2)), floorTileMat);
      bayFloor.rotation.x = -Math.PI / 2;
      bayFloor.position.set(roomX, 0.01, zCenter);
      bayFloor.receiveShadow = true;

      const bayCeiling = new THREE.Mesh(track(new THREE.PlaneGeometry(13, 14.2)), limestoneMat);
      bayCeiling.rotation.x = Math.PI / 2;
      bayCeiling.position.set(roomX, 6.4, zCenter);

      const ceilingPanel = new THREE.Mesh(ceilingPanelGeo, roomCeilingPanelMat);
      ceilingPanel.position.set(roomX, 6.28, zCenter);

      const bayBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 6.4, 14.2)), limestoneMat);
      bayBack.position.set(roomX + xSign * 6.3, 3.2, zCenter);
      const backWainscot = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 1.15, 13.6)), woodMat);
      backWainscot.position.set(roomX + xSign * 6.06, 0.58, zCenter);

      const bayFront = new THREE.Mesh(track(new THREE.BoxGeometry(13, 6.4, 0.4)), limestoneMat);
      bayFront.position.set(roomX, 3.2, zCenter - 6.9);

      const bayRear = new THREE.Mesh(track(new THREE.BoxGeometry(13, 6.4, 0.4)), limestoneMat);
      bayRear.position.set(roomX, 3.2, zCenter + 6.9);

      // Opposite continuous corridor wall + gold dado rail
      const oppWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 6.4, 14.2)), limestoneMat);
      oppWall.position.set(-xSign * 4.35, 3.2, zCenter);
      const oppRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.16, 14.2)), goldMat);
      oppRail.position.set(-xSign * 4.12, 1.15, zCenter);

      registerDoorway(zCenter, xSign * 4.2, xSign, openAtT);

      const pTex = track(createTextPlaqueTexture(plaqueLabel));
      const pMat = track(new THREE.MeshStandardMaterial({
        map: pTex,
        emissive: new THREE.Color(0xffffff),
        emissiveMap: pTex,
        emissiveIntensity: 0.42,
        roughness: 0.3,
      }));
      const plaque = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.85, 3.8)), pMat);
      plaque.position.set(xSign * 4.2, 5.45, zCenter);

      scene.add(bayFloor, bayCeiling, ceilingPanel, bayBack, backWainscot, bayFront, bayRear, oppWall, oppRail, plaque);
      return { roomX, xSign };
    };

    // Room 01: Reception Area (Rich front desk, dual concierge PCs, lounge chairs, table, rug, plants)
    const r1 = buildRoomBay(8, 'right', '01 · Reception Area', 0.25);
    const recRug = new THREE.Mesh(track(new THREE.PlaneGeometry(7.6, 8.2)), cushionNavyMat);
    recRug.rotation.x = -Math.PI / 2;
    recRug.position.set(r1.roomX - 0.5, 0.025, 8);
    const recDesk = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 1.15, 5.2)), woodMat);
    recDesk.position.set(r1.roomX + 0.6, 0.58, 8);
    const recTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.14, 5.5)), goldMat);
    recTop.position.set(r1.roomX + 0.6, 1.2, 8);
    const recFrontSignTex = track(createTextPlaqueTexture('WELCOME · RECEPTION', 'Parent Concierge'));
    const recFrontSignMat = track(new THREE.MeshStandardMaterial({
      map: recFrontSignTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: recFrontSignTex,
      emissiveIntensity: 0.3,
    }));
    const recSignPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.68, 3.2)), recFrontSignMat);
    recSignPanel.position.set(r1.roomX - 0.12, 0.65, 8);
    scene.add(recRug, recDesk, recTop, recSignPanel);

    const pcScreenTex = track(createDisplayTexture('AURELIA ERP', '#38bdf8', ['• Admissions Desk', '• Student Attendance', '• Campus Concierge']));
    const pcScreenMat = track(new THREE.MeshStandardMaterial({
      map: pcScreenTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: pcScreenTex,
      emissiveIntensity: 0.45,
    }));
    [6.6, 9.4].forEach((mz) => {
      const stand = new THREE.Mesh(monitorStandGeo, chromeMat);
      stand.position.set(r1.roomX + 0.6, 1.38, mz);
      const scr = new THREE.Mesh(screenBoxGeo, pcScreenMat);
      scr.position.set(r1.roomX + 0.6, 1.72, mz);
      scene.add(stand, scr);
    });
    addChair(r1.roomX + 2.0, 8, -Math.PI / 2, cushionNavyMat);
    // Visitor waiting sofa chairs + coffee table
    const coffeeTable = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 0.45, 2.0)), deskOakMat);
    coffeeTable.position.set(r1.roomX - 3.2, 0.23, 8);
    const magBook = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.08, 0.6)), sharedBookMats[3]);
    magBook.position.set(r1.roomX - 3.2, 0.5, 8);
    scene.add(coffeeTable, magBook);
    addChair(r1.roomX - 3.2, 5.8, 0, cushionCreamMat);
    addChair(r1.roomX - 3.2, 10.2, Math.PI, cushionCreamMat);
    addPlant(r1.roomX - 4.4, 4.4, 1.25);
    addPlant(r1.roomX - 4.4, 11.6, 1.25);
    registerPhotoFrame('reception', 5.8, 3.4, r1.roomX + 5.7, 3.2, 8, -Math.PI / 2);

    // Room 02: Smart Classrooms (Glowing Smartboard, Teacher Lectern, Student Desks + Chairs + Books)
    const r2 = buildRoomBay(-6, 'left', '02 · Smart Classrooms', 0.355);
    const smartFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 2.4, 4.6)), darkMetalMat);
    smartFrame.position.set(r2.roomX - 5.9, 3.1, -8.8);
    const smartBoardTex = track(createDisplayTexture('SMART STEM BOARD', '#facc15', ['Today: Solar Physics', '• Interactive 3D Lab', '• AI Quiz Active']));
    const smartBoardMat = track(new THREE.MeshStandardMaterial({
      map: smartBoardTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: smartBoardTex,
      emissiveIntensity: 0.5,
    }));
    const smartScreen = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 2.1, 4.3)), smartBoardMat);
    smartScreen.position.set(r2.roomX - 5.78, 3.1, -8.8);
    const lectern = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 1.15, 1.2)), deskOakMat);
    lectern.position.set(r2.roomX - 4.2, 0.58, -9.8);
    scene.add(smartFrame, smartScreen, lectern);

    const deskCols = isMobile ? [-8.8, -11.8] : [-8.4, -10.8, -13.2];
    deskCols.forEach((dx) => {
      [-8.0, -4.0].forEach((dz, rIdx) => {
        const top = new THREE.Mesh(deskTopGeo, deskOakMat);
        top.position.set(dx, 0.74, dz);
        const legL = new THREE.Mesh(deskLegGeo, trimWallMat);
        legL.position.set(dx - 0.52, 0.36, dz);
        const legR = new THREE.Mesh(deskLegGeo, trimWallMat);
        legR.position.set(dx + 0.52, 0.36, dz);
        const bk = new THREE.Mesh(bookGeo, sharedBookMats[(rIdx + Math.abs(Math.round(dx))) % sharedBookMats.length]);
        bk.rotation.z = Math.PI / 2;
        bk.position.set(dx, 0.84, dz);
        scene.add(top, legL, legR, bk);
        addChair(dx, dz + 0.72, Math.PI, royalMat);
      });
    });
    addPlant(r2.roomX + 4.4, -2.5, 1.15);
    registerPhotoFrame('classroom', 5.8, 3.4, r2.roomX - 5.7, 3.2, -3.2, Math.PI / 2);

    // Room 03: Computer Lab (Workstation rows, Glowing Code Screens, CPU Towers, Swivel Chairs, AI Server Rack)
    const r3 = buildRoomBay(-20, 'right', '03 · Computer Lab', 0.445);
    const labCols = isMobile ? [r3.roomX - 1.2, r3.roomX + 2.2] : [r3.roomX - 1.6, r3.roomX + 1.8];
    const stationZs = isMobile ? [-22.4, -17.6] : [-23.2, -20.0, -16.8];
    labCols.forEach((bx) => {
      const bench = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 0.78, 8.6)), graniteMat);
      bench.position.set(bx, 0.39, -20);
      scene.add(bench);
      stationZs.forEach((mz) => {
        const stand = new THREE.Mesh(monitorStandGeo, chromeMat);
        stand.position.set(bx + 0.15, 0.89, mz);
        const scr = new THREE.Mesh(screenBoxGeo, pcScreenMat);
        scr.position.set(bx + 0.15, 1.24, mz);
        const tower = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.48, 0.24)), darkMetalMat);
        tower.position.set(bx + 0.15, 1.02, mz + 0.66);
        const led = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.36, 0.04)), windowGlowMat);
        led.position.set(bx - 0.08, 1.02, mz + 0.66);
        scene.add(stand, scr, tower, led);
        addChair(bx - 0.95, mz, Math.PI / 2, cushionNavyMat);
      });
    });
    // Standing AI / Network Server Rack
    const serverRack = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 2.8, 1.2)), darkMetalMat);
    serverRack.position.set(r3.roomX + 4.4, 1.4, -24.5);
    const serverStrip = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 2.2, 0.75)), windowGlowMat);
    serverStrip.position.set(r3.roomX + 3.82, 1.4, -24.5);
    scene.add(serverRack, serverStrip);
    registerPhotoFrame('computerLab', 5.8, 3.4, r3.roomX + 5.7, 3.2, -20, -Math.PI / 2);

    // Room 04: Science Laboratory (Granite Wet Benches, Glowing Flasks, Microscopes, Stools, Periodic Table)
    const r4 = buildRoomBay(-34, 'left', '04 · Science Lab', 0.535);
    const flaskGreenMat = track(new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.7 }));
    const flaskBlueMat = track(new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 0.7 }));
    const flaskAmberMat = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.7 }));
    const flaskMats = [flaskGreenMat, flaskBlueMat, flaskAmberMat];
    const flaskGeo = track(new THREE.ConeGeometry(0.22, 0.58, 12));
    const stoolTopGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12));
    const stoolPostGeo = track(new THREE.CylinderGeometry(0.05, 0.16, 0.56, 10));

    [-36.8, -31.2].forEach((iz, bIdx) => {
      const bench = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 0.92, 1.85)), graniteMat);
      bench.position.set(r4.roomX - 0.6, 0.46, iz);
      scene.add(bench);
      // Microscope + glowing Erlenmeyer flasks on top
      const scopeBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.12, 0.4)), chromeMat);
      scopeBase.position.set(r4.roomX - 2.0, 0.98, iz);
      const scopeArm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.06, 0.46, 8)), chromeMat);
      scopeArm.rotation.z = -0.3;
      scopeArm.position.set(r4.roomX - 1.92, 1.24, iz);
      scene.add(scopeBase, scopeArm);

      [-0.6, 0.4, 1.3].forEach((fx, fIdx) => {
        const fl = new THREE.Mesh(flaskGeo, flaskMats[(bIdx + fIdx) % flaskMats.length]);
        fl.position.set(r4.roomX + fx, 1.21, iz);
        scene.add(fl);
      });
      // Lab Stools beside benches
      [-1.8, 0.8].forEach((sx) => {
        const stPost = new THREE.Mesh(stoolPostGeo, chromeMat);
        stPost.position.set(r4.roomX + sx, 0.28, iz + (bIdx === 0 ? 1.35 : -1.35));
        const stTop = new THREE.Mesh(stoolTopGeo, cushionNavyMat);
        stTop.position.set(r4.roomX + sx, 0.58, iz + (bIdx === 0 ? 1.35 : -1.35));
        scene.add(stPost, stTop);
      });
    });
    const periodicTex = track(createDisplayTexture('PERIODIC TABLE', '#34d399', ['H  He Li Be B C N O F Ne', 'Na Mg Al Si P S Cl Ar K Ca', 'Fe Co Ni Cu Zn Ag Au Pt Hg']));
    const periodicMat = track(new THREE.MeshStandardMaterial({
      map: periodicTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: periodicTex,
      emissiveIntensity: 0.35,
    }));
    const periodicBoard = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 2.1, 0.12)), periodicMat);
    periodicBoard.position.set(r4.roomX, 3.0, -40.6);
    scene.add(periodicBoard);
    registerPhotoFrame('scienceLab', 5.8, 3.4, r4.roomX - 5.7, 3.2, -34, Math.PI / 2);

    // Room 05: School Library (Book-packed shelves, circular rug, oak reading table, glowing banker lamps, chairs)
    const r5 = buildRoomBay(-48, 'right', '05 · Library', 0.63);
    const libRug = new THREE.Mesh(track(new THREE.CircleGeometry(3.8, 28)), goldMat);
    libRug.rotation.x = -Math.PI / 2;
    libRug.position.set(r5.roomX - 0.8, 0.025, -48);
    scene.add(libRug);

    [-52.6, -43.4].forEach((sz) => {
      const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 3.8, 0.72)), woodMat);
      shelf.position.set(r5.roomX + 0.9, 1.9, sz);
      scene.add(shelf);
      // Colorful rows of 3D books on shelves
      const bookStep = isMobile ? 0.52 : 0.36;
      [0.95, 1.95, 2.95].forEach((by, rowIdx) => {
        for (let bx = -2.2; bx <= 2.2; bx += bookStep) {
          const bk = new THREE.Mesh(bookGeo, sharedBookMats[Math.abs(Math.round((bx + rowIdx) * 3)) % sharedBookMats.length]);
          bk.position.set(r5.roomX + 0.9 + bx, by, sz + (sz < -48 ? 0.28 : -0.28));
          scene.add(bk);
        }
      });
    });
    const readingTable = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.82, 3.4)), deskOakMat);
    readingTable.position.set(r5.roomX - 1.2, 0.41, -48);
    scene.add(readingTable);
    [-49.0, -47.0].forEach((lz) => {
      const lampBase = new THREE.Mesh(monitorStandGeo, goldMat);
      lampBase.position.set(r5.roomX - 1.2, 0.92, lz);
      const lampShade = new THREE.Mesh(track(new THREE.ConeGeometry(0.24, 0.25, 12)), lampGlowMat);
      lampShade.position.set(r5.roomX - 1.2, 1.15, lz);
      scene.add(lampBase, lampShade);
    });
    addChair(r5.roomX - 2.9, -49.0, Math.PI / 2, cushionNavyMat);
    addChair(r5.roomX - 2.9, -47.0, Math.PI / 2, cushionNavyMat);
    addChair(r5.roomX + 0.6, -49.0, -Math.PI / 2, cushionNavyMat);
    addChair(r5.roomX + 0.6, -47.0, -Math.PI / 2, cushionNavyMat);
    registerPhotoFrame('library', 5.8, 3.4, r5.roomX + 5.7, 3.2, -48, -Math.PI / 2);

    // Room 06: Principal Office (Executive rug, mahogany desk, laptop, lamp, trophies, globe, parent armchairs)
    const r6 = buildRoomBay(-62, 'left', '06 · Principal Office', 0.73);
    const execRug = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 7.6)), navyMat);
    execRug.rotation.x = -Math.PI / 2;
    execRug.position.set(r6.roomX, 0.025, -62);
    const execDesk = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.88, 4.4)), woodMat);
    execDesk.position.set(r6.roomX - 1.4, 0.44, -62);
    const execTrim = new THREE.Mesh(track(new THREE.BoxGeometry(1.96, 0.1, 4.46)), goldMat);
    execTrim.position.set(r6.roomX - 1.4, 0.88, -62);
    const laptopBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.04, 0.6)), chromeMat);
    laptopBase.position.set(r6.roomX - 1.2, 0.95, -62);
    const laptopScreen = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.38, 0.58)), pcScreenMat);
    laptopScreen.position.set(r6.roomX - 1.42, 1.15, -62);
    const deskLamp = new THREE.Mesh(track(new THREE.ConeGeometry(0.26, 0.28, 12)), lampGlowMat);
    deskLamp.position.set(r6.roomX - 1.4, 1.18, -60.5);
    const execChair = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 1.7, 0.95)), darkMetalMat);
    execChair.position.set(r6.roomX - 2.9, 0.85, -62);
    // Trophy cabinet + Academic Globe
    const trophyShelf = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 2.2, 0.75)), woodMat);
    trophyShelf.position.set(r6.roomX - 0.5, 1.1, -67.8);
    const globe = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 14, 12)), royalMat);
    globe.position.set(r6.roomX - 1.4, 1.25, -63.4);
    scene.add(execRug, execDesk, execTrim, laptopBase, laptopScreen, deskLamp, execChair, trophyShelf, globe);
    [-61.5, -60.5, -59.5].forEach((tx) => {
      const trophy = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.08, 0.42, 10)), goldMat);
      trophy.position.set(r6.roomX + tx + 60, 2.42, -67.8);
      scene.add(trophy);
    });
    addChair(r6.roomX + 0.5, -63.1, -Math.PI / 2, cushionCreamMat);
    addChair(r6.roomX + 0.5, -60.9, -Math.PI / 2, cushionCreamMat);
    addPlant(r6.roomX + 4.4, -56.6, 1.2);
    registerPhotoFrame('principalOffice', 5.8, 3.4, r6.roomX - 5.7, 3.2, -62, Math.PI / 2);

    // Room 07: Playground & Sports Arena (Athletics turf, white pitch lines, goalposts, basketball hoop & bleachers)
    const turf = new THREE.Mesh(track(new THREE.PlaneGeometry(26, 18)), grassMat);
    turf.rotation.x = -Math.PI / 2;
    turf.position.set(17, 0.01, -76);
    const trackOval = new THREE.Mesh(track(new THREE.RingGeometry(4.5, 6.2, 32)), goldMat);
    trackOval.rotation.x = -Math.PI / 2;
    trackOval.position.set(16, 0.03, -76);
    const whiteLineMat = track(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
    const centerLine = new THREE.Mesh(track(new THREE.PlaneGeometry(0.16, 14)), whiteLineMat);
    centerLine.rotation.x = -Math.PI / 2;
    centerLine.position.set(16, 0.04, -76);
    // Goalposts + Football
    [9.8, 22.2].forEach((gx) => {
      const p1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 8)), whiteLineMat);
      p1.position.set(gx, 1.15, -78.2);
      const p2 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 2.3, 8)), whiteLineMat);
      p2.position.set(gx, 1.15, -73.8);
      const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 4.5, 8)), whiteLineMat);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(gx, 2.3, -76);
      scene.add(p1, p2, bar);
    });
    const ball = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 12, 10)), whiteLineMat);
    ball.position.set(16, 0.34, -76);
    // Basketball Hoop + Stadium Bleacher
    const hoopPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 10)), darkMetalMat);
    hoopPole.position.set(12.2, 1.8, -82.8);
    const backboard = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 1.2, 0.1)), whiteLineMat);
    backboard.position.set(12.2, 3.5, -82.4);
    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.34, 0.04, 8, 18)), potMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(12.2, 3.1, -82.0);
    const bleacher = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 0.9, 1.4)), woodMat);
    bleacher.position.set(16, 0.45, -68.4);
    scene.add(ball, hoopPole, backboard, rim, bleacher);

    registerDoorway(-76, 4.2, 1, 0.835);
    const pPlaqueTex = track(createTextPlaqueTexture('07 · Playground & Sports'));
    const pPlaqueMat = track(new THREE.MeshStandardMaterial({
      map: pPlaqueTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: pPlaqueTex,
      emissiveIntensity: 0.42,
      roughness: 0.3,
    }));
    const pPlaque = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.85, 3.8)), pPlaqueMat);
    pPlaque.position.set(4.2, 5.45, -76);
    scene.add(turf, trackOval, centerLine, pPlaque);
    registerPhotoFrame('playground', 6.4, 3.7, 23, 3.3, -76, -Math.PI / 2);

    // Room 08: Grand Auditorium (Enclosed Acoustic Hall, Tiered Velvet Seats, Stage Curtains, Podium & Spotlights)
    const audiFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(24, 24)), navyMat);
    audiFloor.rotation.x = -Math.PI / 2;
    audiFloor.position.set(0, 0.01, -99);
    const audiCeiling = new THREE.Mesh(track(new THREE.PlaneGeometry(24, 24)), darkMetalMat);
    audiCeiling.rotation.x = Math.PI / 2;
    audiCeiling.position.set(0, 8.6, -99);
    const audiWallL = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 8.6, 24)), limestoneMat);
    audiWallL.position.set(-12, 4.3, -99);
    const audiWallR = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 8.6, 24)), limestoneMat);
    audiWallR.position.set(12, 4.3, -99);
    const audiBack = new THREE.Mesh(track(new THREE.BoxGeometry(24, 8.6, 0.4)), limestoneMat);
    audiBack.position.set(0, 4.3, -110.8);
    const stageDeck = new THREE.Mesh(track(new THREE.BoxGeometry(16, 1.2, 6)), woodMat);
    stageDeck.position.set(0, 0.6, -106);
    const podium = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 1.35, 0.85)), goldMat);
    podium.position.set(-3.6, 1.88, -103.8);
    const curtainLeft = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 6.8, 1.1)), velvetRedMat);
    curtainLeft.position.set(-7.5, 4.0, -104);
    const curtainRight = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 6.8, 1.1)), velvetRedMat);
    curtainRight.position.set(7.5, 4.0, -104);
    // Tiered red velvet auditorium seating
    const seatRowZs = isMobile ? [-95.5, -98.5] : [-94.2, -97.0, -99.8];
    seatRowZs.forEach((rz, rowIdx) => {
      const riser = new THREE.Mesh(track(new THREE.BoxGeometry(17.5, 0.28 * (3 - rowIdx), 2.2)), darkMetalMat);
      riser.position.set(0, 0.14 * (3 - rowIdx), rz);
      scene.add(riser);
      [-6.4, -3.8, -1.6, 1.6, 3.8, 6.4].forEach((sx) => {
        const seat = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.85, 0.85)), velvetRedMat);
        seat.position.set(sx, 0.28 * (3 - rowIdx) + 0.45, rz);
        scene.add(seat);
      });
    });
    scene.add(audiFloor, audiCeiling, audiWallL, audiWallR, audiBack, stageDeck, podium, curtainLeft, curtainRight);
    registerPhotoFrame('auditorium', 9.2, 5.0, 0, 4.2, -108.5, 0);

    // Floating Golden Particles
    const particleCount = isMobile ? 90 : 200;
    const pGeo = track(new THREE.BufferGeometry());
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 46;
      pPositions[i * 3 + 1] = 1 + Math.random() * 14;
      pPositions[i * 3 + 2] = 52 - Math.random() * 155;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = track(new THREE.PointsMaterial({ color: 0xd6b978, size: 0.16, transparent: true, opacity: 0.72 }));
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Synchronized Time-Locked Camera & LookAt Keyframes (guarantees camera enters & faces every open room!)
    const KEYFRAMES = [
      { t: 0.00, cam: new THREE.Vector3(0, 5.4, 49), look: new THREE.Vector3(0, 5.8, 18) },
      { t: 0.10, cam: new THREE.Vector3(0, 3.2, 27), look: new THREE.Vector3(0, 3.2, 18) },
      { t: 0.17, cam: new THREE.Vector3(0, 2.55, 16), look: new THREE.Vector3(0, 2.5, 4) },
      { t: 0.22, cam: new THREE.Vector3(2.8, 2.5, 8), look: new THREE.Vector3(11.6, 1.95, 8) },
      { t: 0.28, cam: new THREE.Vector3(5.2, 2.38, 8), look: new THREE.Vector3(13.0, 1.85, 8) },
      { t: 0.305, cam: new THREE.Vector3(0, 2.5, 1), look: new THREE.Vector3(0, 2.4, -5) },
      { t: 0.33, cam: new THREE.Vector3(-2.8, 2.5, -6), look: new THREE.Vector3(-11.6, 1.95, -6) },
      { t: 0.38, cam: new THREE.Vector3(-5.2, 2.38, -6), look: new THREE.Vector3(-13.0, 1.85, -6) },
      { t: 0.40, cam: new THREE.Vector3(0, 2.5, -13), look: new THREE.Vector3(0, 2.4, -19) },
      { t: 0.42, cam: new THREE.Vector3(2.8, 2.5, -20), look: new THREE.Vector3(11.6, 1.95, -20) },
      { t: 0.47, cam: new THREE.Vector3(5.2, 2.38, -20), look: new THREE.Vector3(13.0, 1.85, -20) },
      { t: 0.49, cam: new THREE.Vector3(0, 2.5, -27), look: new THREE.Vector3(0, 2.4, -33) },
      { t: 0.51, cam: new THREE.Vector3(-2.8, 2.5, -34), look: new THREE.Vector3(-11.6, 1.95, -34) },
      { t: 0.56, cam: new THREE.Vector3(-5.2, 2.38, -34), look: new THREE.Vector3(-13.0, 1.85, -34) },
      { t: 0.58, cam: new THREE.Vector3(0, 2.5, -41), look: new THREE.Vector3(0, 2.4, -47) },
      { t: 0.60, cam: new THREE.Vector3(2.8, 2.5, -48), look: new THREE.Vector3(11.6, 1.95, -48) },
      { t: 0.66, cam: new THREE.Vector3(5.2, 2.38, -48), look: new THREE.Vector3(13.0, 1.85, -48) },
      { t: 0.68, cam: new THREE.Vector3(0, 2.5, -55), look: new THREE.Vector3(0, 2.4, -61) },
      { t: 0.70, cam: new THREE.Vector3(-2.8, 2.5, -62), look: new THREE.Vector3(-11.6, 1.95, -62) },
      { t: 0.76, cam: new THREE.Vector3(-5.2, 2.38, -62), look: new THREE.Vector3(-13.0, 1.85, -62) },
      { t: 0.78, cam: new THREE.Vector3(0, 2.65, -69), look: new THREE.Vector3(3.5, 2.3, -75) },
      { t: 0.80, cam: new THREE.Vector3(4.0, 2.95, -76), look: new THREE.Vector3(16.0, 1.85, -76) },
      { t: 0.87, cam: new THREE.Vector3(6.8, 2.95, -76), look: new THREE.Vector3(18.5, 1.85, -76) },
      { t: 0.89, cam: new THREE.Vector3(0, 3.25, -85), look: new THREE.Vector3(0, 2.8, -98) },
      { t: 0.92, cam: new THREE.Vector3(0, 3.85, -91.5), look: new THREE.Vector3(0, 2.8, -108) },
      { t: 1.00, cam: new THREE.Vector3(0, 3.65, -94.2), look: new THREE.Vector3(0, 2.8, -108) },
    ];

    const sampleKeyframes = (t, camOut, lookOut) => {
      const clamped = Math.min(Math.max(t, 0), 1);
      for (let i = 0; i < KEYFRAMES.length - 1; i++) {
        const a = KEYFRAMES[i];
        const b = KEYFRAMES[i + 1];
        if (clamped >= a.t && clamped <= b.t) {
          const span = Math.max(b.t - a.t, 0.0001);
          const u = (clamped - a.t) / span;
          const ease = u * u * (3 - 2 * u);
          camOut.lerpVectors(a.cam, b.cam, ease);
          lookOut.lerpVectors(a.look, b.look, ease);
          return;
        }
      }
      const last = KEYFRAMES[KEYFRAMES.length - 1];
      camOut.copy(last.cam);
      lookOut.copy(last.look);
    };

    let targetProgress = 0;
    let currentProgress = 0;
    let isInView = true;

    const trigger = ScrollTrigger.create({
      trigger: container,
      start: 'top 64px',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        targetProgress = self.progress;
        needsRenderRef.current = true;
        const shouldShowHero = self.progress < 0.06;
        setShowHeroOverlay((prev) => (prev === shouldShowHero ? prev : shouldShowHero));
        const nextIdx = TOUR_STOPS.findIndex(
          (s) => self.progress >= s.range[0] && self.progress < s.range[1]
        );
        if (nextIdx >= 0) {
          setActiveStopIndex((prev) => (prev === nextIdx ? prev : nextIdx));
        }
      },
    });

    let observer;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          isInView = entries[0]?.isIntersecting ?? true;
          if (isInView) needsRenderRef.current = true;
        },
        { threshold: 0.01 }
      );
      observer.observe(container);
    }

    const handleResize = () => {
      if (!host) return;
      const w = host.clientWidth;
      const h = Math.max(host.clientHeight, 1);
      setIsPortraitMobile(w < 768);
      camera.fov = getAdaptiveFov(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 768 ? 1.15 : 1.5));
      renderer.setSize(w, h);
      needsRenderRef.current = true;
      ScrollTrigger.refresh();
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    const camPos = new THREE.Vector3();
    const lookPos = new THREE.Vector3();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || !isInView) return;

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const diff = Math.abs(targetProgress - currentProgress);

      if (!needsRenderRef.current && diff < 0.00015 && currentProgress > 0.12) {
        return;
      }

      const damp = 1 - Math.exp(-14 * delta);
      currentProgress += (targetProgress - currentProgress) * damp;
      if (Math.abs(targetProgress - currentProgress) < 0.0001) {
        currentProgress = targetProgress;
        needsRenderRef.current = false;
      } else {
        needsRenderRef.current = true;
      }

      const t = Math.min(Math.max(currentProgress, 0), 1);

      sampleKeyframes(t, camPos, lookPos);

      const idleWeight = Math.max(0, 1 - t * 9);
      camPos.x += Math.sin(elapsed * 0.65) * 0.55 * idleWeight;
      camPos.y += Math.cos(elapsed * 0.5) * 0.16 * idleWeight;

      camera.position.copy(camPos);
      camera.lookAt(lookPos);

      const doorOpen = THREE.MathUtils.clamp((t - 0.10) / 0.11, 0, 1);
      leftDoorPivot.rotation.y = -doorOpen * (Math.PI * 0.48);
      rightDoorPivot.rotation.y = doorOpen * (Math.PI * 0.48);

      for (let i = 0; i < roomDoorAnimators.length; i++) {
        const d = roomDoorAnimators[i];
        const roomOpen = THREE.MathUtils.clamp((0.095 - Math.abs(t - d.openAtT)) / 0.045, 0, 1);
        d.leftSwing.rotation.y = roomOpen * (Math.PI * 0.52) * d.xSign;
        d.rightSwing.rotation.y = -roomOpen * (Math.PI * 0.52) * d.xSign;
      }

      particles.rotation.y = elapsed * 0.015;
      renderer.render(scene, camera);
    };
    animate();

    const refreshRaf = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(refreshRaf);
      cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      trigger.kill();
      disposables.forEach((d) => {
        if (d.map) d.map.dispose();
        if (d.dispose) d.dispose();
      });
      renderer.dispose();
    };
  }, [webglReady, schoolName]);

  return (
    <section
      ref={containerRef}
      className="position-relative"
      style={{
        height: webglReady ? (isPortraitMobile ? '280vh' : '320vh') : 'auto',
        backgroundColor: '#0b1c33',
      }}
    >
      <div
        ref={stageRef}
        className={`w-100 overflow-hidden ${webglReady ? 'tour-sticky-stage' : ''}`}
        style={
          webglReady
            ? { backgroundColor: '#0b1c33' }
            : { position: 'relative', minHeight: '90vh' }
        }
      >
        {webglReady ? (
          <div ref={canvasHostRef} className="w-100 h-100" style={{ touchAction: 'pan-y' }} aria-label="Interactive 3D Virtual School Tour" />
        ) : (
          <div className="hero-academy py-5">
            <div className="container py-4">
              <div className="text-center mb-5">
                <span className="badge bg-gold-soft text-gold px-3 py-2 mb-3">{schoolName}</span>
                <h1 className="cinematic-title mb-2">WELCOME TO OUR SCHOOL</h1>
                <p className="cinematic-subtitle mb-4">Where Learning Meets Excellence</p>
                <button type="button" className="btn btn-gold rounded-pill px-4" onClick={onSkipToSections}>
                  Start Exploring
                </button>
              </div>
              <div className="row g-4">
                {TOUR_STOPS.map((stop) => (
                  <div className="col-md-6 col-lg-4" key={stop.id}>
                    <div className="card-enterprise overflow-hidden h-100">
                      <div className="p-3">
                        <span className="badge bg-gold-soft text-navy mb-1">{stop.badge}</span>
                        <h2 className="h6 fw-bold mb-1">{stop.title}</h2>
                        <p className="small text-secondary mb-0">{stop.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Pure Opening Hero — disappears completely as soon as parent scrolls; crisp readability contrast */}
        {webglReady && showHeroOverlay && (
          <div
            className="position-absolute top-0 start-0 w-100 h-100 d-flex flex-column justify-content-between p-3 p-md-5"
            style={{
              zIndex: 12,
              background: 'linear-gradient(to bottom, rgba(9,19,38,0.68) 0%, rgba(9,19,38,0.08) 42%, rgba(9,19,38,0.12) 68%, rgba(9,19,38,0.78) 100%)',
              pointerEvents: 'none',
            }}
          >
            <div className="text-center text-white mt-2 pt-1" style={{ pointerEvents: 'auto' }}>
              <div className="d-inline-flex align-items-center gap-2 tour-glass-pill px-4 py-1 mb-2">
                <span className="status-dot" />
                <span className="text-gold small fw-bold text-uppercase" style={{ letterSpacing: '0.14em' }}>
                  {schoolName}
                </span>
              </div>
              <h1 className="cinematic-title text-white mb-2">
                WELCOME TO OUR SCHOOL
              </h1>
              <p className="cinematic-subtitle mb-0">
                Where Learning Meets Excellence
              </p>
            </div>

            <div className="text-center text-white tour-hero-cta mb-2 pb-1" style={{ pointerEvents: 'auto' }}>
              <button
                type="button"
                className="btn btn-gold btn-lg rounded-pill px-5 shadow mb-2"
                onClick={scrollToStartExploring}
              >
                <i className="bi bi-compass me-2" />Start Exploring
              </button>
              <div>
                <span className="d-inline-block small text-white fw-medium px-3 py-1 rounded-pill" style={{ background: 'rgba(9, 19, 38, 0.56)', backdropFilter: 'blur(8px)' }}>
                  Scroll down to walk inside the school
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Room-Side Label — renders at the opened room's side (left/right) with crisp readable typography */}
        {webglReady && !showHeroOverlay && (() => {
          const currentStop = TOUR_STOPS[activeStopIndex] || TOUR_STOPS[0];
          const side = currentStop.side || 'bottom';
          const positionStyle =
            side === 'left'
              ? { bottom: 'clamp(76px, 11vh, 96px)', left: 'clamp(14px, 3vw, 42px)' }
              : side === 'right'
                ? { bottom: 'clamp(76px, 11vh, 96px)', right: 'clamp(14px, 3vw, 42px)' }
                : { bottom: 'clamp(76px, 11vh, 96px)', left: '50%', transform: 'translateX(-50%)' };

          return (
            <div
              key={currentStop.id}
              className={`position-absolute tour-side-callout tour-side-callout--${side} px-3 px-md-4 py-2 py-md-3`}
              style={{ zIndex: 13, pointerEvents: 'none', ...positionStyle }}
            >
              <div className="tour-side-badge mb-1">{currentStop.badge}</div>
              <div className="tour-side-title mb-1">{currentStop.title}</div>
              <div className="tour-side-desc d-none d-sm-block">{currentStop.description}</div>
            </div>
          );
        })()}

        {/* Easy-to-Handle Compact Room Navigator (Prev / 01..08 Quick-Jump / Next / Skip) */}
        {webglReady && !showHeroOverlay && (
          <div
            className="position-absolute start-0 w-100 d-flex justify-content-center px-2 tour-easy-bar-wrap"
            style={{ bottom: '16px', zIndex: 14, pointerEvents: 'none' }}
          >
            <div className="tour-easy-bar d-inline-flex align-items-center gap-1 gap-md-2 px-2 py-1" style={{ pointerEvents: 'auto' }}>
              <button
                type="button"
                className="btn btn-sm btn-link text-white text-decoration-none px-2 py-1"
                disabled={activeStopIndex <= 0}
                onClick={() => scrollToStop(activeStopIndex - 1)}
                aria-label="Previous stop"
              >
                <i className="bi bi-chevron-left" />
              </button>

              <div className="d-none d-md-flex align-items-center gap-1">
                {TOUR_STOPS.slice(2).map((stop, idx) => {
                  const realIdx = idx + 2;
                  return (
                    <button
                      key={stop.id}
                      type="button"
                      className={`tour-easy-dot ${activeStopIndex === realIdx ? 'active' : ''}`}
                      onClick={() => scrollToStop(realIdx)}
                      title={stop.title}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>

              <span className="d-md-none text-gold small fw-bold px-2">
                {activeStopIndex + 1} / {TOUR_STOPS.length}
              </span>

              <button
                type="button"
                className="btn btn-sm btn-link text-white text-decoration-none px-2 py-1"
                disabled={activeStopIndex >= TOUR_STOPS.length - 1}
                onClick={() => scrollToStop(activeStopIndex + 1)}
                aria-label="Next stop"
              >
                <i className="bi bi-chevron-right" />
              </button>

              <button
                type="button"
                className="btn btn-gold btn-sm rounded-pill px-3 py-1 fw-semibold ms-1"
                onClick={onSkipToSections}
              >
                All Info <i className="bi bi-arrow-down-short" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
