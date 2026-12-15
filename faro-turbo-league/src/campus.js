import * as THREE from "three";
import ridgeUrl from "./assets/sierra.webp";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Visual references and confidence are documented in REFERENCES.md. Architecture
// is a playable interpretation, not a surveyed reconstruction of the school.
export function canvasMap(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function pavingTexture() {
  const tex = canvasMap(512, 512, (c, w, h) => {
    c.fillStyle = "#8a6550";
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        c.fillStyle = ["#c1906d", "#b78460", "#ad7759", "#ca9874"][
          (x * 7 + y * 3) % 4
        ];
        c.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
        c.strokeStyle = "#ffffff12";
        c.strokeRect(x * 64 + 5, y * 64 + 5, 54, 54);
      }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}
function sign(text, sub, w = 1024) {
  return canvasMap(w, 256, (c) => {
    c.fillStyle = "#f7ecce";
    c.fillRect(0, 0, w, 256);
    c.fillStyle = "#12394c";
    c.fillRect(0, 0, 20, 256);
    c.fillStyle = "#b93d42";
    c.fillRect(20, 0, 12, 256);
    c.textAlign = "center";
    c.font = "900 94px sans-serif";
    c.fillStyle = "#132948";
    c.fillText(text, w / 2, 135);
    c.font = "600 27px sans-serif";
    c.fillStyle = "#4e635f";
    c.fillText(sub, w / 2, 200);
  });
}
// Merge geometry by material once. Hundreds of facade details cost a handful of draws.
export function batchStatic(group) {
  const buckets = new Map();
  group.updateWorldMatrix(true, true);
  const local = new THREE.Matrix4().copy(group.matrixWorld).invert();
  group.traverse((o) => {
    let dynamic = false;
    for (let p = o; p && p !== group; p = p.parent) {
      if (p.userData.dynamic) {
        dynamic = true;
        break;
      }
    }
    if (o.isMesh && !dynamic && !Array.isArray(o.material)) {
      const key = o.material.uuid;
      if (!buckets.has(key))
        buckets.set(key, {
          material: o.material,
          parts: [],
          objects: [],
          cast: false,
          receive: false,
        });
      const b = buckets.get(key);
      let g = o.geometry.clone();
      g.applyMatrix4(o.matrixWorld).applyMatrix4(local);
      g = g.index ? g.toNonIndexed() : g;
      b.parts.push(g);
      b.objects.push(o);
      b.cast ||= o.castShadow;
      b.receive ||= o.receiveShadow;
    }
  });
  for (const b of buckets.values()) {
    if (b.objects.length < 2) {
      b.parts.forEach((p) => p.dispose());
      continue;
    }
    const geo = mergeGeometries(b.parts);
    b.parts.forEach((p) => p.dispose());
    if (!geo) continue;
    const mesh = new THREE.Mesh(geo, b.material);
    mesh.castShadow = b.cast;
    mesh.receiveShadow = b.receive;
    b.objects.forEach((o) => {
      o.removeFromParent();
      o.geometry.dispose();
    });
    group.add(mesh);
  }
}
// Merge rigid, untextured, opaque parts that differ only in color: the color
// moves into a vertex attribute, so the pixels match the separate meshes.
// Roughness/metalness are bucketed to 0.05, which is invisible on a TV.
export function batchByColor(group) {
  const buckets = new Map();
  group.updateWorldMatrix(true, true);
  const local = new THREE.Matrix4().copy(group.matrixWorld).invert();
  group.traverse((o) => {
    for (let p = o; p && p !== group; p = p.parent)
      if (p.userData.dynamic || !p.visible) return;
    const m = o.material;
    if (
      !o.isMesh ||
      Array.isArray(m) ||
      m.transparent ||
      m.map ||
      m.matcap ||
      m.vertexColors ||
      !["MeshStandardMaterial", "MeshPhysicalMaterial", "MeshLambertMaterial", "MeshPhongMaterial", "MeshBasicMaterial"].includes(m.type)
    )
      return;
    const q = (v) => Math.round((v ?? 0) * 20);
    const key = [
      m.type,
      q(m.roughness),
      q(m.metalness),
      q(m.shininess),
      q(m.clearcoat),
      q(m.clearcoatRoughness),
      m.emissive?.getHex() ?? 0,
      q(m.emissiveIntensity),
      m.side,
      m.flatShading,
    ].join("|");
    if (!buckets.has(key))
      buckets.set(key, {
        material: m,
        parts: [],
        objects: [],
        cast: false,
        receive: false,
      });
    const b = buckets.get(key);
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const name of Object.keys(g.attributes))
      if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    g.applyMatrix4(o.matrixWorld).applyMatrix4(local);
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      colors[i * 3] = m.color.r;
      colors[i * 3 + 1] = m.color.g;
      colors[i * 3 + 2] = m.color.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    b.parts.push(g);
    b.objects.push(o);
    b.cast ||= o.castShadow;
    b.receive ||= o.receiveShadow;
  });
  for (const b of buckets.values()) {
    if (b.objects.length < 2) {
      b.parts.forEach((p) => p.dispose());
      continue;
    }
    const geo = mergeGeometries(b.parts);
    b.parts.forEach((p) => p.dispose());
    if (!geo) continue;
    const material = b.material.clone();
    material.color.setRGB(1, 1, 1);
    material.vertexColors = true;
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = b.cast;
    mesh.receiveShadow = b.receive;
    b.objects.forEach((o) => {
      o.removeFromParent();
      o.geometry.dispose();
    });
    group.add(mesh);
  }
}

export function buildCampus(parent, mode) {
  const g = new THREE.Group();
  g.name = "Faro campus — reference-inspired";
  const m = {
    cream: new THREE.MeshLambertMaterial({ color: 0xeee1b8 }),
    gray: new THREE.MeshLambertMaterial({ color: 0x8f8b7d }),
    white: new THREE.MeshLambertMaterial({ color: 0xf7efd9 }),
    red: new THREE.MeshLambertMaterial({ color: 0x943d41 }),
    metal: new THREE.MeshLambertMaterial({ color: 0x3a525c }),
    glass: new THREE.MeshPhongMaterial({ color: 0x5c9ba8, shininess: 80 }),
    wood: new THREE.MeshLambertMaterial({ color: 0xa5683d }),
    leaf: new THREE.MeshLambertMaterial({ color: 0x527b4b }),
    leaf2: new THREE.MeshLambertMaterial({ color: 0x719154 }),
  };
  const box = (x, y, z, w, h, d, mat) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m[mat] || mat);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    g.add(o);
    return o;
  };
  const wing = (x, z, w, depth) => {
    box(x, 5.6, z, w, 11.2, depth, "cream");
    box(x, 1.6, z + depth / 2 + 0.08, w, 3.2, 0.2, "gray");
    box(x, 11.3, z, w + 1.6, 0.65, depth + 1.2, "white");
    box(x, 10.8, z + depth / 2 + 0.3, w + 0.8, 0.35, 0.65, "red");
    for (let px = x - w / 2 + 3; px < x + w / 2; px += 7) {
      box(px, 6.7, z + depth / 2 + 0.16, 4.6, 4.4, 0.26, "metal");
      box(px, 6.7, z + depth / 2 + 0.34, 4.15, 3.95, 0.08, "glass");
      box(px, 6.7, z + depth / 2 + 0.42, 0.1, 4, 0.14, "white");
      box(px, 6.7, z + depth / 2 + 0.42, 4.2, 0.12, 0.14, "white");
      box(px + 3.4, 5.5, z + depth / 2 + 0.4, 0.7, 11, 1, "cream");
    }
    box(x, 9.7, z + depth / 2 + 4, w + 1, 0.5, 8, "white");
    for (let px = x - w / 2 + 1; px < x + w / 2; px += 12)
      box(px, 4.8, z + depth / 2 + 7, 0.45, 9.6, 0.45, "metal");
  };
  if (mode === "race") {
    wing(0, -24, 64, 11);
    wing(-29, 4, 10, 40);
    // Public photo: cream / gray hall, raised tiled stage and ceiling fans.
    for (let n = 0; n < 4; n++)
      box(25, n * 0.45 + 0.2, -8 - n * 1.8, 14, 0.4, 1.8, "gray");
    box(25, 2.1, -16, 14, 0.4, 9, "wood");
  } else wing(0, -88, 108, 15);
  // Human-scale entrance sign and a school gate, not a photo billboard.
  const sx = 0,
    sz = mode === "race" ? -17.9 : -80.3;
  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 7.5),
    new THREE.MeshLambertMaterial({
      map: sign("INSTITUTO FARO", "SALTILLO · ENGLISH MOTOR CLUB"),
    }),
  );
  badge.position.set(sx, 15, sz);
  badge.userData.dynamic = true;
  g.add(badge);
  box(sx - 15.5, 12, sz, 0.6, 9, 0.6, "metal");
  box(sx + 15.5, 12, sz, 0.6, 9, 0.6, "metal");
  // Rows of trees and terracotta planters around the racing circuit / arena.
  const tree = (x, z, scale = 1) => {
    box(x, 0.5, z, 4 * scale, 1, 4 * scale, "gray");
    box(x, 3.5 * scale, z, 0.75 * scale, 6 * scale, 0.75 * scale, "wood");
    for (let i = 0; i < 6; i++) {
      const o = new THREE.Mesh(
        new THREE.IcosahedronGeometry((2.8 - i * 0.11) * scale, 0),
        i % 2 ? m.leaf2 : m.leaf,
      );
      o.position.set(
        x + Math.cos(i * 2.4) * 2.6 * scale,
        (6 + i * 0.64) * scale,
        z + Math.sin(i * 2.4) * 2.6 * scale,
      );
      o.castShadow = true;
      g.add(o);
    }
  };
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2,
      r = mode === "race" ? 112 : 89;
    tree(Math.cos(a) * r, Math.sin(a) * r, 1 + (i % 3) * 0.18);
  }
  // Planted borders fill the quiet spaces without adding draw calls per leaf.
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2,
      r = mode === "race" ? 119 : 95;
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const bush = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.8, 0),
      i % 2 ? m.leaf : m.leaf2,
    );
    bush.position.set(x, 1.2, z);
    bush.scale.set(1.7, 0.8, 1);
    bush.castShadow = false;
    g.add(bush);
    if (i % 3 === 0) box(x, 2.6, z, 0.6, 0.5, 0.6, m.red);
  }
  // Low roofs beyond the school form the blocks along the boulevard.
  const roofs = [m.white, m.cream, m.gray, m.red];
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2,
      r = 144 + 10 * Math.sin(3 * i);
    const h = 4 + ((i * 17) % 9);
    const block = new THREE.Group();
    block.position.set(r * Math.sin(a), 0, r * Math.cos(a));
    block.rotation.y = a;
    g.add(block);
    function facade(y, z, w, height, d, material) {
      const o = box(0, y, z, w, height, d, material);
      block.add(o);
    }
    facade(h / 2, 0, 15.5, h, 10, roofs[i % 4]);
    facade(h, -0.4, 16.2, 0.52, 10.8, m.white);
    facade(h - 2, -5.04, 11, 1.5, 0.15, m.glass);
    if (i % 4 === 0) facade(h + 1.2, 0, 3, 2.4, 3, m.metal);
  }
  // Spectators are grouped by shirt color and share a small set of materials.
  const crowd = [m.red, m.white, m.metal, m.glass, m.wood];
  const skin = new THREE.MeshLambertMaterial({ color: 0xeaa579 });
  // Bleachers and alternating school-color seats facing the course.
  const tribune = (x, z, angle) => {
    const stand = new THREE.Group();
    stand.position.set(x, 0, z);
    stand.rotation.y = angle;
    g.add(stand);
    const seat = (x, y, z, w, h, d, mat) =>
      stand.add(box(x, y, z, w, h, d, mat));
    for (let row = 0; row < 5; row++) {
      seat(0, row * 0.56 + 0.5, -row * 1.65, 33, row * 1.12 + 1, 1.7, "gray");
      for (let i = 0; i < 18; i++) {
        if (i === 8 || i === 9) continue;
        const x = (i - 8.5) * 1.75,
          y = row * 1.12 + 1.25,
          z = -row * 1.65;
        const color = ["red", "white", "metal"][(i + row * 2) % 3];
        const empty = (i + row * 4) % 7 === 0;
        if (empty) {
          seat(x, y, z, 1.52, 0.33, 1.3, color);
          seat(x, y + 0.55, z - 0.55, 1.52, 1.05, 0.22, color);
          continue;
        }
        const raised = ((i * 3 + row) % 3) * 0.19;
        const shirt = crowd[(i * 7 + row) % 5];
        seat(x, y + 0.65 + raised, z, 0.96, 1.12, 0.66, shirt);
        const head = box(x, y + 1.42 + raised, z, 0.56, 0.56, 0.56, skin);
        stand.add(head);
      }
    }
    for (const x of [-16, 0, 16]) seat(x, 5, -7.5, 0.4, 10, 0.4, "metal");
    seat(0, 10, -4, 34, 0.5, 10, "white");
    seat(0, 9.7, 1, 34, 0.55, 0.15, "red");
  };
  if (mode === "race") {
    tribune(14, 73, Math.PI);
    tribune(-25, -85, 0);
    for (const x of [-40, 40]) for (const z of [-20, 0, 20]) tree(x, z, 0.91);
  } else {
    const edge = mode === "soccer" ? 46 : 62;
    for (const side of [-1, 1]) {
      tribune(side * 23, edge, Math.PI);
      tribune(side * 64, 0, (-side * Math.PI) / 2);
    }
  }
  // Covered bench bays, railings and floodlight poles.
  for (const x of [-52, 52]) {
    const z = mode === "race" ? 7 : 51;
    box(x, 1.4, z, 11, 0.45, 2.1, "wood");
    box(x, 2.6, z - 1, 11, 2, 0.3, "wood");
    [-4, 4].forEach((dx) => box(x + dx, 0.7, z, 0.4, 1.4, 1.6, "metal"));
  }
  for (const [x, z] of [
    [-104, -58],
    [104, -58],
    [-104, 65],
    [104, 65],
  ]) {
    box(x, 12, z, 0.55, 24, 0.55, "metal");
    box(x, 24, z, 7, 0.55, 2, "metal");
    box(
      x,
      23.6,
      z + 0.5,
      6,
      0.35,
      1,
      new THREE.MeshBasicMaterial({ color: 0xffe6af }),
    );
  }
  batchStatic(g);
  batchByColor(g);
  parent.add(g);
}
export function addCircuitFurniture(group, meta, elevation) {
  const curve = meta.trackCurve;
  if (!curve) return;
  const g = new THREE.Group();
  const railMat = new THREE.MeshLambertMaterial({
    color: 0xf2eadb,
  });
  // Strings of triangular pennants dip over the track on each side of the campus.
  const pennants = [],
    colors = [];
  const palette = [0xf9f3d7, 0xe33342, 0x1753a5, 0xffbc34].map(
    (c) => new THREE.Color(c),
  );
  for (const t of [0.044, 0.235, 0.409, 0.565, 0.71, 0.875]) {
    const center = curve.getPointAt(t),
      tan = curve.getTangentAt(t);
    const normal = new THREE.Vector3(-tan.z, 0, tan.x);
    const point = (u) =>
      center
        .clone()
        .addScaledVector(normal, 26 * (u - 0.5))
        .setY(elevation(t) + 10 - 2.7 * Math.sin(Math.PI * u));
    for (const u of [0, 1]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.18, 10, 6),
        railMat,
      );
      pole.position.copy(point(u)).setY(elevation(t) + 5);
      g.add(pole);
    }
    const cord = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          Array.from({ length: 9 }, (_, i) => point(i / 8)),
        ),
        16,
        0.045,
        4,
      ),
      railMat,
    );
    g.add(cord);
    for (let i = 0; i < 16; i++) {
      const a = point(i / 16),
        b = point((i + 0.94) / 16),
        c = point((i + 0.5) / 16);
      c.y -= 1.55;
      c.addScaledVector(tan, 0.52);
      for (const v of [a, b, c]) {
        pennants.push(v.x, v.y, v.z);
        colors.push(...palette[i % 4].toArray());
      }
    }
  }
  const flags = new THREE.BufferGeometry();
  flags.setAttribute("position", new THREE.Float32BufferAttribute(pennants, 3));
  flags.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.add(
    new THREE.Mesh(
      flags,
      new THREE.MeshBasicMaterial({
        side: THREE.DoubleSide,
        vertexColors: true,
        toneMapped: false,
      }),
    ),
  );
  batchStatic(g);
  group.add(g);
  for (const t of [0.15, 0.35, 0.59, 0.82]) {
    const p = curve.getPointAt(t),
      tan = curve.getTangentAt(t);
    const arrow = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 3),
      new THREE.MeshBasicMaterial({
        map: canvasMap(512, 128, (c) => {
          c.fillStyle = "#193d48";
          c.fillRect(0, 0, 512, 128);
          c.fillStyle = "#ffe5a1";
          c.font = "900 95px sans-serif";
          c.textAlign = "center";
          c.fillText("‹  ‹  ‹  ‹", 256, 92);
        }),
        side: THREE.DoubleSide,
      }),
    );
    arrow.position.set(p.x - tan.z * 13, 3.2 + elevation(t), p.z + tan.x * 13);
    arrow.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI + 0.6;
    group.add(arrow);
  }
}
export function buildSky(scene) {
  scene.background = new THREE.Color(0x93d6fc);
  scene.fog = new THREE.FogExp2(0xffd9b8, 0.0053);
  const skyMap = new THREE.TextureLoader().load(ridgeUrl);
  skyMap.colorSpace = THREE.SRGBColorSpace;
  skyMap.wrapS = THREE.RepeatWrapping;
  // The panorama contains the upper hemisphere. The camera stays at its centre.
  const dome = new THREE.SphereGeometry(1, 32, 16);
  const uv = dome.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.5 - uv.getX(i), Math.max(0, 1 - (1 - uv.getY(i)) * 1.91));
  const sky = new THREE.Mesh(
    dome,
    new THREE.MeshBasicMaterial({
      map: skyMap,
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  );
  sky.scale.setScalar(350);
  sky.frustumCulled = false;
  sky.renderOrder = 100;
  sky.onBeforeRender = (_r, _s, cam) => {
    sky.position.copy(cam.position);
    sky.updateMatrixWorld(true);
  };
  scene.add(sky);
  // Warm golden-hour solar halo matching the directional key light (-118, 70, 74).
  const sunTex = canvasMap(256, 256, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(255, 252, 232, 0.95)");
    g.addColorStop(0.24, "rgba(255, 224, 148, 0.55)");
    g.addColorStop(0.6, "rgba(255, 178, 102, 0.16)");
    g.addColorStop(1, "rgba(255, 178, 102, 0)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: sunTex,
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  sunHalo.scale.set(52, 52, 1);
  sunHalo.position.set(-220, 128, 140);
  scene.add(sunHalo);
  // Segmented balloons with sewn gores, contrasting belts, ropes and baskets.
  const balloons = new THREE.Group();
  const fabric = new THREE.MeshLambertMaterial({
    vertexColors: true,
    emissive: 0x291016,
  });
  const wicker = new THREE.MeshLambertMaterial({ color: 0x663c24 });
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      radius = 120 + 12 * (i % 4),
      scale = 0.7 + 0.15 * (i % 5);
    const b = new THREE.Group();
    b.position.set(
      radius * Math.sin(a),
      32 + ((i * 19) % 36),
      radius * Math.cos(a),
    );
    b.scale.setScalar(scale);
    const geometry = new THREE.LatheGeometry(
      [
        [1.35, -8],
        [2, -6],
        [5, -2],
        [6.15, 1],
        [6.2, 3],
        [5.6, 5.5],
        [4, 7],
        [2, 7.8],
        [0, 8],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      16,
    ).toNonIndexed();
    const pos = geometry.attributes.position,
      colors = [];
    const palette = [0xf52d43, 0x1067dc, 0xff9638, 0x17b799];
    for (let k = 0; k < pos.count; k += 3) {
      const u =
        geometry.attributes.uv.getX(k) +
        geometry.attributes.uv.getX(k + 1) +
        geometry.attributes.uv.getX(k + 2);
      const stripe = Math.floor((u * 16) / 3);
      const y = pos.getY(k) + pos.getY(k + 1) + pos.getY(k + 2);
      const color = new THREE.Color(
        y < -17
          ? 0x25365e
          : y > 3 && y < 10
            ? 0xffc53f
            : stripe % 2
              ? palette[i % 4]
              : 0xfff1d8,
      );
      for (let m = k; m < k + 3; m++) {
        const bulge =
          1 +
          0.045 *
            Math.sin(Math.PI * ((geometry.attributes.uv.getX(m) * 16) % 1));
        pos.setXYZ(m, pos.getX(m) * bulge, pos.getY(m), pos.getZ(m) * bulge);
        colors.push(...color.toArray());
      }
    }
    geometry.computeVertexNormals();
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    b.add(new THREE.Mesh(geometry, fabric));
    const basket = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.6, 2.1), wicker);
    basket.position.y = -10.7;
    b.add(basket);
    for (let side of [-1, 1]) {
      const line = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 2.4, 4),
        basket.material,
      );
      line.position.set(side, -9, 0);
      b.add(line);
    }
    balloons.add(b);
  }
  batchStatic(balloons);
  scene.add(balloons);
  scene.userData.balloons = balloons;
}
export function disposeTree(root) {
  const geometries = new Set(),
    materials = new Set(),
    textures = new Set();
  root.traverse((o) => {
    if (o.geometry) geometries.add(o.geometry);
    if (o.material)
      for (const m of [].concat(o.material)) {
        materials.add(m);
        for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
      }
  });
  geometries.forEach((g) => g.dispose());
  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
  root.removeFromParent();
}

export function addSchoolHall(group, meta) {
  const p = meta.trackCurve.getPointAt(0.32),
    tan = meta.trackCurve.getTangentAt(0.32);
  const hall = new THREE.Group();
  const cream = new THREE.MeshLambertMaterial({ color: 0xf1e3b5 });
  const gray = new THREE.MeshLambertMaterial({ color: 0x928d7c });
  const dark = new THREE.MeshLambertMaterial({ color: 0x294451 });
  const wood = new THREE.MeshLambertMaterial({ color: 0x9d6e49 });
  const add = (x, y, z, w, h, d, mat) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    hall.add(o);
    return o;
  };
  for (const side of [-1, 1]) {
    add(side * 15, 8, 0, 1, 16, 32, cream);
    add(side * 14.4, 2.2, 0, 0.2, 4.4, 32, gray);
    for (const z of [-11, 0, 11]) {
      add(side * 13.8, 8, z, 0.6, 16, 1, cream);
      if (side === -1) {
        add(side * 14.2, 8, z, 0.18, 5, 6, dark);
        add(side * 13.9, 8, z, 0.2, 0.18, 6, cream);
      } else {
        add(side * 14.25, 5, z, 0.2, 8, 4, wood);
      }
    }
  }
  for (const z of [-14, 0, 14]) add(0, 15.5, z, 30, 0.8, 1.2, cream);
  // Open roof keeps the four chase cameras readable; moving fans identify the hall.
  for (const z of [-8, 8]) {
    const pivot = new THREE.Group();
    pivot.position.set(0, 13, z);
    pivot.userData.dynamic = true;
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 0.4, 12),
      dark,
    );
    pivot.add(hub);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(5, 0.1, 0.65), dark);
      blade.position.x = 2.3;
      const arm = new THREE.Group();
      arm.rotation.y = (i * Math.PI) / 2;
      arm.add(blade);
      pivot.add(arm);
    }
    batchStatic(pivot);
    hall.add(pivot);
    meta.animated.push((dt) => (pivot.rotation.y += dt * 2.5));
  }
  hall.position.copy(p);
  hall.rotation.y = Math.atan2(tan.x, tan.z);
  group.add(hall);
}
