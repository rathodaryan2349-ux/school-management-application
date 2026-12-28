import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as THREE from 'three';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

let cachedGrainCanvas = null;
function getGrainCanvas() {
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const g = document.createElement('canvas');
  g.width = 64;
  g.height = 64;
  const gctx = g.getContext('2d');
  for (let i = 0; i < 140; i++) {
    const a = (i % 5) * 0.015 + 0.02;
    gctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${a})` : `rgba(4,10,24,${a * 1.3})`;
    gctx.fillRect((i * 29) % 62, (i * 47) % 62, 2, 2);
  }
  cachedGrainCanvas = g;
  return g;
}

function createLeatherTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#173673';
  ctx.fillRect(0, 0, 128, 128);
  const pat = ctx.createPattern(getGrainCanvas(), 'repeat');
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createEndpaperTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 680;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 680);
  grad.addColorStop(0, '#16326b');
  grad.addColorStop(1, '#0d1f44');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 680);

  ctx.strokeStyle = 'rgba(229, 198, 126, 0.52)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, 472, 640);
  ctx.strokeStyle = 'rgba(229, 198, 126, 0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(30, 30, 452, 620);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  g.addColorStop(0, 'rgba(15, 29, 54, 0.25)');
  g.addColorStop(0.55, 'rgba(15, 29, 54, 0.11)');
  g.addColorStop(1, 'rgba(15, 29, 54, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, center = true, maxLines = 6) {
  const words = String(text || '').split(/\s+/);
  let line = '';
  let currY = y;
  let count = 0;
  ctx.textAlign = center ? 'center' : 'left';
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, currY);
      count++;
      if (count >= maxLines) return currY + lineHeight;
      line = words[n] + ' ';
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currY);
    currY += lineHeight;
  }
  return currY;
}

function drawCornerFlourish(ctx, x, y, sx, sy) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = '#f3d792';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.lineTo(0, 0);
  ctx.lineTo(44, 0);
  ctx.moveTo(10, 30);
  ctx.quadraticCurveTo(10, 10, 30, 10);
  ctx.stroke();
  ctx.fillStyle = '#fae7bc';
  ctx.beginPath();
  ctx.arc(10, 10, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function createCoverTexture(schoolName, bookTitle, bookSubtitle, coverImg = null, anisotropy = 4) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(1, 1024 / 1360);

  // Rich Imperial Midnight Sapphire Cover Base
  const grad = ctx.createLinearGradient(0, 0, 1024, 1360);
  grad.addColorStop(0, '#20458e');
  grad.addColorStop(0.45, '#153068');
  grad.addColorStop(1, '#0b1b3e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1360);

  // Subtle radial studio highlight across cover center
  const glow = ctx.createRadialGradient(512, 460, 40, 512, 540, 620);
  glow.addColorStop(0, 'rgba(92, 148, 255, 0.22)');
  glow.addColorStop(0.6, 'rgba(216, 185, 120, 0.08)');
  glow.addColorStop(1, 'rgba(6, 14, 34, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 1360);

  // Fast pattern-based bookcloth weave texture (0.1ms vs 6000 fillRects)
  const pat = ctx.createPattern(getGrainCanvas(), 'repeat');
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, 1024, 1360);
  }

  // Spine crease shading + gold spine fillet
  const spineGrad = ctx.createLinearGradient(0, 0, 82, 0);
  spineGrad.addColorStop(0, 'rgba(4, 9, 22, 0.72)');
  spineGrad.addColorStop(0.45, 'rgba(255, 255, 255, 0.06)');
  spineGrad.addColorStop(1, 'rgba(4, 9, 22, 0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(0, 0, 82, 1360);

  // Burnished Metallic Gold Foil Outer & Inner Frames
  const foilGrad = ctx.createLinearGradient(50, 50, 974, 1310);
  foilGrad.addColorStop(0, '#fae8b6');
  foilGrad.addColorStop(0.35, '#dfc073');
  foilGrad.addColorStop(0.65, '#f6dfa4');
  foilGrad.addColorStop(1, '#c99f47');

  ctx.strokeStyle = foilGrad;
  ctx.lineWidth = 7;
  ctx.strokeRect(52, 52, 920, 1256);
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 72, 880, 1216);

  // Corner Filigrees
  drawCornerFlourish(ctx, 84, 84, 1, 1);
  drawCornerFlourish(ctx, 940, 84, -1, 1);
  drawCornerFlourish(ctx, 84, 1276, 1, -1);
  drawCornerFlourish(ctx, 940, 1276, -1, -1);

  // Royal Seal Crest
  ctx.strokeStyle = '#f5da97';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(512, 198, 60, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(245, 218, 151, 0.48)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(512, 198, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(229, 198, 126, 0.16)';
  ctx.fill();

  const initials = (schoolName || 'AIA')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((w) => w[0].toUpperCase())
    .join('') || 'AIA';

  ctx.fillStyle = '#fff0c4';
  ctx.font = '700 42px "Cinzel", "Playfair Display", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(initials, 512, 212);

  ctx.fillStyle = '#f5dea0';
  ctx.font = '700 29px "Cinzel", "Plus Jakarta Sans", serif';
  ctx.fillText((schoolName || 'AURELIA INTERNATIONAL ACADEMY').toUpperCase(), 512, 318);

  if (coverImg) {
    const px = 140;
    const py = 364;
    const pw = 744;
    const ph = 446;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#0e1d3c';
    ctx.fillRect(px - 8, py - 8, pw + 16, ph + 16);
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = foilGrad;
    ctx.lineWidth = 5;
    ctx.strokeRect(px - 5, py - 5, pw + 10, ph + 10);
    ctx.beginPath();
    ctx.rect(px, py, pw, ph);
    ctx.clip();
    const scale = Math.max(pw / coverImg.width, ph / coverImg.height);
    const dw = coverImg.width * scale;
    const dh = coverImg.height * scale;
    ctx.drawImage(coverImg, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
    ctx.restore();
  }

  const titleY = coverImg ? 920 : 620;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = foilGrad;
  ctx.font = '800 62px "Cinzel", "Playfair Display", Georgia, serif';
  const nextTitleY = wrapText(ctx, bookTitle || 'DISCOVER OUR SCHOOL', 512, titleY, 850, 74, true, 2);
  ctx.restore();

  ctx.fillStyle = foilGrad;
  ctx.fillRect(352, nextTitleY - 6, 320, 3);

  ctx.fillStyle = 'rgba(248, 250, 252, 0.96)';
  ctx.font = 'italic 600 34px "Playfair Display", Georgia, serif';
  wrapText(ctx, bookSubtitle || 'A Journey Through Learning, Innovation & Excellence', 512, nextTitleY + 50, 780, 46, true, 3);

  ctx.fillStyle = '#efd287';
  ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('COLLECTOR’S INTERACTIVE CAMPUS EDITION', 512, 1230);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createPaperEdgeTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ede3cf';
  ctx.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(182, 146, 76, 0.34)' : 'rgba(255, 252, 245, 0.55)';
    ctx.fillRect(0, y, 64, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function renderLeftStoryPage(pageData, pageNum, totalPages, schoolName, anisotropy = 4) {
  // Fast Power-of-Two 1024x1024 GPU texture (4MB = instant zero-lag upload, crisp large virtual typography)
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(1024 / 1530, 1024 / 2048);

  const grad = ctx.createLinearGradient(0, 0, 1530, 0);
  grad.addColorStop(0, '#f9f6ef');
  grad.addColorStop(0.93, '#ffffff');
  grad.addColorStop(1, '#e2d8c5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1530, 2048);

  ctx.strokeStyle = 'rgba(182, 148, 86, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(54, 54, 1422, 1940);

  ctx.fillStyle = '#b59042';
  ctx.fillRect(98, 108, 130, 7);
  ctx.fillStyle = '#6f521e';
  ctx.font = '800 36px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText((schoolName || 'AURELIA INTERNATIONAL ACADEMY').toUpperCase(), 98, 178);

  ctx.fillStyle = '#030816';
  ctx.font = '800 108px "Playfair Display", Georgia, serif';
  let nextY = wrapText(ctx, pageData.name || 'Campus Wing', 98, 316, 1334, 118, false, 2);

  if (pageData.subtitle) {
    ctx.fillStyle = '#1442bd';
    ctx.font = '700 54px "Plus Jakarta Sans", "Inter", sans-serif';
    nextY = wrapText(ctx, pageData.subtitle, 98, nextY + 18, 1334, 66, false, 2);
  }

  ctx.fillStyle = '#c89e46';
  ctx.fillRect(98, nextY + 14, 260, 7);

  ctx.fillStyle = '#050c1b';
  ctx.font = '600 62px "Plus Jakarta Sans", "Inter", sans-serif';
  nextY = wrapText(ctx, pageData.shortDescription || '', 98, nextY + 104, 1334, 84, false, 5);

  const facilities = pageData.facilities || [];
  if (facilities.length > 0) {
    let fy = Math.max(nextY + 46, 1130);
    ctx.fillStyle = '#5e4515';
    ctx.font = '800 36px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('KEY HIGHLIGHTS & FACILITIES', 98, fy);
    fy += 44;
    facilities.slice(0, 4).forEach((fac) => {
      if (fy > 1790) return;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#d0bfa0';
      ctx.lineWidth = 3;
      ctx.fillRect(98, fy, 1334, 108);
      ctx.strokeRect(98, fy, 1334, 108);
      ctx.fillStyle = '#d8b978';
      ctx.fillRect(98, fy, 14, 108);
      ctx.fillStyle = '#16a36a';
      ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('✓', 136, fy + 69);
      ctx.fillStyle = '#040a18';
      ctx.font = '700 48px "Plus Jakarta Sans", "Inter", sans-serif';
      ctx.fillText(fac, 200, fy + 69);
      fy += 128;
    });
  }

  ctx.fillStyle = '#5e4515';
  ctx.font = '800 42px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`PAGE ${String(pageNum).padStart(2, '0')} OF ${String(totalPages).padStart(2, '0')}`, 765, 1940);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function renderRightPhotoPage(pageData, pageNum, totalPages, loadedImg = null, anisotropy = 4) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(1024 / 1530, 1024 / 2048);

  const grad = ctx.createLinearGradient(0, 0, 1530, 0);
  grad.addColorStop(0, '#e2d8c5');
  grad.addColorStop(0.07, '#ffffff');
  grad.addColorStop(1, '#f9f6ef');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1530, 2048);

  ctx.strokeStyle = 'rgba(182, 148, 86, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(54, 54, 1422, 1940);

  ctx.fillStyle = '#6f521e';
  ctx.font = '800 36px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText((pageData.name || '').toUpperCase(), 1432, 138);

  const fx = 96;
  const fy = 182;
  const fw = 1338;
  const fh = 1480;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(fx - 14, fy - 14, fw + 28, fh + 28);
  ctx.strokeStyle = '#d8b978';
  ctx.lineWidth = 5;
  ctx.strokeRect(fx - 14, fy - 14, fw + 28, fh + 28);

  if (loadedImg) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, fy, fw, fh);
    ctx.clip();
    const scale = Math.max(fw / loadedImg.width, fh / loadedImg.height);
    const dw = loadedImg.width * scale;
    const dh = loadedImg.height * scale;
    ctx.drawImage(loadedImg, fx + (fw - dw) / 2, fy + (fh - dh) / 2, dw, dh);
    ctx.restore();
  } else {
    ctx.fillStyle = '#efeadd';
    ctx.fillRect(fx, fy, fw, fh);
    ctx.strokeStyle = '#cbbfa4';
    ctx.strokeRect(fx + 40, fy + 40, fw - 80, fh - 80);
    ctx.fillStyle = '#050d1e';
    ctx.textAlign = 'center';
    ctx.font = '800 64px "Playfair Display", Georgia, serif';
    ctx.fillText(pageData.name || 'Campus Wing', fx + fw / 2, fy + fh / 2 - 42);
    ctx.fillStyle = '#334155';
    ctx.font = '600 40px "Plus Jakarta Sans", sans-serif';
    wrapText(ctx, 'Campus Photography Showcase', fx + fw / 2, fy + fh / 2 + 40, 960, 56, true);
  }

  ctx.fillStyle = '#040a18';
  ctx.textAlign = 'center';
  ctx.font = '700 48px "Plus Jakarta Sans", "Inter", sans-serif';
  wrapText(ctx, pageData.subtitle || pageData.name || '', 765, 1764, 1300, 58, true, 2);

  ctx.fillStyle = '#5e4515';
  ctx.textAlign = 'center';
  ctx.font = '800 42px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${String(pageNum).padStart(2, '0')} / ${String(totalPages).padStart(2, '0')}`, 765, 1940);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

// Single-Page Mobile Combined PoT Texture (512 x 1024 -> 2MB, instant on any smartphone GPU)
function renderMobileSinglePage(pageData, pageNum, totalPages, loadedImg = null, anisotropy = 4) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(512 / 1080, 1024 / 1540);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 1080, 1540);

  ctx.strokeStyle = 'rgba(182, 148, 86, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, 1008, 1468);

  ctx.fillStyle = '#6f521e';
  ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`PAGE ${String(pageNum).padStart(2, '0')} OF ${String(totalPages).padStart(2, '0')}`, 68, 92);

  ctx.fillStyle = '#030816';
  ctx.font = '800 68px "Playfair Display", Georgia, serif';
  let y = wrapText(ctx, pageData.name || 'Campus Wing', 68, 168, 944, 76, false, 2);

  const fx = 68;
  const fy = Math.max(y + 14, 236);
  const fw = 944;
  const fh = 570;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(fx - 9, fy - 9, fw + 18, fh + 18);
  ctx.strokeStyle = '#d8b978';
  ctx.lineWidth = 4;
  ctx.strokeRect(fx - 9, fy - 9, fw + 18, fh + 18);

  if (loadedImg) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, fy, fw, fh);
    ctx.clip();
    const scale = Math.max(fw / loadedImg.width, fh / loadedImg.height);
    const dw = loadedImg.width * scale;
    const dh = loadedImg.height * scale;
    ctx.drawImage(loadedImg, fx + (fw - dw) / 2, fy + (fh - dh) / 2, dw, dh);
    ctx.restore();
  } else {
    ctx.fillStyle = '#efeadd';
    ctx.fillRect(fx, fy, fw, fh);
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'center';
    ctx.font = '700 34px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Campus Photography Showcase', fx + fw / 2, fy + fh / 2);
  }

  let ty = fy + fh + 66;
  if (pageData.subtitle) {
    ctx.fillStyle = '#1442bd';
    ctx.textAlign = 'left';
    ctx.font = '700 42px "Plus Jakarta Sans", sans-serif';
    ty = wrapText(ctx, pageData.subtitle, 68, ty, 944, 52, false, 2);
  }

  ctx.fillStyle = '#040a18';
  ctx.font = '600 44px "Plus Jakarta Sans", "Inter", sans-serif';
  ty = wrapText(ctx, pageData.shortDescription || '', 68, ty + 20, 944, 60, false, 4);

  const facilities = pageData.facilities || [];
  if (facilities.length > 0 && ty < 1290) {
    let fY = ty + 24;
    facilities.slice(0, 3).forEach((fac) => {
      if (fY > 1420) return;
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#d0bfa0';
      ctx.lineWidth = 3;
      ctx.fillRect(68, fY, 944, 66);
      ctx.strokeRect(68, fY, 944, 66);
      ctx.fillStyle = '#d8b978';
      ctx.fillRect(68, fY, 12, 66);
      ctx.fillStyle = '#040a18';
      ctx.font = '700 36px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('✓  ' + fac, 96, fY + 45);
      fY += 80;
    });
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export default function BookTour3D({ schoolName, bookConfig, pages = [] }) {
  const scrollTrackRef = useRef(null);
  const stageRef = useRef(null);
  const canvasHostRef = useRef(null);

  const [webglSupported, setWebglSupported] = useState(() => hasWebGL());
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [contentsOpen, setContentsOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  // Welcome motion graphic lifecycle: 'visible' -> 'cutting' -> 'cut'
  const [welcomePhase, setWelcomePhase] = useState('visible');
  const welcomeDismissedRef = useRef(false);

  const totalBookPages = 1 + pages.length;
  const endStep = totalBookPages; // Step after last page closes book back shut!
  const isEndClosed = currentPageIndex >= endStep;
  const isOpen = currentPageIndex > 0 && !isEndClosed;
  const activeLocation = isOpen ? pages[currentPageIndex - 1] : null;

  const animStateRef = useRef({
    entryTarget: 0,
    entryCurr: 0,
    coverTarget: 0,
    coverLinear: 0,
    coverCurr: 0,
    turning: false,
    turnDir: 1,
    turnProgress: 0,
    pendingTargetIdx: null,
    desiredIdx: 0,
    allowMultiJump: false,
    programmaticScrollUntil: 0,
    needsRender: true,
    camSettled: false,
  });

  const threeHandlesRef = useRef(null);
  const loadedImagesRef = useRef({});
  const textureCacheRef = useRef({});
  const maxAnisotropyRef = useRef(8);
  const wheelGestureRef = useRef({
    lockedDir: 0,
    lastEventTs: 0,
    lockUntil: 0,
    accumDelta: 0,
  });
  const currentIdxRef = useRef(0);
  currentIdxRef.current = currentPageIndex;
  const isMobileRef = useRef(isMobile);
  isMobileRef.current = isMobile;

  const reducedMotion = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Hide browser vertical scrollbar while the 3D book tour is mounted
  useEffect(() => {
    document.documentElement.classList.add('tour-hide-scrollbar');
    return () => {
      document.documentElement.classList.remove('tour-hide-scrollbar');
    };
  }, []);

  const markDirty = useCallback(() => {
    animStateRef.current.needsRender = true;
    animStateRef.current.camSettled = false;
  }, []);

  const dismissWelcome = useCallback((alsoOpenBook = false) => {
    if (!welcomeDismissedRef.current) {
      welcomeDismissedRef.current = true;
      setWelcomePhase('cutting');
      animStateRef.current.entryTarget = 1;
      if (reducedMotion) {
        animStateRef.current.entryCurr = 1;
        setWelcomePhase('cut');
      } else {
        setTimeout(() => setWelcomePhase('cut'), 620);
      }
      markDirty();
    }
    if (alsoOpenBook && totalBookPages > 1) {
      currentIdxRef.current = 1;
      animStateRef.current.desiredIdx = 1;
      animStateRef.current.coverTarget = 1;
      setCurrentPageIndex(1);
      if (scrollTrackRef.current) {
        const el = scrollTrackRef.current;
        const top = el.getBoundingClientRect().top + window.scrollY;
        const scrollable = Math.max(el.offsetHeight - window.innerHeight, 1);
        const ratio = 0.08 + (1 / (totalBookPages - 1)) * 0.92;
        animStateRef.current.programmaticScrollUntil = Date.now() + 200;
        window.scrollTo({ top: Math.max(0, top - 64 + scrollable * ratio), behavior: 'auto' });
      }
      markDirty();
    }
  }, [reducedMotion, totalBookPages, markDirty]);

  const ensurePageImage = useCallback((url, onReady) => {
    if (!url) {
      onReady(null);
      return;
    }
    if (loadedImagesRef.current[url]) {
      onReady(loadedImagesRef.current[url]);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      const done = () => {
        loadedImagesRef.current[url] = img;
        onReady(img);
      };
      if (typeof img.decode === 'function') {
        img.decode().then(done).catch(done);
      } else {
        done();
      }
    };
    img.onerror = () => onReady(null);
    img.src = url;
  }, []);

  const getSpreadTextures = useCallback((idx, mobileMode) => {
    if (idx <= 0 || idx >= totalBookPages || !pages[idx - 1]) return null;
    const pageData = pages[idx - 1];
    const pageNum = idx + 1;
    const cacheKey = `${pageData.id}:${mobileMode ? 'm' : 'd'}`;
    const cached = textureCacheRef.current[cacheKey];
    if (cached && cached.url === pageData.primaryImageUrl && cached.name === pageData.name) {
      return cached;
    }

    // Keep up to 10 cached spreads before evicting oldest (avoids re-paint lag when flipping backward)
    const keys = Object.keys(textureCacheRef.current);
    if (keys.length >= 10) {
      let farKey = keys[0];
      let farDist = -1;
      keys.forEach((k) => {
        const d = Math.abs((textureCacheRef.current[k]?.idx ?? idx) - idx);
        if (d > farDist) {
          farDist = d;
          farKey = k;
        }
      });
      textureCacheRef.current[farKey]?.leftTex?.dispose();
      textureCacheRef.current[farKey]?.rightTex?.dispose();
      delete textureCacheRef.current[farKey];
    }

    const aniso = maxAnisotropyRef.current;
    const loadedImg = pageData.primaryImageUrl ? loadedImagesRef.current[pageData.primaryImageUrl] : null;
    const leftTex = mobileMode
      ? null
      : renderLeftStoryPage(pageData, pageNum, totalBookPages, schoolName, aniso);
    const rightTex = mobileMode
      ? renderMobileSinglePage(pageData, pageNum, totalBookPages, loadedImg, aniso)
      : renderRightPhotoPage(pageData, pageNum, totalBookPages, loadedImg, aniso);

    const bundle = { idx, leftTex, rightTex, url: pageData.primaryImageUrl, name: pageData.name };
    textureCacheRef.current[cacheKey] = bundle;

    const renderer = threeHandlesRef.current?.renderer;
    if (renderer && typeof renderer.initTexture === 'function') {
      if (leftTex) renderer.initTexture(leftTex);
      if (rightTex) renderer.initTexture(rightTex);
    }

    if (pageData.primaryImageUrl && !loadedImg) {
      ensurePageImage(pageData.primaryImageUrl, (img) => {
        if (!img) return;
        const freshRight = mobileMode
          ? renderMobileSinglePage(pageData, pageNum, totalBookPages, img, aniso)
          : renderRightPhotoPage(pageData, pageNum, totalBookPages, img, aniso);
        bundle.rightTex.dispose();
        bundle.rightTex = freshRight;
        const activeRenderer = threeHandlesRef.current?.renderer;
        if (activeRenderer && typeof activeRenderer.initTexture === 'function') {
          activeRenderer.initTexture(freshRight);
        }
        if (threeHandlesRef.current) {
          threeHandlesRef.current.applyCurrentTextures();
        }
      });
    }
    return bundle;
  }, [pages, schoolName, totalBookPages, ensurePageImage]);

  const applyTexturesRef = useRef(() => {});
  const getSpreadTexturesRef = useRef(getSpreadTextures);
  getSpreadTexturesRef.current = getSpreadTextures;
  applyTexturesRef.current = () => {
    const h = threeHandlesRef.current;
    if (!h) return;
    const activeIdx = currentIdxRef.current;
    const mobileMode = isMobileRef.current;

    if (activeIdx === 0 || activeIdx >= totalBookPages) {
      // Closed cover (start or end): avoid heavy blocking 4K inner page paint; warm Page 02 in idle time!
      const warmFirst = () => {
        if (pages[0]?.primaryImageUrl) ensurePageImage(pages[0].primaryImageUrl, () => {});
        if (pages.length > 0 && threeHandlesRef.current) {
          const b1 = getSpreadTextures(1, mobileMode);
          if (b1) {
            if (b1.leftTex) {
              h.leftBaseMat.map = b1.leftTex;
              h.leftBaseMat.needsUpdate = true;
            }
            h.rightBaseMat.map = b1.rightTex;
            h.rightBaseMat.needsUpdate = true;
          }
        }
      };
      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        window.requestIdleCallback(warmFirst, { timeout: 450 });
      } else {
        setTimeout(warmFirst, 120);
      }
      return;
    }

    const bundle = getSpreadTextures(activeIdx, mobileMode);
    if (bundle) {
      if (bundle.leftTex) {
        h.leftBaseMat.map = bundle.leftTex;
        h.leftBaseMat.needsUpdate = true;
      }
      h.rightBaseMat.map = bundle.rightTex;
      h.rightBaseMat.needsUpdate = true;
      markDirty();
    }

    // Idle preload next 2 spreads and previous spread so scroll flip hits pre-uploaded GPU textures with 0 lag
    const preload = () => {
      if (activeIdx + 1 < totalBookPages) getSpreadTextures(activeIdx + 1, mobileMode);
      if (activeIdx + 2 < totalBookPages) getSpreadTextures(activeIdx + 2, mobileMode);
      if (activeIdx - 1 >= 1) getSpreadTextures(activeIdx - 1, mobileMode);
    };
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      window.requestIdleCallback(preload, { timeout: 350 });
    } else {
      setTimeout(preload, 140);
    }
  };

  useEffect(() => {
    applyTexturesRef.current();
  }, [currentPageIndex, pages, isMobile]);

  const startPhysicalTurn = useCallback((fromIdx, toIdx) => {
    const anim = animStateRef.current;
    const h = threeHandlesRef.current;
    const mobileMode = isMobileRef.current;
    const fromClosed = fromIdx <= 0 || fromIdx >= totalBookPages;
    const toClosed = toIdx <= 0 || toIdx >= totalBookPages;

    if (reducedMotion || !h) {
      currentIdxRef.current = toIdx;
      setCurrentPageIndex(toIdx);
      anim.coverTarget = toClosed ? 0 : 1;
      anim.coverLinear = anim.coverTarget;
      anim.coverCurr = anim.coverTarget;
      markDirty();
      return;
    }

    if (fromClosed && !toClosed) {
      const targetSpread = getSpreadTextures(toIdx, mobileMode);
      if (targetSpread) {
        if (targetSpread.leftTex) {
          h.leftBaseMat.map = targetSpread.leftTex;
          h.leftBaseMat.needsUpdate = true;
        }
        h.rightBaseMat.map = targetSpread.rightTex;
        h.rightBaseMat.needsUpdate = true;
      }
      currentIdxRef.current = toIdx;
      setCurrentPageIndex(toIdx);
      anim.coverTarget = 1;
      anim.turning = false;
      h.flipMesh.visible = false;
      markDirty();
      return;
    }

    if (toClosed) {
      currentIdxRef.current = toIdx;
      anim.turning = false;
      h.flipMesh.visible = false;
      anim.coverTarget = 0;
      setCurrentPageIndex(toIdx);
      markDirty();
      return;
    }

    const dir = toIdx > fromIdx ? 1 : -1;
    const fromBundle = getSpreadTextures(fromIdx, mobileMode);
    const toBundle = getSpreadTextures(toIdx, mobileMode);

    if (fromBundle && toBundle) {
      if (dir > 0) {
        h.flipFrontMat.map = fromBundle.rightTex;
        h.flipBackMat.map = mobileMode ? toBundle.rightTex : toBundle.leftTex;
        h.rightBaseMat.map = toBundle.rightTex;
        if (!mobileMode && fromBundle.leftTex) h.leftBaseMat.map = fromBundle.leftTex;
      } else {
        h.flipFrontMat.map = toBundle.rightTex;
        h.flipBackMat.map = mobileMode ? fromBundle.rightTex : fromBundle.leftTex;
        if (!mobileMode && toBundle.leftTex) h.leftBaseMat.map = toBundle.leftTex;
        h.rightBaseMat.map = fromBundle.rightTex;
      }
      h.flipFrontMat.needsUpdate = true;
      h.flipBackMat.needsUpdate = true;
      h.leftBaseMat.needsUpdate = true;
      h.rightBaseMat.needsUpdate = true;
    }

    anim.coverTarget = 1;
    anim.turning = true;
    anim.turnDir = dir;
    anim.turnProgress = dir > 0 ? 0 : 1;
    anim.pendingTargetIdx = toIdx;
    h.flipMesh.visible = anim.coverCurr > 0.72;
    markDirty();
  }, [reducedMotion, totalBookPages, getSpreadTextures, markDirty]);

  const navigateToIndex = useCallback((nextIdx, syncWindowScroll = true, allowMultiJump = false) => {
    if (!welcomeDismissedRef.current) {
      dismissWelcome(false);
    }
    const clamped = Math.max(0, Math.min(endStep, nextIdx));
    animStateRef.current.allowMultiJump = Boolean(allowMultiJump);
    animStateRef.current.desiredIdx = clamped;

    if (syncWindowScroll && scrollTrackRef.current && endStep > 0) {
      const el = scrollTrackRef.current;
      const startY = el.getBoundingClientRect().top + window.scrollY;
      const totalTravel = Math.max(startY + el.offsetHeight - window.innerHeight, 1);
      const ratio = 0.025 + (clamped / endStep) * 0.975;
      animStateRef.current.programmaticScrollUntil = Date.now() + 520;
      window.scrollTo({ top: Math.max(0, totalTravel * ratio), behavior: 'auto' });
    }

    if (!animStateRef.current.turning && clamped !== currentIdxRef.current) {
      const isCurrentlyClosed = currentIdxRef.current <= 0 || currentIdxRef.current >= totalBookPages;
      const step = isCurrentlyClosed
        ? clamped
        : (clamped > currentIdxRef.current ? currentIdxRef.current + 1 : currentIdxRef.current - 1);
      if (!allowMultiJump) {
        animStateRef.current.desiredIdx = step;
      }
      startPhysicalTurn(currentIdxRef.current, step);
    }
  }, [endStep, totalBookPages, startPhysicalTurn, dismissWelcome]);

  const stepOnePage = useCallback((dir, syncWindowScroll = true) => {
    if (!dir) return;
    if (!welcomeDismissedRef.current) {
      if (dir > 0) dismissWelcome(false);
      return;
    }
    const target = Math.max(0, Math.min(endStep, currentIdxRef.current + dir));
    if (target === currentIdxRef.current) return;
    navigateToIndex(target, syncWindowScroll, false);
  }, [endStep, dismissWelcome, navigateToIndex]);

  // Fallback Scrollbar Sync: clamps any scroll impulse strictly to +/-1 page per pause
  useEffect(() => {
    let scrollRaf = 0;
    const processScroll = () => {
      scrollRaf = 0;
      const now = Date.now();
      const g = wheelGestureRef.current;
      if (now < animStateRef.current.programmaticScrollUntil || now < g.lockUntil || g.lockedDir !== 0) return;
      const el = scrollTrackRef.current;
      if (!el || endStep <= 0) return;

      const startY = el.getBoundingClientRect().top + window.scrollY;
      const totalTravel = Math.max(startY + el.offsetHeight - window.innerHeight, 1);
      const p = Math.max(0, Math.min(1, window.scrollY / totalTravel));

      if (p > 0.015 && !welcomeDismissedRef.current) {
        g.lockUntil = now + 540;
        dismissWelcome(false);
        return;
      }

      const bookProgress = Math.max(0, Math.min(1, (p - 0.03) / 0.97));
      const targetIdx = Math.round(bookProgress * endStep);
      if (!animStateRef.current.turning && targetIdx !== currentIdxRef.current) {
        const dir = targetIdx > currentIdxRef.current ? 1 : -1;
        const step = currentIdxRef.current + dir;
        animStateRef.current.allowMultiJump = false;
        animStateRef.current.desiredIdx = step;
        g.lockUntil = now + 460;
        startPhysicalTurn(currentIdxRef.current, step);
      }
    };

    const onScroll = () => {
      if (!scrollRaf) {
        scrollRaf = requestAnimationFrame(processScroll);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      window.removeEventListener('scroll', onScroll);
    };
  }, [endStep, startPhysicalTurn, dismissWelcome]);

  // Strict 1-Page-Per-Scroll-Gesture Engine (Mouse Wheel + Precision Trackpad Inertia Guard + Mobile Touch)
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return undefined;

    const getInBookBand = () => {
      const trackEl = scrollTrackRef.current;
      if (!trackEl) return false;
      const rect = trackEl.getBoundingClientRect();
      return Boolean(document.fullscreenElement) || (rect.top <= 160 && rect.bottom >= window.innerHeight - 24);
    };

    const onWheel = (e) => {
      if (contentsOpen || galleryOpen) return;
      if (!getInBookBand()) return;

      const dir = e.deltaY > 0 ? 1 : e.deltaY < 0 ? -1 : 0;
      if (!dir) return;

      const now = Date.now();
      const g = wheelGestureRef.current;
      const gap = now - g.lastEventTs;
      g.lastEventTs = now;

      // Unlock only once scroll stream pauses (>150ms) and turn cooldown finishes
      if (g.lockedDir !== 0 && !animStateRef.current.turning && now >= g.lockUntil) {
        if (gap > 150 || (dir !== g.lockedDir && Math.abs(e.deltaY) >= 12)) {
          g.lockedDir = 0;
          g.accumDelta = 0;
        }
      }

      const canStepForward = !welcomeDismissedRef.current || currentIdxRef.current < endStep;
      const canStepBack = currentIdxRef.current > 0;
      const shouldConsume = (dir > 0 && canStepForward) || (dir < 0 && canStepBack);

      // Swallow inertial tail events while gesture is already consumed or flip is active
      if (g.lockedDir !== 0 || animStateRef.current.turning || now < g.lockUntil) {
        if (shouldConsume || g.lockedDir !== 0) {
          e.preventDefault();
        }
        g.accumDelta = 0;
        return;
      }

      if (!shouldConsume) return;
      e.preventDefault();

      if (Math.sign(e.deltaY) !== Math.sign(g.accumDelta)) {
        g.accumDelta = 0;
      }
      g.accumDelta += e.deltaY;

      if (Math.abs(g.accumDelta) >= 16) {
        g.lockedDir = dir;
        g.accumDelta = 0;
        if (!welcomeDismissedRef.current) {
          g.lockUntil = now + 560;
          dismissWelcome(false);
        } else {
          g.lockUntil = now + 460;
          stepOnePage(dir, !document.fullscreenElement);
        }
      }
    };

    const onTouchStart = (e) => {
      if (contentsOpen || galleryOpen || e.touches.length !== 1) {
        touchStartRef.current = null;
        return;
      }
      const target = e.target;
      if (target && typeof target.closest === 'function' && target.closest('.book-contents-drawer, button, a')) {
        touchStartRef.current = null;
        return;
      }
      touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, consumed: false };
    };

    const onTouchMove = (e) => {
      if (!touchStartRef.current || contentsOpen || galleryOpen || e.touches.length !== 1) return;
      if (!getInBookBand()) return;

      const t0 = e.touches[0];
      const dx = t0.clientX - touchStartRef.current.x;
      const dy = t0.clientY - touchStartRef.current.y;
      const horiz = Math.abs(dx) >= Math.abs(dy);
      const dir = horiz ? (dx < 0 ? 1 : -1) : (dy < 0 ? 1 : -1);
      const dist = Math.max(Math.abs(dx), Math.abs(dy));

      const canStepForward = !welcomeDismissedRef.current || currentIdxRef.current < endStep;
      const canStepBack = currentIdxRef.current > 0;
      const shouldConsume = (dir > 0 && canStepForward) || (dir < 0 && canStepBack);

      if (shouldConsume && dist > 8) {
        e.preventDefault();
      }

      if (shouldConsume && dist >= 28 && !touchStartRef.current.consumed) {
        touchStartRef.current.consumed = true;
        const now = Date.now();
        if (!animStateRef.current.turning && now >= wheelGestureRef.current.lockUntil) {
          wheelGestureRef.current.lockUntil = now + (welcomeDismissedRef.current ? 460 : 560);
          stepOnePage(dir, !document.fullscreenElement);
        }
      }
    };

    const onTouchEnd = () => {
      touchStartRef.current = null;
    };

    stageEl.addEventListener('wheel', onWheel, { passive: false });
    stageEl.addEventListener('touchstart', onTouchStart, { passive: true });
    stageEl.addEventListener('touchmove', onTouchMove, { passive: false });
    stageEl.addEventListener('touchend', onTouchEnd, { passive: true });
    stageEl.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      stageEl.removeEventListener('wheel', onWheel);
      stageEl.removeEventListener('touchstart', onTouchStart);
      stageEl.removeEventListener('touchmove', onTouchMove);
      stageEl.removeEventListener('touchend', onTouchEnd);
      stageEl.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [contentsOpen, galleryOpen, endStep, stepOnePage, dismissWelcome]);

  const touchStartRef = useRef(null);
  const pointerParallaxRef = useRef({ x: 0, y: 0 });
  const stageInViewRef = useRef(true);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver(
      (entries) => {
        stageInViewRef.current = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.05 }
    );
    obs.observe(stageEl);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        stepOnePage(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        stepOnePage(-1);
      } else if (e.key === 'Escape') {
        setContentsOpen(false);
        setGalleryOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stepOnePage]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = async () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (el.requestFullscreen) await el.requestFullscreen();
    } catch {
      // Optional fullscreen
    }
  };

  // Three.js Zero-Lag Adaptive 3D Hardcover Book Engine
  useEffect(() => {
    if (!webglSupported) return undefined;
    const host = canvasHostRef.current;
    if (!host) return undefined;

    let renderer;
    try {
      const wInit = host.clientWidth;
      renderer = new THREE.WebGLRenderer({
        antialias: wInit >= 768,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglSupported(false);
      return undefined;
    }

    const w0 = host.clientWidth;
    const h0 = Math.max(host.clientHeight, 360);
    const getDpr = (width) => (width < 768 ? 1.25 : 1.5);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getDpr(w0)));
    renderer.setSize(w0, h0);
    maxAnisotropyRef.current = Math.min(renderer.capabilities?.getMaxAnisotropy?.() || 4, 4);
    renderer.shadowMap.enabled = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f5fc);
    const camera = new THREE.PerspectiveCamera(34, w0 / h0, 0.1, 80);

    const ambient = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.85);
    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.55);
    keyLight.position.set(3.5, 8.0, 9.5);
    const rimLight = new THREE.PointLight(0xd8b978, 0.95, 26);
    rimLight.position.set(-5.5, 4.2, 3.0);
    const fillLight = new THREE.PointLight(0x2255db, 0.55, 24);
    fillLight.position.set(5.0, -1.5, 5.0);
    scene.add(ambient, keyLight, rimLight, fillLight);

    // 3D Daylight Architectural Hero Props (Pedestal Dais + Orbital Gold Astrolabe + Floating Prisms)
    const daisGeo = new THREE.CylinderGeometry(4.25, 4.45, 0.08, 48);
    const daisMat = new THREE.MeshStandardMaterial({ color: 0xf7f9fc, roughness: 0.42, metalness: 0.06 });
    const daisDisc = new THREE.Mesh(daisGeo, daisMat);
    daisDisc.position.set(0, -2.42, -0.35);

    const daisRimGeo = new THREE.TorusGeometry(4.28, 0.022, 8, 64);
    const daisRimMat = new THREE.MeshStandardMaterial({ color: 0xd8b978, roughness: 0.25, metalness: 0.85 });
    const daisRim = new THREE.Mesh(daisRimGeo, daisRimMat);
    daisRim.rotation.x = Math.PI / 2;
    daisRim.position.set(0, -2.375, -0.35);

    const heroOrbitGroup = new THREE.Group();
    heroOrbitGroup.position.set(0, 0.12, -1.9);

    const outerRingGeo = new THREE.TorusGeometry(4.85, 0.022, 10, 64);
    const innerRingGeo = new THREE.TorusGeometry(4.2, 0.015, 8, 56);
    const outerRing = new THREE.Mesh(outerRingGeo, daisRimMat);
    outerRing.rotation.set(0.38, -0.25, 0.12);

    const innerRing = new THREE.Mesh(innerRingGeo, daisRimMat);
    innerRing.rotation.set(-0.48, 0.3, -0.22);

    const crystalGeo = new THREE.OctahedronGeometry(0.16, 0);
    const crystalRoyalMat = new THREE.MeshStandardMaterial({ color: 0x2255db, roughness: 0.22, metalness: 0.65 });
    const crystalSpec = [
      { x: -5.1, y: 1.55, z: -0.4, mat: daisRimMat, phase: 0.0 },
      { x: 5.2, y: 1.4, z: -0.6, mat: crystalRoyalMat, phase: 1.7 },
      { x: -4.8, y: -1.25, z: 0.2, mat: crystalRoyalMat, phase: 3.1 },
      { x: 5.0, y: -1.15, z: 0.1, mat: daisRimMat, phase: 4.5 },
    ];
    const crystalMeshes = crystalSpec.map((spec) => {
      const m = new THREE.Mesh(crystalGeo, spec.mat);
      m.position.set(spec.x, spec.y, spec.z);
      heroOrbitGroup.add(m);
      return { mesh: m, baseY: spec.y, phase: spec.phase };
    });

    heroOrbitGroup.add(outerRing, innerRing);
    scene.add(daisDisc, daisRim, heroOrbitGroup);

    // Baked Contact Shadow (zero GPU shadow-map lag)
    const contactShadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(11.2, 7.2),
      new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -2.36, -0.35);
    scene.add(shadowPlane);

    const bookGroup = new THREE.Group();
    bookGroup.rotation.x = -0.2;
    scene.add(bookGroup);

    const pageW = 3.4;
    const pageH = 4.55;
    const coverPad = 0.2;
    const leatherTex = createLeatherTexture();
    const paperEdgeTex = createPaperEdgeTexture();
    const endpaperTex = createEndpaperTexture();

    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x1b3c7d,
      map: leatherTex,
      bumpMap: leatherTex,
      bumpScale: 0.014,
      roughness: 0.48,
      metalness: 0.22,
    });
    const endpaperMat = new THREE.MeshStandardMaterial({ map: endpaperTex, roughness: 0.65, metalness: 0.08 });
    const goldBorderMat = new THREE.MeshStandardMaterial({ color: 0xe6c473, roughness: 0.24, metalness: 0.84 });
    const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xb8903e, roughness: 0.42, metalness: 0.3 });
    const paperSideMat = new THREE.MeshStandardMaterial({ map: paperEdgeTex, roughness: 0.82 });

    let coverTex = createCoverTexture(schoolName, bookConfig?.bookTitle, bookConfig?.bookSubtitle, null, maxAnisotropyRef.current);
    const coverFrontMat = new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.42, metalness: 0.12, toneMapped: false });

    let disposed = false;
    const refreshCoverTexture = (img) => {
      if (disposed) return;
      const upgraded = createCoverTexture(schoolName, bookConfig?.bookTitle, bookConfig?.bookSubtitle, img || null, maxAnisotropyRef.current);
      coverFrontMat.map = upgraded;
      coverFrontMat.needsUpdate = true;
      coverTex.dispose();
      coverTex = upgraded;
      markDirty();
    };

    if (bookConfig?.coverImageUrl) {
      ensurePageImage(bookConfig.coverImageUrl, (img) => {
        if (img) refreshCoverTexture(img);
      });
    }
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (disposed) return;
        const loadedCover = bookConfig?.coverImageUrl ? loadedImagesRef.current[bookConfig.coverImageUrl] : null;
        refreshCoverTexture(loadedCover);
        // Flush cached page textures so crisp loaded Google Fonts replace any initial fallback font
        Object.keys(textureCacheRef.current).forEach((k) => {
          textureCacheRef.current[k]?.leftTex?.dispose();
          textureCacheRef.current[k]?.rightTex?.dispose();
        });
        textureCacheRef.current = {};
        applyTexturesRef.current();
      });
    }

    const spinePivot = new THREE.Group();
    bookGroup.add(spinePivot);

    const spineMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, pageH + coverPad, 16, 1, false, Math.PI * 0.5, Math.PI),
      leatherMat
    );
    spineMesh.rotation.y = Math.PI;
    spineMesh.position.set(0, 0, -0.05);
    spinePivot.add(spineMesh);

    // Back hardcover + inside endpaper on the right side
    const backCover = new THREE.Mesh(new THREE.BoxGeometry(pageW + coverPad, pageH + coverPad, 0.08), leatherMat);
    backCover.position.set((pageW + coverPad) / 2, 0, -0.155);
    spinePivot.add(backCover);

    const rightEndpaper = new THREE.Mesh(new THREE.PlaneGeometry(pageW + 0.12, pageH + 0.12), endpaperMat);
    rightEndpaper.position.set((pageW + coverPad) / 2, 0, -0.112);
    spinePivot.add(rightEndpaper);

    // Front cover hinge — rotates past -180deg (-183.6deg) so open cover rests cleanly BEHIND leftStack!
    const leftBoardPivot = new THREE.Group();
    spinePivot.add(leftBoardPivot);

    const leftBoard = new THREE.Mesh(new THREE.BoxGeometry(pageW + coverPad, pageH + coverPad, 0.08), leatherMat);
    leftBoard.position.set((pageW + coverPad) / 2, 0, 0.16);

    const frontFacePlane = new THREE.Mesh(new THREE.PlaneGeometry(pageW + 0.08, pageH + 0.08), coverFrontMat);
    frontFacePlane.position.set((pageW + coverPad) / 2, 0, 0.205);

    const leftInnerEndpaper = new THREE.Mesh(new THREE.PlaneGeometry(pageW + 0.12, pageH + 0.12), endpaperMat);
    leftInnerEndpaper.rotation.y = Math.PI;
    leftInnerEndpaper.position.set((pageW + coverPad) / 2, 0, 0.118);

    const goldSpineStripe = new THREE.Mesh(new THREE.BoxGeometry(0.055, pageH + 0.09, 0.09), goldBorderMat);
    goldSpineStripe.position.set(0.05, 0, 0.16);

    leftBoardPivot.add(leftBoard, frontFacePlane, leftInnerEndpaper, goldSpineStripe);

    // Symmetric Paper Stacks & Pages (both sit identically at z = 0 .. +0.116 -> 0% clipping)
    const rightStack = new THREE.Mesh(new THREE.BoxGeometry(pageW, pageH, 0.22), paperSideMat);
    rightStack.position.set(pageW / 2, 0, 0.0);
    spinePivot.add(rightStack);

    const leftStack = new THREE.Mesh(new THREE.BoxGeometry(pageW, pageH, 0.22), paperSideMat);
    leftStack.position.set(-pageW / 2, 0, 0.0);
    leftStack.visible = false;
    spinePivot.add(leftStack);

    // Gold satin ribbon bookmark extending subtly below spine
    const ribbonMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.015), ribbonMat);
    ribbonMesh.position.set(0.02, -pageH / 2 - 0.12, -0.02);
    ribbonMesh.rotation.z = -0.08;
    ribbonMesh.visible = false;
    spinePivot.add(ribbonMesh);

    const rightBaseMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const leftBaseMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });

    const rightBasePage = new THREE.Mesh(new THREE.PlaneGeometry(pageW, pageH), rightBaseMat);
    rightBasePage.position.set(pageW / 2, 0, 0.116);
    spinePivot.add(rightBasePage);

    const leftBasePage = new THREE.Mesh(new THREE.PlaneGeometry(pageW, pageH), leftBaseMat);
    leftBasePage.position.set(-pageW / 2, 0, 0.116);
    leftBasePage.visible = false;
    spinePivot.add(leftBasePage);

    // Lightweight 16x3 Subdivided Turning Sheet
    const segX = 16;
    const segY = 3;
    const flipFrontGeo = new THREE.PlaneGeometry(pageW, pageH, segX, segY);
    flipFrontGeo.translate(pageW / 2, 0, 0.002);
    const flipBackGeo = new THREE.PlaneGeometry(pageW, pageH, segX, segY);
    flipBackGeo.rotateY(Math.PI);
    flipBackGeo.translate(pageW / 2, 0, -0.002);

    const baseFrontPos = flipFrontGeo.attributes.position.array.slice();
    const baseBackPos = flipBackGeo.attributes.position.array.slice();

    const flipFrontMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const flipBackMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });

    const flipMesh = new THREE.Group();
    const flipFrontPlane = new THREE.Mesh(flipFrontGeo, flipFrontMat);
    const flipBackPlane = new THREE.Mesh(flipBackGeo, flipBackMat);
    flipMesh.add(flipFrontPlane, flipBackPlane);
    flipMesh.position.set(0, 0, 0.132);
    flipMesh.visible = false;
    spinePivot.add(flipMesh);

    const deformGeo = (geo, baseArr, p) => {
      const posAttr = geo.attributes.position;
      const arc = Math.sin(p * Math.PI);
      for (let i = 0; i < posAttr.count; i++) {
        const bx = baseArr[i * 3];
        const by = baseArr[i * 3 + 1];
        const bz = baseArr[i * 3 + 2];
        const u = bx / pageW;
        const bendZ = Math.sin(u * Math.PI) * arc * 0.44 + u * u * arc * 0.2;
        const dropY = Math.sin(p * Math.PI) * (u * 0.035) * (by / pageH);
        posAttr.setXYZ(i, bx, by + dropY, bz + bendZ);
      }
      posAttr.needsUpdate = true;
    };

    // Balanced Large Book Framing (top & bottom edges completely unclipped above dock)
    const computeFittedCamera = (w, h, openRatio) => {
      const aspect = Math.max(w / Math.max(h, 1), 0.45);
      const mobile = w < 768;
      const vFovRad = THREE.MathUtils.degToRad(34);
      const halfTan = Math.tan(vFovRad / 2);

      const targetOpenW = mobile ? 3.64 : 7.26;
      const boxW = THREE.MathUtils.lerp(3.92, targetOpenW, THREE.MathUtils.clamp(openRatio * 1.15, 0, 1));
      const boxH = mobile ? 4.84 : 4.92;

      const distForH = boxH / (2 * halfTan);
      const distForW = boxW / (2 * halfTan * aspect);
      const fitScale = mobile ? 1.02 : 1.01;
      const dist = Math.max(distForH, distForW) * fitScale;

      const camX = mobile ? THREE.MathUtils.lerp(0, pageW / 2, openRatio) : 0;
      const camY = dist * 0.21;
      const camZ = dist * 0.97;
      return { camX, camY, camZ };
    };

    const initCam = computeFittedCamera(w0, h0, 0);
    camera.position.set(initCam.camX, initCam.camY, initCam.camZ);
    camera.lookAt(initCam.camX, -0.06, 0);

    threeHandlesRef.current = {
      renderer,
      leftBaseMat,
      rightBaseMat,
      flipFrontMat,
      flipBackMat,
      flipMesh,
      applyCurrentTextures: () => applyTexturesRef.current(),
    };
    applyTexturesRef.current();

    const handleResize = () => {
      if (!host) return;
      const nw = host.clientWidth;
      const nh = Math.max(host.clientHeight, 360);
      const mobile = nw < 768;
      setIsMobile(mobile);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getDpr(nw)));
      renderer.setSize(nw, nh);
      markDirty();
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    const targetCamPos = new THREE.Vector3();
    const targetLook = new THREE.Vector3();
    const currLook = new THREE.Vector3(initCam.camX, -0.06, 0);

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden || !stageInViewRef.current) return;

      const anim = animStateRef.current;
      const entryMoving = Math.abs(anim.entryTarget - anim.entryCurr) > 0.002;
      const coverMoving = Math.abs(anim.coverTarget - anim.coverLinear) > 0.002;
      const isInteractive = anim.needsRender || entryMoving || coverMoving || anim.turning || !anim.camSettled;

      // Stop burning GPU completely when page is settled (0% idle load -> butter-smooth scrolling & UI!)
      if (!isInteractive) {
        clock.getDelta();
        return;
      }

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      // Animate bespoke 3D orbital astrolabe & floating geometric prisms continuously at low cost
      if (!reducedMotion) {
        outerRing.rotation.z = elapsed * 0.14;
        outerRing.rotation.y = -0.25 + Math.sin(elapsed * 0.35) * 0.08 + pointerParallaxRef.current.x * 0.12;
        innerRing.rotation.z = -elapsed * 0.19;
        innerRing.rotation.x = -0.48 + Math.cos(elapsed * 0.3) * 0.08 + pointerParallaxRef.current.y * 0.1;
        for (let i = 0; i < crystalMeshes.length; i++) {
          const item = crystalMeshes[i];
          item.mesh.position.y = item.baseY + Math.sin(elapsed * 1.15 + item.phase) * 0.16;
          item.mesh.rotation.y = elapsed * 0.55 + item.phase;
          item.mesh.rotation.x = elapsed * 0.32;
        }
      }

      const entryDamp = 1 - Math.exp(-6.2 * dt);
      anim.entryCurr += (anim.entryTarget - anim.entryCurr) * entryDamp;
      if (!entryMoving) anim.entryCurr = anim.entryTarget;

      // Crisp cubic-eased cover swing (opens smoothly in ~0.48s with zero half-open linger)
      if (coverMoving) {
        const coverStep = dt * 2.15;
        if (anim.coverTarget > anim.coverLinear) {
          anim.coverLinear = Math.min(1, anim.coverLinear + coverStep);
        } else {
          anim.coverLinear = Math.max(0, anim.coverLinear - coverStep);
        }
      } else {
        anim.coverLinear = anim.coverTarget;
      }
      anim.coverCurr = 1 - Math.pow(1 - anim.coverLinear, 3);

      const openRatio = anim.coverCurr;
      const nw = host.clientWidth;
      const nh = Math.max(host.clientHeight, 360);
      const mobileNow = nw < 768;

      // Book glides smoothly from RIGHT side (+X) into the CENTER (0)
      const eIn = 1 - Math.pow(1 - anim.entryCurr, 3);
      const startOffX = mobileNow ? 5.6 : 8.2;
      bookGroup.position.x = (1 - eIn) * startOffX;
      bookGroup.rotation.y = (1 - eIn) * -0.34 + pointerParallaxRef.current.x * 0.05;
      daisDisc.scale.setScalar(0.75 + eIn * 0.25);
      daisRim.scale.setScalar(0.75 + eIn * 0.25);

      // Rotate past -Math.PI (-183.6 deg) so left hardcover sits cleanly BEHIND leftStack!
      leftBoardPivot.rotation.y = -openRatio * (Math.PI * 1.02);
      leftBoardPivot.position.z = THREE.MathUtils.lerp(0.0, -0.02, openRatio);

      // Reveal left spread once cover clears front plane cleanly (> 0.88 eased, reached in ~250ms)
      const openLeftVisible = openRatio > 0.88 && !mobileNow;
      leftBasePage.visible = openLeftVisible;
      leftStack.visible = openLeftVisible;
      ribbonMesh.visible = openRatio > 0.82;

      const showLeftCover = !mobileNow || openRatio < 0.78;
      leftBoard.visible = showLeftCover;
      frontFacePlane.visible = showLeftCover;
      leftInnerEndpaper.visible = showLeftCover;
      goldSpineStripe.visible = showLeftCover;

      spinePivot.position.x = THREE.MathUtils.lerp(-pageW / 2, 0, openRatio);
      bookGroup.rotation.z = (1 - openRatio) * Math.sin(elapsed * 1.05) * 0.02;
      bookGroup.rotation.x = THREE.MathUtils.lerp(-0.2, -0.22, openRatio) + pointerParallaxRef.current.y * 0.03;

      const fitted = computeFittedCamera(nw, nh, openRatio);
      // Lift book slightly up (-0.16 lookY) so bottom dock NEVER overlaps the book cover!
      const liftY = -0.02;
      targetCamPos.set(fitted.camX, fitted.camY, fitted.camZ);
      targetLook.set(fitted.camX, liftY, 0);

      camera.position.lerp(targetCamPos, 1 - Math.exp(-9.0 * dt));
      currLook.lerp(targetLook, 1 - Math.exp(-9.0 * dt));
      camera.lookAt(currLook);

      anim.camSettled = camera.position.distanceTo(targetCamPos) < 0.01;

      if (anim.turning) {
        if (openRatio > 0.72) {
          flipMesh.visible = true;
          const gap = anim.allowMultiJump
            ? Math.abs((anim.desiredIdx ?? currentIdxRef.current) - currentIdxRef.current)
            : 1;
          const turnSpeed = gap > 2 ? 5.4 : gap === 2 ? 3.6 : 2.85;
          anim.turnProgress += anim.turnDir * dt * turnSpeed;
          const finished = (anim.turnDir > 0 && anim.turnProgress >= 1) || (anim.turnDir < 0 && anim.turnProgress <= 0);
          const rawP = THREE.MathUtils.clamp(anim.turnProgress, 0, 1);
          const easedP = rawP < 0.5
            ? 4 * rawP * rawP * rawP
            : 1 - Math.pow(-2 * rawP + 2, 3) / 2;
          flipMesh.rotation.y = -easedP * Math.PI;
          deformGeo(flipFrontGeo, baseFrontPos, easedP);
          deformGeo(flipBackGeo, baseBackPos, easedP);

          if (finished) {
            const settledIdx = anim.pendingTargetIdx ?? currentIdxRef.current;
            const settledBundle = getSpreadTexturesRef.current(settledIdx, mobileNow);
            if (settledBundle) {
              if (!mobileNow && settledBundle.leftTex) {
                leftBaseMat.map = settledBundle.leftTex;
                leftBaseMat.needsUpdate = true;
              }
              rightBaseMat.map = settledBundle.rightTex;
              rightBaseMat.needsUpdate = true;
            }

            anim.turning = false;
            flipMesh.visible = false;
            anim.pendingTargetIdx = null;
            currentIdxRef.current = settledIdx;
            setCurrentPageIndex(settledIdx);
            anim.needsRender = true;

            if (anim.allowMultiJump && anim.desiredIdx !== settledIdx) {
              const nextStep = anim.desiredIdx > settledIdx ? settledIdx + 1 : settledIdx - 1;
              setTimeout(() => startPhysicalTurn(settledIdx, nextStep), 0);
            } else {
              anim.allowMultiJump = false;
              anim.desiredIdx = settledIdx;
            }
          }
        } else {
          flipMesh.visible = false;
        }
      } else {
        anim.needsRender = false;
      }

      renderer.render(scene, camera);
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      threeHandlesRef.current = null;
      Object.values(textureCacheRef.current).forEach((b) => {
        b.leftTex?.dispose();
        b.rightTex?.dispose();
      });
      textureCacheRef.current = {};
      coverTex.dispose();
      leatherTex.dispose();
      paperEdgeTex.dispose();
      endpaperTex.dispose();
      contactShadowTex.dispose();
      daisGeo.dispose();
      daisMat.dispose();
      daisRimGeo.dispose();
      daisRimMat.dispose();
      outerRingGeo.dispose();
      innerRingGeo.dispose();
      crystalGeo.dispose();
      crystalRoyalMat.dispose();
      flipFrontGeo.dispose();
      flipBackGeo.dispose();
      renderer.dispose();
    };
  }, [webglSupported, schoolName, bookConfig?.bookTitle, bookConfig?.bookSubtitle, bookConfig?.coverImageUrl, ensurePageImage, startPhysicalTurn, markDirty]);

  const titleText = bookConfig?.bookTitle || 'DISCOVER OUR SCHOOL';
  const subtitleText = bookConfig?.bookSubtitle || 'A Journey Through Learning, Innovation & Excellence';

  const scrollProgressPct = endStep > 0
    ? Math.round((currentPageIndex / endStep) * 100)
    : 0;

  return (
    <div
      ref={scrollTrackRef}
      style={{ height: `${Math.max((endStep + 1) * 36, 300)}vh`, backgroundColor: '#eef3fb' }}
    >
      <section
        ref={stageRef}
        className={`book-studio-stage position-sticky d-flex flex-column justify-content-between ${isFullscreen ? 'book-studio-stage--fs' : ''}`}
        style={{ top: isFullscreen ? 0 : '64px', height: isFullscreen ? '100vh' : 'calc(100dvh - 64px)' }}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const nx = ((e.clientX - r.left) / Math.max(r.width, 1) - 0.5) * 2;
          const ny = ((e.clientY - r.top) / Math.max(r.height, 1) - 0.5) * 2;
          const prev = pointerParallaxRef.current;
          if (Math.hypot(nx - prev.x, ny - prev.y) > 0.015) {
            pointerParallaxRef.current = { x: nx, y: ny };
            animStateRef.current.needsRender = true;
          }
        }}
      >
        <div className="book-progress-track" aria-hidden="true">
          <div className="book-progress-fill" style={{ width: `${scrollProgressPct}%` }} />
        </div>

        {/* Full-Height 3D Book Viewport (click left/right halves to turn pages directly!) */}
        <div
          className="book-canvas-wrap position-relative flex-grow-1"
          onClick={(e) => {
            if (!webglSupported || welcomePhase === 'visible' || contentsOpen || galleryOpen) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const relX = (e.clientX - rect.left) / Math.max(rect.width, 1);
            if (!isOpen) {
              stepOnePage(1);
            } else if (relX < 0.45) {
              stepOnePage(-1);
            } else if (relX > 0.55) {
              stepOnePage(1);
            }
          }}
        >
          {webglSupported ? (
            <div ref={canvasHostRef} className="w-100 h-100" aria-label="Interactive 3D School Photography Book" />
          ) : (
            <div className="container h-100 d-flex align-items-center justify-content-center py-4">
              <div className="card-enterprise p-4 p-md-5 text-center" style={{ maxWidth: 680 }}>
                {currentPageIndex === 0 ? (
                  <>
                    <span className="badge bg-gold-soft text-navy mb-2">Interactive School Album</span>
                    <h1 className="h2 fw-bold text-navy mb-2">{titleText}</h1>
                    <p className="text-secondary mb-4">{subtitleText}</p>
                    <button type="button" className="btn btn-premium-next btn-lg rounded-pill px-5" onClick={() => navigateToIndex(1)}>
                      Open Virtual Tour
                    </button>
                  </>
                ) : (
                  <>
                    <div className="small text-gold fw-bold mb-1">PAGE {String(currentPageIndex + 1).padStart(2, '0')}</div>
                    <h2 className="h3 fw-bold text-navy mb-2">{activeLocation?.name}</h2>
                    {activeLocation?.primaryImageUrl && (
                      <img src={activeLocation.primaryImageUrl} alt={activeLocation.name} className="w-100 rounded-3 mb-3" style={{ maxHeight: 300, objectFit: 'cover' }} />
                    )}
                    <p className="small text-secondary mb-0">{activeLocation?.shortDescription}</p>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Upper Welcome Motion Graphic Curtain — auto-cuts off page on scroll */}
          {welcomePhase !== 'cut' && (
            <div
              className={`welcome-curtain ${welcomePhase === 'cutting' ? 'welcome-curtain--cutting' : ''}`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="welcome-top-beam" aria-hidden="true" />
              <div className="welcome-drop-1">
                <div className="welcome-eyebrow mb-2">
                  {(schoolName || 'Aurelia International Academy').toUpperCase()}
                </div>
              </div>
              <div className="welcome-drop-2">
                <h1 className="welcome-display-title">WELCOME</h1>
                <div className="welcome-gold-rule" aria-hidden="true" />
              </div>
              <div className="welcome-drop-3" style={{ maxWidth: 620 }}>
                <p className="welcome-serif-sub mb-2">Where Learning Meets Excellence</p>
                <p className="small text-secondary mb-4 px-2">
                  Scroll down to summon our interactive hardcover campus edition from the right.
                </p>
                <div className="d-flex flex-wrap justify-content-center gap-2">
                  <button
                    type="button"
                    className="btn btn-premium-next btn-lg rounded-pill px-4 py-2 d-inline-flex align-items-center gap-2"
                    onClick={() => dismissWelcome(false)}
                  >
                    <i className="bi bi-book" />
                    <span>Enter Campus Book</span>
                    <i className="bi bi-arrow-right" />
                  </button>
                  <Link
                    to="/admissions/apply"
                    className="btn btn-premium-apply btn-lg rounded-pill px-4 py-2 d-inline-flex align-items-center gap-2"
                  >
                    <i className="bi bi-stars" />
                    <span>Application</span>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Closed Cover Primary CTA (Only at Initial Closed Cover — Cleanly Below Cover) */}
          {!isOpen && !isEndClosed && welcomePhase !== 'visible' && (
            <div className="position-absolute bottom-0 start-50 translate-middle-x mb-3 pb-1 text-center public-content-pad" style={{ zIndex: 14 }}>
              <button
                type="button"
                className="btn btn-premium-next btn-lg rounded-pill px-5 py-2 shadow-lg d-inline-flex align-items-center gap-2"
                onClick={(e) => { e.stopPropagation(); navigateToIndex(1); }}
              >
                <i className="bi bi-book-half" />
                <span>Open Virtual Tour</span>
                <i className="bi bi-arrow-right" />
              </button>
            </div>
          )}

          {/* Contents Drawer */}
          {contentsOpen && (
            <aside className="book-contents-drawer" style={{ top: '54px' }} aria-label="Book Contents Menu">
              <div className="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                <div className="fw-bold text-navy small text-uppercase">Book Contents ({totalBookPages} Pages)</div>
                <button type="button" className="btn btn-sm text-secondary p-0" onClick={() => setContentsOpen(false)}>
                  <i className="bi bi-x-lg" />
                </button>
              </div>
              <div className="d-flex flex-column gap-1">
                <button
                  type="button"
                  className={`btn btn-sm text-start rounded-2 ${currentPageIndex === 0 ? 'btn-royal' : 'text-navy'}`}
                  onClick={() => { navigateToIndex(0, true, true); setContentsOpen(false); }}
                >
                  01. School Cover — {titleText}
                </button>
                {pages.map((p, idx) => {
                  const pageIdx = idx + 1;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`btn btn-sm text-start rounded-2 ${currentPageIndex === pageIdx ? 'btn-royal' : 'text-navy'}`}
                      onClick={() => { navigateToIndex(pageIdx, true, true); setContentsOpen(false); }}
                    >
                      {String(pageIdx + 1).padStart(2, '0')}. {p.name}
                    </button>
                  );
                })}
              </div>
            </aside>
          )}
        </div>

        {/* High-Resolution Page Photo Lightbox */}
        {galleryOpen && activeLocation && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center p-3"
            style={{ backgroundColor: 'rgba(5, 11, 22, 0.9)', zIndex: 1090 }}
            onClick={() => setGalleryOpen(false)}
          >
            <div className="card-enterprise p-4" style={{ maxWidth: 880, width: '100%', maxHeight: '88vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                  <h3 className="h5 fw-bold mb-0">{activeLocation.name} — Photographs</h3>
                  <div className="small text-secondary">{activeLocation.subtitle}</div>
                </div>
                <button type="button" className="btn btn-sm btn-outline-secondary rounded-pill px-3" onClick={() => setGalleryOpen(false)}>Close</button>
              </div>
              <div className="row g-3">
                {activeLocation.primaryImageUrl && (
                  <div className="col-12">
                    <img src={activeLocation.primaryImageUrl} alt={activeLocation.name} className="w-100 rounded-3" style={{ maxHeight: 420, objectFit: 'cover' }} />
                  </div>
                )}
                {(activeLocation.photos || []).map((ph) => (
                  <div className="col-md-6" key={ph.id}>
                    <img src={ph.imageUrl} alt={ph.caption || activeLocation.name} className="w-100 rounded-3" style={{ height: 210, objectFit: 'cover' }} />
                    {ph.caption && <div className="small text-secondary mt-1">{ph.caption}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
