import * as THREE from "three";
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
  group.updateMatrixWorld(true);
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
      g.applyMatrix4(o.matrixWorld);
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
export function buildCampus(parent, mode) {
  const g = new THREE.Group();
  g.name = "Faro campus — reference-inspired";
  const m = {
    cream: new THREE.MeshStandardMaterial({ color: 0xeee1b8, roughness: 0.86 }),
    gray: new THREE.MeshStandardMaterial({ color: 0x8f8b7d, roughness: 0.9 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf7efd9, roughness: 0.65 }),
    red: new THREE.MeshStandardMaterial({ color: 0x943d41, roughness: 0.7 }),
    metal: new THREE.MeshStandardMaterial({
      color: 0x344950,
      roughness: 0.45,
      metalness: 0.4,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x5c9ba8,
      roughness: 0.22,
      metalness: 0.45,
    }),
    wood: new THREE.MeshStandardMaterial({ color: 0xa5683d, roughness: 0.8 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x527b4b, roughness: 0.9 }),
    leaf2: new THREE.MeshStandardMaterial({ color: 0x719154, roughness: 0.9 }),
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
    new THREE.MeshStandardMaterial({
      map: sign("INSTITUTO FARO", "SALTILLO · ENGLISH MOTOR CLUB"),
      roughness: 0.8,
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
    for (let i = 0; i < 3; i++) {
      const o = new THREE.Mesh(
        new THREE.SphereGeometry((3.2 - i * 0.3) * scale, 14, 10),
        i % 2 ? m.leaf2 : m.leaf,
      );
      o.position.set(
        x + (i - 1) * 1.2 * scale,
        (7 + i * 0.8) * scale,
        z + Math.sin(i * 3) * scale,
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
      new THREE.SphereGeometry(1.8, 10, 6),
      i % 2 ? m.leaf : m.leaf2,
    );
    bush.position.set(x, 1.2, z);
    bush.scale.set(1.7, 0.8, 1);
    bush.castShadow = true;
    g.add(bush);
    if (i % 3 === 0) box(x, 2.6, z, 0.6, 0.5, 0.6, m.red);
  }
  // Low roofs beyond the school form the blocks along the boulevard.
  const roofs = [m.white, m.cream, m.gray, m.red];
  for (let i = 0; i < 86; i++) {
    const a = (i / 86) * Math.PI * 2,
      r = 144 + 10 * Math.sin(3 * i);
    const h = 6 + ((i * 17) % 13);
    const block = new THREE.Group();
    block.position.set(r * Math.sin(a), 0, r * Math.cos(a));
    block.rotation.y = a;
    g.add(block);
    function facade(y, z, w, height, d, material) {
      const o = box(0, y, z, w, height, d, material);
      block.add(o);
    }
    facade(h / 2, 0, 11, h, 10, roofs[i % 4]);
    facade(h, -0.4, 11.6, 0.52, 10.8, m.white);
    facade(h - 2, -5.04, 8, 1.5, 0.15, m.glass);
    if (i % 4 === 0) facade(h + 1.2, 0, 3, 2.4, 3, m.metal);
  }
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
        seat(x, y, z, 1.52, 0.33, 1.3, color);
        seat(x, y + 0.55, z - 0.55, 1.52, 1.05, 0.22, color);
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
  parent.add(g);
}
export function addCircuitFurniture(group, meta) {
  const curve = meta.trackCurve;
  if (!curve) return;
  const g = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xf2eadb,
    roughness: 0.68,
  });
  const redMat = new THREE.MeshStandardMaterial({
    color: 0xb93d42,
    roughness: 0.7,
  });
  for (let i = 0; i < 110; i++) {
    const t = i / 110,
      p = curve.getPointAt(t),
      tan = curve.getTangentAt(t),
      r = new THREE.Vector3(-tan.z, 0, tan.x);
    for (const side of [-1, 1]) {
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(1, 1.35, 3.9),
        i % 4 < 2 ? railMat : redMat,
      );
      block.position.copy(p).addScaledVector(r, side * 11);
      block.position.y = 0.7;
      block.rotation.y = Math.atan2(tan.x, tan.z);
      block.castShadow = true;
      g.add(block);
    }
  }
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
        .setY(10 - 2.7 * Math.sin(Math.PI * u));
    for (const u of [0, 1]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.18, 10, 6),
        railMat,
      );
      pole.position.copy(point(u)).setY(5);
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
    arrow.position.set(p.x - tan.z * 13, 3.2, p.z + tan.x * 13);
    arrow.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI + 0.6;
    group.add(arrow);
  }
}
export function buildSky(scene) {
  scene.background = new THREE.Color(0xaecbd2);
  scene.fog = new THREE.Fog(0xc5d5d0, 135, 340);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(296, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: new THREE.Color("#0088dd") },
        horizon: { value: new THREE.Color("#fff2d5") },
      },
      toneMapped: false,
      vertexShader: `varying vec3 vPos;
        void main(){vPos=position;
          vec4 p=projectionMatrix*viewMatrix*vec4(position,0.);
          gl_Position=p.xyww;}`,
      fragmentShader: `uniform vec3 top;uniform vec3 horizon;varying vec3 vPos;
        void main(){
          vec3 d=normalize(vPos);
          float h=smoothstep(-.04,.55,d.y);
          vec3 color=mix(horizon,top,pow(h,.44));
          float sun=max(0.,dot(d,normalize(vec3(-.74,.37,.65))));
          color+=vec3(1.,.74,.39)*(.45*pow(sun,32.)+2.*pow(sun,1100.));
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  scene.add(sky);
  const g = new THREE.Group();
  // Continuous ridgelines instead of repeated pyramids. A rocky, layered horizon.
  for (let layer = 0; layer < 3; layer++) {
    const positions = [],
      indices = [],
      colors = [],
      count = 180;
    const rock = new THREE.Color([0x738f91, 0x8b9d99, 0xacb5a8][layer]);
    for (let i = 0; i <= count; i++) {
      const a = (i / count) * Math.PI * 2,
        r = 210 + layer * 38;
      const ridge =
        23 +
        layer * 5 +
        Math.pow(Math.sin(a * 2.5 + 0.5), 2) * 24 +
        Math.sin(a * 11) * 5 +
        Math.sin(a * 27) * 2;
      for (let j = 0; j < 4; j++) {
        const fraction = j / 3,
          rr = r + (1 - fraction) * 32;
        positions.push(
          Math.cos(a) * rr,
          ridge * fraction - 3,
          Math.sin(a) * rr,
        );
        const shade = 0.62 + fraction * 0.4 + 0.12 * Math.sin(a * 49 + j * 0.6);
        colors.push(rock.r * shade, rock.g * shade, rock.b * shade);
      }
      if (i < count)
        for (let j = 0; j < 3; j++) {
          const n = i * 4 + j;
          indices.push(n, n + 4, n + 1, n + 1, n + 4, n + 5);
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    g.add(
      new THREE.Mesh(
        geometry,
        new THREE.MeshBasicMaterial({
          vertexColors: true,
          side: THREE.DoubleSide,
        }),
      ),
    );
  }
  // Cumulus banks with a shaded underside.
  const cloudMat = new THREE.MeshLambertMaterial({
    color: 0xfffaf6,
    emissive: 0xb8c8dc,
  });
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4;
    for (let j = -2; j <= 2; j++) {
      const o = new THREE.Mesh(new THREE.SphereGeometry(9, 10, 7), cloudMat);
      o.scale.set(1.44, 1 - 0.31 * Math.abs(j), 1);
      o.position.set(
        Math.cos(a) * 174 - Math.sin(a) * j * 10,
        55 + (i % 4) * 11 + Math.cos(j) * 3,
        Math.sin(a) * 174 + Math.cos(a) * j * 10,
      );
      g.add(o);
    }
  }
  batchStatic(g);
  scene.add(g);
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
  const cream = new THREE.MeshStandardMaterial({
    color: 0xf1e3b5,
    roughness: 0.8,
  });
  const gray = new THREE.MeshStandardMaterial({
    color: 0x928d7c,
    roughness: 0.8,
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x294451,
    roughness: 0.55,
  });
  const wood = new THREE.MeshStandardMaterial({
    color: 0x9d6e49,
    roughness: 0.8,
  });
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
    hall.add(pivot);
    meta.animated.push((dt) => (pivot.rotation.y += dt * 2.5));
  }
  hall.position.copy(p);
  hall.rotation.y = Math.atan2(tan.x, tan.z);
  group.add(hall);
}
