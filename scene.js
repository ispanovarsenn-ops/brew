/* Brew — 3D stage: physically-based glass vessels, liquid, steam, light */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = t => 1 - Math.pow(1 - t, 3);
const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

/* ───────── materials ───────── */
function makeMaterials() {
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.03, transmission: 1, thickness: 0.28, ior: 1.47,
    specularIntensity: 1, envMapIntensity: 1.6, attenuationColor: new THREE.Color('#fff1e0'), attenuationDistance: 4,
    side: THREE.DoubleSide
  });
  const smoke = glass.clone();
  smoke.attenuationColor = new THREE.Color('#9a9a9a'); smoke.attenuationDistance = 1.2; smoke.roughness = 0.14;
  return {
    glass, smoke,
    wood: new THREE.MeshPhysicalMaterial({ color: '#9a6236', roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    leather: new THREE.MeshStandardMaterial({ color: '#5a3018', roughness: 0.7 }),
    steel: new THREE.MeshStandardMaterial({ color: '#d6d3cf', metalness: 1, roughness: 0.22 }),
    alu: new THREE.MeshStandardMaterial({ color: '#b9b6b1', metalness: 1, roughness: 0.38 }),
    black: new THREE.MeshPhysicalMaterial({ color: '#141210', roughness: 0.45, clearcoat: 0.4 }),
    porcelain: new THREE.MeshPhysicalMaterial({ color: '#f3efe8', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 }),
    glaze: new THREE.MeshPhysicalMaterial({ color: '#2c2420', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.5, sheenColor: new THREE.Color('#6b4a2f') }),
    pedestal: new THREE.MeshPhysicalMaterial({ color: '#130b08', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.18 })
  };
}

const LIQ = {
  coffee: { body: '#4a1f07', top: '#d39448', emissive: '#3a1404' },
  oolong: { body: '#6a3206', top: '#8e4c10', emissive: '#2a1000' },
  sencha: { body: '#5f6d0e', top: '#7f8c22', emissive: '#151a00' },
  matcha: { body: '#4f6d1c', top: '#7f9e36', emissive: '#0d1600' }
};

/* ───────── geometry helpers ───────── */
const lathe = (pts, seg = 72) => new THREE.LatheGeometry(pts.map(([r, y]) => V2(r, y)), seg);
function wall(outer, inner, mat, seg) {
  const pts = outer.concat(inner.slice().reverse());
  const m = new THREE.Mesh(lathe(pts, seg), mat);
  return m;
}
function radiusAt(inner, h) {
  for (let i = 1; i < inner.length; i++) {
    const [r0, y0] = inner[i - 1], [r1, y1] = inner[i];
    if (h <= y1) return lerp(r0, r1, y1 === y0 ? 1 : (h - y0) / (y1 - y0));
  }
  return inner[inner.length - 1][0];
}
function liquidGeom(inner, h, seg) {
  const k = 0.985;
  const pts = [V2(0, inner[0][1] + 0.004)];
  for (let i = 0; i < inner.length; i++) {
    const [r, y] = inner[i];
    if (y < h) pts.push(V2(Math.max(r * k, 0.0001), Math.max(y, inner[0][1] + 0.004)));
    else { pts.push(V2(radiusAt(inner, h) * k, h)); break; }
  }
  if (pts.length < 2) pts.push(V2(radiusAt(inner, h) * k, h));
  return new THREE.LatheGeometry(pts, seg);
}

/* ───────── vessels ───────── */
function buildVessel(id, M) {
  const g = new THREE.Group();
  let inner, full, elev = 12, seg = 72, top;

  switch (id) {
    case 'v60': {
      inner = [[0.2, 0.2], [0.93, 1.33]];
      g.add(wall([[0.25, 0.15], [0.98, 1.32], [1.05, 1.36]], [[0.2, 0.2], [0.93, 1.33], [1.0, 1.385]], M.glass));
      g.add(new THREE.Mesh(lathe([[0.2, 0.0], [0.82, 0.0], [0.85, 0.04], [0.82, 0.085], [0.27, 0.085], [0.25, 0.15], [0.2, 0.15], [0.2, 0.0]]), M.glass));
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.055, 18, 40, Math.PI * 1.15), M.glass);
      h.position.set(0.86, 0.78, 0); h.rotation.z = -Math.PI * 0.58; g.add(h);
      full = 1.15; top = 1.4; break;
    }
    case 'aeropress': {
      inner = [[0.44, 0.2], [0.44, 1.5]];
      g.add(wall([[0.5, 0.18], [0.5, 1.48], [0.64, 1.5], [0.64, 1.56]], [[0.44, 0.2], [0.44, 1.56]], M.smoke));
      g.add(new THREE.Mesh(lathe([[0.0, 0.0], [0.6, 0.0], [0.62, 0.05], [0.56, 0.22], [0.51, 0.22], [0.51, 0.18], [0.0, 0.18]]), M.black));
      const tick = new THREE.Mesh(new THREE.TorusGeometry(0.505, 0.006, 6, 64), M.steel);
      [0.55, 0.85, 1.15].forEach(y => { const t = tick.clone(); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); });
      full = 1.38; top = 1.56; break;
    }
    case 'french': {
      inner = [[0.0, 0.17], [0.58, 0.17], [0.6, 0.2], [0.6, 1.66]];
      g.add(wall([[0.0, 0.12], [0.62, 0.12], [0.645, 0.16], [0.645, 1.64], [0.67, 1.69]], [[0.0, 0.17], [0.58, 0.17], [0.6, 0.2], [0.6, 1.66], [0.63, 1.69]], M.glass));
      g.add(new THREE.Mesh(lathe([[0, 0], [0.71, 0], [0.73, 0.05], [0.71, 0.24], [0.665, 0.24], [0.665, 0.08], [0, 0.08]]), M.steel));
      [Math.PI / 2, -Math.PI / 2].forEach(a => {
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.42, 0.025), M.steel);
        s.position.set(Math.cos(a) * 0.665, 0.95, Math.sin(a) * 0.665); s.rotation.y = -a + Math.PI / 2; g.add(s);
      });
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.665, 0.03, 10, 72), M.steel); band.rotation.x = Math.PI / 2; band.position.y = 1.6; g.add(band);
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 18, 40, Math.PI), M.black);
      h.position.set(0.7, 0.98, 0); h.rotation.z = -Math.PI / 2; g.add(h);
      g.add(new THREE.Mesh(lathe([[0, 1.84], [0.4, 1.83], [0.69, 1.74], [0.69, 1.7], [0, 1.74]]), M.steel));
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.7, 16), M.steel); rod.position.y = 2.15; g.add(rod);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 16), M.black); knob.position.y = 2.52; g.add(knob);
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.03, 64), M.steel); plate.position.y = 1.62; g.add(plate);
      full = 1.5; top = 1.6; break;
    }
    case 'chemex': {
      inner = [[0.0, 0.06], [0.78, 0.06], [0.8, 0.09], [0.26, 0.94]];
      g.add(wall([[0, 0], [0.82, 0], [0.86, 0.045], [0.31, 0.95], [0.31, 1.05], [0.9, 1.95], [0.95, 2.0]],
        [[0, 0.06], [0.78, 0.06], [0.8, 0.09], [0.26, 0.95], [0.26, 1.05], [0.85, 1.96], [0.9, 2.01]], M.glass));
      g.add(new THREE.Mesh(lathe([[0.3, 0.7], [0.47, 0.78], [0.57, 1.0], [0.47, 1.22], [0.3, 1.3], [0.3, 0.7]]), M.wood));
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.575, 0.018, 8, 72), M.leather); tie.rotation.x = Math.PI / 2; tie.position.y = 1.0; g.add(tie);
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 12), M.wood); bead.position.set(0, 0.86, 0.6); g.add(bead);
      full = 0.62; top = 1.0; break;
    }
    case 'moka': {
      seg = 8; elev = 34;
      inner = [[0.0, 1.06], [0.4, 1.06], [0.52, 1.8]];
      g.add(new THREE.Mesh(lathe([[0, 0], [0.62, 0], [0.64, 0.03], [0.5, 0.9], [0, 0.9]], 8), M.alu));
      g.add(new THREE.Mesh(lathe([[0, 0.9], [0.43, 0.9], [0.45, 0.94], [0.45, 1.0], [0, 1.0]], 8), M.alu));
      g.add(wall([[0.0, 1.0], [0.44, 1.0], [0.57, 1.82], [0.59, 1.85]], [[0.0, 1.06], [0.4, 1.06], [0.53, 1.82], [0.55, 1.85]], M.alu, 8));
      const lidP = new THREE.Group(); lidP.position.set(0.56, 1.85, 0); lidP.rotation.z = -1.9;
      const lid = new THREE.Mesh(lathe([[0, 0.0], [0.59, 0.0], [0.52, 0.1], [0.14, 0.18], [0, 0.2]], 8), M.alu); lid.position.x = -0.56; lidP.add(lid);
      const nob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10), M.black); nob.position.set(-0.56, 0.22, 0); lidP.add(nob);
      g.add(lidP);
      const hd = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.12), M.black); hd.position.set(0.8, 1.62, 0); hd.rotation.z = -0.35; g.add(hd);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 4), M.alu); sp.position.set(-0.6, 1.78, 0); sp.rotation.z = Math.PI / 2.4; g.add(sp);
      full = 1.6; top = 1.8; break;
    }
    case 'gaiwan': {
      elev = 30;
      inner = [[0, 0.22], [0.32, 0.24], [0.76, 0.66], [0.88, 0.91]];
      g.add(new THREE.Mesh(lathe([[0, -0.02], [1.08, 0.0], [1.2, 0.07], [1.17, 0.09], [1.0, 0.05], [0, 0.04]]), M.porcelain));
      g.add(wall([[0, 0.05], [0.28, 0.05], [0.3, 0.15], [0.36, 0.17], [0.8, 0.65], [0.92, 0.9], [0.97, 0.94]],
        [[0, 0.22], [0.32, 0.24], [0.76, 0.66], [0.88, 0.91], [0.92, 0.95]], M.porcelain));
      const lidG = new THREE.Group();
      lidG.add(new THREE.Mesh(lathe([[0, 0.34], [0.16, 0.33], [0.6, 0.2], [0.9, 0.03], [0.87, 0.0], [0.58, 0.16], [0, 0.29]]), M.porcelain));
      const kn = new THREE.Mesh(lathe([[0, 0.34], [0.12, 0.34], [0.1, 0.42], [0.14, 0.46], [0, 0.47]]), M.porcelain); lidG.add(kn);
      lidG.position.set(0.15, 0.92, -0.62); lidG.rotation.x = -0.75; g.add(lidG);
      full = 0.78; top = 0.95; break;
    }
    case 'sencha': {
      elev = 16;
      inner = [[0, 0.06], [0.37, 0.07], [0.66, 0.28], [0.73, 0.6], [0.61, 0.97]];
      g.add(wall([[0, 0], [0.4, 0], [0.7, 0.25], [0.78, 0.6], [0.65, 1.0], [0.46, 1.12], [0.48, 1.16]],
        [[0, 0.06], [0.37, 0.07], [0.66, 0.28], [0.73, 0.6], [0.61, 0.97], [0.42, 1.1], [0.44, 1.15]], M.glass));
      g.add(new THREE.Mesh(lathe([[0, 1.24], [0.2, 1.22], [0.47, 1.16], [0.47, 1.13], [0.2, 1.18], [0, 1.2]]), M.glass));
      const kn = new THREE.Mesh(new THREE.SphereGeometry(0.08, 20, 12), M.wood); kn.position.y = 1.3; g.add(kn);
      const curve = new THREE.CatmullRomCurve3([V3(0.62, 0.35, 0), V3(0.92, 0.6, 0), V3(1.08, 0.92, 0), V3(1.2, 1.06, 0)]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.06, 14, false), M.glass));
      const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.095, 0.8, 24), M.wood);
      hd.rotation.x = Math.PI / 2 - 0.12; hd.position.set(0, 0.62, -1.1); g.add(hd);
      full = 0.92; top = 1.1; break;
    }
    case 'matcha': {
      elev = 34;
      inner = [[0, 0.2], [0.4, 0.22], [0.86, 0.5], [0.92, 0.92]];
      g.add(wall([[0, 0], [0.32, 0], [0.34, 0.1], [0.42, 0.13], [0.9, 0.46], [0.98, 0.9], [0.98, 0.96]],
        [[0, 0.2], [0.4, 0.22], [0.86, 0.5], [0.92, 0.92], [0.94, 0.96]], M.glaze));
      full = 0.62; top = 0.96; break;
    }
  }
  g.traverse(o => { if (o.isMesh) o.renderOrder = 1; });
  return { group: g, inner, full, elev, seg: seg === 8 ? 8 : 64, top };
}

/* ───────── textures ───────── */
function softDot(size = 64, inner = 'rgba(255,255,255,1)') {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); const gr = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, inner); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function backdrop() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024;
  const x = c.getContext('2d');
  const lg = x.createLinearGradient(0, 0, 0, 1024);
  lg.addColorStop(0, '#0e0806'); lg.addColorStop(0.5, '#1c110b'); lg.addColorStop(1, '#090504');
  x.fillStyle = lg; x.fillRect(0, 0, 512, 1024);
  const rg = x.createRadialGradient(256, 420, 0, 256, 420, 420);
  rg.addColorStop(0, 'rgba(150,86,44,0.55)'); rg.addColorStop(0.45, 'rgba(90,50,26,0.25)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = rg; x.fillRect(0, 0, 512, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function nameTexture(text) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 640;
  const x = c.getContext('2d');
  let size = 520;
  x.font = `700 ${size}px Unbounded, sans-serif`;
  const w = x.measureText(text).width;
  if (w > 1960) { size = Math.floor(size * 1960 / w); x.font = `700 ${size}px Unbounded, sans-serif`; }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const gr = x.createLinearGradient(0, 120, 0, 520);
  gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#d9c3ad');
  x.fillStyle = gr;
  x.fillText(text.toUpperCase(), 1024, 340);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/* ════════════════ STAGE ════════════════ */
export async function createStage(canvas, { onSwipe } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = backdrop();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const M = makeMaterials();

  // lights
  const key = new THREE.DirectionalLight('#ffd9b0', 2.4); key.position.set(2.5, 5, 3); scene.add(key);
  const rim = new THREE.DirectionalLight('#ff9a4a', 3.2); rim.position.set(-3, 2.5, -4); scene.add(rim);
  const rim2 = new THREE.DirectionalLight('#ffc48a', 2.0); rim2.position.set(3.5, 1.5, -3); scene.add(rim2);
  scene.add(new THREE.HemisphereLight('#6b4a33', '#0a0604', 0.6));

  // pedestal
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.5, 0.22, 96), M.pedestal);
  ped.position.y = -0.11; scene.add(ped);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.006, 6, 128), new THREE.MeshBasicMaterial({ color: '#c98a4e' }));
  edge.rotation.x = Math.PI / 2; edge.position.y = 0.0; scene.add(edge);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: softDot(128, 'rgba(0,0,0,0.55)'), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.003; scene.add(shadow);

  // method name behind the vessel (refracted by the glass)
  const nameMat = new THREE.MeshBasicMaterial({ color: '#000', alphaTest: 0.5, toneMapped: false });
  const nameMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.3125), nameMat);
  nameMesh.position.z = -1.9; scene.add(nameMesh);
  const NAME_ON = new THREE.Color('#7a4d30'), BG = new THREE.Color('#1c110b');
  let nameOn = 1, nameTarget = 1;

  // dust in the light
  const dustN = 70, dustPos = new Float32Array(dustN * 3), dustSpd = [];
  for (let i = 0; i < dustN; i++) { dustPos.set([(Math.random() - .5) * 5, Math.random() * 4 - .5, (Math.random() - .5) * 3 - 0.5], i * 3); dustSpd.push(0.03 + Math.random() * 0.08); }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.05, map: softDot(), color: '#e3a465', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  // steam
  const steamTex = softDot(128, 'rgba(255,255,255,1)');
  const steam = [];
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, color: '#fff4ea', transparent: true, opacity: 0, depthWrite: false }));
    s.userData = { life: Math.random(), speed: 0.16 + Math.random() * 0.14, x: (Math.random() - .5) * 0.6, drift: (Math.random() - .5) * 0.5, ph: Math.random() * 6 };
    scene.add(s); steam.push(s);
  }

  // pour stream
  const streamMat = new THREE.MeshPhysicalMaterial({ color: '#c9a37a', roughness: 0.05, transmission: 0, clearcoat: 1, transparent: true, opacity: 0.85 });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 1, 14, 1, true), streamMat);
  stream.visible = false; scene.add(stream);

  /* ── state ── */
  let cur = null, prev = null, swap = 1, swapDir = 0;
  let level = 0, levelTarget = 0.5, liquidDirty = true;
  let mode = 'home', pour = false, steamOn = false;
  let rotY = -0.35, rotVel = 0, dragging = false, autoSpin = true;
  const camState = { pos: V3(0, 1.5, 6), tgt: V3(0, 0.9, 0), pos2: V3(), tgt2: V3() };
  let firstFit = true;
  let pedScale = 1, pedTarget = 1;
  let fitArea = null; // free screen area in px {top, bottom} given by the UI
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function makeLiquid(v, kind) {
    const L = LIQ[kind];
    const body = new THREE.MeshPhysicalMaterial({ color: L.body, roughness: 0.18, clearcoat: 0.5, clearcoatRoughness: 0.1, emissive: L.emissive, emissiveIntensity: 1.1, envMapIntensity: 0.25 });
    const topM = new THREE.MeshPhysicalMaterial({ color: L.top, roughness: 0.4, clearcoat: 0.6, emissive: L.top, emissiveIntensity: 0.12, envMapIntensity: 0.4, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), body);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(1, v.seg === 8 ? 8 : 64), topM);
    cap.rotation.x = -Math.PI / 2; if (v.seg === 8) cap.rotation.z = Math.PI / 8 * 0;
    v.group.add(mesh, cap);
    streamMat.color.set(L.top);
    return { mesh, cap, body, topM };
  }

  function updateLiquid() {
    const v = cur; if (!v) return;
    const [, y0] = v.inner[0];
    const h = lerp(y0, v.full, level);
    v.liq.mesh.geometry.dispose();
    if (level < 0.01) { v.liq.mesh.visible = false; v.liq.cap.visible = false; return; }
    v.liq.mesh.visible = v.liq.cap.visible = true;
    v.liq.mesh.geometry = liquidGeom(v.inner, h, v.seg);
    const r = radiusAt(v.inner, h) * 0.985;
    v.liq.cap.position.y = h; v.liq.cap.scale.setScalar(r);
    v.surface = h;
  }

  function fitCamera(v, m, out) {
    const box = v.box;
    const h = Math.max(box.max.y - Math.min(box.min.y, 0), 1.2);
    const cy = (box.max.y + Math.min(box.min.y, 0)) / 2;
    let P = { home: [0.31, 0.41], dim: [0.31, 0.41], method: [0.27, 0.22], brew: [0.3, 0.42] }[m];
    const H = canvas.clientHeight || 1;
    if (fitArea && m !== 'dim') {
      // vessel + pedestal must sit inside the free area; perspective makes the pedestal rim reach lower
      const region = Math.max(40, fitArea.bottom - fitArea.top) / H;
      P = [region * 0.78, ((fitArea.top + fitArea.bottom) / 2) / H - region * 0.04];
    }
    const aspect = camera.aspect;
    const fovR = THREE.MathUtils.degToRad(camera.fov);
    let V = h / P[0];
    // keep both the vessel and its pedestal inside the screen (perspective makes the front rim wider)
    const wNeed = Math.max(box.max.x - box.min.x, pedTarget * 2 * 1.12) * 1.12;
    if (V * aspect < wNeed) V = wNeed / aspect;
    const d = V / (2 * Math.tan(fovR / 2));
    const ty = cy - (0.5 - P[1]) * V;
    const el = THREE.MathUtils.degToRad(m === 'brew' ? v.elev + 6 : v.elev);
    out.tgt2.set(0, ty, 0);
    out.pos2.set(0, ty + Math.sin(el) * d, Math.cos(el) * d);
    // name
    const nameW = Math.min(V * aspect * 1.18, 9);
    nameMesh.scale.set(nameW, nameW, 1);
    nameMesh.position.y = cy + 0.05;
  }

  function setMethod(method, dir = 0) {
    const v = buildVessel(method.id, M);
    v.kind = method.liquid; v.id = method.id;
    v.box = new THREE.Box3().setFromObject(v.group);
    v.liq = makeLiquid(v, method.liquid);
    prev && disposeGroup(prev.group);
    prev = cur; cur = v; swap = prev ? 0 : 1; swapDir = dir;
    scene.add(v.group);
    if (prev) { v.group.position.x = dir ? dir * 3.2 : 0; v.group.scale.setScalar(dir ? 1 : 0.001); }
    liquidDirty = true;
    if (dir === 0 && prev) { v.group.scale.setScalar(0.001); }
    // name
    nameMat.map?.dispose(); nameMat.map = nameTexture(method.name); nameMat.needsUpdate = true;
    // fit the pedestal to the vessel
    const bb = v.box;
    // size it from the vessel body, not the handle or spout
    const bodyR = Math.max(...v.inner.map(([r]) => r)) + 0.08;
    pedTarget = Math.min(1.4, Math.max(0.9, Math.max(bodyR * 1.3, Math.min(-bb.min.x, bb.max.x) * 1.05)));
    fitCamera(v, mode, camState);
    if (firstFit) { camState.pos.copy(camState.pos2); camState.tgt.copy(camState.tgt2); firstFit = false; }
    rotY = -0.35; autoSpin = true;
  }
  function disposeGroup(g) {
    scene.remove(g);
    g.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  }

  function setMode(m) {
    mode = m; nameTarget = m === 'home' ? 1 : 0;
    if (cur) fitCamera(cur, m, camState);
    running = true; idleFrames = 0; loop();
  }
  const setFitArea = area => { fitArea = area; if (cur) fitCamera(cur, mode, camState); running = true; loop(); };
  const setLevel = (v, instant) => { levelTarget = Math.max(0, Math.min(1, v)); if (instant) { level = levelTarget; liquidDirty = true; } };
  const setPour = on => { pour = on; };
  const setSteam = on => { steamOn = on; };

  /* ── input: drag to rotate + swipe ── */
  let sx = 0, lx = 0, st = 0;
  canvas.addEventListener('pointerdown', e => { dragging = true; autoSpin = false; sx = lx = e.clientX; st = performance.now(); canvas.setPointerCapture(e.pointerId); running = true; loop(); });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lx; lx = e.clientX;
    rotY += dx * 0.012; rotVel = dx * 0.012;
  });
  const end = e => {
    if (!dragging) return; dragging = false;
    const dx = e.clientX - sx, dt = performance.now() - st;
    if (mode === 'home' && Math.abs(dx) > 70 && dt < 450) onSwipe?.(dx < 0 ? 1 : -1);
    setTimeout(() => { autoSpin = true; }, 2500);
  };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  /* ── resize ── */
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (cur) fitCamera(cur, mode, camState);
    running = true; loop();
  }
  new ResizeObserver(resize).observe(canvas);

  /* ── loop ── */
  const clock = new THREE.Clock();
  let running = true, rafId = 0, idleFrames = 0;
  const perf = { t: 0, n: 0 };
  function loop() {
    if (rafId) return;
    rafId = requestAnimationFrame(frame);
  }
  function frame() {
    rafId = 0;
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;

    // vessel swap
    if (swap < 1) {
      swap = reduceMotion.matches ? 1 : Math.min(1, swap + dt / 0.75);
      const k = easeIO(swap);
      if (prev) {
        if (swapDir) { prev.group.position.x = -swapDir * 3.2 * k; prev.group.rotation.y += dt * 2; }
        prev.group.scale.setScalar(Math.max(0.001, 1 - k * (swapDir ? 0.3 : 1)));
      }
      if (swapDir) cur.group.position.x = swapDir * 3.2 * (1 - k);
      cur.group.scale.setScalar(Math.max(0.001, swapDir ? 0.7 + 0.3 * k : k));
      if (swap === 1 && prev) { disposeGroup(prev.group); prev = null; }
    }

    // rotation
    if (!dragging) {
      rotVel *= 0.94;
      rotY += rotVel;
      if (autoSpin && !reduceMotion.matches && Math.abs(rotVel) < 0.002) rotY += dt * (mode === 'brew' ? 0.12 : 0.22);
    }
    if (cur) cur.group.rotation.y = rotY;

    // liquid level
    const dl = levelTarget - level;
    if (Math.abs(dl) > 0.0008) { level += dl * Math.min(1, dt * 4); liquidDirty = true; }
    if (liquidDirty) { updateLiquid(); liquidDirty = false; }
    if (cur?.liq.cap.visible) {
      cur.liq.cap.rotation.x = -Math.PI / 2 + Math.sin(t * 2.1) * (pour ? 0.025 : 0.008);
      cur.liq.cap.rotation.y = Math.cos(t * 1.7) * (pour ? 0.025 : 0.008);
    }

    // camera
    const camK = reduceMotion.matches ? 1 : Math.min(1, dt * 3);
    camState.pos.lerp(camState.pos2, camK);
    camState.tgt.lerp(camState.tgt2, camK);
    camera.position.copy(camState.pos); camera.lookAt(camState.tgt);

    // pedestal
    pedScale += (pedTarget / 1.45 - pedScale) * Math.min(1, dt * 4);
    ped.scale.set(pedScale, 1, pedScale); edge.scale.set(pedScale, pedScale, 1); shadow.scale.setScalar(pedScale);

    // name
    nameOn += (nameTarget - nameOn) * Math.min(1, dt * 4);
    nameMat.color.copy(BG).lerp(NAME_ON, nameOn);
    nameMesh.visible = nameOn > 0.02;

    // dust
    const p = dustGeo.attributes.position;
    for (let i = 0; i < dustN; i++) {
      let y = p.getY(i) + dustSpd[i] * dt; if (y > 3.6) y = -0.4;
      p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(t * 0.5 + i) * 0.0008);
    }
    p.needsUpdate = true;
    dust.visible = !reduceMotion.matches;

    // steam
    const surf = cur?.surface ?? 0.5, topY = cur ? Math.max(cur.top, surf) : 1;
    steam.forEach(s => {
      const u = s.userData;
      u.life += dt * u.speed;
      if (u.life > 1) { u.life = 0; u.x = (Math.random() - .5) * 0.5; u.drift = (Math.random() - .5) * 0.5; }
      const L = u.life;
      s.position.set(u.x * (1 - L * 0.4) + u.drift * L + Math.sin(t * 1.3 + u.ph + L * 5) * 0.08 * L, topY + 0.02 + L * 1.3, Math.cos(L * 5 + u.ph) * 0.1);
      s.scale.set(0.12 + L * 0.45, 0.3 + L * 0.9, 1);
      const a = steamOn && level > 0.08 ? Math.pow(Math.sin(L * Math.PI), 1.6) * 0.07 : 0;
      s.material.opacity += (a - s.material.opacity) * Math.min(1, dt * 3);
      s.visible = s.material.opacity > 0.003;
    });

    // pour stream
    stream.visible = pour && !!cur;
    if (stream.visible) {
      const yTop = (cur.top || 1.4) + 0.75, yBot = surf;
      const len = Math.max(0.05, yTop - yBot);
      stream.scale.set(1 + Math.sin(t * 30) * 0.08, len, 1 + Math.cos(t * 27) * 0.08);
      stream.position.set(Math.sin(t * 0.9) * 0.18, yBot + len / 2, Math.cos(t * 0.9) * 0.12);
    }

    renderer.render(scene, camera);

    // adaptive resolution: if the phone can't keep ~45 fps, render fewer pixels
    if (document.visibilityState === 'visible' && mode !== 'dim') {
      perf.t += dt; perf.n++;
      if (perf.n >= 90) {
        const avg = perf.t / perf.n;
        const dpr = renderer.getPixelRatio();
        if (avg > 1 / 45 && dpr > 1) { renderer.setPixelRatio(Math.max(1, dpr - 0.25)); resize(); }
        perf.t = 0; perf.n = 0;
      }
    }

    // save battery: stop rendering on dimmed screens
    if (mode === 'dim') { idleFrames++; if (idleFrames > 90) { running = false; return; } }
    if (running && document.visibilityState === 'visible') loop();
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { clock.getDelta(); running = true; loop(); } });

  resize();
  return { setMethod, setMode, setLevel, setPour, setSteam, setFitArea, get level() { return level; } };
}
