// Three.js presentation layer: the bench, the classroom, the pens, camera moves and effects.
import * as THREE from 'three';
import { BENCH, penById, clamp } from './config.js';
import { buildPen } from './pens3d.js';

const W = BENCH.w, D = BENCH.d;
const TEX_W = 2048, TEX_H = Math.round(TEX_W * D / W);
const lerp = (a, b, t) => a + (b - a) * t;

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- bench texture (colour, bump & roughness share the same carved details per desk) ----------
function paintBench(mode, desk = 'bench') {
  const c = document.createElement('canvas');
  c.width = TEX_W; c.height = TEX_H;
  const g = c.getContext('2d');
  const R = mulberry(desk === 'library' ? 131 : desk === 'lab' ? 211 : 77);
  const bump = mode === 'bump';
  const rough = mode === 'rough';
  const sx = TEX_W / W; // px per unit
  const planks = desk === 'lab' ? 2 : 6, ph = TEX_H / planks;

  if (desk === 'lab') {
    g.fillStyle = bump ? '#808080' : rough ? '#7a7a7a' : '#20262b';
    g.fillRect(0, 0, TEX_W, TEX_H);
    // Subtle dark slate epoxy speckling + lab bench seam
    for (let i = 0; i < 4500; i++) {
      const x = R() * TEX_W, y = R() * TEX_H, sz = 1 + R() * 2.5, lt = R() < 0.5;
      g.fillStyle = bump ? (lt ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)')
        : rough ? (lt ? 'rgba(150,150,150,0.18)' : 'rgba(90,90,90,0.18)')
        : lt ? 'rgba(95,112,126,0.12)' : 'rgba(12,15,18,0.22)';
      g.fillRect(x, y, sz, sz);
    }
    // Center lab slab seam
    g.fillStyle = bump ? '#000' : rough ? '#d0d0d0' : '#0f1316';
    g.fillRect(0, TEX_H * 0.5 - 2, TEX_W, 4);
    // Ruler notches etched along front edge
    for (let cm = 4; cm <= W - 4; cm += 2) {
      const x = cm * sx, h = cm % 10 === 0 ? 18 : 10;
      g.fillStyle = bump ? '#222' : rough ? '#cfcfcf' : 'rgba(195,210,220,0.24)';
      g.fillRect(x, TEX_H - h - 6, 2, h);
    }
  } else {
    g.fillStyle = bump ? '#808080' : rough ? '#585858' : '#582b12';
    g.fillRect(0, 0, TEX_W, TEX_H);

    for (let p = 0; p < planks; p++) {
      const y0 = p * ph;
      if (!bump && !rough) {
        const hue = desk === 'library' ? 18 + R() * 4 : 19 + R() * 5;
        const l = desk === 'library' ? 17 + R() * 5 : 22 + R() * 6.5;
        const sat = desk === 'library' ? 54 : 64;
        const grad = g.createLinearGradient(0, y0, 0, y0 + ph);
        grad.addColorStop(0, `hsl(${hue} ${sat}% ${l + 2.8}%)`);
        grad.addColorStop(0.45, `hsl(${hue + 1.5} ${sat}% ${l}%)`);
        grad.addColorStop(1, `hsl(${hue} ${sat}% ${l - 2.8}%)`);
        g.fillStyle = grad; g.fillRect(0, y0, TEX_W, ph);
      } else {
        if (rough) {
          const rv = (desk === 'library' ? 56 : 80) + Math.floor(R() * 20);
          g.fillStyle = `rgb(${rv},${rv},${rv})`;
          g.fillRect(0, y0, TEX_W, ph);
        } else { R(); }
        R(); R();
      }
      // fine longitudinal wood grain + dark pore streaks
      const grainCount = desk === 'library' ? 280 : 340;
      for (let i = 0; i < grainCount; i++) {
        const y = y0 + R() * ph, amp = 0.45 + R() * 2.1, f = 0.002 + R() * 0.006, ph0 = R() * 6.3;
        const dark = R() < 0.68, a = 0.05 + R() * 0.19, lw = 0.45 + R() * 1.6;
        g.strokeStyle = bump ? (dark ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 0.55})`)
          : rough ? (dark ? `rgba(215,215,215,${a * 0.4})` : `rgba(34,34,34,${a * 0.35})`)
          : dark ? `rgba(24,8,2,${a * 1.15})` : `rgba(195,112,56,${a * 0.4})`;
        g.lineWidth = lw; g.beginPath();
        const x0 = R() * TEX_W * 0.5, len = 440 + R() * 1550;
        for (let x = x0; x < Math.min(TEX_W, x0 + len); x += 12) {
          const yy = y + Math.sin(x * f + ph0) * amp;
          if (x === x0) g.moveTo(x, yy); else g.lineTo(x, yy);
        }
        g.stroke();
      }
      // knot
      if (R() < (desk === 'library' ? 0.45 : 0.72)) {
        const kx = R() * TEX_W, ky = y0 + ph * (0.25 + R() * 0.5);
        for (let k = 6; k > 0; k--) {
          g.strokeStyle = bump ? 'rgba(0,0,0,0.3)' : rough ? 'rgba(175,175,175,0.2)' : `rgba(28,10,3,${0.16 + k * 0.035})`;
          g.lineWidth = 2; g.beginPath(); g.ellipse(kx, ky, 8 + k * 9, 4 + k * 4, 0, 0, 6.3); g.stroke();
        }
      }
      // beveled plank seam
      if (p > 0) {
        g.fillStyle = bump ? '#000' : rough ? '#dcdcdc' : 'rgba(14,5,1,0.92)'; g.fillRect(0, y0 - 1.8, TEX_W, 3.5);
        g.fillStyle = bump ? 'rgba(255,255,255,0.45)' : rough ? '#686868' : 'rgba(215,140,86,0.18)'; g.fillRect(0, y0 + 1.7, TEX_W, 1.8);
      }
    }
  }

  if (!bump) {
    // worn glossy varnish patches in the play area
    for (let i = 0; i < 24; i++) {
      const x = R() * TEX_W, y = R() * TEX_H, rr = 90 + R() * 230;
      const gr = g.createRadialGradient(x, y, 0, x, y, rr);
      if (rough) {
        gr.addColorStop(0, 'rgba(28,28,28,0.45)'); gr.addColorStop(1, 'rgba(28,28,28,0)');
      } else {
        gr.addColorStop(0, desk === 'lab' ? 'rgba(120,145,165,0.06)' : 'rgba(210,130,72,0.09)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
      }
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    const edge = g.createRadialGradient(TEX_W * 0.5, TEX_H * 0.5, TEX_H * 0.35, TEX_W * 0.5, TEX_H * 0.5, TEX_W * 0.62);
    edge.addColorStop(0, 'rgba(0,0,0,0)');
    edge.addColorStop(1, rough ? 'rgba(210,210,210,0.3)' : 'rgba(12,5,2,0.34)');
    g.fillStyle = edge; g.fillRect(0, 0, TEX_W, TEX_H);
  } else for (let i = 0; i < 24; i++) { R(); R(); R(); }

  // scratches + compass arcs
  const scratchN = desk === 'library' ? 380 : desk === 'lab' ? 420 : 1050;
  for (let i = 0; i < scratchN; i++) {
    const x = R() * TEX_W, y = R() * TEX_H, a = R() * Math.PI * 2, l = 14 + R() * 118, light = R() < 0.55;
    g.strokeStyle = bump ? (light ? 'rgba(255,255,255,0.36)' : 'rgba(0,0,0,0.55)')
      : rough ? `rgba(215,215,215,${0.2 + R() * 0.25})`
      : desk === 'lab'
        ? (light ? `rgba(175,190,205,${0.06 + R() * 0.12})` : `rgba(8,10,12,${0.16 + R() * 0.2})`)
        : (light ? `rgba(225,168,112,${0.08 + R() * 0.16})` : `rgba(20,7,2,${0.16 + R() * 0.26})`);
    g.lineWidth = 0.55 + R() * 1.1;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.3) * l * 0.5, y + Math.sin(a + 0.3) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }

  const carve = (text, x, y, size, rot = 0, alpha = 0.55) => {
    g.save(); g.translate(x * sx, y * sx); g.rotate(rot);
    g.font = `800 ${size * sx}px "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = bump ? 'rgba(255,255,255,0.48)' : rough ? 'rgba(215,215,215,0.55)' : (desk === 'lab' ? 'rgba(170,185,198,0.16)' : 'rgba(218,155,98,0.22)'); g.fillText(text, 1.5, 1.8);
    g.fillStyle = bump ? '#000' : rough ? 'rgba(225,225,225,0.72)' : (desk === 'lab' ? `rgba(180,196,210,${alpha * 0.55})` : `rgba(22,8,2,${alpha})`); g.fillText(text, 0, 0);
    g.restore();
  };
  const stroke = (fn, col = 'rgba(26,10,3,0.55)', lw = 2.8) => {
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = bump ? 'rgba(255,255,255,0.48)' : rough ? 'rgba(205,205,205,0.5)' : (desk === 'lab' ? 'rgba(170,185,198,0.18)' : 'rgba(218,155,98,0.22)'); g.lineWidth = lw; g.translate(1.5, 1.8); fn(); g.stroke(); g.translate(-1.5, -1.8);
    g.strokeStyle = bump ? '#000' : rough ? 'rgba(220,220,220,0.68)' : col; fn(); g.stroke(); g.restore();
  };

  const cx = W / 2, cz = D / 2;
  if (desk === 'bench') {
    carve('LAST BENCH', cx - 6, cz - 0.5, 4.2, -0.03, 0.52);
    carve('EXAM KAB HAI', cx + 14, cz - 17, 2.2, 0.03, 0.46);
    carve('XOXO', cx - 32, cz - 16, 2.3, -0.07, 0.44);
    carve('FLAMES', cx - 22, cz + 11, 2.1, 0.05, 0.44);
    carve('ARJUN + MEERA = L', cx - 20, cz + 14.2, 1.35, 0.04, 0.42);
    carve('KABIR ♥ ZOYA', cx + 28, cz + 16, 1.65, -0.08, 0.44);
    carve('ROHAN + ANANYA = F', cx + 28, cz - 12, 1.3, 0.06, 0.38);
    carve('ROLL NO. 42', cx + 33, cz + 7, 1.9, -0.05, 0.4);
    carve('2026', cx + 4, cz + 20, 2.3, 0.02, 0.38);
    // tic-tac-toe + compass circles
    const tx = (cx + 12) * sx, tz = (cz - 8) * sx, s = 2.2 * sx;
    stroke(() => { g.beginPath(); for (let i = 1; i < 3; i++) { g.moveTo(tx + (i - 1.5) * s, tz - 1.5 * s); g.lineTo(tx + (i - 1.5) * s, tz + 1.5 * s); g.moveTo(tx - 1.5 * s, tz + (i - 1.5) * s); g.lineTo(tx + 1.5 * s, tz + (i - 1.5) * s); } }, 'rgba(26,10,3,0.52)', 2.8);
    [[0, 0, 'x'], [1, 1, 'o'], [2, 0, 'x'], [0, 2, 'o'], [1, 0, 'x']].forEach(([i, j, k]) => {
      const px = tx + (i - 1) * s, pz = tz + (j - 1) * s;
      stroke(() => { g.beginPath(); if (k === 'x') { g.moveTo(px - s * 0.3, pz - s * 0.3); g.lineTo(px + s * 0.3, pz + s * 0.3); g.moveTo(px + s * 0.3, pz - s * 0.3); g.lineTo(px - s * 0.3, pz + s * 0.3); } else g.arc(px, pz, s * 0.32, 0, 6.3); }, 'rgba(26,10,3,0.52)', 2.8);
    });
    // compass circle scratches
    stroke(() => { g.beginPath(); g.arc((cx - 12) * sx, (cz + 11) * sx, 3.6 * sx, 0.4, 5.1); }, 'rgba(26,10,3,0.4)', 2.2);
  } else if (desk === 'library') {
    carve('SHHH...', cx - 28, cz - 16, 2.0, -0.04, 0.34);
    carve('XOXO', cx + 29, cz + 15, 1.8, 0.05, 0.3);
    carve('FLAMES: S + R', cx - 24, cz + 17, 1.5, -0.03, 0.28);
    carve('2026', cx + 10, cz - 18, 1.7, 0.02, 0.26);
  } else {
    carve('H2O', cx - 30, cz - 15, 2.1, -0.04, 0.45);
    carve('NaCl', cx + 28, cz - 14, 1.9, 0.05, 0.42);
    carve('F = ma', cx - 22, cz + 16, 1.9, 0.02, 0.42);
    carve('XOXO', cx + 26, cz + 14, 1.8, -0.06, 0.38);
    if (!bump && !rough) {
      // faint acid/beaker ring stain on lab bench
      g.strokeStyle = 'rgba(180,205,220,0.12)'; g.lineWidth = 5; g.beginPath(); g.arc((cx + 15) * sx, (cz + 3) * sx, 4.4 * sx, 0, 6.3); g.stroke();
    }
  }

  if (!bump && !rough && desk !== 'lab') {
    // cup ring + ink dots
    g.strokeStyle = 'rgba(24,8,2,0.22)'; g.lineWidth = 7; g.beginPath(); g.arc((cx + 26) * sx, (cz + 1) * sx, 4.2 * sx, 0, 6.3); g.stroke();
    for (let i = 0; i < (desk === 'library' ? 4 : 11); i++) {
      g.fillStyle = `rgba(${16 + R() * 18},${26 + R() * 24},${96 + R() * 55},${0.45 + R() * 0.3})`;
      g.beginPath(); g.arc(R() * TEX_W, R() * TEX_H, 2 + R() * 4.5, 0, 6.3); g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  if (!bump && !rough) t.colorSpace = THREE.SRGBColorSpace;
  return { canvas: c, tex: t };
}

function paintZones(base, canvas, tex, zones) {
  const g = canvas.getContext('2d');
  g.drawImage(base, 0, 0);
  const sx = TEX_W / W;
  const R = mulberry(5);
  for (const z of zones) {
    const x = (z.x + W / 2) * sx, y = (z.z + D / 2) * sx, r = z.r * sx;
    if (z.type === 'ink') {
      g.save(); g.translate(x, y);
      const blobs = 9;
      for (let i = 0; i < blobs; i++) {
        const a = (i / blobs) * 6.283, d = r * (0.35 + R() * 0.3), br = r * (0.38 + R() * 0.3);
        const gr = g.createRadialGradient(Math.cos(a) * d, Math.sin(a) * d, 0, Math.cos(a) * d, Math.sin(a) * d, br);
        gr.addColorStop(0, 'rgba(14,22,92,0.95)'); gr.addColorStop(0.75, 'rgba(18,34,130,0.85)'); gr.addColorStop(1, 'rgba(20,40,150,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, br, 0, 6.3); g.fill();
      }
      const hl = g.createRadialGradient(-r * 0.25, -r * 0.3, 0, -r * 0.25, -r * 0.3, r * 0.5);
      hl.addColorStop(0, 'rgba(160,190,255,0.5)'); hl.addColorStop(1, 'rgba(160,190,255,0)');
      g.fillStyle = hl; g.beginPath(); g.arc(-r * 0.25, -r * 0.3, r * 0.5, 0, 6.3); g.fill();
      for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(20,34,130,0.85)'; g.beginPath(); g.arc((R() - 0.5) * r * 2.3, (R() - 0.5) * r * 2.3, 2 + R() * 5, 0, 6.3); g.fill(); }
      g.restore();
    } else {
      g.save(); g.translate(x, y);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 1.1);
      gr.addColorStop(0, 'rgba(245,242,235,0.6)'); gr.addColorStop(0.7, 'rgba(240,236,226,0.35)'); gr.addColorStop(1, 'rgba(240,236,226,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 1.1, 0, 6.3); g.fill();
      for (let i = 0; i < 520; i++) {
        const a = R() * 6.283, d = Math.sqrt(R()) * r * 1.05;
        g.fillStyle = `rgba(255,253,246,${0.2 + R() * 0.5})`; g.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1 + R() * 2.6, 1 + R() * 2.6);
      }
      g.restore();
    }
  }
  tex.needsUpdate = true;
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 32, 4, 128, 32, 128);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.save(); g.scale(1, 0.5); g.translate(0, 32); g.fillStyle = gr; g.fillRect(0, -32, 256, 128); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Scene3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.92;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0d12);
    this.scene.fog = new THREE.Fog(0x0b0d12, 140, 420);
    this.camera = new THREE.PerspectiveCamera(38, 1, 1, 1200);
    this.clock = 0;
    this.mode = 'menu';
    this.flip = false;
    this.topView = false;
    this.shakeAmt = 0;
    this.penMeshes = [null, null];
    this.penDefs = [null, null];
    this.obstacleGroup = new THREE.Group();
    this.scene.add(this.obstacleGroup);
    this.layoutId = -1;
    this.camPos = new THREE.Vector3(0, 70, 50);
    this.camLook = new THREE.Vector3();
    this.tPos = new THREE.Vector3(0, 70, 50);
    this.tLook = new THREE.Vector3();
    this.introActive = false;
    this.showcaseRot = { y: 0, x: 0, vy: 0, dragging: false };
    this._qFlat = new THREE.Quaternion();
    this._qFall = new THREE.Quaternion();
    this._fallAxis = new THREE.Vector3();
    this._euler = new THREE.Euler();
    this._aimHandleWorld = null;

    this.buildEnvironment();
    this.buildBench();
    this.buildRoom();
    this.buildLights();
    this.buildAim();
    this.buildEffects();
    this.resize();
  }

  // ----- construction -----
  buildEnvironment() {
    const envScene = new THREE.Scene();
    const c = document.createElement('canvas'); c.width = 4; c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#fff5e4'); gr.addColorStop(0.45, '#a88766'); gr.addColorStop(1, '#241810');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 128);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })));
    const panel = (w, h, x, y, z, k, r = 1, gn = 0.96, b = 0.9) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k * r, k * gn, k * b), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m);
    };
    // Warm sunlit classroom windows + overhead tube lights for glossy wood reflections
    panel(28, 8, 0, 42, 8, 7.5);
    panel(16, 22, -44, 18, -6, 6.2, 1.0, 0.94, 0.84);
    panel(16, 22, -44, 18, 16, 4.8, 0.95, 0.97, 1.0);
    panel(22, 8, 30, 28, 22, 3.6, 0.86, 0.92, 1.0);
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(envScene, 0.03).texture;
    pm.dispose();
  }

  buildBench() {
    this.desk = 'bench';
    this.deskCache = {};
    this.topMat = new THREE.MeshPhysicalMaterial({
      bumpScale: 1.9, roughness: 0.9, metalness: 0.0,
      clearcoat: 0.5, clearcoatRoughness: 0.22, envMapIntensity: 0.95,
    });
    const top = new THREE.Mesh(new THREE.PlaneGeometry(W, D), this.topMat);
    top.rotation.x = -Math.PI / 2; top.receiveShadow = true;
    this.scene.add(top);
    this.benchTop = top;
    this.benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x4d2610, roughness: 0.58, envMapIntensity: 0.45 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, 2.8, D), this.benchWoodMat);
    body.position.y = -1.42; body.castShadow = true; body.receiveShadow = true;
    this.scene.add(body);
    // beveled wooden edge trim
    this.benchRimMat = new THREE.MeshStandardMaterial({ color: 0x623418, roughness: 0.46, envMapIntensity: 0.6 });
    [[W + 0.7, 1.0, 0.55, 0, -0.45, -D / 2 - 0.1], [W + 0.7, 1.0, 0.55, 0, -0.45, D / 2 + 0.1], [0.55, 1.0, D + 0.2, -W / 2 - 0.1, -0.45, 0], [0.55, 1.0, D + 0.2, W / 2 + 0.1, -0.45, 0]].forEach(([w, h, d, x, y, z]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.benchRimMat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = true; this.scene.add(m);
    });
    // metal under-frame apron & book cubby
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e252c, roughness: 0.42, metalness: 0.65 });
    [[W - 5, 1.8, 1.2, 0, -3.7, -D / 2 + 3.5], [W - 5, 1.8, 1.2, 0, -3.7, D / 2 - 3.5], [1.2, 1.8, D - 7, -W / 2 + 3.5, -3.7, 0], [1.2, 1.8, D - 7, W / 2 - 3.5, -3.7, 0]].forEach(([w, h, d, x, y, z]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat); m.position.set(x, y, z); m.castShadow = true; this.scene.add(m);
    });
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(W - 10, 0.8, D - 12), new THREE.MeshStandardMaterial({ color: 0x3b1e0d, roughness: 0.7 }));
    shelf.position.set(0, -11.5, 0); shelf.castShadow = true; this.scene.add(shelf);
    // steel legs + rubber feet + crossbar
    const legMat = new THREE.MeshStandardMaterial({ color: 0x26483b, roughness: 0.38, metalness: 0.55 });
    const footMat = new THREE.MeshStandardMaterial({ color: 0x121417, roughness: 0.85 });
    [[-W / 2 + 4, -D / 2 + 4], [W / 2 - 4, -D / 2 + 4], [-W / 2 + 4, D / 2 - 4], [W / 2 - 4, D / 2 - 4]].forEach(([x, z]) => {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.2, 59, 14), legMat); l.position.set(x, -32.5, z); l.castShadow = true; this.scene.add(l);
      const ft = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 1.4, 14), footMat); ft.position.set(x, -61.3, z); this.scene.add(ft);
    });
    [-W / 2 + 4, W / 2 - 4].forEach((x) => {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, D - 8, 10), legMat);
      bar.rotation.x = Math.PI / 2; bar.position.set(x, -48, 0); this.scene.add(bar);
    });
    this.zoneCanvas = document.createElement('canvas');
    this.zoneCanvas.width = TEX_W; this.zoneCanvas.height = TEX_H;
    this.zoneTex = new THREE.CanvasTexture(this.zoneCanvas);
    this.zoneTex.colorSpace = THREE.SRGBColorSpace; this.zoneTex.anisotropy = 8;
    this.topMat.map = this.zoneTex;
    this.setDesk('bench');
  }

  setDesk(desk = 'bench') {
    const id = ['bench', 'library', 'lab'].includes(desk) ? desk : 'bench';
    if (!this.deskCache[id]) {
      this.deskCache[id] = {
        col: paintBench('color', id),
        bmp: paintBench('bump', id),
        rgh: paintBench('rough', id),
      };
    }
    const d = this.deskCache[id];
    this.desk = id;
    this.baseCanvas = d.col.canvas;
    this.benchTex = d.col.tex;
    this.topMat.bumpMap = d.bmp.tex;
    this.topMat.roughnessMap = d.rgh.tex;
    this.topMat.clearcoat = id === 'library' ? 0.65 : id === 'lab' ? 0.25 : 0.48;
    this.topMat.bumpScale = id === 'lab' ? 0.9 : 1.9;
    this.topMat.needsUpdate = true;
    this.benchWoodMat.color.setHex(id === 'lab' ? 0x161a1e : id === 'library' ? 0x36190c : 0x4d2610);
    this.benchRimMat.color.setHex(id === 'lab' ? 0x22282e : id === 'library' ? 0x4b2311 : 0x623418);
    this.layoutId = -1;
    paintZones(this.baseCanvas, this.zoneCanvas, this.zoneTex, []);
  }

  buildRoom() {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: 0x20262a, roughness: 0.85 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -62; floor.receiveShadow = true; this.scene.add(floor);
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d'); const R = mulberry(3);
    g.fillStyle = '#9a5a2c'; g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(60,24,8,${0.05 + R() * 0.15})`; g.lineWidth = 1; const y = R() * 128; g.beginPath(); g.moveTo(0, y); g.lineTo(256, y + (R() - 0.5) * 6); g.stroke(); }
    const dt = new THREE.CanvasTexture(c); dt.colorSpace = THREE.SRGBColorSpace;
    const deskMat = new THREE.MeshStandardMaterial({ map: dt, roughness: 0.45, color: 0xcfa27a });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x26483b, roughness: 0.45, metalness: 0.4 });
    const bookCols = [0x9e2b25, 0x264b8c, 0xd8c39a, 0x2d6a4f];
    const desk = (x, z, withProps = false) => {
      const grp = new THREE.Group();
      const t = new THREE.Mesh(new THREE.BoxGeometry(W, 3, D), deskMat); t.position.y = -1.6; t.castShadow = true; t.receiveShadow = true; grp.add(t);
      [[-W / 2 + 4, -D / 2 + 4], [W / 2 - 4, -D / 2 + 4], [-W / 2 + 4, D / 2 - 4], [W / 2 - 4, D / 2 - 4]].forEach(([lx, lz]) => {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 60, 8), legMat); l.position.set(lx, -33, lz); grp.add(l);
      });
      // bench / chair back behind desk
      const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(W * 0.82, 1.8, 12), deskMat);
      benchSeat.position.set(0, -18, D / 2 + 12); grp.add(benchSeat);
      const benchBack = new THREE.Mesh(new THREE.BoxGeometry(W * 0.82, 7, 1.6), deskMat);
      benchBack.position.set(0, -4, D / 2 + 17); grp.add(benchBack);
      if (withProps) {
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(22, 2.2, 16), new THREE.MeshStandardMaterial({ color: bookCols[Math.abs(Math.round(x + z)) % bookCols.length], roughness: 0.7 }));
        b1.position.set(-14, 1.1, -4); b1.rotation.y = 0.14; grp.add(b1);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(19, 1.6, 14), new THREE.MeshStandardMaterial({ color: 0xe9e1cf, roughness: 0.8 }));
        b2.position.set(-13, 3.0, -3.5); b2.rotation.y = -0.08; grp.add(b2);
      }
      grp.position.set(x, 0, z); this.scene.add(grp);
    };
    for (const z of [-78, -160]) for (const x of [-104, 0, 104]) desk(x, z, z === -78 && x !== 0);
    for (const z of [78]) for (const x of [-104, 104]) desk(x, z, x < 0);
    desk(-104, 0, true); desk(104, 0, false);
    // back wall and blackboard with wooden frame
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(900, 260), new THREE.MeshStandardMaterial({ color: 0x4b5b54, roughness: 0.9 }));
    wall.position.set(0, 60, -320); this.scene.add(wall);
    const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(248, 98, 3), new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.6 }));
    boardFrame.position.set(0, 70, -319.5); this.scene.add(boardFrame);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(240, 90), new THREE.MeshStandardMaterial({ color: 0x1d382f, roughness: 0.82 }));
    board.position.set(0, 70, -317.8); this.scene.add(board);
  }

  buildLights() {
    this.scene.add(new THREE.HemisphereLight(0xfff0dc, 0x4a3320, 0.9));
    const sun = new THREE.DirectionalLight(0xfff1de, 2.2);
    sun.position.set(-34, 96, 38);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -58; sc.right = 58; sc.top = 36; sc.bottom = -36; sc.near = 20; sc.far = 220;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 4;
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0xbfd4ff, 0.5);
    fill.position.set(50, 40, -20); this.scene.add(fill);
  }

  buildAim() {
    this.aim = new THREE.Group(); this.aim.visible = false; this.aim.renderOrder = 10;
    const mat = new THREE.MeshBasicMaterial({ color: 0xff4b3a, transparent: true, opacity: 0.92, depthWrite: false });
    this.aimMat = mat;
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, depthWrite: false });
    this.aimWhiteMat = whiteMat;
    const arcMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.36, depthWrite: false });
    this.aimArcMat = arcMat;
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xff3e2f, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
    this.aimConeMat = coneMat;

    // Subtle directional power cone starting cleanly outside pen body
    const coneShape = new THREE.Shape();
    coneShape.moveTo(2.0, 0.18);
    coneShape.lineTo(24, 2.3);
    coneShape.lineTo(24, -2.3);
    coneShape.lineTo(2.0, -0.18);
    coneShape.closePath();
    const coneGeo = new THREE.ShapeGeometry(coneShape); coneGeo.rotateX(-Math.PI / 2);
    this.aimCone = new THREE.Mesh(coneGeo, coneMat); this.aimCone.renderOrder = 9; this.aim.add(this.aimCone);

    // Crisp minimal trajectory dots + slender arrowhead
    this.aimDots = [];
    const dg = new THREE.CircleGeometry(0.22, 12); dg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(dg, whiteMat); m.renderOrder = 10; this.aim.add(m); this.aimDots.push(m); }
    const shape = new THREE.Shape(); shape.moveTo(1.6, 0); shape.lineTo(-1.0, 0.95); shape.lineTo(-0.35, 0); shape.lineTo(-1.0, -0.95); shape.closePath();
    const hg = new THREE.ShapeGeometry(shape); hg.rotateX(-Math.PI / 2);
    this.aimHead = new THREE.Mesh(hg, mat); this.aimHead.renderOrder = 10; this.aim.add(this.aimHead);

    // Thin hairline pull tension line & drag ring
    const lineGeo = new THREE.PlaneGeometry(1, 0.1); lineGeo.rotateX(-Math.PI / 2);
    this.aimPullLine = new THREE.Mesh(lineGeo, whiteMat); this.aimPullLine.renderOrder = 10; this.aim.add(this.aimPullLine);
    const rg = new THREE.RingGeometry(0.72, 0.9, 28); rg.rotateX(-Math.PI / 2);
    this.aimRing = new THREE.Mesh(rg, whiteMat); this.aimRing.renderOrder = 10; this.aim.add(this.aimRing);
    const cg = new THREE.CircleGeometry(0.24, 14); cg.rotateX(-Math.PI / 2);
    this.aimHandleDot = new THREE.Mesh(cg, whiteMat); this.aimHandleDot.renderOrder = 10; this.aim.add(this.aimHandleDot);

    // Delicate thin angle / spin arc around the pen center
    const arcGeo = new THREE.RingGeometry(4.6, 4.78, 40, 1, -Math.PI * 0.42, Math.PI * 0.84);
    arcGeo.rotateX(-Math.PI / 2);
    this.aimArc = new THREE.Mesh(arcGeo, arcMat); this.aimArc.renderOrder = 10; this.aim.add(this.aimArc);
    const tickGeo = new THREE.CircleGeometry(0.3, 12); tickGeo.rotateX(-Math.PI / 2);
    this.aimArcTick = new THREE.Mesh(tickGeo, mat); this.aimArcTick.renderOrder = 11; this.aim.add(this.aimArcTick);

    this.aim.position.y = 0.16;
    this.scene.add(this.aim);
    // turn glow under the active pen
    this.glowTex = glowTexture();
    this.glows = [0, 1].map(() => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.06; m.renderOrder = 2; this.scene.add(m); return m;
    });
  }

  buildEffects() {
    this.rings = [];
    const rg = new THREE.RingGeometry(0.8, 1, 40); rg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      m.position.y = 0.1; m.visible = false; this.scene.add(m); this.rings.push({ m, t: 1, max: 6 });
    }
    // confetti
    const N = 160;
    this.confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 0.5), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N);
    this.confetti.visible = false; this.confetti.frustumCulled = false;
    const cols = [0xff3b2f, 0xffd23f, 0x2f6bff, 0xffffff, 0x38d39f, 0xff7ab8];
    this.cData = [];
    for (let i = 0; i < N; i++) {
      this.confetti.setColorAt(i, new THREE.Color(cols[i % cols.length]));
      this.cData.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, s: 0 });
    }
    this.confetti.instanceColor.needsUpdate = true;
    this.scene.add(this.confetti);
    this.confettiT = 0;
    this.dummy = new THREE.Object3D();
    // showcase pen for the picker
    this.showcase = new THREE.Group(); this.showcase.visible = false; this.scene.add(this.showcase);
  }

  // ----- public API -----
  setPens(defs) {
    defs.forEach((d, i) => {
      if (this.penDefs[i] && this.penDefs[i].id === d.id) return;
      if (this.penMeshes[i]) this.scene.remove(this.penMeshes[i]);
      const m = buildPen(d);
      m.userData.def = d;
      this.penMeshes[i] = m; this.penDefs[i] = d; this.scene.add(m);
      this.glows[i].scale.set(d.L + 5, 7, 1);
    });
  }

  setShowcase(def) {
    this.showcase.clear();
    if (!def) { this.showcase.visible = false; return; }
    const p = buildPen(def);
    p.scale.setScalar(2.5);
    this.showcase.add(p);
    this.showcase.userData.len = def.L * 2.5;
    this.showcase.visible = this.mode === 'pick';
    this.showcase.position.set(0, def.r * 2.5 * 1.1, 0);
  }

  setMode(mode) {
    this.mode = mode;
    this.showcase.visible = mode === 'pick' && this.showcase.children.length > 0;
    this.penMeshes.forEach((m) => { if (m) m.visible = mode !== 'pick'; });
    this.aim.visible = false;
    this.computeCamera();
  }

  setFlip(f) { this.flip = f; this.computeCamera(); }

  setTopView(v) { this.topView = !!v; this.computeCamera(); }

  applyLayout(obstacles, zones, id) {
    if (id === this.layoutId) return;
    this.layoutId = id;
    paintZones(this.baseCanvas, this.zoneCanvas, this.zoneTex, zones || []);
    this.obstacleGroup.clear();
    for (const o of obstacles || []) {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(o.r, o.r * 1.03, 2.2, 36), new THREE.MeshStandardMaterial({ color: 0xf3eee4, roughness: 0.7 }));
      body.position.y = 1.1; body.castShadow = true; body.receiveShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(o.r * 1.035, o.r * 1.05, 0.9, 36), new THREE.MeshStandardMaterial({ color: 0x2f5fe0, roughness: 0.6 }));
      band.position.y = 0.7; band.castShadow = true;
      const top = new THREE.Mesh(new THREE.CircleGeometry(o.r * 0.7, 28), new THREE.MeshStandardMaterial({ color: 0xff8fa8, roughness: 0.8 }));
      top.rotation.x = -Math.PI / 2; top.position.y = 2.22;
      grp.add(body, band, top); grp.position.set(o.x, 0, o.z); grp.rotation.y = o.rot || 0;
      this.obstacleGroup.add(grp);
    }
  }

  computeCamera() {
    const asp = this.aspect, tanV = Math.tan((this.camera.fov * Math.PI) / 360), tanH = tanV * asp;
    const s = this.flip ? -1 : 1;
    if (this.mode === 'pick') {
      const len = this.showcase.userData.len || 38;
      const elev = (30 * Math.PI) / 180;
      const dist = Math.max((len * 0.5 * 1.9) / tanH, 60);
      this.tPos.set(0, dist * Math.sin(elev) + 1, dist * Math.cos(elev));
      this.tLook.set(0, 0, dist * 0.12);
    } else {
      const elev = (this.mode === 'game' && this.topView)
        ? (84 * Math.PI) / 180
        : lerp(56, 76, clamp((1.25 - asp) / 0.75, 0, 1)) * Math.PI / 180;
      const dw = (W / 2 * 1.14) / tanH;
      const dd = (D / 2 * Math.sin(elev) * 1.5 + 4 * Math.cos(elev)) / tanV;
      let dist = Math.max(dw, dd);
      let e = elev;
      if (this.mode === 'menu') { dist *= 0.92; e = (50 * Math.PI) / 180; }
      if (this.mode === 'game' && this.topView) dist *= 0.96;
      this.tPos.set(0, dist * Math.sin(e), s * dist * Math.cos(e));
      this.tLook.set(0, 0, this.mode === 'game' && this.topView ? 0 : s * 1.5);
    }
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const w = Math.max(1, Math.floor(r.width)), h = Math.max(1, Math.floor(r.height));
    this.renderer.setSize(w, h, false);
    this.aspect = w / h;
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
    this.computeCamera();
  }

  snapCamera() { this.camPos.copy(this.tPos); this.camLook.copy(this.tLook); }

  pointerToBench(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit) ? { x: hit.x, z: hit.z } : null;
  }

  project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    const r = this.canvas.getBoundingClientRect();
    return { x: (v.x * 0.5 + 0.5) * r.width, y: (-v.y * 0.5 + 0.5) * r.height, visible: v.z < 1 };
  }

  shake(a) { this.shakeAmt = Math.max(this.shakeAmt, a); }

  ring(x, z, color = 0xffffff, max = 6) {
    const r = this.rings.find((q) => q.t >= 1) || this.rings[0];
    r.t = 0; r.max = max; r.m.position.set(x, 0.1, z); r.m.material.color.setHex(color); r.m.visible = true;
  }

  celebrate() {
    this.confettiT = 4.5; this.confetti.visible = true;
    this.cData.forEach((c) => {
      c.x = (Math.random() - 0.5) * 70; c.y = 40 + Math.random() * 30; c.z = (Math.random() - 0.5) * 40;
      c.vx = (Math.random() - 0.5) * 6; c.vy = -(6 + Math.random() * 10); c.vz = (Math.random() - 0.5) * 6;
      c.rx = Math.random() * 6; c.ry = Math.random() * 6; c.s = 0.7 + Math.random() * 0.8;
    });
  }

  rotateShowcase(dx, dy) { this.showcaseRot.y += dx * 0.01; this.showcaseRot.x += dy * 0.01; this.showcaseRot.vy = dx * 0.01; }

  // ----- per-frame -----
  sync(view, dt, turnColorMine) {
    this.clock += dt;
    const pens = view ? view.pens : null;
    const isIntro1 = this.mode === 'game' && view && view.phase === 'intro' && view.round === 1;
    const introP = isIntro1 ? clamp(1 - (view.phaseT || 0) / (view.introDur || 2.8), 0, 1) : 1;
    const penSettle = isIntro1 ? Math.max(0, 1 - introP / 0.22) : 0;

    let fallenPen = null;
    if (pens && this.mode !== 'pick') {
      pens.forEach((p, i) => {
        const mesh = this.penMeshes[i]; if (!mesh) return;
        const r = this.penDefs[i].r * 1.1;
        let y = r + p.lift * r * 2.3 + penSettle * penSettle * 3.6;

        if (p.fallen) {
          if (!fallenPen || p.fallT < fallenPen.fallT) fallenPen = p;
          const g = 320;
          const fallY = r + p.lift * r * 2.3 - 0.5 * g * p.fallT * p.fallT;
          const floorY = -61.5 + r;
          if (fallY <= floorY) {
            const tHit = Math.sqrt(Math.max(0, (r - floorY) * 2 / g));
            const dtHit = Math.max(0, p.fallT - tHit);
            y = floorY + Math.abs(Math.sin(dtHit * 11)) * 2.4 * Math.exp(-dtHit * 3.8);
          } else {
            y = fallY;
          }
        }
        mesh.visible = y > -70;
        mesh.position.set(p.x, y, p.z);

        if (p.fallen) {
          let nx = p.fallNx || 0, nz = p.fallNz || 0;
          if (nx === 0 && nz === 0) {
            if (Math.abs(p.x) / (W / 2) >= Math.abs(p.z) / (D / 2)) nx = Math.sign(p.x) || 1;
            else nz = Math.sign(p.z) || 1;
          }
          // Pitch/tumble over the exact edge the pen fell from
          this._fallAxis.set(nz, 0, -nx).normalize();
          const tumble = Math.min(Math.PI * 1.35, p.fallT * 3.4);
          this._qFall.setFromAxisAngle(this._fallAxis, tumble);
          this._euler.set(0, -p.a, 0);
          this._qFlat.setFromEuler(this._euler);
          mesh.quaternion.multiplyQuaternions(this._qFall, this._qFlat);
        } else {
          // Subtle overhang wobble if balancing right near the bench edge
          const edgeD = Math.min(W / 2 - Math.abs(p.x), D / 2 - Math.abs(p.z));
          const wobble = edgeD < 1.8 ? Math.sin(this.clock * 14) * 0.025 * (1.8 - edgeD) : 0;
          mesh.rotation.set(0, -p.a, p.lift * 0.06 + wobble);
        }

        const g = this.glows[i];
        const active = view.phase === 'aim' && view.turn === i;
        g.position.set(p.x, 0.07, p.z); g.rotation.z = p.a;
        g.material.opacity = active ? 0.42 + Math.sin(this.clock * 5) * 0.14 : 0;
        g.material.color.setHex(i === turnColorMine ? 0xffe27a : 0xff6a5a);
      });
      this.showAim(view.aim, pens);
    } else {
      this.aim.visible = false;
      this._aimHandleWorld = null;
      this.glows.forEach((g) => { g.material.opacity = 0; });
    }

    // showcase spin
    if (this.mode === 'pick' && this.showcase.children.length) {
      const sr = this.showcaseRot;
      if (!sr.dragging) { sr.y += (0.35 * dt) + sr.vy; sr.vy *= 0.92; }
      this.showcase.rotation.y = Math.sin(this.clock * 0.5) * 0.3 + sr.y;
      this.showcase.rotation.x = Math.sin(this.clock * 0.7) * 0.04 + sr.x * 0.5;
      this.showcase.children[0].rotation.x = this.clock * 0.6;
    }

    // idle sway in menu
    if (this.mode === 'menu') {
      this.camera.userData.sway = Math.sin(this.clock * 0.25) * 6;
    } else this.camera.userData.sway = 0;

    // camera motion: Round 1 cinematic tabletop sweep, fall tracking, or standard easing
    if (isIntro1) {
      const s = this.flip ? -1 : 1;
      const t = introP * introP * (3 - 2 * introP);
      const startPos = new THREE.Vector3(-s * 24, 9.2, s * 34);
      const startLook = new THREE.Vector3(s * 3, 1.2, -s * 12);
      const arcLift = Math.sin(introP * Math.PI) * 8;
      this.camPos.lerpVectors(startPos, this.tPos, t);
      this.camPos.y += arcLift;
      this.camLook.lerpVectors(startLook, this.tLook, t);
      this.camera.position.copy(this.camPos);
    } else {
      let targetPos = this.tPos;
      let targetLook = this.tLook;
      if (fallenPen && (view.phase === 'moving' || view.phase === 'result') && fallenPen.fallT < 2.2) {
        const track = clamp(fallenPen.fallT * 2.2, 0, 1);
        targetLook = this.tLook.clone().lerp(new THREE.Vector3(fallenPen.x * 0.45, -10 * Math.min(1, fallenPen.fallT), fallenPen.z * 0.45), track * 0.75);
        targetPos = this.tPos.clone().lerp(new THREE.Vector3(fallenPen.x * 0.35, Math.max(28, this.tPos.y * 0.76), this.tPos.z * 0.88 + fallenPen.z * 0.2), track * 0.65);
      }
      const k = 1 - Math.exp(-dt * 3.8);
      this.camPos.lerp(targetPos, k); this.camLook.lerp(targetLook, k);
      this.camera.position.copy(this.camPos);
      this.camera.position.x += this.camera.userData.sway;
    }

    if (this.shakeAmt > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeAmt;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeAmt;
      this.shakeAmt *= Math.pow(0.0008, dt);
    }
    this.camera.lookAt(this.camLook);

    // effect rings
    for (const r of this.rings) {
      if (r.t >= 1) { r.m.visible = false; continue; }
      r.t = Math.min(1, r.t + dt * 2.6);
      const s = 0.8 + r.t * r.max; r.m.scale.set(s, 1, s); r.m.material.opacity = (1 - r.t) * 0.8;
    }
    // confetti
    if (this.confettiT > 0) {
      this.confettiT -= dt;
      this.cData.forEach((c, i) => {
        c.vy -= 6 * dt; c.x += c.vx * dt; c.y += c.vy * dt * 1.2; c.z += c.vz * dt; c.rx += dt * 5; c.ry += dt * 3;
        this.dummy.position.set(c.x, Math.max(c.y, 0.2), c.z); this.dummy.rotation.set(c.rx, c.ry, 0); this.dummy.scale.setScalar(c.s);
        this.dummy.updateMatrix(); this.confetti.setMatrixAt(i, this.dummy.matrix);
      });
      this.confetti.instanceMatrix.needsUpdate = true;
      if (this.confettiT <= 0) this.confetti.visible = false;
    }
    this.renderer.render(this.scene, this.camera);
  }

  showAim(aim, pens) {
    if (!aim || !pens) { this.aim.visible = false; this._aimHandleWorld = null; return; }
    const p = pens[aim.p];
    const h = this.penDefs[aim.p].L / 2;
    const ox = p.x + Math.cos(p.a) * aim.u * h, oz = p.z + Math.sin(p.a) * aim.u * h;
    const power = clamp(aim.power, 0, 1);
    this.aim.visible = true;
    this.aim.position.set(ox, 0.16, oz);
    const dx = Math.cos(aim.phi), dz = Math.sin(aim.phi);
    this.aimMat.color.setHSL(0.08 - 0.07 * power, 0.96, 0.56);

    // Subtle translucent power cone
    const reach = 3.5 + power * 29;
    const coneScale = (reach + 0.5) / 24;
    this.aimCone.rotation.y = -aim.phi;
    this.aimCone.scale.set(coneScale, 1, 0.5 + power * 0.45);
    this.aimConeMat.color.setHSL(0.04 - 0.03 * power, 0.95, 0.52);
    this.aimConeMat.opacity = 0.08 + power * 0.18;
    this.aimCone.visible = power > 0.04;

    // Dotted trajectory + slender arrowhead
    this.aimDots.forEach((d, i) => {
      const t = (i + 1) / this.aimDots.length;
      d.position.set(dx * reach * t, 0, dz * reach * t);
      d.scale.setScalar(0.75 + t * 0.35);
      d.visible = reach * t > 2.8;
    });
    this.aimHead.position.set(dx * (reach + 1.4), 0, dz * (reach + 1.4));
    this.aimHead.rotation.y = -aim.phi;
    this.aimHead.visible = power > 0.03;

    // Hairline pull tension line & drag handle ring
    const pullDist = 2.6 + power * 18;
    const hx = -dx * pullDist, hz = -dz * pullDist;
    this.aimPullLine.position.set(hx * 0.5, 0, hz * 0.5);
    this.aimPullLine.rotation.y = -aim.phi;
    this.aimPullLine.scale.set(pullDist, 1, 1);
    this.aimRing.position.set(hx, 0, hz);
    this.aimHandleDot.position.set(hx, 0, hz);
    this._aimHandleWorld = { x: ox + hx, y: 0.4, z: oz + hz };

    // Subtle angle / spin arc around pen center
    this.aimArc.position.set(p.x - ox, 0, p.z - oz);
    this.aimArc.rotation.y = -aim.phi;
    const tickAngle = aim.phi + (aim.u || 0) * 0.65;
    this.aimArcTick.position.set(p.x - ox + Math.cos(tickAngle) * 4.69, 0.02, p.z - oz + Math.sin(tickAngle) * 4.69);
  }

  getAimHandleScreen() {
    if (!this._aimHandleWorld) return null;
    return this.project(this._aimHandleWorld.x, this._aimHandleWorld.y, this._aimHandleWorld.z);
  }
}
