// Sleek, true-to-life 3D models for 10 iconic school pens (capped, slender proportions).
// Local +X = capped front end (smooth lathe cap + slim contoured clip); -X = flush/rounded tail plug.
import * as THREE from 'three';

function cyl(r0, r1, len, x, mat, seg = 28) {
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1);
  g.rotateZ(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.x = x;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function lathe(pts, x, mat, seg = 28) {
  const vecs = pts.map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(vecs, seg);
  g.rotateZ(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.x = x;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function std(color, o = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.05, envMapIntensity: 1.0, ...o });
}

function phys(color, o = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, metalness: 0.0, clearcoat: 0.65, clearcoatRoughness: 0.14, envMapIntensity: 1.05, ...o });
}

function barrelTex({ bg, fg = '#ffffff', accent = '#1c4ed8', text = '', sub = '', kind = 'plain' }) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 512);

  if (kind === 'butterflow') {
    g.fillStyle = 'rgba(255,255,255,0.22)';
    for (const cx of [128, 384]) {
      g.beginPath(); g.ellipse(cx, 256, 28, 200, 0, 0, Math.PI * 2); g.fill();
    }
  } else if (kind === 'trimax') {
    g.fillStyle = '#c8ced8'; g.fillRect(0, 42, 512, 24);
    g.fillStyle = '#1d4fc4'; g.fillRect(0, 66, 512, 12);
  } else if (kind === 'writometer') {
    g.fillStyle = 'rgba(20,55,140,0.85)';
    for (let y = 70; y <= 430; y += 36) {
      for (const cx of [128, 384]) {
        g.fillRect(cx - 26, y, 18, 2.5);
        g.fillRect(cx - 16, y + 18, 10, 2);
      }
    }
  } else if (kind === 'pilotv5') {
    g.fillStyle = '#182238';
    for (const cx of [128, 384]) g.fillRect(cx - 10, 120, 20, 88);
    g.fillStyle = '#1d47a8'; g.fillRect(0, 46, 512, 12);
  } else if (kind === 'racergel') {
    g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(0, 56, 512, 10);
    g.fillStyle = '#d4d8df'; g.fillRect(0, 66, 512, 14);
  } else if (kind === 'luxor') {
    g.fillStyle = accent; g.fillRect(0, 38, 512, 14);
    g.fillStyle = '#d12c22'; g.fillRect(0, 56, 512, 8);
  } else if (kind === 'vector') {
    for (let y = 0; y < 512; y += 4) {
      g.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
      g.fillRect(0, y, 512, 2);
    }
  }

  if (text) {
    for (const cx of [128, 384]) {
      g.save();
      g.translate(cx, 256);
      g.rotate(-Math.PI / 2);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = fg;
      g.font = '700 26px "Barlow Condensed", "Arial Narrow", sans-serif';
      g.fillText(text, 0, sub ? -9 : 0);
      if (sub) {
        g.font = '600 15px "Barlow", sans-serif';
        g.globalAlpha = 0.85;
        g.fillText(sub, 0, 15);
      }
      g.restore();
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function buildPen(def) {
  const { L, r, c, style } = def;
  const g = new THREE.Group();
  const R = r; // true slender 1:1 radius matching physics

  const chrome = std(0xd4d9e1, { metalness: 0.92, roughness: 0.16 });
  const gold = std(0xdab254, { metalness: 0.92, roughness: 0.18 });
  const gripMat = std(c.grip, { roughness: style === 'vector' || style === 'reynolds045' ? 0.32 : 0.78 });
  const capMat = phys(c.cap, {
    roughness: style === 'vector' ? 0.22 : style === 'trimax' ? 0.28 : 0.18,
    metalness: style === 'vector' ? 0.86 : 0.02,
    transparent: style === 'gripper' || style === 'writometer',
    opacity: style === 'gripper' || style === 'writometer' ? 0.86 : 1.0,
  });
  const isMetalClip = [0xd8b154, 0xd0d4dc, 0xcfd4dc, 0xc9ced6].includes(c.clip);
  const clipMat = std(c.clip, { metalness: isMetalClip ? 0.9 : 0.05, roughness: 0.22 });

  const plugLen = style === 'nataraj' || style === 'reynolds045' ? 0.45 : style === 'vector' ? 0.22 : 0.75;
  const capLen = style === 'vector' ? 4.9 : style === 'trimax' ? 4.4 : style === 'pilotv5' ? 4.3 : 4.1;
  const gripVis = ['butterflow', 'gripper', 'racergel', 'trimax'].includes(style) ? 1.7 : 0;

  const tailX = -L / 2;
  const barrelStart = tailX + plugLen;
  const capStart = L / 2 - capLen;
  const gripStart = capStart - gripVis;
  const barrelEnd = gripStart;
  const barrelLen = barrelEnd - barrelStart;
  const bx = barrelStart + barrelLen / 2;
  const segs = style === 'nataraj' ? 6 : 28;

  // --- 1. Sculpted Lathe Tail End-Plug (-X, sleek flush finish) ---
  g.add(lathe([
    [0, 0],
    [R * 0.72, 0.04],
    [R * 0.88, 0.18],
    [R * 0.93, plugLen],
  ], tailX, capMat, style === 'nataraj' ? 6 : 24));

  // --- 2. Slender Tapered Barrel ---
  let barrelMat;
  if (style === 'butterflow') {
    barrelMat = phys(0xffffff, { map: barrelTex({ bg: '#62b4f2', fg: '#ffffff', text: 'Butterflow', sub: 'CELLO', kind: 'butterflow' }), transparent: true, opacity: 0.82 });
  } else if (style === 'reynolds045') {
    barrelMat = phys(0xffffff, { map: barrelTex({ bg: '#f4f2ea', fg: '#1649c4', text: 'Reynolds', sub: '045 FINE CARBURE' }) });
  } else if (style === 'gripper') {
    barrelMat = phys(0xffffff, { map: barrelTex({ bg: '#5a687a', fg: '#e2ecfa', text: 'CELLO GRIPPER' }), transparent: true, opacity: 0.62 });
  } else if (style === 'racergel') {
    barrelMat = phys(0xffffff, { map: barrelTex({ bg: '#2b5cd6', fg: '#ffffff', text: 'RACER GEL', sub: 'REYNOLDS', kind: 'racergel' }), transparent: true, opacity: 0.8 });
  } else if (style === 'trimax') {
    barrelMat = phys(0xffffff, { map: barrelTex({ bg: '#454c5c', fg: '#ffffff', text: 'TRIMAX', sub: 'REYNOLDS', kind: 'trimax' }), transparent: true, opacity: 0.82 });
  } else if (style === 'pilotv5') {
    barrelMat = phys(0xffffff, { map: barrelTex({ bg: '#e6e8ec', fg: '#16264d', text: 'PILOT', sub: 'Hi-Tecpoint V5', kind: 'pilotv5' }) });
  } else if (style === 'writometer') {
    barrelMat = phys(0xffffff, { map: barrelTex({ bg: '#e4eef7', fg: '#143c9c', text: 'Writo-meter', sub: 'FLAIR', kind: 'writometer' }), transparent: true, opacity: 0.6 });
  } else if (style === 'vector') {
    barrelMat = std(0xffffff, { map: barrelTex({ bg: '#c4c9d1', fg: '#1b1d22', text: 'PARKER', kind: 'vector' }), metalness: 0.86, roughness: 0.22 });
  } else if (style === 'nataraj') {
    barrelMat = phys(0xeef4fb, { transparent: true, opacity: 0.38, roughness: 0.12 });
  } else {
    barrelMat = phys(0xffffff, { map: barrelTex({ bg: '#f2efe6', fg: '#1b45a8', text: 'Luxor', sub: 'FINE WRITER', kind: 'luxor' }) });
  }
  g.add(cyl(R * 0.93, R * 0.96, barrelLen, bx, barrelMat, segs));

  // Fine inner refill & inner nose insert for clear/translucent barrels
  if (['nataraj', 'butterflow', 'gripper', 'racergel', 'writometer', 'trimax'].includes(style)) {
    const refR = style === 'writometer' ? R * 0.40 : style === 'trimax' ? R * 0.34 : R * 0.17;
    g.add(cyl(refR, refR, barrelLen * 0.92, bx + 0.12, std(c.ink, { roughness: 0.38 }), 12));
    if (style === 'nataraj' || style === 'gripper' || style === 'writometer') {
      g.add(cyl(R * 0.36, R * 0.62, 1.3, barrelEnd - 0.55, std(c.cap, { roughness: 0.3 }), 16));
      g.add(cyl(R * 0.5, R * 0.5, 0.38, barrelStart + 0.18, std(c.cap, { roughness: 0.3 }), 16));
    }
  }

  // --- 3. Subtle Ribbed Grip Zone behind Cap ---
  if (gripVis > 0) {
    const gx = gripStart + gripVis / 2;
    g.add(cyl(R * 0.96, R * 0.98, gripVis, gx, gripMat, 24));
    for (let i = 0; i < 4; i++) {
      const rx = gripStart + 0.28 + (i * (gripVis - 0.56)) / 3;
      g.add(cyl(R * 1.005, R * 1.005, 0.11, rx, std(0x090b10, { roughness: 0.85, transparent: true, opacity: 0.32 }), 20));
    }
  }

  // --- 4. Smooth Sculpted Lathe Cap (+X) ---
  const lipR = R * 1.07;
  const bodyR = R * 1.03;
  const tipR = style === 'vector' ? R * 0.86 : style === 'trimax' || style === 'pilotv5' ? R * 0.8 : R * 0.62;
  g.add(lathe([
    [R * 0.96, 0],
    [lipR, 0.06],
    [lipR, 0.24],
    [bodyR, 0.32],
    [R * 0.98, capLen * 0.66],
    [R * 0.84, capLen * 0.86],
    [tipR, capLen * 0.96],
    [tipR * 0.45, capLen - 0.04],
    [0, capLen],
  ], capStart, capMat, style === 'reynolds045' ? 12 : 28));

  if (style === 'vector' || style === 'trimax' || style === 'pilotv5') {
    const bandMat = style === 'vector' ? gold : chrome;
    g.add(cyl(lipR * 1.01, lipR * 1.01, 0.16, capStart + 0.14, bandMat, 24));
    if (style === 'trimax' || style === 'pilotv5') {
      g.add(lathe([[0, 0], [tipR * 0.55, 0.04], [tipR * 0.2, 0.12], [0, 0.14]], L / 2 - 0.08, chrome, 18));
    }
  }

  // --- 5. Slender Contoured Pocket Clip ---
  const clipLen = capLen * 0.74;
  const clipShape = new THREE.Shape();
  clipShape.moveTo(0, 0);
  clipShape.lineTo(clipLen, 0.04);
  clipShape.lineTo(clipLen, 0.13);
  clipShape.lineTo(0.25, 0.11);
  clipShape.lineTo(0, 0.04);
  clipShape.closePath();
  const clipGeo = new THREE.ExtrudeGeometry(clipShape, {
    depth: R * 0.26,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  clipGeo.translate(-clipLen * 0.5, 0, -R * 0.13);
  const clip = new THREE.Mesh(clipGeo, clipMat);
  clip.position.set(L / 2 - clipLen * 0.55, R * 0.98, 0);
  clip.castShadow = true;
  g.add(clip);

  if (style === 'vector') {
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(R * 0.24, 0.56, 4), gold);
    arrow.rotation.z = Math.PI / 2;
    arrow.scale.set(1, 1, 0.35);
    arrow.position.set(capStart + 0.42, R * 1.06, 0);
    g.add(arrow);
  }

  return g;
}
