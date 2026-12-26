import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import '@fontsource/alegreya/latin-ext-700.css';
import '@fontsource/alegreya/latin-700.css';
import '@fontsource/alegreya-sans/latin-ext-400.css';
import '@fontsource/alegreya-sans/latin-400.css';
import '@fontsource/alegreya-sans/latin-ext-700.css';
import '@fontsource/alegreya-sans/latin-700.css';
import './style.css';
import { key, loadMap } from './data.js';
import { PARCHMENT, buildTerrain, shapeTerrain } from './terrain.js';
import { REGION_COLORS, buildBorders, buildProps, buildRivers, buildRoads, hexOutline } from './props.js';
import { createLabels } from './labels.js';
import { LENSES, applyLens, focus, painter } from './lenses.js';
import { readLink, writeLink } from './link.js';
import { moment, sites, timeReady, unitOf } from './history.js';
import { createUI } from './ui.js';
import { getLang, setLang, t } from './i18n.js';

const $ = (s) => document.querySelector(s);
const paint = () => new Promise((r) => setTimeout(r, 0));

async function start() {
  setLang(getLang());
  $('#loading p').textContent = t('loading');
  const small = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: $('#map'), antialias: true, powerPreference: 'high-performance' });
  } catch {
    throw new Error(t('noWebgl'));
  }
  const map = await loadMap(document.documentElement.dataset.map, document.documentElement.dataset.totals, document.documentElement.dataset.census);
  await Promise.all(['700 16px Alegreya', '400 16px "Alegreya Sans"', '700 16px "Alegreya Sans"'].map((f) => document.fonts.load(f, 'Žš')));
  await paint();

  // --- Scene ---
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PARCHMENT);
  const shape = shapeTerrain(map), height = shape.height;
  const terrain = buildTerrain(map, shape, small ? 3 : 5);
  scene.add(terrain.mesh);
  await paint();
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: PARCHMENT }));
  paper.position.y = -0.05;
  scene.add(paper);
  const roads = buildRoads(map, height), [road, rail, motorway] = roads.children, props = buildProps(map, height, small ? 0.5 : 1);
  const regionLines = buildBorders(map, height, (x) => x.region, (x) => REGION_COLORS[x.region]);
  const districtLines = buildBorders(map, height, (x) => x.district, () => '#3a2a1c', 0.071);
  districtLines.visible = false;
  // Borders of the old counties and lands, built when the history view first needs them.
  const oldLines = new Map();
  function showBorders(l) {
    const year = l.id === 'history' ? moment().year : 9999, old = l.id === 'history' && year !== 9999 && timeReady() && !sites().length;
    if (old && !oldLines.has(year)) {
      const m = buildBorders(map, height, (x) => (x.home ? unitOf(x, year) : -1), () => '#2b1f17', 0.09);
      oldLines.set(year, m);
      scene.add(m);
    }
    for (const [y, m] of oldLines) m.visible = y === year;
    regionLines.visible = year === 9999;
    labels.showSites(l.id === 'history' ? sites() : []);
  }
  scene.add(buildRivers(map, height), roads, props.group, props.trees, regionLines, districtLines);

  scene.add(new THREE.HemisphereLight('#e9f1ff', '#8d7a58', 1.7));
  const sun = new THREE.DirectionalLight('#fff0d2', 2.5);
  scene.add(sun, sun.target);
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2));
  if (!small) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.02;
    terrain.mesh.castShadow = true;
  }

  // --- Camera ---
  const home = map.tiles.filter((x) => x.home), xs = home.map((x) => x.x), zs = home.map((x) => x.z);
  const box = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 2500);
  const controls = new MapControls(camera, renderer.domElement);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.12, minDistance: 3.5, maxDistance: 160, minPolarAngle: 0.1, maxPolarAngle: 1.05, zoomToCursor: true, zoomSpeed: 1.6, screenSpacePanning: false });
  const TILT = 0.72;
  const look = (x, z, distance, tilt = TILT) => {
    controls.target.set(x, 0.3, z);
    camera.position.set(x, 0.3 + Math.cos(tilt) * distance, z + Math.sin(tilt) * distance);
  };
  const wholeView = () => {
    const h = 2 * Math.tan((camera.fov * Math.PI) / 360), w = h * camera.aspect;
    return [(box.x0 + box.x1) / 2, (box.z0 + box.z1) / 2 + 2.5, Math.max((box.x1 - box.x0 + 14) / w, ((box.z1 - box.z0) * 0.9 + 6) / h)];
  };

  // --- Render only when something changed ---
  const labels = createLabels(map, height, $('#labels'));
  let dirty = true, flight = null, grid = true;
  const redraw = () => (dirty = true);
  controls.addEventListener('change', redraw);
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    controls.maxDistance = wholeView()[2] * 1.15;
    redraw();
  }
  addEventListener('resize', resize);
  resize();

  function flyTo(x, z, distance) {
    const from = controls.target.clone(), cam = camera.position.clone().sub(from), d0 = cam.length(), dir = cam.normalize();
    flight = { t: matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0, from, to: new THREE.Vector3(x, 0.3, z), d0, d1: distance, dir };
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (flight) {
      flight.t = Math.min(1, flight.t + 0.028);
      const k = 1 - (1 - flight.t) ** 3;
      controls.target.lerpVectors(flight.from, flight.to, k);
      camera.position.copy(controls.target).addScaledVector(flight.dir, flight.d0 * (flight.d1 / flight.d0) ** k);
      if (flight.t === 1) flight = null;
      redraw();
    }
    moveByKeys();
    controls.update();
    const g = controls.target, cx = THREE.MathUtils.clamp(g.x, box.x0, box.x1), cz = THREE.MathUtils.clamp(g.z, box.z0, box.z1);
    if (cx !== g.x || cz !== g.z) { camera.position.x += cx - g.x; camera.position.z += cz - g.z; g.x = cx; g.z = cz; redraw(); }
    if (!dirty) return;
    dirty = false;
    const d = camera.position.distanceTo(g);
    camera.near = Math.max(0.3, d * 0.08);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (sun.castShadow) {
      const r = Math.min(75, d * 0.62);
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 220 });
      sun.shadow.camera.updateProjectionMatrix();
    }
    sun.target.position.copy(g);
    sun.position.set(g.x - 60, 70, g.z - 38);
    terrain.uniforms.gridWidth.value = THREE.MathUtils.clamp(d * 0.0022, 0.03, 0.12);
    terrain.uniforms.gridOn.value = grid ? THREE.MathUtils.clamp(0.34 - d * 0.002, 0.1, 0.3) : 0;
    renderer.render(scene, camera);
    labels.update(camera, innerWidth, innerHeight, d);
    drawView();
    saveLink();
  }

  // --- Picking: walk the view ray until it dips under the terrain ---
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), p = new THREE.Vector3();
  function tileAt(px, py) {
    ray.setFromCamera(ndc.set((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2), camera);
    const { origin: o, direction: d } = ray.ray;
    if (d.y >= 0) return null;
    const end = -o.y / d.y;
    for (let s = Math.max(0, (3.2 - o.y) / d.y); s < end + 0.05; s += 0.05) {
      p.copy(o).addScaledVector(d, s);
      if (p.y <= height(p.x, p.z)) break;
    }
    const x = map.at(p.x, p.z);
    return x?.home ? x : null;
  }

  // --- Selection ---
  let ring = null, frameLines = null, shownLens = LENSES[0], hoverTile = null, hoverRing = null;
  const swap = (old, x, color, width) => {
    if (old) { scene.remove(old); old.geometry.dispose(); old.material.dispose(); }
    redraw();
    if (!x) return null;
    const m = hexOutline(x, height, color, width);
    scene.add(m);
    return m;
  };
  const actions = {
    /** Opens a tile, an area, a ranking or nothing in the panel. `fly` also moves the camera there. */
    open(view, fly = false) {
      ring = swap(ring, view?.tile, '#fffaf0', 0.1);
      const area = view?.area && view.area.kind !== 'country' ? view.area : null;
      if (area !== focus.area) {
        focus.area = area;
        if (frameLines) { scene.remove(frameLines); frameLines.geometry.dispose(); frameLines.material.dispose(); frameLines = null; }
        if (area) {
          const inside = new Set(area.tiles);
          frameLines = buildBorders({ tiles: area.tiles }, height, (x) => inside.has(x), () => '#fffaf0', 0.2);
          scene.add(frameLines);
        }
        actions.lens(shownLens);
      }
      ui.show(view);
      if (fly && view?.tile) actions.flyToTile(view.tile);
      if (fly && view?.area) actions.flyToArea(view.area);
      saveLink();
    },
    flyToTile(x, distance = 13) { flyTo(x.x + (innerWidth > 900 ? distance * 0.07 : 0), x.z + (innerWidth > 900 ? 0 : distance * 0.13), distance); },
    flyToArea(a) {
      if (a.kind === 'country') return actions.whole();
      const xs = a.tiles.map((x) => x.x), zs = a.tiles.map((x) => x.z), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      // Leave room for the panel: on the right, or in the lower half of a phone.
      const wide = innerWidth > 760, h = 2 * Math.tan((camera.fov * Math.PI) / 360), w = h * camera.aspect * (wide ? 1 - 360 / innerWidth : 1);
      const d = THREE.MathUtils.clamp(Math.max((x1 - x0 + 3) / w, (z1 - z0 + 3) / (wide ? h : h * 0.42)), 9, controls.maxDistance);
      flyTo((x0 + x1) / 2 + (wide ? (d * h * camera.aspect * 170) / innerWidth : 0), (z0 + z1) / 2 + (wide ? 0 : d * h * 0.24), d);
    },
    layer(name, on) {
      if (name === 'road') road.visible = motorway.visible = on;
      else if (name === 'rail') rail.visible = on;
      else labels.toggle(name, on);
      redraw();
    },
    link: () => { saveLink.now(); return location.href; },
    lens(l) {
      shownLens = l;
      applyLens(map, terrain, l);
      const on = l.id !== 'terrain';
      props.trees.visible = !on;
      props.group.visible = !on;
      districtLines.visible = l.id === 'districts';
      showBorders(l);
      paintMini(l);
      saveLink();
      redraw();
    },
    language() { labels.relabel(); redraw(); },
    zoom(k) { const d = camera.position.distanceTo(controls.target); flyTo(controls.target.x, controls.target.z, THREE.MathUtils.clamp(d * k, controls.minDistance, controls.maxDistance)); },
    whole() { const [x, z, d] = wholeView(); flyTo(x, z, d); },
    grid() { grid = !grid; redraw(); return grid; },
    /** Renders one tile, as the plain terrain view, into a new canvas. The next frame restores the screen. */
    capture(x, w, h) {
      const out = document.createElement('canvas'), cam = new THREE.PerspectiveCamera(32, w / h, 1, 400), ratio = renderer.getPixelRatio(), d = 6.5;
      const state = [props.trees.visible, props.group.visible, districtLines.visible, terrain.uniforms.lensOn.value], hidden = [...oldLines.values()].filter((m) => m.visible), regionsOn = regionLines.visible;
      if (frameLines) frameLines.visible = false;
      for (const m of hidden) m.visible = false;
      regionLines.visible = true;
      cam.position.set(x.x, 0.3 + Math.cos(TILT) * d, x.z + Math.sin(TILT) * d);
      cam.lookAt(x.x, 0.3, x.z);
      props.trees.visible = props.group.visible = true;
      districtLines.visible = false;
      terrain.uniforms.lensOn.value = 0;
      if (hoverRing) hoverRing.visible = false;
      if (sun.castShadow) {
        Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 220 });
        sun.shadow.camera.updateProjectionMatrix();
      }
      sun.target.position.set(x.x, 0.3, x.z);
      sun.position.set(x.x - 60, 70, x.z - 38);
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      renderer.render(scene, cam);
      out.width = w;
      out.height = h;
      out.getContext('2d').drawImage(renderer.domElement, 0, 0);
      [props.trees.visible, props.group.visible, districtLines.visible, terrain.uniforms.lensOn.value] = state;
      if (frameLines) frameLines.visible = true;
      for (const m of hidden) m.visible = true;
      regionLines.visible = regionsOn;
      if (hoverRing) hoverRing.visible = true;
      renderer.setPixelRatio(ratio);
      resize();
      return out;
    },
  };

  // --- Minimap ---
  const mini = $('#mini'), ctx = mini.getContext('2d'), base = document.createElement('canvas'), S = 4;
  mini.width = base.width = Math.ceil((box.x1 - box.x0 + 3) * S);
  mini.height = base.height = Math.ceil((box.z1 - box.z0 + 3) * S);
  const mx = (x) => (x - box.x0 + 1.5) * S, mz = (z) => (z - box.z0 + 1.5) * S;
  function paintMini(l) {
    const c = base.getContext('2d'), col = new THREE.Color(), paint = painter(l, map);
    c.clearRect(0, 0, base.width, base.height);
    for (const x of home) {
      const rgb = paint?.(x);
      c.fillStyle = rgb ? 'rgb(' + rgb.map(Math.round) + ')' : x.shape === 2 ? '#e9ebe8' : '#' + col.setRGB(...x.color).getHexString();
      c.fillRect(mx(x.x) - S / 2 - 0.3, mz(x.z) - S / 2, S + 0.6, S + 0.2);
    }
    c.fillStyle = '#2b1f17';
    for (const m of map.munis) if (m.pop > 45000) c.fillRect(mx(m.tile.x) - 2, mz(m.tile.z) - 2, 4, 4);
  }
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function drawView() {
    ctx.clearRect(0, 0, mini.width, mini.height);
    ctx.drawImage(base, 0, 0);
    ctx.beginPath();
    for (const [x, y] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
      ray.setFromCamera(ndc.set(x, y), camera);
      if (ray.ray.intersectPlane(ground, p)) ctx.lineTo(mx(p.x), mz(p.z));
    }
    ctx.closePath();
    ctx.strokeStyle = '#b3352b';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  const jump = (e) => {
    const r = mini.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * (mini.width / S) + box.x0 - 1.5, z = ((e.clientY - r.top) / r.height) * (mini.height / S) + box.z0 - 1.5;
    flight = null;
    const dx = x - controls.target.x, dz = z - controls.target.z;
    controls.target.x += dx; controls.target.z += dz; camera.position.x += dx; camera.position.z += dz;
    redraw();
  };
  mini.onpointerdown = (e) => { mini.setPointerCapture(e.pointerId); jump(e); };
  mini.onpointermove = (e) => e.buttons && jump(e);

  // --- Input ---
  let ready = false, timer = 0;
  /** Keeps the address bar in step with the view. Browsers limit how often it may change, so it waits for a pause. */
  function saveLink() { clearTimeout(timer); if (ready) timer = setTimeout(saveLink.now, 400); }
  saveLink.now = () => {
    const g = controls.target, [wx, wz, wd] = wholeView(), d = camera.position.distanceTo(g), turn = controls.getAzimuthalAngle(), tilt = controls.getPolarAngle() - TILT;
    const whole = Math.hypot(g.x - wx, g.z - wz) < 0.3 && Math.abs(d - wd) < 0.5 && Math.abs(turn) < 0.01 && Math.abs(tilt) < 0.01;
    const text = writeLink({ ...ui.state(), at: whole && !ui.view()?.tile && !ui.view()?.area ? null : [g.x, g.z, d, Math.abs(turn) < 0.01 ? 0 : turn, Math.abs(tilt) < 0.01 ? 0 : tilt] });
    history.replaceState(null, '', text ? '#' + text : location.pathname + location.search);
  };
  const ui = createUI(map, actions), canvas = renderer.domElement;
  let down = null;
  const setHover = (x, px, py) => {
    if (x !== hoverTile) { hoverTile = x; hoverRing = swap(hoverRing, x, '#ffe9a8', 0.06); }
    ui.tip(x, px, py);
  };
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; flight = null; setHover(null); });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || e.button || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return (down = null);
    down = null;
    const label = labels.hit(e.clientX, e.clientY), x = label?.tile ?? tileAt(e.clientX, e.clientY), now = ui.view(), kind = ui.clicksArea();
    const area = label?.region ?? (kind && x ? map.areas[kind][kind === 'regions' ? x.region : x.district] : null);
    if (area) return actions.open(area === now?.area ? null : { area });
    actions.open(!x || x === now?.tile ? null : { tile: x });
  });
  canvas.addEventListener('pointercancel', () => (down = null));
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons) { const l = labels.hit(e.clientX, e.clientY); setHover(l && !l.region ? l.tile : tileAt(e.clientX, e.clientY), e.clientX, e.clientY); } });
  canvas.addEventListener('pointerleave', () => setHover(null));
  canvas.addEventListener('dblclick', (e) => { const x = tileAt(e.clientX, e.clientY); if (x) actions.open({ tile: x }, true); });
  canvas.addEventListener('wheel', () => (flight = null), { passive: true });

  const held = new Set(), KEYS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  addEventListener('keydown', (e) => {
    if (e.target.matches('input, select') || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
    if (KEYS[e.code]) { held.add(e.code); e.preventDefault(); }
    if (e.key === '+' || e.key === '=') actions.zoom(0.7);
    if (e.key === '-') actions.zoom(1.4);
    if (e.code === 'KeyG') $('#grid').click();
    if (e.key === '/') { e.preventDefault(); $('#q').focus(); }
    if (e.code === 'KeyL') ui.cycle(e.shiftKey ? -1 : 1);
    if (e.code === 'KeyR') $('#ranks').click();
    if (e.key === 'Escape' && !ui.closeMore()) actions.open(null);
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => held.clear());
  function moveByKeys() {
    if (!held.size) return;
    flight = null;
    const step = camera.position.distanceTo(controls.target) * 0.011;
    for (const k of held) { const [dx, dz] = KEYS[k]; for (const v of [controls.target, camera.position]) { v.x += dx * step; v.z += dz * step; } }
    redraw();
  }

  // --- Go ---
  applyLens(map, terrain, LENSES[0]);
  paintMini(LENSES[0]);
  const [x, z, d] = wholeView();
  look(x, z, d);
  async function openLink() {
    const s = readLink(location.hash), view = await ui.restore(s);
    if (s.at) {
      const [ax, az, distance, turn, tilt] = s.at, d = THREE.MathUtils.clamp(distance, controls.minDistance, controls.maxDistance), polar = THREE.MathUtils.clamp(TILT + tilt, controls.minPolarAngle, controls.maxPolarAngle);
      flight = null;
      controls.target.set(ax, 0.3, az);
      camera.position.setFromSphericalCoords(d, polar, turn).add(controls.target);
      redraw();
    } else if (view?.tile) actions.flyToTile(view.tile);
    else if (view?.area) actions.flyToArea(view.area);
    else actions.whole();
  }
  if (location.hash.length > 1) await openLink();
  addEventListener('hashchange', openLink);
  ready = true;
  requestAnimationFrame(frame);
  document.body.classList.add('ready');
}

start().catch((e) => {
  console.error(e);
  $('#loading').classList.add('failed');
  $('#loading p').textContent = e.message === t('noWebgl') ? e.message : t('failed');
});
