// The homepage's 3D phone. It is one canvas, pinned behind the copy, and the
// scroll position drives it: the phone unlocks, changes theme, turns round and
// comes apart into the layers it runs.
//
// - The phone is built here from plain shapes; its screens are the site's own
//   screenshots, read from the <img> elements on the page.
// - Colours come from the page's CSS variables and follow the theme picker.
// - It renders only while it is on screen, and at half rate when nothing moves.
// - The page decides when it shows; until then, and if WebGL goes away, the
//   page keeps its screenshots.
import {
  CanvasTexture, Color, DirectionalLight, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  PMREMGenerator, PerspectiveCamera, PlaneGeometry, BufferGeometry, BufferAttribute, Points, Scene, Shape,
  ShaderMaterial, ShapeGeometry, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector4, WebGLRenderer, CircleGeometry,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const TAU = Math.PI * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Phone size in world units. The screen has the screenshots' aspect ratio.
const SH = 2, SW = (SH * 720) / 1560, BW = SW + 0.075, BH = SH + 0.075, DEPTH = 0.075, FRONT = DEPTH / 2 + 0.022;

function rounded(w: number, h: number, r: number) {
  const s = new Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y).lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
    .lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false)
    .lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
    .lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

// A picture with rounded corners and a border, shown exactly as authored
// (unlit). Going from one picture to the next is a dissolve in large pixels.
function picture(w: number, h: number, radius: number, border: number) {
  return new ShaderMaterial({
    transparent: true,
    uniforms: {
      a: { value: null }, b: { value: null }, t: { value: 0 }, alpha: { value: 1 }, sheen: { value: 0 },
      size: { value: new Vector2(w, h) }, radius: { value: radius }, border: { value: border },
      crop: { value: new Vector4(0, 0, 1, 1) }, line: { value: new Color() }, glow: { value: new Color() },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D a, b; uniform float t, alpha, sheen, radius, border; uniform vec2 size; uniform vec4 crop; uniform vec3 line, glow;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      void main(){
        vec2 q = abs((vUv - 0.5) * size) - size * 0.5 + radius;
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
        float aa = fwidth(d);
        float inside = 1.0 - smoothstep(-aa, aa, d);
        vec2 uv = crop.xy + vUv * crop.zw;
        vec2 cell = floor(vUv * vec2(14.0, 30.0));
        float k = t * 1.7 - hash(cell) * 0.45 - (cell.y / 30.0) * 0.25;
        vec3 ca = texture2D(a, uv).rgb, cb = texture2D(b, uv).rgb;
        vec3 c = mix(ca, cb, step(0.5, k));
        float edge = (1.0 - smoothstep(0.0, 0.16, abs(k - 0.5))) * step(0.001, t) * step(t, 0.999);
        c = mix(c, glow, edge * 0.85);
        c += sheen * (0.12 + c) * smoothstep(0.6, 0.0, abs(vUv.x + vUv.y * 0.35 - 0.85));
        if (border > 0.0) c = mix(c, line, smoothstep(-border - aa, -border + aa, d));
        gl_FragColor = vec4(c, inside * alpha);
        #include <colorspace_fragment>
      }`,
  });
}

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

type Pose = { x: number; y: number; s: number; rx: number; ry: number; rz: number };
// One pose per step of the copy. x and y are fractions of the stage, s is the
// phone's height as a fraction of the stage's.
const WIDE: Pose[] = [
  { x: 0.245, y: -0.03, s: 0.74, rx: 0.06, ry: -0.42, rz: -0.13 },
  { x: 0.2, y: -0.035, s: 0.78, rx: 0.02, ry: 0.3, rz: 0.02 },
  { x: -0.2, y: -0.035, s: 0.78, rx: 0.03, ry: 0.42, rz: 0.06 },
  { x: 0.2, y: -0.035, s: 0.78, rx: 0.02, ry: TAU - 0.34, rz: -0.03 },
  { x: -0.19, y: -0.25, s: 0.52, rx: -0.98, ry: TAU, rz: 0.62 },
];
const NARROW: Pose[] = [
  { x: 0.0, y: -0.27, s: 0.6, rx: 0.06, ry: -0.36, rz: -0.12 },
  { x: 0, y: 0.105, s: 0.53, rx: 0.02, ry: 0.3, rz: 0.02 },
  { x: 0, y: 0.105, s: 0.53, rx: 0.03, ry: -0.34, rz: -0.04 },
  { x: 0, y: 0.105, s: 0.53, rx: 0.02, ry: TAU + 0.3, rz: 0.03 },
  { x: 0, y: 0.02, s: 0.35, rx: -0.98, ry: TAU, rz: 0.62 },
];

// Which screenshot is up, and from where in the story (see progress()).
const SCREENS: [number, string][] = [
  [0, "01-lock-glance"], [1.08, "02-pin"], [1.32, "04-home-1"], [2.1, "14-theme-picker"], [2.34, "15-theme"],
  [2.78, "18-ai-agent-2"], [3.3, "19-voice"], [3.8, "05-home-2"],
];

// Pieces of screenshots that float behind the phone at the top, like tiled
// windows: [file, crop x, y, w, h in the screenshot's pixels, x, y, height, turn].
const TILES: [string, number, number, number, number, number, number, number, number][] = [
  ["04-home-1", 0, 78, 720, 460, -0.235, 0.29, 0.2, 0.09],
  ["13-camera", 43, 100, 630, 800, 0.225, 0.24, 0.31, -0.1],
  ["08-messages", 0, 180, 720, 560, -0.22, -0.23, 0.24, -0.08],
  ["05-home-2", 180, 985, 360, 430, 0.235, -0.2, 0.25, 0.1],
];

export async function start(story: HTMLElement, onLost: () => void) {
  const stage = story.querySelector<HTMLElement>(".stage")!;
  const steps = [...story.querySelectorAll<HTMLElement>(".step")];
  const narrow = matchMedia("(max-width: 52rem), (max-width: 64rem) and (max-aspect-ratio: 1/1)");

  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  const canvas = renderer.domElement;
  let raf = 0;
  canvas.addEventListener("webglcontextlost", () => { cancelAnimationFrame(raf); onLost(); });
  canvas.setAttribute("aria-hidden", "true");
  stage.append(canvas);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.8;
  pmrem.dispose();
  const sun = new DirectionalLight(0xffffff, 2);
  sun.position.set(-2, 3, 4);
  scene.add(sun);
  const camera = new PerspectiveCamera(26, 1, 0.1, 60);
  camera.position.z = 10;
  const VH = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360);
  let VW = VH;

  // ---------- textures ----------
  const src = new Map<string, string>();
  for (const img of document.querySelectorAll<HTMLImageElement>("img[src*='/gallery/']")) {
    src.set(img.src.split("/").pop()!.replace(".webp", ""), img.src);
  }
  const loader = new TextureLoader();
  const loaded = new Map<string, Texture>(), asked = new Set<string>();
  const load = async (name: string) => {
    if (asked.has(name)) return;
    asked.add(name);
    const tex = await loader.loadAsync(src.get(name)!);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    loaded.set(name, tex);
  };
  await Promise.all([document.fonts.load('700 40px "JetBrains Mono Variable"'), ...SCREENS.map((s) => load(s[1])), ...TILES.map((t) => load(t[0]))]);

  // ---------- the phone ----------
  const phone = new Group(), body = new Group();
  phone.add(body);
  scene.add(phone);

  const frameMat = new MeshPhysicalMaterial({ metalness: 0.85, roughness: 0.32, clearcoat: 0.4 });
  const darkMat = new MeshPhysicalMaterial({ metalness: 0.3, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.2 });
  const glassMat = new MeshBasicMaterial({ color: 0x050507 });

  const shell = new ExtrudeGeometry(rounded(BW - 0.04, BH - 0.04, 0.125), { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 6, curveSegments: 20 });
  shell.translate(0, 0, -DEPTH / 2);
  body.add(new Mesh(shell, frameMat));

  const face = new ShapeGeometry(rounded(BW - 0.03, BH - 0.03, 0.13), 20);
  const front = new Mesh(face, glassMat);
  front.position.z = FRONT;
  const back = new Mesh(face, darkMat);
  back.position.z = -FRONT;
  back.rotation.y = Math.PI;
  body.add(front, back);

  // Buttons on the right edge, and the camera bar on the back
  const box = (w: number, h: number, d: number, r: number) => {
    const g = new ExtrudeGeometry(rounded(w, h, r), { depth: d, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3, curveSegments: 12 });
    g.translate(0, 0, -d / 2);
    return g;
  };
  for (const [y, h] of [[0.42, 0.13], [0.12, 0.26]]) {
    const b = new Mesh(box(0.03, h, 0.03, 0.012), frameMat);
    b.position.set(BW / 2 + 0.004, y, 0);
    body.add(b);
  }
  const bar = new Mesh(box(BW - 0.02, 0.24, 0.03, 0.05), frameMat);
  bar.position.set(0, 0.66, -FRONT - 0.01);
  const lensBed = new Mesh(box(0.56, 0.15, 0.02, 0.07), new MeshPhysicalMaterial({ color: 0x08080b, roughness: 0.1, clearcoat: 1 }));
  lensBed.position.set(0.08, 0.66, -FRONT - 0.03);
  body.add(bar, lensBed);
  const lens = new MeshPhysicalMaterial({ color: 0x3a4d80, roughness: 0.05, metalness: 0.4, clearcoat: 1 });
  for (const x of [-0.08, 0.08, 0.26]) {
    const l = new Mesh(new CircleGeometry(0.048, 32), lens);
    l.position.set(x, 0.66, -FRONT - 0.0495);
    l.rotation.y = Math.PI;
    body.add(l);
  }

  const drawn = (w: number, h: number) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const tex = new CanvasTexture(c);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 8;
    return { g: c.getContext("2d")!, tex };
  };
  const logo = drawn(256, 416);
  const logoMesh = new Mesh(new PlaneGeometry(0.24, 0.39), new MeshBasicMaterial({ map: logo.tex, transparent: true, toneMapped: false }));
  logoMesh.position.set(0, -0.1, -FRONT - 0.002);
  logoMesh.rotation.y = Math.PI;
  body.add(logoMesh);

  const screenMat = picture(SW, SH, 0.105, 0);
  const screen = new Mesh(new PlaneGeometry(SW, SH), screenMat);
  screen.renderOrder = 5;
  phone.add(screen);

  // ---------- the layers under the screen ----------
  const LAYERS = ["Hyprland", "Arch Linux ARM", "Mainline Linux"].map((name, i) => {
    const art = drawn(480, 1040);
    art.g.scale(480 / 720, 480 / 720);
    const mesh = new Mesh(new PlaneGeometry(SW, SH), new MeshBasicMaterial({ map: art.tex, transparent: true, toneMapped: false, depthWrite: false }));
    mesh.renderOrder = 4 - i;
    mesh.visible = false;
    phone.add(mesh);
    return { name, art, mesh };
  });

  function drawLayer(g: CanvasRenderingContext2D, name: string, i: number, tint: string) {
    g.clearRect(0, 0, 720, 1560);
    g.beginPath(); g.roundRect(6, 6, 708, 1548, 78);
    g.globalAlpha = 0.9; g.fillStyle = css("--surface"); g.fill();
    g.globalAlpha = 1; g.strokeStyle = tint; g.lineWidth = 8; g.stroke();
    g.fillStyle = tint;
    g.font = '700 62px "JetBrains Mono Variable"';
    g.fillText(name, 60, 1470);
    g.lineWidth = 5;
    if (i === 0) { // tiled windows
      for (const [x, y, w, h] of [[60, 80, 600, 560], [60, 670, 285, 660], [375, 670, 285, 315], [375, 1015, 285, 315]]) {
        g.globalAlpha = 0.16; g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
        g.globalAlpha = 0.9; g.stroke();
      }
    } else {
      // Packages, then drivers: names from the project's own repository
      const rows = i === 1
        ? ["pacman", "hyprland", "mesa", "pipewire", "foot", "chromium", "feedbackd", "neard", "geoclue"]
        : ["panthor", "gs-decon", "brcmfmac", "hci_bcm", "st-nci", "cs40l26", "max77759", "gpio-keys", "ufs"];
      g.font = '500 46px "JetBrains Mono Variable"';
      rows.forEach((r, n) => {
        const y = 150 + n * 136;
        g.globalAlpha = 0.95; g.fillStyle = tint; g.fillRect(60, y - 34, 34, 34);
        g.fillStyle = css("--text"); g.fillText(r, 130, y - 3);
        g.globalAlpha = 0.25; g.fillRect(60, y + 38, 600, 3);
      });
    }
    g.globalAlpha = 1;
  }

  // ---------- floating tiles ----------
  const tiles = TILES.map(([name, x, y, w, h, px, py, ph, turn], i) => {
    const wh = ph * VH, ww = (wh * w) / h;
    const m = picture(ww, wh, 0.05, 0.016);
    m.uniforms.a.value = m.uniforms.b.value = loaded.get(name);
    m.uniforms.crop.value.set(x / 720, 1 - (y + h) / 1560, w / 720, h / 1560);
    m.depthWrite = false;
    const mesh = new Mesh(new PlaneGeometry(ww, wh), m);
    mesh.renderOrder = 1;
    scene.add(mesh);
    return { mesh, m, px, py, turn, i };
  });

  // ---------- a field of pixels behind everything ----------
  const COLS = narrow.matches ? 44 : 96, ROWS = 54;
  const pos = new Float32Array(COLS * ROWS * 3), seed = new Float32Array(COLS * ROWS);
  for (let r = 0, n = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++, n++) {
    pos.set([(c / (COLS - 1) - 0.5), (r / (ROWS - 1) - 0.5), 0], n * 3);
    seed[n] = Math.random();
  }
  const fieldGeo = new BufferGeometry();
  fieldGeo.setAttribute("position", new BufferAttribute(pos, 3));
  fieldGeo.setAttribute("seed", new BufferAttribute(seed, 1));
  const field = new Points(fieldGeo, new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: {
      time: { value: 0 }, dpr: { value: 1 }, scroll: { value: 0 }, span: { value: new Vector2(1, 1) }, pointer: { value: new Vector2(9, 9) },
      c1: { value: new Color() }, c2: { value: new Color() }, strength: { value: 0.5 },
    },
    vertexShader: `
      attribute float seed; uniform float time, dpr, scroll; uniform vec2 span, pointer; varying float v; varying float hue;
      void main(){
        vec3 p = vec3(position.xy * span, -4.0);
        float w = sin(p.x * 0.9 + time * 0.35 + scroll * 2.0) + sin(p.y * 1.3 - time * 0.28 + p.x * 0.4) + sin(length(p.xy) * 1.1 - time * 0.4 - scroll * 3.0);
        float near = exp(-2.2 * dot(p.xy - pointer, p.xy - pointer));
        v = smoothstep(0.7, 2.6, w + seed * 0.9) + near * 0.9;
        hue = 0.5 + 0.5 * sin(p.x * 0.5 + scroll * 2.5);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = dpr * (1.5 + 4.5 * clamp(v, 0.0, 1.0));
      }`,
    fragmentShader: `
      uniform vec3 c1, c2; uniform float strength; varying float v; varying float hue;
      void main(){ gl_FragColor = vec4(mix(c1, c2, hue), clamp(v, 0.0, 1.0) * strength + 0.05); 
        #include <colorspace_fragment>
      }`,
  }));
  field.frustumCulled = false;
  field.renderOrder = -1;
  scene.add(field);
  const fu = (field.material as ShaderMaterial).uniforms;

  // ---------- colours from the theme ----------
  function paint() {
    const accent = css("--accent"), wip = css("--wip"), works = css("--works"), partial = css("--partial");
    frameMat.color.set(accent);
    darkMat.color.set(css("--surface-2"));
    for (const m of [screenMat, ...tiles.map((t) => t.m)]) { m.uniforms.line.value.set(accent); m.uniforms.glow.value.set(accent); }
    tiles.forEach((t, i) => t.m.uniforms.line.value.set(i % 2 ? wip : accent));
    fu.c1.value.set(accent); fu.c2.value.set(wip);
    fu.strength.value = narrow.matches ? 0.26 : 0.45;
    const g = logo.g;
    g.clearRect(0, 0, 256, 416);
    g.strokeStyle = g.fillStyle = accent; g.lineWidth = 22;
    g.beginPath(); g.roundRect(14, 14, 228, 388, 50); g.stroke();
    g.beginPath(); g.roundRect(104, 44, 48, 14, 7); g.fill();
    g.font = '800 116px "JetBrains Mono Variable"'; g.textAlign = "center";
    g.fillStyle = css("--text"); g.fillText("om", 128, 250);
    logo.tex.needsUpdate = true;
    LAYERS.forEach((l, i) => { drawLayer(l.art.g, l.name, i, [accent, works, partial][i]); l.art.tex.needsUpdate = true; });
  }
  paint();
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // ---------- size ----------
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return; // not shown yet
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    VW = VH * camera.aspect;
    fu.dpr.value = renderer.getPixelRatio();
    // On a narrow screen the phone starts right below the headline and buttons
    const pitch = story.querySelector(".pitch")!.getBoundingClientRect().bottom - story.getBoundingClientRect().top;
    NARROW[0].y = 0.5 - (pitch + 44) / h - NARROW[0].s / 2;
    const far = (camera.position.z + 4) / camera.position.z;
    fu.span.value.set(VW * far * 1.02, VH * far * 1.02);
  }
  resize();
  new ResizeObserver(resize).observe(stage);
  // Another monitor or a zoom changes the pixel ratio without a new size
  const density = () => matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener("change", () => { resize(); density(); }, { once: true });
  density();

  // ---------- where in the story the page is ----------
  // Step i holds from i to i + 0.6 while its copy is pinned, and i + 0.6 to
  // i + 1 is the way to the next step.
  function progress() {
    const vh = stage.clientHeight;
    for (let i = steps.length - 1; i > 0; i--) {
      const r = steps[i].getBoundingClientRect(), entered = vh - r.top, travel = vh * 0.75;
      if (entered <= 0) continue;
      if (entered < travel) return i - 0.4 + 0.4 * (entered / travel);
      return i + 0.6 * clamp((entered - travel) / Math.max(1, r.height - travel));
    }
    return 0.6;
  }

  // ---------- pointer: a lean towards the mouse, and drag to spin ----------
  const aim = { x: 0, y: 0 }, lean = { x: 0, y: 0 };
  let spin = 0, spinV = 0, grab: { x: number; id: number } | null = null;
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    addEventListener("pointermove", (e) => {
      aim.x = (e.clientX / innerWidth) * 2 - 1;
      aim.y = (e.clientY / innerHeight) * 2 - 1;
    }, { passive: true });
  }
  story.addEventListener("pointerdown", (e) => {
    if (e.button || (e.target as Element).closest("a, button, .copy, .pitch")) return;
    grab = { x: e.clientX, id: e.pointerId };
    story.style.userSelect = "none";
  });
  addEventListener("pointermove", (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    spinV = ((e.clientX - grab.x) / innerWidth) * 7;
    spin += spinV; grab.x = e.clientX;
  }, { passive: true });
  for (const n of ["pointerup", "pointercancel"]) addEventListener(n, () => { grab = null; story.style.userSelect = ""; });

  // ---------- the loop ----------
  let u = progress(), last = 0, begun = 0, onScreen = false, shown = false, moved = 0;
  const blank = loaded.get(SCREENS[0][1])!;

  function frame(now: number) {
    raf = 0;
    // Idle: the slow drift looks the same at half the rate
    if (now - moved > 1200 && begun && now - begun > 3000 && now - last < 30) return run();
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    begun ||= now;
    const time = (now - begun) / 1000;
    const damp = (k: number) => 1 - Math.exp(-k * dt);
    u += (progress() - u) * damp(9);

    const poses = narrow.matches ? NARROW : WIDE;
    const i = Math.min(steps.length - 1, Math.floor(u)), next = Math.min(steps.length - 1, i + 1);
    const t = smooth(0.6, 1, u - i), A = poses[i], B = poses[next];
    const p = {} as Pose;
    for (const k of Object.keys(A) as (keyof Pose)[]) p[k] = mix(A[k], B[k], t);

    lean.x += (aim.x - lean.x) * damp(5);
    lean.y += (aim.y - lean.y) * damp(5);
    if (!grab) { spin += spinV; spinV *= Math.exp(-3 * dt); spin -= Math.sin(spin) * damp(2.2); spin %= TAU; }

    const last_ = steps.length - 1;
    const open = smooth(last_ + 0.02, last_ + 0.36, u);
    const enter = 1 - Math.pow(1 - clamp(time / 1.5), 4); // the phone rises in, once
    const flat = smooth(last_ - 0.4, last_, u);
    const scale = (p.s * VH) / BH;
    phone.scale.setScalar(scale);
    phone.position.set(p.x * VW + lean.x * 0.05, p.y * VH - lean.y * 0.03 + Math.sin(time * 0.9) * 0.025 - (1 - enter) * 1.6, 0);
    phone.rotation.set(
      p.rx + lean.y * 0.1,
      p.ry + lean.x * 0.22 * (1 - flat) + spin * (1 - flat) - (1 - enter) * 1.6,
      p.rz + (spin + lean.x * 0.2) * flat + Math.sin(time * 0.7) * 0.012,
    );

    // The screen lifts off and the layers fan out below it
    const gap = 0.4 * open;
    screen.position.z = FRONT + 0.002 + gap * 4;
    screen.renderOrder = 5;
    LAYERS.forEach((l, n) => {
      l.mesh.visible = open > 0.002;
      l.mesh.position.z = FRONT + 0.001 + gap * (3 - n);
      (l.mesh.material as MeshBasicMaterial).opacity = smooth(0, 0.3, open);
    });

    // Screens
    let at = 0;
    while (at < SCREENS.length - 1 && u > SCREENS[at + 1][0] - 0.05) at++;
    const from = loaded.get(SCREENS[Math.max(0, at - 1)][1]) ?? blank, to = loaded.get(SCREENS[at][1]) ?? from;
    screenMat.uniforms.a.value = from;
    screenMat.uniforms.b.value = to;
    screenMat.uniforms.t.value = at ? clamp((u - SCREENS[at][0] + 0.05) / 0.12) : 1;
    screenMat.uniforms.sheen.value = 0.12 + 0.12 * Math.sin(phone.rotation.y * 2 + 0.6);

    // Tiles come out from behind the phone, drift, and leave as the story starts
    const leave = smooth(0.6, 0.92, u), small = narrow.matches;
    for (const k of tiles) {
      const out = 1 - Math.pow(1 - clamp((time - 0.55 - k.i * 0.12) / 1.1), 4);
      const spread = out * (1 + leave * 1.6);
      const px = small ? Math.sign(k.px) * 0.36 * VW : k.px * VH * 1.18, py = k.py * VH * (small ? 0.62 : 1);
      const pose = poses[0];
      k.mesh.position.set(
        pose.x * VW + px * spread + lean.x * (0.06 + 0.03 * k.i),
        pose.y * VH + py * spread + Math.sin(time * 0.8 + k.i * 1.7) * 0.05 - lean.y * 0.05, -0.9 - k.i * 0.1);
      k.mesh.rotation.set(lean.y * 0.12, lean.x * 0.2, k.turn * out + Math.sin(time * 0.6 + k.i) * 0.015);
      k.mesh.scale.setScalar((small ? 0.62 : 1) * mix(0.5, 1, out));
      k.m.uniforms.alpha.value = out * (1 - leave);
      k.mesh.visible = leave < 0.999 && out > 0;
    }

    fu.time.value = time;
    fu.scroll.value = u * 0.5;
    fu.pointer.value.set(aim.x * fu.span.value.x * 0.5, -aim.y * fu.span.value.y * 0.5);
    renderer.render(scene, camera);
    run();
  }
  function run() {
    if (!raf && shown && onScreen && !document.hidden) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver((es) => { onScreen = es[es.length - 1].isIntersecting; run(); }).observe(stage);
  document.addEventListener("visibilitychange", run);
  addEventListener("pageshow", run);
  for (const n of ["scroll", "pointermove", "pointerdown"]) addEventListener(n, () => { moved = performance.now(); }, { passive: true });

  function show(on: boolean) {
    shown = on;
    story.classList.toggle("is-3d", on);
    if (on) {
      resize();
      u = progress();
      requestAnimationFrame(() => story.classList.toggle("is-ready", shown));
    } else {
      story.classList.remove("is-ready");
    }
    run();
  }
  return show;
}
