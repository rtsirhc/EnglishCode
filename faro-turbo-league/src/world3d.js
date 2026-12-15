import { elevation, slope, viaduct } from "./circuit.js";
import * as THREE from "three";
import { TEAMS } from "./sync.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  buildCampus,
  buildSky,
  addCircuitFurniture,
  batchStatic,
  batchByColor,
  pavingTexture,
  addSchoolHall,
} from "./campus.js";
import { addKartDetails, contactShadow, createFootball } from "./effects.js";
import crestUrl from "./assets/faro-crest.jpg";

// ---------- Procedural Canvas Textures (zero external assets required) ----------

function makeCanvasTexture(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = 4;
  return tex;
}

function makeAsphaltTexture() {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    const surface = ctx.createLinearGradient(0, 0, w, 0);
    for (const [at, c] of [
      [0, "#363f4f"],
      [0.12, "#555e69"],
      [0.28, "#474e59"],
      [0.5, "#606972"],
      [0.72, "#474e59"],
      [0.88, "#555e69"],
      [1, "#363f4f"],
    ])
      surface.addColorStop(at, c);
    ctx.fillStyle = surface;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 12500; i++) {
      ctx.fillStyle = i % 2 ? "#ffffff13" : "#0d1a2a18";
      ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
    }
    ctx.fillStyle = "#f5efdb";
    for (const x of [10, w - 16]) ctx.fillRect(x, 0, 6, h);
    ctx.fillStyle = "#fff6dca8";
    ctx.fillRect(253, 40, 6, 85);
  });
}

function makeCheckeredTexture() {
  return makeCanvasTexture(256, 64, (ctx, w, h) => {
    const s = 16;
    for (let y = 0; y < h; y += s) {
      for (let x = 0; x < w; x += s) {
        ctx.fillStyle = (x / s + y / s) % 2 === 0 ? "#ffffff" : "#121824";
        ctx.fillRect(x, y, s, s);
      }
    }
  });
}

function makeNotebookTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#fcf8ec";
    ctx.fillRect(0, 0, w, h);
    // Ruled blue lines
    ctx.strokeStyle = "#9ec5e6";
    ctx.lineWidth = 2;
    for (let y = 52; y < h; y += 34) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // Red margin
    ctx.strokeStyle = "#e56b6f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(64, 0);
    ctx.lineTo(64, h);
    ctx.stroke();
    // Spiral holes
    ctx.fillStyle = "#253147";
    for (let y = 30; y < h; y += 44) {
      ctx.beginPath();
      ctx.arc(24, y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    // Real Faro English notes!
    ctx.fillStyle = "#1d3557";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("ENGLISH · INSTITUTO FARO", 84, 42);
    ctx.font = "24px sans-serif";
    ctx.fillStyle = "#2b5876";
    ctx.fillText("1st: She has got curly hair.", 84, 114);
    ctx.fillText("2nd: I was drawing when...", 84, 182);
    ctx.fillText("3rd: We are going to travel!", 84, 250);
    // Boost arrow drawn in highlighter
    ctx.fillStyle = "#ff9f1c";
    ctx.font = "italic 900 32px sans-serif";
    ctx.fillText("JUMP RAMP  ▲▲▲", 92, 390);
  });
}

function makeChalkboardTexture() {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = "#183d32";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#9b6b3e";
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.fillStyle = "#edf6f0";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText("INSTITUTO FARO · ENGLISH", 36, 66);
    ctx.fillStyle = "#a8f0d8";
    ctx.font = "24px sans-serif";
    ctx.fillText("• be / have got   (1st Grade)", 42, 118);
    ctx.fillText("• was / were + -ing   (2nd Grade)", 42, 158);
    ctx.fillText("• will / going to   (3rd Grade)", 42, 198);
    ctx.fillStyle = "#ffd166";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("SALTILLO, COAHUILA", 36, 232);
  });
}

function makeTurfTexture() {
  return makeCanvasTexture(1536, 1024, (ctx, w, h) => {
    ctx.scale(3, 2);
    w = 512;
    h = 512;
    const stripes = 12;
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#114d3d" : "#155c49";
      ctx.fillRect(i * sw, 0, sw, h);
    }
    for (let i = 0; i < 115000; i++) {
      ctx.fillStyle = i % 2 ? "#e0ff9528" : "#0014413a";
      ctx.fillRect(Math.random() * w, Math.random() * h, 0.45, 1);
    }
    // Crisp stadium lines
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.beginPath();
    ctx.moveTo(w / 2, 14);
    ctx.lineTo(w / 2, h - 14);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, 58, 86, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Penalty boxes
    ctx.strokeRect(14, h * 0.27, 74, h * 0.46);
    ctx.strokeRect(w - 88, h * 0.27, 74, h * 0.46);
    // Center emblem
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.font = "italic 900 32px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("FARO", w / 2, h / 2);
  });
}

function makeBoostPadTexture() {
  return makeCanvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = "#0d1829";
    ctx.fillRect(0, 0, w, h);
    const colors = ["#00f5d4", "#29b6ff", "#ffc928"];
    for (let i = 0; i < 3; i++) {
      const y = 36 + i * 74;
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 16;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(22, y + 36);
      ctx.lineTo(w / 2, y);
      ctx.lineTo(w - 22, y + 36);
      ctx.stroke();
    }
  });
}

function makeBannerTexture(
  title,
  subtitle,
  bg1 = "#0c1d36",
  bg2 = "#17385c",
  accent = "#29b6ff",
) {
  return makeCanvasTexture(512, 192, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, bg1);
    grad.addColorStop(1, bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 54px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, w / 2, h * 0.42);
    ctx.fillStyle = accent;
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(subtitle, w / 2, h * 0.76);
  });
}

// Optional real Faro photos auto-loader: reads fotos_faro/manifest.json once (zero 404s when empty).
let photoManifestPromise = null;
function getPhotoManifest() {
  if (!photoManifestPromise) {
    photoManifestPromise = fetch("./fotos_faro/manifest.json")
      .then((r) => (r.ok ? r.json() : { photos: {} }))
      .catch(() => ({ photos: {} }));
  }
  return photoManifestPromise;
}

function tryLoadOptionalPhoto(material, key) {
  getPhotoManifest().then((data) => {
    const filename = data?.photos?.[key];
    if (!filename) return;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      material.map = tex;
      material.emissiveMap = tex;
      material.emissiveIntensity = 0.25;
      material.needsUpdate = true;
    };
    img.src = `./fotos_faro/${filename}`;
  });
}

// ---------- Race Track Spline & Geometry ----------

export const TRACK_WAYPOINTS = [
  new THREE.Vector3(0, 0, 56), // Start/Finish Straight (Faro Entrance Arch)
  new THREE.Vector3(44, 0, 56), // Sweep towards Classroom
  new THREE.Vector3(74, 0, 32), // Giant Pencil Hairpin
  new THREE.Vector3(72, 0, -18), // Giant Desk Straight
  new THREE.Vector3(46, 0, -56), // Giant Chalkboard Corner
  new THREE.Vector3(0, 0, -64), // Back Straight (Notebook Ramp!)
  new THREE.Vector3(-48, 0, -52), // Zapaliname Turn
  new THREE.Vector3(-76, 0, -14), // Patio Chicane
  new THREE.Vector3(-64, 0, 30), // Farito Lighthouse Bend
  new THREE.Vector3(-36, 0, 54), // Final Corner to Finish
];

export const TRACK_WIDTH = 17;
export const TRACK_HALF_WIDTH = TRACK_WIDTH / 2;

export function createTrackCurve() {
  return new THREE.CatmullRomCurve3(TRACK_WAYPOINTS, true, "catmullrom", 0.45);
}

// ---------- 3D Landmarks: Instituto Faro & Saltillo ----------

function buildFaritoLighthouse() {
  const group = new THREE.Group();

  // Base pedestal with glowing ring
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(6.8, 7.8, 2.2, 16),
    new THREE.MeshStandardMaterial({
      color: 0x1e2c42,
      roughness: 0.6,
      metalness: 0.2,
    }),
  );
  base.position.y = 1.1;
  group.add(base);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(7.2, 0.32, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0x35b8ba }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 2.2;
  group.add(ring);

  // White lighthouse and red bands from the verified Instituto Faro crest.
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 5.4, 15, 16),
    new THREE.MeshStandardMaterial({ color: 0xf6edda, roughness: 0.45 }),
  );
  body.position.y = 9.7;
  group.add(body);

  // Cream stripe near bottom
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(4.85, 5.2, 2.4, 16),
    new THREE.MeshStandardMaterial({ color: 0xfff5de, roughness: 0.5 }),
  );
  stripe.position.y = 4.5;
  group.add(stripe);

  const redBandMat = new THREE.MeshStandardMaterial({
    color: 0x9e3340,
    roughness: 0.65,
  });
  for (const y of [5.5, 7, 8.5]) {
    const radius = 5.4 - ((y - 2.2) / 15) * 2 + 0.035;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(radius - 0.04, radius + 0.04, 0.32, 24),
      redBandMat,
    );
    band.position.y = y;
    group.add(band);
  }
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 2.7, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x26313d }),
  );
  door.position.set(0, 3.6, 5.2);
  group.add(door);
  const railingMat = new THREE.MeshStandardMaterial({
    color: 0x26313d,
    metalness: 0.4,
    roughness: 0.4,
  });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 1.8, 6),
      railingMat,
    );
    pole.position.set(Math.cos(a) * 4.1, 18.6, Math.sin(a) * 4.1);
    group.add(pole);
  }
  const balconyRail = new THREE.Mesh(
    new THREE.TorusGeometry(4.1, 0.1, 6, 32),
    railingMat,
  );
  balconyRail.rotation.x = Math.PI / 2;
  balconyRail.position.y = 19.5;
  group.add(balconyRail);

  // Lantern balcony
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.2, 1.1, 16),
    new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.4 }),
  );
  collar.position.y = 17.5;
  group.add(collar);

  // Glowing golden lantern glass
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(3.1, 3.1, 3.6, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe07d }),
  );
  lantern.position.y = 19.8;
  group.add(lantern);

  // Dark lantern roof + spire
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(4.1, 4.2, 16),
    new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.35 }),
  );
  roof.position.y = 23.6;
  group.add(roof);

  const spire = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffd166 }),
  );
  spire.position.y = 26.1;
  group.add(spire);

  // Rotating twin volumetric light beams
  const beamPivot = new THREE.Group();
  beamPivot.userData.dynamic = true;
  beamPivot.position.y = 19.8;
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xc3ecff,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  [-1, 1].forEach((dir) => {
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(7.5, 42, 14, 1, true),
      beamMat,
    );
    beam.rotation.z = dir * (Math.PI / 2 - 0.14);
    beam.position.x = dir * 21;
    beam.position.y = -2.8;
    beamPivot.add(beam);
  });
  group.add(beamPivot);
  group.userData.beamPivot = beamPivot;

  return group;
}

function buildFaroStartArch(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x1c2b44,
    roughness: 0.4,
    metalness: 0.3,
  });
  const neonMat = new THREE.MeshBasicMaterial({ color: 0x29b6ff });

  [-10.5, 10.5].forEach((px) => {
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 14, 2.2),
      pillarMat,
    );
    pillar.position.set(px, 7, 0);
    g.add(pillar);
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 13.5, 2.35),
      neonMat,
    );
    strip.position.set(px, 7, 0);
    g.add(strip);
  });

  // Main overhead marquee billboard
  const bannerTex = makeBannerTexture(
    "INSTITUTO FARO",
    "GRAND PRIX · SALTILLO",
    "#091a33",
    "#12335c",
    "#29b6ff",
  );
  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    emissive: 0x112233,
    emissiveMap: bannerTex,
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });
  tryLoadOptionalPhoto(bannerMat, "fachada.jpg");

  const board = new THREE.Mesh(new THREE.BoxGeometry(23.5, 5.2, 1.4), [
    pillarMat,
    pillarMat,
    pillarMat,
    pillarMat,
    bannerMat,
    bannerMat,
  ]);
  board.position.set(0, 12.2, 0);
  g.add(board);

  // Start traffic lights (3 bulbs)
  const lights = [];
  [-3.2, 0, 3.2].forEach((lx) => {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x334155 }),
    );
    bulb.position.set(lx, 8.9, 0.8);
    g.add(bulb);
    lights.push(bulb);
  });
  g.userData.startLights = lights;
  return g;
}

function buildGiantDesk(x, z, rotY = 0) {
  // Micro-Machines scale desk — tiny cars drive RIGHT UNDERNEATH!
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const legMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.6,
    roughness: 0.35,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: 0xd49a5a,
    roughness: 0.65,
  });

  // 4 tall legs clearing the 17-unit-wide track!
  [
    [-12, -7],
    [12, -7],
    [-12, 7],
    [12, 7],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 13.5, 10),
      legMat,
    );
    leg.position.set(lx, 6.75, lz);
    g.add(leg);
  });

  const top = new THREE.Mesh(new THREE.BoxGeometry(27, 1.4, 16.5), topMat);
  top.position.y = 13.8;
  g.add(top);

  // Giant open book on top of the desk
  const book = new THREE.Mesh(
    new THREE.BoxGeometry(7.5, 1.2, 5.5),
    new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 }),
  );
  book.position.set(-5, 15.1, 1);
  book.rotation.y = 0.25;
  g.add(book);

  return g;
}

function buildGiantPencil(x, z, rotY = 0, length = 18) {
  const g = new THREE.Group();
  g.position.set(x, 1.2, z);
  g.rotation.y = rotY;

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.1, length, 6),
    new THREE.MeshStandardMaterial({ color: 0xf4b400, roughness: 0.5 }),
  );
  shaft.rotation.z = Math.PI / 2;
  g.add(shaft);

  const wood = new THREE.Mesh(
    new THREE.ConeGeometry(1.1, 3.2, 6),
    new THREE.MeshStandardMaterial({ color: 0xe9c899, roughness: 0.7 }),
  );
  wood.rotation.z = -Math.PI / 2;
  wood.position.x = length / 2 + 1.6;
  g.add(wood);

  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 1.1, 6),
    new THREE.MeshStandardMaterial({ color: 0x1e293b }),
  );
  tip.rotation.z = -Math.PI / 2;
  tip.position.x = length / 2 + 2.75;
  g.add(tip);

  const ferrule = new THREE.Mesh(
    new THREE.CylinderGeometry(1.14, 1.14, 1.4, 10),
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.7,
      roughness: 0.25,
    }),
  );
  ferrule.rotation.z = Math.PI / 2;
  ferrule.position.x = -length / 2 - 0.7;
  g.add(ferrule);

  const eraser = new THREE.Mesh(
    new THREE.CylinderGeometry(1.08, 1.08, 2.0, 10),
    new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.65 }),
  );
  eraser.rotation.z = Math.PI / 2;
  eraser.position.x = -length / 2 - 2.3;
  g.add(eraser);

  return g;
}

function buildGiantChalkboard(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const tex = makeChalkboardTexture();
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: 0x102820,
    emissiveMap: tex,
    emissiveIntensity: 0.4,
    roughness: 0.7,
  });
  tryLoadOptionalPhoto(faceMat, "salon.jpg");
  const sideMat = new THREE.MeshStandardMaterial({
    color: 0x7c4d25,
    roughness: 0.7,
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(28, 14, 1.2), [
    sideMat,
    sideMat,
    sideMat,
    sideMat,
    faceMat,
    faceMat,
  ]);
  board.position.y = 10.5;
  g.add(board);

  [-11, 11].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5, 1.4), sideMat);
    leg.position.set(lx, 2.5, 0);
    g.add(leg);
  });
  return g;
}

function buildBillboard(x, z, rotY, title, subtitle, accent, photoFile = null) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const poleMat = new THREE.MeshLambertMaterial({
    color: 0x334155,
  });
  [-5.5, 5.5].forEach((px) => {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 9, 8),
      poleMat,
    );
    pole.position.set(px, 4.5, 0);
    g.add(pole);
  });

  const tex = makeBannerTexture(title, subtitle, "#0b1528", "#152b4a", accent);
  const mat = new THREE.MeshLambertMaterial({
    map: tex,
    emissive: 0x101c30,
    emissiveMap: tex,
    emissiveIntensity: 0.48,
  });
  if (photoFile) tryLoadOptionalPhoto(mat, photoFile);

  const panel = new THREE.Mesh(new THREE.BoxGeometry(15, 6.2, 0.7), [
    poleMat,
    poleMat,
    poleMat,
    poleMat,
    mat,
    mat,
  ]);
  panel.position.y = 8.4;
  g.add(panel);
  return g;
}

export function createCarMesh(teamIndex) {
  const team = TEAMS[teamIndex];
  const root = new THREE.Group();

  // Body pivot lifts up during Pit Stop maintenance!
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const paintMat = new THREE.MeshPhongMaterial({
    color: team.hex,
    shininess: 75,
    specular: 0x667788,
  });
  const darkMat = new THREE.MeshPhongMaterial({
    color: 0x142038,
    shininess: 75,
    specular: 0x667788,
  });

  // Main sporty chassis
  const chassis = new THREE.Mesh(
    new RoundedBoxGeometry(2.3, 0.72, 4.3, 1, 0.23),
    paintMat,
  );
  chassis.position.y = 0.78;
  bodyGroup.add(chassis);

  // Nose wedge
  const nose = new THREE.Mesh(
    new RoundedBoxGeometry(2.05, 0.42, 1.3, 1, 0.17),
    paintMat,
  );
  nose.position.set(0, 0.62, 2.25);
  nose.rotation.x = 0.14;
  bodyGroup.add(nose);

  // Open cockpit with a helmeted driver and race livery.
  const driver = addKartDetails(bodyGroup, team);

  // Rear GT spoiler wing
  const wing = new THREE.Mesh(
    new RoundedBoxGeometry(2.55, 0.16, 0.62, 1, 0.065),
    paintMat,
  );
  wing.position.set(0, 1.56, -1.95);
  wing.rotation.x = 0.13;
  bodyGroup.add(wing);
  [-0.8, 0.8].forEach((sx) => {
    const strut = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.55, 0.3),
      darkMat,
    );
    strut.position.set(sx, 1.28, -1.9);
    bodyGroup.add(strut);
  });

  // A low splitter, side pods and wing end plates create a layered silhouette (crisp BoxGeometry keeps kart tris lean).
  function panel(x, y, z, w, h, d, mat) {
    const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    part.position.set(x, y, z);
    bodyGroup.add(part);
    return part;
  }
  panel(0, 0.36, 2.69, 2.45, 0.13, 0.69, darkMat);
  panel(0, 0.65, 2.875, 0.9, 0.22, 0.11, darkMat);
  panel(0, 0.49, -2.08, 2.1, 0.28, 0.34, darkMat);
  for (const side of [-1, 1]) {
    panel(side * 1.29, 0.75, 0, 0.52, 0.55, 1.42, paintMat);
    panel(side * 1.45, 0.66, 0, 0.25, 0.23, 1.24, darkMat);
    panel(side * 1.22, 0.42, 0.06, 0.72, 0.17, 1.48, darkMat);
    panel(side * 1.09, 0.58, 2.67, 0.13, 0.49, 0.57, paintMat).rotation.x =
      0.23;
    panel(side * 0.69, 1.17, -1.43, 0.55, 0.16, 0.53, darkMat);
    for (let n = 0; n < 3; n++)
      panel(side * 0.69, 1.27, -1.58 + 0.15 * n, 0.48, 0.075, 0.056, paintMat);
  }
  // Side louvers, front air dam, roll hoop and split headlight cages.
  panel(0, 1.29, -0.91, 1.05, 0.41, 0.22, darkMat);
  for (const side of [-1, 1]) {
    const sidePod = panel(
      side * 1.09,
      1.036,
      -0.04,
      0.38,
      0.32,
      1.29,
      paintMat,
    );
    sidePod.rotation.z = side * 0.13;
    panel(side * 0.71, 0.73, 2.89, 0.61, 0.29, 0.18, darkMat);
    panel(side * 0.71, 0.85, 2.84, 0.69, 0.063, 0.22, paintMat);
    for (let n = 0; n < 4; n++) {
      const vent = panel(
        side * 1.127,
        1.21,
        -0.4 + 0.17 * n,
        0.23,
        0.034,
        0.09,
        darkMat,
      );
      vent.rotation.x = 0.32;
    }
    for (let n = 0; n < 3; n++)
      panel(
        side * (0.1 + 0.115 * n),
        0.634,
        2.939,
        0.052,
        0.18,
        0.04,
        paintMat,
      );
  }
  const arc = new THREE.Mesh(
    new THREE.TorusGeometry(0.57, 0.064, 6, 18, Math.PI),
    darkMat,
  );
  arc.position.set(0, 1.22, -0.942);
  bodyGroup.add(arc);
  // Glowing headlights & taillights
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2e4c });
  [-0.72, 0.72].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.14), headMat);
    hl.position.set(lx, 0.738, 2.942);
    bodyGroup.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.2, 0.14), tailMat);
    tl.position.set(lx, 0.82, -2.18);
    bodyGroup.add(tl);
  });

  const shadow = contactShadow();
  root.add(shadow);

  // 4 detachable/spinning wheels — 1 merged single-draw mesh per wheel (combined tire + spoke rim atlas)!
  const wheelAtlas = makeCanvasTexture(256, 128, (ctx) => {
    // Left half (u: 0..0.5): treaded tire sidewall
    ctx.fillStyle = "#343853";
    ctx.fillRect(0, 0, 128, 128);
    for (const y of [56, 64, 72]) {
      ctx.fillStyle = "#0b0e17";
      ctx.fillRect(0, y - 2, 128, 3);
      ctx.fillStyle = "#535568";
      ctx.fillRect(0, y, 128, 1);
    }
    for (const y of [12, 114]) {
      ctx.fillStyle = "#e7e3bd";
      ctx.fillRect(0, y, 128, 1);
      ctx.fillStyle = "#e5bb4e";
      ctx.fillRect(0, y + 3, 128, 1);
    }
    // Right half (u: 0.5..1.0): 7-spoke alloy rim + team color center hub
    ctx.save();
    ctx.translate(192, 64);
    ctx.fillStyle = "#e5ebf1";
    ctx.fillRect(-64, -64, 128, 128);
    ctx.fillStyle = "#071123";
    ctx.beginPath();
    ctx.arc(0, 0, 55, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      ctx.rotate((2 * Math.PI) / 7);
      ctx.fillStyle = "#e7f6ff";
      ctx.fillRect(-6, 15, 12, 44);
    }
    ctx.fillStyle = team.color;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  const wheelMat = new THREE.MeshLambertMaterial({ map: wheelAtlas });

  const tirePart = new THREE.LatheGeometry(
    [
      [0.275, -0.3],
      [0.48, -0.3],
      [0.552, -0.286],
      [0.59, -0.23],
      [0.59, 0.23],
      [0.552, 0.286],
      [0.48, 0.3],
      [0.275, 0.3],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    14,
  );
  tirePart.rotateZ(Math.PI / 2);
  const tUv = tirePart.attributes.uv;
  for (let k = 0; k < tUv.count; k++) tUv.setX(k, tUv.getX(k) * 0.48);

  const rimPart = new THREE.CylinderGeometry(0.35, 0.35, 0.61, 12);
  rimPart.rotateZ(Math.PI / 2);
  const rUv = rimPart.attributes.uv;
  for (let k = 0; k < rUv.count; k++) rUv.setX(k, 0.52 + rUv.getX(k) * 0.46);

  const wheelHome = [
    [-1.25, 0.55, 1.35],
    [1.25, 0.55, 1.35],
    [-1.25, 0.55, -1.35],
    [1.25, 0.55, -1.35],
  ];
  const wheels = wheelHome.map(([wx, wy, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    wg.add(new THREE.Mesh(tirePart.clone(), wheelMat));
    wg.add(new THREE.Mesh(rimPart.clone(), wheelMat));
    batchStatic(wg);
    wg.userData.home = new THREE.Vector3(wx, wy, wz);
    wg.userData.side = Math.sign(wx);
    bodyGroup.add(wg);
    return wg;
  });
  tirePart.dispose();
  rimPart.dispose();

  // Hydraulic Pit Stop Jack Stand (hidden until Pit Stop!)
  const pitJack = new THREE.Group();
  pitJack.visible = false;
  const jackMat = new THREE.MeshLambertMaterial({
    color: 0xfacc15,
    emissive: 0x713f12,
    emissiveIntensity: 0.5,
  });
  const jackBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.16, 3.8),
    jackMat,
  );
  jackBase.position.y = 0.08;
  pitJack.add(jackBase);
  const jackColumn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.55, 1.4, 10),
    jackMat,
  );
  jackColumn.position.y = 0.7;
  pitJack.add(jackColumn);
  root.add(pitJack);

  // Power VFX: Boost flames
  const boostGroup = new THREE.Group();
  boostGroup.visible = false;
  const flameMap = makeCanvasTexture(128, 256, (ctx, w, h) => {
    const halo = ctx.createLinearGradient(0, 0, w, 0);
    for (const [t, c] of [
      [0, "#ff3d0000"],
      [0.23, "#ff67005e"],
      [0.4, "#ffc133ec"],
      [0.5, "#fffbe7"],
      [0.6, "#ffc133ec"],
      [0.77, "#ff67005e"],
      [1, "#ff3d0000"],
    ])
      halo.addColorStop(t, c);
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "destination-in";
    const fade = ctx.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, "#ffffff00");
    fade.addColorStop(0.8, "#ffffff");
    fade.addColorStop(1, "#ffffff00");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);
  });
  const flameMat = new THREE.MeshBasicMaterial({
    map: flameMap,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  boostGroup.position.z = -2.62;
  for (const fx of [-0.72, 0.72]) {
    for (const angle of [0, Math.PI * 0.5]) {
      const flame = new THREE.Mesh(
        new THREE.PlaneGeometry(1.55, 3.6),
        flameMat,
      );
      flame.rotation.set(-Math.PI / 2, 0, angle, "ZXY");
      flame.position.set(fx, 0.65, -1.5);
      boostGroup.add(flame);
    }
  }
  batchStatic(boostGroup);
  bodyGroup.add(boostGroup);

  // Power VFX: 3D Ice Block (Freeze 3s)
  const iceBlock = new THREE.Mesh(
    new THREE.BoxGeometry(3.3, 2.3, 5.2),
    new THREE.MeshLambertMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.55,
      transparent: true,
      opacity: 0.52,
    }),
  );
  iceBlock.position.y = 1.15;
  iceBlock.visible = false;
  bodyGroup.add(iceBlock);

  // Power VFX: Reverse Warning Ring
  const reverseRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.16, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xc76bff }),
  );
  reverseRing.rotation.x = Math.PI / 2;
  reverseRing.position.y = 2.45;
  reverseRing.visible = false;
  bodyGroup.add(reverseRing);

  // Power VFX: Shield Energy Dome
  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.65, 16, 12),
    new THREE.MeshBasicMaterial({
      color: 0x22e58a,
      transparent: true,
      opacity: 0.26,
      wireframe: true,
    }),
  );
  shieldDome.position.y = 1.1;
  shieldDome.visible = false;
  bodyGroup.add(shieldDome);

  // Power VFX: Shockwave Expanding Ring
  const shockRing = new THREE.Mesh(
    // Thin band: scaling keeps it a crisp ring instead of a giant donut.
    new THREE.RingGeometry(0.9, 1, 48),
    new THREE.MeshBasicMaterial({
      color: 0xff8a3d,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  shockRing.rotation.x = -Math.PI / 2;
  shockRing.position.y = 0.7;
  shockRing.visible = false;
  root.add(shockRing);

  // Crown VFX (visible when holding the crown in King of the Crown!)
  const crownGroup = buildCrownMesh(0.64);
  crownGroup.position.y = 3.35;
  crownGroup.visible = false;
  bodyGroup.add(crownGroup);

  // Pit Stop sparks particles (simple reusable group)
  const sparks = new THREE.Group();
  sparks.visible = false;
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
  for (let i = 0; i < 12; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), sparkMat);
    sparks.add(s);
  }
  root.add(sparks);

  // Merge every rigid part by material: ~50 draw calls per kart become ~15,
  // multiplied by four views. Animated groups keep their own meshes.
  for (const g of [
    driver,
    boostGroup,
    iceBlock,
    reverseRing,
    shieldDome,
    crownGroup,
    ...wheels,
  ])
    g.userData.dynamic = true;
  batchStatic(bodyGroup);
  batchStatic(driver);
  batchByColor(bodyGroup);
  batchByColor(driver);

  root.userData = {
    shadow,
    driver,
    bodyGroup,
    wheels,
    pitJack,
    boostGroup,
    iceBlock,
    reverseRing,
    shieldDome,
    shockRing,
    crownGroup,
    sparks,
  };
  return root;
}

export function buildCrownMesh(scale = 1) {
  const g = new THREE.Group();
  const gold = new THREE.MeshPhongMaterial({
    color: 0xffd12a,
    emissive: 0x92400e,
    emissiveIntensity: 0.45,
    shininess: 90,
    specular: 0xfff3b0,
  });
  const gemMat = new THREE.MeshBasicMaterial({
    color: 0xff3b52,
  });
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 0.95, 0.65, 8),
    gold,
  );
  g.add(base);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 5), gold);
    spike.position.set(Math.cos(a) * 0.95, 0.68, Math.sin(a) * 0.95);
    g.add(spike);
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.17),
      gemMat,
    );
    gem.position.set(Math.cos(a) * 1.08, 0, Math.sin(a) * 1.08);
    g.add(gem);
  }
  batchStatic(g);
  g.scale.setScalar(scale);
  return g;
}

// ---------- Mode Arenas Builder ----------

export function buildModeWorld(scene, modeId) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const meta = {
    worldGroup,
    animated: [],
    boostPads: [],
    itemCrates: [],
    startLights: [],
    ballMesh: null,
    crownPickup: null,
    trackCurve: null,
    trackSamples: [],
    rampZones: [],
  };

  // Shared campus ground plane (Lambert for fast 4-view fragment shading)
  const groundMat = new THREE.MeshLambertMaterial({
    map: makeCanvasTexture(
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = "#7fac57";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#89b760";
        ctx.fillRect(0, 0, w / 2, h);
        for (let i = 0; i < 9000; i++) {
          ctx.fillStyle = i % 2 ? "#ffe5ac24" : "#22442422";
          ctx.fillRect(Math.random() * w, Math.random() * h, 2, 4);
        }
      },
      22,
      22,
    ),
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  worldGroup.add(ground);

  ground.receiveShadow = true;
  buildCampus(worldGroup, modeId);

  if (modeId === "race") {
    buildRaceArena(worldGroup, meta);
  } else if (modeId === "soccer") {
    buildSoccerArena(worldGroup, meta);
  } else {
    buildCrownArena(worldGroup, meta);
  }

  if (modeId === "race") {
    addCircuitFurniture(worldGroup, meta, elevation);
    viaduct(worldGroup, meta);
    addSchoolHall(worldGroup, meta);
  }
  meta.itemCrates.forEach((c) => (c.mesh.userData.dynamic = true));
  meta.startLights.forEach((o) => (o.userData.dynamic = true));
  if (meta.ballMesh) meta.ballMesh.userData.dynamic = true;
  if (meta.crownPickup) meta.crownPickup.userData.dynamic = true;
  // Convert static untextured MeshStandardMaterial props to MeshLambertMaterial so batchByColor merges them cleanly.
  const replacedMats = new Set();
  worldGroup.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    let isDyn = false;
    for (let p = o; p && p !== worldGroup; p = p.parent) {
      if (p.userData.dynamic) { isDyn = true; break; }
    }
    if (isDyn) return;
    const m = o.material;
    if (m.type === "MeshStandardMaterial" && !m.transparent && !m.emissiveMap) {
      replacedMats.add(m);
      o.material = new THREE.MeshLambertMaterial({
        color: m.color,
        map: m.map || null,
        side: m.side,
        vertexColors: m.vertexColors,
      });
    }
  });
  replacedMats.forEach((m) => m.dispose());
  batchStatic(worldGroup);
  batchByColor(worldGroup);
  return meta;
}

function buildRaceArena(group, meta) {
  const curve = createTrackCurve();
  meta.trackCurve = curve;
  meta.trackLength = curve.getLength();
  const segments = 160;
  const roadTex = makeAsphaltTexture();
  roadTex.wrapS = roadTex.wrapT = THREE.RepeatWrapping;

  // Build smooth flat road ribbon & red/white curbs along spline
  const positions = [];
  const uvs = [];
  const indices = [];
  const curbPositions = [];
  const curbColors = [];
  const curbIndices = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPointAt(t % 1);
    const tangent = curve.getTangentAt(t % 1).normalize();
    const right = new THREE.Vector3(-tangent.z, 0, tangent.x);

    if (i < segments) {
      meta.trackSamples.push({
        t,
        pt: pt.clone(),
        tangent: tangent.clone(),
        right: right.clone(),
      });
    }

    const height = elevation(t);
    const leftPt = pt.clone().addScaledVector(right, -TRACK_HALF_WIDTH);
    const rightPt = pt.clone().addScaledVector(right, TRACK_HALF_WIDTH);
    positions.push(
      leftPt.x,
      height + 0.04,
      leftPt.z,
      rightPt.x,
      height + 0.04,
      rightPt.z,
    );
    uvs.push(0, i * 0.45, 1, i * 0.45);

    // Outer & inner neon/red-white curb strips
    const isRed = Math.floor(i / 2) % 2 === 0;
    const cR = isRed ? 0.65 : 0.95;
    const cG = isRed ? 0.06 : 0.93;
    const cB = isRed ? 0.08 : 0.85;

    [-1, 1].forEach((side) => {
      const inner = pt.clone().addScaledVector(right, side * TRACK_HALF_WIDTH);
      const outer = pt
        .clone()
        .addScaledVector(right, side * (TRACK_HALF_WIDTH + 1.4));
      curbPositions.push(
        inner.x,
        height + 0.08,
        inner.z,
        outer.x,
        height + 0.25,
        outer.z,
      );
      curbColors.push(cR, cG, cB, cR, cG, cB);
    });

    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      const cb = i * 4;
      // left curb
      curbIndices.push(cb, cb + 1, cb + 4, cb + 1, cb + 5, cb + 4);
      // right curb
      curbIndices.push(cb + 2, cb + 6, cb + 3, cb + 3, cb + 6, cb + 7);
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  roadGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();
  const roadMesh = new THREE.Mesh(
    roadGeo,
    new THREE.MeshLambertMaterial({ map: roadTex }),
  );
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  const curbGeo = new THREE.BufferGeometry();
  curbGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(curbPositions, 3),
  );
  curbGeo.setAttribute(
    "color",
    new THREE.Float32BufferAttribute(curbColors, 3),
  );
  curbGeo.setIndex(curbIndices);
  curbGeo.computeVertexNormals();
  group.add(
    new THREE.Mesh(
      curbGeo,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
      }),
    ),
  );

  // Checkered Start/Finish line at t=0
  const startPt = curve.getPointAt(0);
  const startTan = curve.getTangentAt(0).normalize();
  const startAngle = Math.atan2(startTan.x, startTan.z);
  const finishStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(TRACK_WIDTH, 4.2),
    new THREE.MeshBasicMaterial({ map: makeCheckeredTexture() }),
  );
  finishStrip.rotation.x = -Math.PI / 2;
  finishStrip.rotation.z = -startAngle;
  finishStrip.position.set(startPt.x, 0.09, startPt.z);
  group.add(finishStrip);

  const crestTexture = new THREE.TextureLoader().load(crestUrl);
  crestTexture.colorSpace = THREE.SRGBColorSpace;
  const crest = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 4.8),
    new THREE.MeshStandardMaterial({ map: crestTexture, roughness: 0.8 }),
  );
  crest.position.set(startPt.x, 14, startPt.z);
  crest.rotation.y = startAngle + Math.PI;
  group.add(crest);

  // 3D Instituto Faro Start Arch
  const arch = buildFaroStartArch(startPt.x, startPt.z, startAngle);
  group.add(arch);
  meta.startLights = arch.userData.startLights;

  // Giant 3D Farito Lighthouse right in the infield!
  const farito = buildFaritoLighthouse();
  farito.position.set(-6, 0, -2);
  group.add(farito);
  meta.animated.push((dt) => {
    farito.userData.beamPivot.rotation.y += dt * 0.75;
  });

  // Giant Micro-Machines Classroom Zone!
  // 1) Giant wooden desk straddling the east straight
  const deskSample = curve.getPointAt(0.32);
  const deskTan = curve.getTangentAt(0.32);
  group.add(
    buildGiantDesk(
      deskSample.x,
      deskSample.z,
      Math.atan2(deskTan.x, deskTan.z),
    ),
  );

  // 2) Giant Open English Notebook Ramp on the north straight!
  const rampPt = curve.getPointAt(0.5);
  const rampTan = curve.getTangentAt(0.5).normalize();
  const rampAngle = Math.atan2(rampTan.x, rampTan.z);
  const notebookRamp = new THREE.Mesh(
    new THREE.BoxGeometry(13.5, 0.7, 13),
    new THREE.MeshStandardMaterial({
      map: makeNotebookTexture(),
      roughness: 0.6,
    }),
  );
  notebookRamp.position.set(rampPt.x, elevation(0.5) + 0.52, rampPt.z);
  notebookRamp.rotation.order = "YXZ";
  notebookRamp.rotation.y = rampAngle;
  notebookRamp.rotation.x = -0.14;
  group.add(notebookRamp);
  meta.rampZones.push({ x: rampPt.x, z: rampPt.z, radius: 7.5 });

  // 3) Giant 3D Yellow Pencils guarding the corners
  group.add(buildGiantPencil(87, 16, 1.35, 22));
  group.add(buildGiantPencil(58, -68, -0.35, 20));
  group.add(buildGiantPencil(-88, 6, 1.45, 22));

  // 4) Giant 3D Chalkboard towering over the northeast bend
  group.add(buildGiantChalkboard(54, -76, -0.35));

  // 5) Instituto Faro & Saltillo Grade Billboards (auto-upgrade if photos dropped into fotos_faro/)
  group.add(
    buildBillboard(
      -56,
      -72,
      0.55,
      "1A · 1B · 1C",
      "INSTITUTO FARO",
      "#22e58a",
      "cancha.jpg",
    ),
  );
  group.add(
    buildBillboard(
      -94,
      -18,
      1.45,
      "2A · 2B · 2C",
      "SALTILLO · COAHUILA",
      "#ffc928",
      "saltillo.jpg",
    ),
  );
  group.add(
    buildBillboard(-52, 74, -2.6, "3A · 3B · 3C", "POWER ENGINEERS", "#ff3b5c"),
  );
  group.add(
    buildBillboard(42, 76, 2.8, "FARO TURBO", "ENGLISH LEAGUE", "#29b6ff"),
  );

  // 6 Boost Pads along the track (shared material so batchStatic merges all 6 into 1 draw)
  const boostTex = makeBoostPadTexture();
  const boostMat = new THREE.MeshBasicMaterial({
    map: boostTex,
    transparent: true,
    opacity: 0.94,
  });
  const boostTs = [0.12, 0.28, 0.44, 0.62, 0.78, 0.91];
  boostTs.forEach((bt) => {
    const p = curve.getPointAt(bt);
    const tan = curve.getTangentAt(bt).normalize();
    const ang = Math.atan2(tan.x, tan.z);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 8.5), boostMat);
    pad.rotation.set(
      -Math.PI / 2 + slope(bt, meta.trackLength),
      ang + Math.PI,
      0,
      "YXZ",
    );
    pad.position.set(p.x, elevation(bt) + 0.23, p.z);
    group.add(pad);
    meta.boostPads.push({ x: p.x, z: p.z, radius: 4.3 });
  });

  // 8 Spinning Power Crates
  const crateTs = [0.08, 0.22, 0.38, 0.54, 0.68, 0.82, 0.18, 0.73];
  crateTs.forEach((ct, idx) => {
    const p = curve.getPointAt(ct);
    const tan = curve.getTangentAt(ct).normalize();
    const right = new THREE.Vector3(-tan.z, 0, tan.x);
    const offset = idx % 2 === 0 ? -3.4 : 3.4;
    const pos = p.clone().addScaledVector(right, offset);
    const crate = createPowerCrateMesh();
    crate.position.set(pos.x, 1.45 + elevation(ct), pos.z);
    group.add(crate);
    meta.itemCrates.push({
      mesh: crate,
      x: pos.x,
      z: pos.z,
      baseY: elevation(ct),
      cooldown: 0,
    });
  });
}

function buildSoccerArena(group, meta) {
  const W = 86;
  const H = 58;
  const halfW = W / 2;
  const halfH = H / 2;

  // Pitch floor
  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    new THREE.MeshLambertMaterial({ map: makeTurfTexture() }),
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.y = 0.04;
  pitch.receiveShadow = true;
  group.add(pitch);

  // Translucent neon arena walls
  const wallMat = new THREE.MeshLambertMaterial({
    color: 0x1e3a5f,
    emissive: 0x0b2545,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.42,
  });
  const rimMat = new THREE.MeshBasicMaterial({ color: 0x29b6ff });

  // Top & Bottom full walls
  [-halfH, halfH].forEach((wz) => {
    const wMesh = new THREE.Mesh(new THREE.BoxGeometry(W, 1.25, 1.2), wallMat);
    wMesh.position.set(0, 0.625, wz);
    group.add(wMesh);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(W, 0.35, 1.35), rimMat);
    rim.position.set(0, 1.25, wz);
    group.add(rim);
  });

  // Left & Right walls with 18-unit wide Goal Openings in the middle!
  const goalHalf = 9.5;
  const sideLen = halfH - goalHalf;
  // Shared net texture & material so both goal nets batch into 1 draw call.
  const net = makeCanvasTexture(
    128,
    128,
    (c, w, h) => {
      c.strokeStyle = "#ffffffca";
      c.lineWidth = 3;
      for (let i = 0; i <= 4; i++) {
        c.beginPath();
        c.moveTo(i * 32, 0);
        c.lineTo(i * 32, h);
        c.moveTo(0, i * 32);
        c.lineTo(w, i * 32);
        c.stroke();
      }
    },
    5,
    2,
  );
  const cloth = new THREE.MeshBasicMaterial({
    map: net,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
  });
  [-halfW, halfW].forEach((wx) => {
    const isOrangeGoal = wx > 0;
    const goalColor = isOrangeGoal ? 0xff7b29 : 0x29b6ff;
    [-1, 1].forEach((sy) => {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 1.25, sideLen),
        wallMat,
      );
      seg.position.set(wx, 0.625, sy * (goalHalf + sideLen / 2));
      group.add(seg);
    });

    // 3D Goal Box + Glowing Frame
    const goalDepth = 7.5;
    const dir = isOrangeGoal ? 1 : -1;
    // A net behind the goal line, open at the front.
    const frame = new THREE.MeshBasicMaterial({
      color: goalColor,
      toneMapped: false,
    });
    const back = new THREE.Mesh(
      new THREE.PlaneGeometry(2 * goalHalf, 7.5),
      cloth,
    );
    back.position.set(wx + dir * goalDepth, 3.75, 0);
    back.rotation.y = Math.PI / 2;
    group.add(back);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.PlaneGeometry(goalDepth, 7.5),
        cloth,
      );
      wing.position.set(wx + (dir * goalDepth) / 2, 3.75, side * goalHalf);
      group.add(wing);
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.39, 0.39, 7.5, 12),
        frame,
      );
      post.position.set(wx, 3.75, side * goalHalf);
      group.add(post);
      const brace = new THREE.Mesh(
        new THREE.BoxGeometry(goalDepth, 0.25, 0.25),
        frame,
      );
      brace.position.set(wx + (dir * goalDepth) / 2, 7.5, side * goalHalf);
      group.add(brace);
    }
    const crossbar = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.8, goalHalf * 2 + 1),
      new THREE.MeshBasicMaterial({ color: goalColor }),
    );
    crossbar.position.set(wx, 7.6, 0);
    group.add(crossbar);
  });

  // 4 Corner Stadium Floodlight Towers + Farito watching from midfield!
  const farito = buildFaritoLighthouse();
  farito.scale.setScalar(0.8);
  farito.position.set(0, 0, -halfH - 13);
  group.add(farito);
  meta.animated.push((dt) => {
    farito.userData.beamPivot.rotation.y += dt * 0.9;
  });

  group.add(
    buildBillboard(
      -24,
      -halfH - 9,
      0,
      "FARO LEAGUE",
      "BLUE & GREEN vs RED & GOLD",
      "#29b6ff",
      "cancha.jpg",
    ),
  );
  group.add(
    buildBillboard(
      24,
      -halfH - 9,
      0,
      "INSTITUTO FARO",
      "SALTILLO STADIUM",
      "#ff7b29",
      "fachada.jpg",
    ),
  );

  // 4 Boost Pads in corners + 2 midfield (shared material batches all 6 into 1 draw call)
  const boostTex = makeBoostPadTexture();
  const soccerBoostMat = new THREE.MeshBasicMaterial({
    map: boostTex,
    color: 0xffd166,
  });
  [
    [-32, -20],
    [32, -20],
    [-32, 20],
    [32, 20],
    [0, -18],
    [0, 18],
  ].forEach(([bx, bz]) => {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(3.2, 16), soccerBoostMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(bx, 0.1, bz);
    group.add(pad);
    meta.boostPads.push({ x: bx, z: bz, radius: 3.6 });
  });

  // 4 Power Crates on flanks
  [
    [-18, -22],
    [18, -22],
    [-18, 22],
    [18, 22],
  ].forEach(([cx, cz]) => {
    const crate = createPowerCrateMesh();
    crate.position.set(cx, 1.45, cz);
    group.add(crate);
    meta.itemCrates.push({ mesh: crate, x: cx, z: cz, cooldown: 0 });
  });

  // Giant Glowing Soccer Ball
  const ballGroup = new THREE.Group();
  ballGroup.add(createFootball(3.2));
  ballGroup.position.set(0, 3.2, 0);
  group.add(ballGroup);
  meta.ballMesh = ballGroup;
  const shade = contactShadow();
  shade.userData.dynamic = true;
  shade.scale.set(2.1, 1.5, 1);
  meta.ballShadow = shade;
  group.add(shade);
}

function buildCrownArena(group, meta) {
  const R = 48;

  // Octagonal glowing Faro Plaza floor
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R + 2, 1.2, 24),
    new THREE.MeshLambertMaterial({
      map: pavingTexture(),
      color: 0xeee1ce,
    }),
  );
  floor.position.y = -0.56;
  floor.receiveShadow = true;
  group.add(floor);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(R, 0.65, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0xffc928 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.25;
  group.add(ring);

  // Decorative inner circles
  [14, 30].forEach((r, idx) => {
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(r - 0.35, r + 0.35, 36),
      new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0xffc928 : 0x29b6ff,
        side: THREE.DoubleSide,
      }),
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.08;
    group.add(inner);
  });

  // Perimeter bumpers + Farito & Faro landmarks around the plaza
  const farito = buildFaritoLighthouse();
  farito.scale.setScalar(0.82);
  farito.position.set(0, 0, -R - 14);
  group.add(farito);
  meta.animated.push((dt) => {
    farito.userData.beamPivot.rotation.y += dt * 1.1;
  });

  group.add(buildGiantChalkboard(-34, -R - 6, 0.45));
  group.add(
    buildBillboard(
      34,
      -R - 6,
      -0.45,
      "KING OF THE CROWN",
      "INSTITUTO FARO",
      "#ffc928",
      "fachada.jpg",
    ),
  );
  group.add(buildGiantPencil(-R - 6, 12, 1.3, 22));
  group.add(buildGiantPencil(R + 6, 12, -1.3, 22));

  // 4 Neon Pillars inside arena for fun cat-and-mouse jukes
  const pillarMat = new THREE.MeshStandardMaterial({
    map: makeCanvasTexture(1024, 320, (ctx, w, h) => {
      ctx.fillStyle = "#122855";
      ctx.fillRect(0, 0, w, h);
      for (const x of [0, 256, 512, 768]) {
        ctx.fillStyle = "#ffc634";
        ctx.beginPath();
        ctx.moveTo(x + 57, 111);
        ctx.lineTo(x + 91, 145);
        ctx.lineTo(x + 128, 84);
        ctx.lineTo(x + 164, 145);
        ctx.lineTo(x + 201, 111);
        ctx.lineTo(x + 186, 191);
        ctx.lineTo(x + 70, 191);
        ctx.fill();
        ctx.fillRect(x + 70, 200, 116, 10);
        ctx.fillStyle = "#1b5894";
        ctx.fillRect(x + 10, 0, 8, h);
      }
      ctx.fillStyle = "#ffc634";
      ctx.fillRect(0, 32, w, 8);
      ctx.fillRect(0, h - 42, w, 8);
    }),
    roughness: 0.37,
  });
  const capMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  [
    [-19, -19],
    [19, -19],
    [-19, 19],
    [19, 19],
  ].forEach(([px, pz]) => {
    const p = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.8, 7, 12),
      pillarMat,
    );
    p.position.set(px, 3.5, pz);
    group.add(p);
    const cap = new THREE.Mesh(
      new THREE.TorusGeometry(2.7, 0.25, 8, 16),
      capMat,
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.set(px, 6.8, pz);
    group.add(cap);
    const foot = cap.clone();
    foot.position.y = 0.5;
    group.add(foot);
    p.castShadow = true;
  });

  // 4 Boost Pads (shared material batches all 4 into 1 draw call)
  const boostTex = makeBoostPadTexture();
  const crownBoostMat = new THREE.MeshBasicMaterial({
    map: boostTex,
    toneMapped: false,
  });
  [
    [0, -26],
    [0, 26],
    [-26, 0],
    [26, 0],
  ].forEach(([bx, bz]) => {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(3.4, 16), crownBoostMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(bx, 0.09, bz);
    group.add(pad);
    meta.boostPads.push({ x: bx, z: bz, radius: 3.8 });
  });

  // 4 Power Crates
  [
    [-32, -14],
    [32, -14],
    [-32, 14],
    [32, 14],
  ].forEach(([cx, cz]) => {
    const crate = createPowerCrateMesh();
    crate.position.set(cx, 1.45, cz);
    group.add(crate);
    meta.itemCrates.push({ mesh: crate, x: cx, z: cz, cooldown: 0 });
  });

  // Center Floating Golden Crown Pickup + Tall Golden Sky Beacon
  const crownPickup = new THREE.Group();
  const crownMesh = buildCrownMesh(1.35);
  crownMesh.position.y = 2.0;
  crownPickup.add(crownMesh);
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 1.8, 36, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffd12a,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  beacon.position.y = 18;
  crownPickup.add(beacon);
  group.add(crownPickup);
  meta.crownPickup = crownPickup;
}

function createPowerCrateMesh() {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.35, 0),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.7, 0.12, 5, 12),
    new THREE.MeshBasicMaterial({ color: 0xffc928 }),
  );
  g.add(box, ring);
  batchByColor(g);
  return g;
}

export function createBaseScene() {
  const scene = new THREE.Scene();
  buildSky(scene);
  // Two crisp lights (hemisphere + warm sun) keep afternoon contrast with 33% less fragment work.
  scene.add(new THREE.HemisphereLight(0xf6f8ff, 0x8e8699, 1.85));
  const sun = new THREE.DirectionalLight(0xffdfa6, 3.15);
  sun.position.set(-118, 70, 74);
  scene.add(sun);
  return scene;
}
