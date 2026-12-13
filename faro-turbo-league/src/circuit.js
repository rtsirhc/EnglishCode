import * as THREE from "three";
import { canvasMap } from "./campus.js";

// The driving surface and scenery use the same distance along the flat centreline.
// Keep the physics independent of how finely the ribbon is subdivided for rendering.
const hills = [
  [0.373, 0],
  [0.5, 12],
  [0.572, 9],
  [0.654, 3.5],
  [0.733, 7.4],
  [0.87, 0],
];
export function elevation(t) {
  if (t <= hills[0][0] || t >= hills.at(-1)[0]) return 0;
  for (let i = 1; i < hills.length; i++) {
    const [b, high] = hills[i];
    if (t <= b) {
      const [a, low] = hills[i - 1];
      return (
        low +
        (high - low) * (0.5 - 0.5 * Math.cos((Math.PI * (t - a)) / (b - a)))
      );
    }
  }
  return 0;
}
export function slope(t, length) {
  return Math.atan(
    (elevation(t + 0.002) - elevation(t - 0.002)) / (0.004 * length),
  );
}
export function projectTrack(samples, pos) {
  const n = samples.length;
  let best = Infinity,
    index = 0;
  for (let i = 0; i < n; i++) {
    const p = samples[i].pt;
    const d = (p.x - pos.x) ** 2 + (p.z - pos.z) ** 2;
    if (d < best) {
      best = d;
      index = i;
    }
  }
  const s = samples[index],
    dx = pos.x - s.pt.x,
    dz = pos.z - s.pt.z;
  const forward = dx * s.tangent.x + dz * s.tangent.z;
  const next = samples[(index + (forward < 0 ? n - 1 : 1)) % n];
  const segment = Math.hypot(next.pt.x - s.pt.x, next.pt.z - s.pt.z);
  return {
    t: ((index + forward / segment) / n + 1) % 1,
    offset: dx * s.right.x + dz * s.right.z,
    sample: s,
  };
}

export function viaduct(group, meta) {
  const curve = meta.trackCurve;
  const n = 320;
  const base = new THREE.MeshStandardMaterial({
    color: 0x394762,
    roughness: 0.8,
  });
  const metallic = new THREE.MeshStandardMaterial({
    color: 0x96b4c3,
    metalness: 0.35,
  });
  const pin = new THREE.MeshBasicMaterial({
    color: 0xffbf36,
    toneMapped: false,
  });
  const panel = new THREE.MeshBasicMaterial({
    map: canvasMap(1024, 96, (ctx, w, h) => {
      ctx.fillStyle = "#172746";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#f3f5ef";
      ctx.font = "italic 900 60px sans-serif";
      ctx.fillText("FARO", 25, 69);
      ctx.fillStyle = "#ffbb27";
      ctx.fillText("TURBO", 244, 69);
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = i % 2 ? "#fb5445" : "#ffba28";
        ctx.beginPath();
        const x = 555 + 69 * i;
        ctx.moveTo(x, 7);
        ctx.lineTo(x + 32, 7);
        ctx.lineTo(x - 1, h - 7);
        ctx.lineTo(x - 33, h - 7);
        ctx.fill();
      }
    }),
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  panel.map.wrapS = THREE.RepeatWrapping;
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      p = curve.getPointAt(t % 1),
      d = curve.getTangentAt(t % 1);
    p.y = elevation(t);
    return { p, r: new THREE.Vector3(-d.z, 0, d.x), d, t };
  });
  function strip(side, x1, y1, x2, y2, mat, from = 0, to = n) {
    const pos = [],
      uv = [],
      idx = [];
    for (let i = from; i <= to; i++) {
      const { p, r } = rows[i];
      for (const [x, y] of [
        [x1, y1],
        [x2, y2],
      ])
        pos.push(p.x + r.x * x * side, p.y + y, p.z + r.z * x * side);
      const u = (-side * i) / 10;
      uv.push(u, 0, u, 1);
      const a = 2 * (i - from);
      if (i < to) idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    mat.side = THREE.DoubleSide;
    const o = new THREE.Mesh(g, mat);
    o.receiveShadow = true;
    group.add(o);
  }
  for (const side of [-1, 1]) {
    strip(side, 9.87, 0.21, 10.68, 0.21, base);
    strip(side, 10.3, 0.19, 10.3, 1.62, panel);
    strip(side, 10.29, 1.62, 10.3, 1.76, pin);
    strip(side, 10.3, 1.76, 10.91, 1.76, metallic);
    strip(side, 10.9, -1.25, 10.9, 1.76, base);
    strip(side, 10.9, -1.25, 0, -1.25, base, 118, 280);
    for (let i = 120; i < 280; i += 10) {
      const { p, r, d } = rows[i];
      if (p.y < 1.25) continue;
      const column = new THREE.Mesh(new THREE.BoxGeometry(2, p.y, 3), metallic);
      column.position.copy(p).addScaledVector(r, side * 7);
      column.position.y = p.y / 2 - 0.6;
      column.rotation.y = Math.atan2(d.x, d.z);
      column.castShadow = true;
      group.add(column);
    }
  }
  // Approach portals identify the skyway and make the crest legible at speed.
  const amber = new THREE.MeshBasicMaterial({
    color: 0xffb22e,
    toneMapped: false,
  });
  const blue = new THREE.MeshBasicMaterial({
    color: 0x68fbff,
    toneMapped: false,
  });
  for (let i = 0; i < 6; i++) {
    const { p, d } = rows[132 + i * 4];
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(11.7, 0.45, 7, 36, Math.PI),
      base,
    );
    hoop.position.copy(p);
    hoop.rotation.y = Math.atan2(d.x, d.z);
    hoop.castShadow = true;
    group.add(hoop);
    const edge = new THREE.Mesh(
      new THREE.TorusGeometry(11.25, 0.16, 5, 36, Math.PI),
      i % 2 ? amber : blue,
    );
    edge.position.copy(p);
    edge.rotation.copy(hoop.rotation);
    group.add(edge);
  }
}

// Tuck in behind a rival. The wake is narrow and breaks on opposite headings.
export function inWake(car, cars) {
  if (!car.grounded || car.speed < 18 || car.pitActive || car.freezeTimer > 0)
    return false;
  const sx = Math.sin(car.heading),
    sz = Math.cos(car.heading);
  return cars.some((other) => {
    if (
      other === car ||
      other.speed < 18 ||
      other.pitActive ||
      Math.cos(other.heading - car.heading) < 0.86
    )
      return false;
    const x = other.pos.x - car.pos.x,
      z = other.pos.z - car.pos.z;
    const distance = x * sx + z * sz;
    return distance > 3 && distance < 18 && Math.abs(x * sz - z * sx) < 2.45;
  });
}
