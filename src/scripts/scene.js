import {
  AmbientLight, BufferAttribute, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide,
  ExtrudeGeometry, Group, HemisphereLight, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PCFShadowMap, PerspectiveCamera, PlaneGeometry, Raycaster, RepeatWrapping, Scene, ShadowMaterial,
  Shape, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { H, PIECES, QUESTIONS, W, drawAnswer, drawArticle, drawMat } from './sheet.js';

const PW = 2.1;
const PH = (PW * H) / W;
const { clamp, lerp, smoothstep } = MathUtils;
const ease = (t) => smoothstep(t, 0, 1);

// Small fixed variation, so the scattered pieces look hand-placed but never jump between visits.
const TILT = [0.05, -0.035, 0.06, -0.03, 0.035, -0.05, 0.045, -0.06, 0.03];
const DRIFT = [0.1, -0.06, 0.14, -0.05, 0.06, -0.1, 0.12, -0.14, 0.08];

// Camera per story step: position, then the point it looks at.
const VIEWS = [
  [[-1.9, 4.6, 5.0], [0, 0, 0.05]],
  [[0.5, 6.6, 3.0], [0, 0, 0]],
  [[0.9, 4.7, 3.7], [0, 0, 0.6]],
  [[-0.7, 7.6, 3.2], [0, 0, 0.05]],
  [[1.7, 5.6, 5.4], [0, 0.2, 0]],
  [[0, 5.6, 2.5], [0, 0, 0.05]],
].map(([p, t]) => [new Vector3(...p), new Vector3(...t)]);

export function createScene(canvas, { reduced = false } = {}) {
  const small = matchMedia('(max-width: 860px)').matches;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.background = new Color('#0d5c46');
  const camera = new PerspectiveCamera(32, 1, 0.1, 60);

  const texture = (c) => {
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  };

  // Mat: unlit so its green matches the page background exactly, with a shadow catcher on top.
  const matTex = texture(drawMat());
  matTex.wrapS = matTex.wrapT = RepeatWrapping;
  matTex.repeat.set(44, 44);
  const mat = new Mesh(new PlaneGeometry(44, 44), new MeshBasicMaterial({ map: matTex, toneMapped: false }));
  mat.rotation.x = -Math.PI / 2;
  mat.position.y = -0.004;
  const catcher = new Mesh(new PlaneGeometry(20, 20), new ShadowMaterial({ opacity: 0.34, color: '#02150e' }));
  catcher.rotation.x = -Math.PI / 2;
  catcher.receiveShadow = true;
  scene.add(mat, catcher);

  scene.add(new AmbientLight('#ffffff', 0.95), new HemisphereLight('#ffffff', '#b9d3c4', 0.8));
  const sun = new DirectionalLight('#fff6e6', 1.55);
  sun.position.set(-3.4, 6.2, -2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 16 });
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.012;
  scene.add(sun);

  // The page, already divided into the pieces it will be cut into.
  const scale = small ? 1.5 : 2;
  const full = texture(drawArticle(scale, true));
  const bare = texture(drawArticle(scale, false));
  const page = new Group();
  scene.add(page);

  const pieces = PIECES.map((def, i) => {
    const h = ((def.y1 - def.y0) / H) * PH;
    const home = ((def.y0 + def.y1) / 2 / H - 0.5) * PH;
    const geo = new PlaneGeometry(PW, h, 24, Math.max(4, Math.round(h * 14)));
    geo.rotateX(-Math.PI / 2);
    const uv = geo.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - lerp(def.y1 / H, def.y0 / H, uv.getY(k)));
    const front = new MeshStandardMaterial({ map: full, roughness: 0.92 });
    const mesh = new Mesh(geo, front);
    const back = new Mesh(geo, new MeshStandardMaterial({ color: '#dfe5dc', roughness: 1, side: 1 }));
    mesh.add(back);
    mesh.castShadow = mesh.receiveShadow = true;
    back.castShadow = true;
    mesh.userData = { def, i, h, home, base: Float32Array.from(geo.attributes.position.array), lift: 0, tone: 1, win: 0 };
    page.add(mesh);
    if (def.id === 'reviews') {
      const under = new Mesh(geo, new MeshStandardMaterial({ map: bare, roughness: 0.92, transparent: true, opacity: 0 }));
      under.position.y = 0.002;
      under.receiveShadow = true;
      mesh.add(under);
      mesh.userData.under = under;
    }
    return mesh;
  });
  const total = pieces.length;

  // The slip that the winning passage gets pasted onto.
  const answers = Object.fromEntries(Object.keys(QUESTIONS).map((k) => [k, texture(drawAnswer(k))]));
  const slip = new Mesh(new PlaneGeometry(2.8, 2.1), new MeshStandardMaterial({ map: answers.counter, roughness: 0.95 }));
  slip.rotation.x = -Math.PI / 2;
  slip.receiveShadow = slip.castShadow = true;
  scene.add(slip);

  const knife = buildKnife();
  scene.add(knife);

  const state = { target: 0, p: 0, question: 'counter', blocked: false, flip: 0, visible: true };
  const pointer = new Vector2(0, 0);
  const eased = new Vector2(0, 0);
  const ndc = new Vector2(9, 9);
  const ray = new Raycaster();
  let hovered = null;
  let raf = 0;
  let last = 0;
  let width = 0;
  let height = 0;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Keep the page clear of the copy: to the right on wide screens, above it on phones.
    if (width > 860) camera.setViewOffset(width, height, -width * 0.18, 0, width, height);
    else camera.setViewOffset(width, height, 0, height * 0.21, width, height);
    camera.updateProjectionMatrix();
    wake();
  }

  function bend(mesh, apart, amount) {
    const { base, home, h, i } = mesh.userData;
    const pos = mesh.geometry.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const x = base[k * 3];
      const z = base[k * 3 + 2];
      // While whole, all pieces share one curve so no seams show.
      const u = x / PW + 0.5;
      const v = (z + home) / PH + 0.5;
      const corner = Math.max(0, u + v - 1.42);
      const top = Math.max(0, 0.2 - v);
      const whole = corner * corner * 1.5 + top * top * 1.1;
      const s = x / (PW / 2);
      const own = s * s * 0.075 + Math.sin(s * 2 + i) * 0.012 + Math.max(0, z / h) * 0.02;
      pos.setY(k, lerp(whole, own, apart) * amount + 0.004);
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  }

  function place(dt) {
    const p = state.p;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 7);
    const cutting = clamp(p - 2, 0, 1);
    const matching = ease(clamp(p - 3, 0, 1));
    const quoting = clamp(p - 4, 0, 1);
    const winner = QUESTIONS[state.question].piece;

    state.flip = lerp(state.flip, state.blocked && p < 1.6 ? 1 : 0, k);
    page.rotation.z = state.flip * Math.PI;
    page.position.y = Math.sin(state.flip * Math.PI) * 1.15 + state.flip * 0.02;
    page.rotation.y = lerp(0.13, 0, ease(clamp(p, 0, 1)));

    for (const mesh of pieces) {
      const d = mesh.userData;
      const { i, home } = d;
      const cutAt = (i + 0.4) / total;
      const apart = ease(clamp((cutting - cutAt * 0.82) / 0.18, 0, 1));
      const gap = (i - (total - 1) / 2) * 0.13;
      const isWin = d.def.id === winner;
      d.win = lerp(d.win, isWin ? 1 : 0, k);
      d.lift = lerp(d.lift, hovered === mesh && p > 2.8 && p < 4.4 ? 1 : 0, k);

      let x = DRIFT[i] * apart;
      let y = 0.002 * i * apart;
      let z = home + gap * apart;
      let turn = TILT[i] * apart;

      // Match: the passage that answers the question rises, the rest stay down.
      y += matching * d.win * 0.95;
      z += matching * d.win * 0.42;
      x += matching * (d.win * 0.12 - (1 - d.win) * 0.05);
      turn *= 1 - matching * d.win;

      // Quote: the winner lands on the slip, the rest are swept off.
      const go = ease(clamp(quoting * 1.35 - (1 - d.win) * i * 0.03, 0, 1));
      const hop = Math.sin(go * Math.PI) * 0.7;
      const off = { x: 2.7 + (i % 3) * 0.2, z: home * 1.25 + gap, turn: TILT[i] * 8, y: 0.01 * i };
      const land = { x: 0, z: 0.36, turn: -0.02, y: 0.03 };
      x = lerp(x, lerp(off.x, land.x, d.win), go);
      z = lerp(z, lerp(off.z, land.z, d.win), go);
      y = lerp(y, lerp(off.y, land.y, d.win), go) + hop * (0.25 + d.win * 0.6);
      turn = lerp(turn, lerp(off.turn, land.turn, d.win), go);

      mesh.position.set(x, y + d.lift * 0.16, z);
      mesh.rotation.set(0, turn, 0);
      d.tone = lerp(d.tone, 1 - matching * (1 - d.win) * 0.42 + d.lift * 0.25, k);
      const glow = matching * d.win * (1 - go);
      const tone = Math.min(1, d.tone);
      mesh.material.color.setRGB(tone, tone * (1 - glow * 0.24), tone * (1 - glow * 0.92));
      // Turned over, the curl has to point the other way or it sinks into the mat.
      bend(mesh, apart, (1 - go * d.win * 0.75) * (1 - 2 * state.flip));
      if (d.under) {
        const gone = ease(clamp((p - 1.25) / 0.6, 0, 1));
        d.under.material.opacity = gone;
        d.under.material.color.setScalar(Math.min(1, d.tone));
        d.under.visible = gone > 0.01;
      }
    }

    // Answer slip slides in under the winner.
    const inn = ease(clamp(quoting * 1.5, 0, 1));
    slip.visible = inn > 0.001;
    slip.position.set(0, 0.012, lerp(4.6, 0, inn));
    slip.rotation.z = lerp(0.3, 0.015, inn);
    if (slip.material.map !== answers[state.question]) slip.material.map = answers[state.question];

    placeKnife(p, cutting);
    placeCamera(p);
  }

  function placeKnife(p, cutting) {
    const rest = new Vector3(1.72, 0.05, 0.35);
    const active = cutting > 0.001 && cutting < 0.999;
    if (!active) {
      const away = ease(clamp(p - 3, 0, 1));
      knife.position.set(rest.x + away * 0.35 + ease(clamp(p - 4, 0, 1)) * 3, rest.y, rest.z);
      knife.rotation.set(Math.PI / 2, 0, 0.12);
      return;
    }
    const f = cutting * total;
    const row = Math.min(total - 2, Math.floor(f));
    const t = clamp(f - row, 0, 1);
    const edge = (PIECES[row].y1 / H - 0.5) * PH + (row - (total - 1) / 2) * 0.065;
    const x = lerp(-PW / 2 - 0.1, PW / 2 + 0.1, row % 2 ? 1 - ease(t) : ease(t));
    const blend = Math.min(ease(clamp(cutting / 0.07, 0, 1)), ease(clamp((1 - cutting) / 0.07, 0, 1)));
    knife.position.set(lerp(rest.x, x, blend), lerp(rest.y, 0.02, blend), lerp(rest.z, edge, blend));
    knife.rotation.set(lerp(Math.PI / 2, 0.62, blend), 0, lerp(0.12, -0.5, blend));
  }

  const eye = new Vector3();
  const look = new Vector3();
  function placeCamera(p) {
    const a = Math.min(VIEWS.length - 1, Math.floor(p));
    const b = Math.min(VIEWS.length - 1, a + 1);
    const t = ease(p - a);
    eye.lerpVectors(VIEWS[a][0], VIEWS[b][0], t);
    look.lerpVectors(VIEWS[a][1], VIEWS[b][1], t);
    const wide = width > 860;
    const dist = wide ? Math.max(1, 1.62 / camera.aspect) : clamp(0.72 / camera.aspect, 1.18, 1.75) * (1 + ease(clamp(p - 4, 0, 1)) * 0.24);
    eye.sub(look).multiplyScalar(dist * 1.02).add(look);
    if (!reduced) {
      eye.x += eased.x * 0.5;
      eye.z += eased.y * 0.35;
    }
    camera.position.copy(eye);
    camera.lookAt(look);
  }

  function pick() {
    ray.setFromCamera(ndc, camera);
    const hit = state.p > 2.8 && state.p < 4.4 ? ray.intersectObjects(pieces, false)[0] : null;
    hovered = hit ? hit.object : null;
  }

  let settle = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const before = state.p;
    state.p = reduced ? Math.round(state.target) : lerp(state.p, state.target, 1 - Math.exp(-dt * 6));
    if (Math.abs(state.p - state.target) < 0.0004) state.p = state.target;
    eased.lerp(pointer, 1 - Math.exp(-dt * 4));
    pick();
    place(dt);
    renderer.render(scene, camera);
    // Stop drawing once everything has come to rest.
    settle = Math.abs(before - state.p) > 0.0002 || eased.distanceTo(pointer) > 0.002 ? 0 : settle + dt;
    if (state.visible && settle < 1.2) raf = requestAnimationFrame(frame);
  }
  function wake() {
    settle = 0;
    if (!raf && state.visible) raf = requestAnimationFrame(frame);
  }

  addEventListener('resize', resize, { passive: true });
  if (matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => {
      if (!state.visible) return;
      pointer.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      wake();
    }, { passive: true });
  }
  new IntersectionObserver(([e]) => {
    state.visible = e.isIntersecting;
    wake();
  }).observe(canvas);
  resize();

  return {
    setProgress(v) { if (v !== state.target) { state.target = clamp(v, 0, 5); wake(); } },
    jump(v) { state.target = state.p = clamp(v, 0, 5); wake(); },
    setQuestion(q) { state.question = q; wake(); },
    setBlocked(b) { state.blocked = b; wake(); },
  };
}

function buildKnife() {
  // Tip of the blade sits at the origin, handle runs up the y axis.
  const g = new Group();
  const steel = new MeshStandardMaterial({ color: '#cfd6d3', roughness: 0.35, metalness: 0.35, side: DoubleSide });
  const grip = new MeshStandardMaterial({ color: '#ff5b35', roughness: 0.5 });
  const dark = new MeshStandardMaterial({ color: '#1c2a24', roughness: 0.6 });
  const blade = new Shape();
  blade.moveTo(0, 0);
  blade.lineTo(0.052, 0.17);
  blade.lineTo(0.036, 0.27);
  blade.lineTo(-0.03, 0.27);
  blade.lineTo(-0.03, 0.08);
  const add = (geo, m, y = 0) => {
    const mesh = new Mesh(geo, m);
    mesh.position.y = y;
    mesh.castShadow = true;
    g.add(mesh);
  };
  add(new ExtrudeGeometry(blade, { depth: 0.006, bevelEnabled: false }), steel);
  add(new CylinderGeometry(0.046, 0.032, 0.13, 24), steel, 0.29);
  add(new CylinderGeometry(0.05, 0.05, 0.2, 24), dark, 0.455);
  add(new CylinderGeometry(0.047, 0.05, 0.86, 24), grip, 0.985);
  add(new CylinderGeometry(0.036, 0.047, 0.05, 24), dark, 1.44);
  return g;
}
