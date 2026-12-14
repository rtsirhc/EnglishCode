import * as THREE from "three";
import { canvasMap } from "./campus.js";

// Fixed-capacity particle pools: no per-frame meshes, materials or geometry.
export class RaceEffects {
  constructor(scene) {
    this.capacity = 420;
    this.cursor = 0;
    this.particles = Array.from({ length: this.capacity }, () => ({
      life: 0,
      max: 1,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 0,
      color: new THREE.Color(),
    }));
    this.positions = new Float32Array(this.capacity * 3);
    this.colors = new Float32Array(this.capacity * 3);
    this.sizes = new Float32Array(this.capacity);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.BufferAttribute(this.positions, 3).setUsage(
        THREE.DynamicDrawUsage,
      ),
    );
    geo.setAttribute(
      "color",
      new THREE.BufferAttribute(this.colors, 3).setUsage(
        THREE.DynamicDrawUsage,
      ),
    );
    geo.setAttribute(
      "size",
      new THREE.BufferAttribute(this.sizes, 1).setUsage(THREE.DynamicDrawUsage),
    );
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      vertexShader:
        "attribute float size; varying vec3 vColor; void main(){vColor=color;vec4 p=modelViewMatrix*vec4(position,1.0);gl_PointSize=clamp(size*150.0/max(1.0,-p.z),0.0,36.0);gl_Position=projectionMatrix*p;}",
      fragmentShader:
        "varying vec3 vColor; void main(){float d=length(gl_PointCoord-0.5);float a=1.0-smoothstep(0.05,0.5,d);if(a<0.02)discard;gl_FragColor=vec4(vColor,a*0.8);}",
    });
    this.mesh = new THREE.Points(geo, mat);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this.marks = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.32, 1.3),
      new THREE.MeshBasicMaterial({
        color: 0x393b37,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
      }),
      180,
    );
    this.marks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.marks.frustumCulled = false;
    this.markCursor = 0;
    this.dummy = new THREE.Object3D();
    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (let i = 0; i < 180; i++) this.marks.setMatrixAt(i, this.dummy.matrix);
    scene.add(this.marks);
  }
  emit(x, y, z, color, count = 12, force = 6) {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.cursor++ % this.capacity];
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = (Math.random() - 0.5) * force;
      p.vy = Math.random() * force * 0.8;
      p.vz = (Math.random() - 0.5) * force;
      p.life = p.max = 0.35 + Math.random() * 0.6;
      p.size = 0.6 + Math.random();
      p.color.set(color);
    }
  }
  skid(car) {
    for (const side of [-1, 1]) {
      const d = this.dummy;
      d.position.set(
        car.pos.x + Math.cos(car.heading) * 1.2 * side,
        car.pos.y + 0.085,
        car.pos.z - Math.sin(car.heading) * 1.2 * side,
      );
      d.rotation.set(-Math.PI / 2 - car.incline, car.heading, 0, "YXZ");
      d.scale.set(1, 1, 1);
      d.updateMatrix();
      this.marks.setMatrixAt(this.markCursor++ % 180, d.matrix);
    }
    this.marks.instanceMatrix.needsUpdate = true;
  }
  update(dt, cars, playing) {
    if (playing)
      for (const car of cars) {
        car.trailTick = (car.trailTick || 0) + dt;
        if (car.trailTick > 0.045) {
          car.trailTick = 0;
          const x = car.pos.x - Math.sin(car.heading) * 2.8,
            z = car.pos.z - Math.cos(car.heading) * 2.8;
          if (car.boostTimer > 0)
            this.emit(
              x,
              car.pos.y + 0.65,
              z,
              car.teamTurbo > 0 ? 0x62f5ff : 0xffbe55,
              3,
              2.8,
            );
          if (car.wake > 0.15)
            this.emit(x, car.pos.y + 1.1, z, 0xc7f0ff, 2, 1.8);
          if (car.trick > 0 && !car.grounded)
            this.emit(car.pos.x, car.pos.y + 0.9, car.pos.z, 0xffe066, 3, 4.2);
          if (car.drifting) {
            this.skid(car);
            this.emit(
              x,
              car.pos.y + 0.3,
              z,
              car.driftCharge > 1.2 ? 0x62deff : 0xffc86b,
              3,
              3.4,
            );
          }
        }
      }
    this.particles.forEach((p, i) => {
      const j = i * 3;
      p.life = Math.max(0, p.life - dt);
      if (p.life > 0) {
        p.vy -= dt * 7;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }
      this.positions[j] = p.x;
      this.positions[j + 1] = p.y;
      this.positions[j + 2] = p.z;
      const fade = p.life / p.max;
      this.colors[j] = p.color.r * fade;
      this.colors[j + 1] = p.color.g * fade;
      this.colors[j + 2] = p.color.b * fade;
      this.sizes[i] = p.life > 0 ? p.size * fade : 0;
    });
    for (const a of Object.values(this.mesh.geometry.attributes))
      a.needsUpdate = true;
  }
  clear() {
    this.particles.forEach((p) => (p.life = 0));
    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (let i = 0; i < 180; i++) this.marks.setMatrixAt(i, this.dummy.matrix);
    this.marks.instanceMatrix.needsUpdate = true;
  }
}
export function addKartDetails(body, team) {
  const dark = new THREE.MeshStandardMaterial({
    color: 0x263840,
    roughness: 0.38,
    metalness: 0.4,
  });
  const cream = new THREE.MeshStandardMaterial({
    color: 0xfaf0d5,
    roughness: 0.5,
  });
  const metal = new THREE.MeshStandardMaterial({
    color: 0xa5b8bd,
    roughness: 0.25,
    metalness: 0.75,
  });
  const sports = team.id === 0 || team.id === 2;
  const navy = new THREE.MeshStandardMaterial({
    color: sports ? 0x153d8a : 0x101f43,
    roughness: 0.65,
  });
  const shirt = new THREE.MeshStandardMaterial({
    color: sports ? 0xe1192f : 0xffffff,
    roughness: 0.6,
  });
  const helmetMat = new THREE.MeshStandardMaterial({
    color: team.hex,
    roughness: 0.23,
    metalness: 0.2,
  });
  const driver = new THREE.Group();
  driver.position.y = 1.45;
  driver.userData.dynamic = true;
  body.add(driver);
  const add = (geometry, material, x, y, z) => {
    const o = new THREE.Mesh(geometry, material);
    o.position.set(x, y, z);
    o.castShadow = true;
    if (y > 1.44 && z > -0.68 && z < 0.6) {
      o.position.y -= 1.45;
      driver.add(o);
    } else body.add(o);
    return o;
  };
  // Seated uniforms described by the teacher. Keep the backrest below the shoulders.
  add(new THREE.BoxGeometry(0.5, 0.035, 1.69), cream, 0, 1.145, 1.25);
  add(
    new THREE.BoxGeometry(0.54, 0.03, 0.57),
    cream,
    0,
    0.78,
    2.51,
  ).rotation.x = 0.14;
  for (const side of [-1, 1]) {
    add(
      new THREE.BoxGeometry(0.065, 0.025, 1.6),
      cream,
      side * 0.36,
      1.15,
      1.26,
    );
    add(
      new THREE.BoxGeometry(0.06, 0.39, 1.18),
      cream,
      side * 1.56,
      0.77,
      0,
    ).scale.y = 0.24;
    for (let j = 0; j < 2; j++)
      add(
        new THREE.BoxGeometry(0.13, 0.035, 0.58),
        cream,
        side * (0.82 + 0.23 * j),
        1.646,
        -1.95,
      ).rotation.x = 0.13;
  }
  const seat = add(
    new THREE.BoxGeometry(1.05, 0.56, 0.22),
    dark,
    0,
    1.32,
    -0.72,
  );
  seat.rotation.x = -0.15;
  const torso = add(
    new THREE.CylinderGeometry(0.45, 0.34, 0.8, 14),
    shirt,
    0,
    1.79,
    -0.23,
  );
  torso.scale.z = 0.8;
  torso.rotation.x = 0.15;
  add(new THREE.SphereGeometry(0.42, 14, 8), shirt, 0, 2.09, -0.17).scale.set(
    1.15,
    0.5,
    0.86,
  );
  if (team.id === 3) {
    const skirt = add(
      new THREE.CylinderGeometry(0.35, 0.58, 0.68, 16),
      navy,
      0,
      1.33,
      0.16,
    );
    skirt.rotation.x = -Math.PI / 2;
    skirt.scale.z = 0.55;
  } else {
    for (const side of [-1, 1]) {
      const leg = add(
        new THREE.CapsuleGeometry(0.195, 0.52, 3, 8),
        navy,
        side * 0.24,
        1.3,
        0.23,
      );
      leg.rotation.x = 1.43;
    }
  }
  if (!sports)
    for (const side of [-1, 1]) {
      const collar = add(
        new THREE.BoxGeometry(0.24, 0.25, 0.055),
        cream,
        side * 0.13,
        2.08,
        0.16,
      );
      collar.rotation.z = side * 0.4;
    }
  const helmet = add(
    new THREE.SphereGeometry(0.55, 22, 14),
    helmetMat,
    0,
    2.68,
    -0.12,
  );
  helmet.scale.set(1, 0.96, 1.06);
  // A curved, mirrored face shield with a sky band and moving highlights.
  const lens = canvasMap(256, 256, (c) => {
    const gradient = c.createLinearGradient(0, 20, 0, 242);
    for (const [t, color] of [
      [0, "#101836"],
      [0.23, "#177cbc"],
      [0.42, "#65defb"],
      [0.47, "#ffe4b2"],
      [0.49, "#243958"],
      [0.55, "#103154"],
      [0.77, "#081129"],
      [1, "#364471"],
    ])
      gradient.addColorStop(t, color);
    c.fillStyle = gradient;
    c.fillRect(0, 0, 256, 256);
    for (const x of [47, 68, 189]) {
      c.fillStyle = x === 68 ? "#fff9" : "#fff4";
      c.beginPath();
      c.moveTo(x, 35);
      c.lineTo(x + 17, 37);
      c.lineTo(x - 14, 113);
      c.lineTo(x - 25, 110);
      c.fill();
    }
  });
  const shieldShape = (radius, start, span, material) => {
    const o = add(
      new THREE.SphereGeometry(
        radius,
        36,
        12,
        -0.14,
        Math.PI + 0.28,
        start * Math.PI,
        Math.PI * span,
      ),
      material,
      0,
      2.68,
      -0.12,
    );
    o.scale.z = 1.1;
    return o;
  };
  shieldShape(0.573, 0.298, 0.307, dark);
  shieldShape(
    0.58,
    0.324,
    0.244,
    new THREE.MeshMatcapMaterial({ matcap: lens, toneMapped: false }),
  );
  const jaw = add(
    new THREE.SphereGeometry(
      0.566,
      28,
      6,
      0,
      Math.PI,
      0.61 * Math.PI,
      0.18 * Math.PI,
    ),
    helmetMat,
    0,
    2.68,
    -0.12,
  );
  jaw.scale.z = 1.14;
  for (let i = -2; i <= 2; i++) {
    const vent = add(
      new THREE.BoxGeometry(0.028, 0.084, 0.045),
      dark,
      i * 0.057,
      2.405,
      0.423 - i * i * 0.004,
    );
    vent.rotation.x = 0.48;
  }
  for (const side of [-1, 1]) {
    add(
      new THREE.BoxGeometry(0.065, 0.11, 0.49),
      navy,
      side * 0.224,
      2.43,
      -0.55,
    ).rotation.y = -side * 0.24;
    const chin = add(
      new THREE.CylinderGeometry(0.08, 0.08, 0.082, 12),
      navy,
      side * 0.575,
      2.64,
      -0.14,
    );
    chin.rotation.z = Math.PI / 2;
  }
  const stripe = add(
    new THREE.SphereGeometry(0.558, 22, 3, 0, 2 * Math.PI, 1.46, 0.22),
    cream,
    0,
    2.68,
    -0.12,
  );
  stripe.scale.copy(helmet.scale);
  stripe.rotation.z = Math.PI / 2;
  const belt = add(
    new THREE.SphereGeometry(0.558, 22, 3, 0, Math.PI * 2, 1.89, 0.1),
    navy,
    0,
    2.68,
    -0.12,
  );
  belt.scale.copy(helmet.scale);
  for (const side of [-1, 1]) {
    const plug = add(
      new THREE.CylinderGeometry(0.115, 0.115, 0.075, 12),
      metal,
      side * 0.54,
      2.64,
      -0.14,
    );
    plug.rotation.z = Math.PI / 2;
  }
  for (const side of [-1, 1]) {
    const arm = add(
      new THREE.CapsuleGeometry(0.15, 0.47, 3, 8),
      shirt,
      side * 0.46,
      1.87,
      0.17,
    );
    arm.rotation.x = -0.88;
    arm.rotation.z = -side * 0.35;
    add(new THREE.SphereGeometry(0.18, 8, 6), cream, side * 0.4, 1.5, 0.53);
    const pipe = add(
      new THREE.CylinderGeometry(0.18, 0.23, 0.65, 10),
      metal,
      side * 0.72,
      0.58,
      -2.4,
    );
    pipe.rotation.x = Math.PI / 2;
    const bore = add(
      new THREE.CylinderGeometry(0.151, 0.19, 0.07, 14),
      dark,
      side * 0.72,
      0.58,
      -2.74,
    );
    bore.rotation.x = Math.PI / 2;
    add(
      new THREE.BoxGeometry(0.11, 0.28, 0.73),
      navy,
      side * 1.27,
      1.59,
      -1.95,
    );
    for (let i = 0; i < 3; i++)
      add(
        new THREE.BoxGeometry(0.07, 0.24, 0.52),
        dark,
        side * (0.1 + i * 0.15),
        0.47,
        -2.2,
      );
    add(new THREE.BoxGeometry(0.12, 0.12, 2.4), metal, side * 1.15, 0.65, 0.1);
  }
  // Raised wheel with spokes and a column reaching the dashboard.
  const stem = add(
    new THREE.CylinderGeometry(0.065, 0.075, 0.7, 8),
    metal,
    0,
    1.29,
    0.89,
  );
  stem.rotation.x = -0.79;
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3;
    const spoke = add(
      new THREE.BoxGeometry(0.083, 0.42, 0.06),
      metal,
      0.2 * Math.sin(a),
      1.55 + 0.18 * Math.cos(a),
      0.72 + 0.095 * Math.cos(a),
    );
    spoke.rotation.set(0.52, 0, -a);
  }
  const steering = add(
    new THREE.TorusGeometry(0.42, 0.065, 6, 16),
    dark,
    0,
    1.55,
    0.72,
  );
  steering.rotation.x = 0.5;
  const tex = canvasMap(128, 128, (c) => {
    c.fillStyle = "#fff8e7";
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = "#203747";
    c.fillRect(0, 0, 128, 12);
    c.fillRect(0, 116, 128, 12);
    c.font = "italic 900 94px sans-serif";
    c.textAlign = "center";
    c.fillText(String(team.id + 1), 64, 100);
  });
  const num = add(
    new THREE.PlaneGeometry(0.85, 0.85),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }),
    0,
    1.19,
    1.55,
  );
  // Top of the digit points forward, so it reads upright from the chase camera.
  num.rotation.set(-Math.PI / 2, 0, Math.PI);

  const rear = add(
    new THREE.PlaneGeometry(0.58, 0.58),
    num.material,
    0,
    0.87,
    -2.16,
  );
  rear.rotation.y = Math.PI;

  return driver;
}
export function contactShadow() {
  const tex = canvasMap(64, 64, (c) => {
    const gradient = c.createRadialGradient(32, 32, 4, 32, 32, 31);
    gradient.addColorStop(0, "rgba(5,8,26,.87)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = gradient;
    c.fillRect(0, 0, 64, 64);
  });
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(5.9, 7.9),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    }),
  );
  o.rotation.x = -Math.PI / 2;
  o.position.y = 0.06;
  return o;
}

// Truncated icosahedron: 12 black pentagons and 20 ivory hexagons, one draw.
export function createFootball(radius = 3.2) {
  const ico = new THREE.IcosahedronGeometry(1, 0),
    attr = ico.attributes.position;
  const vertices = [],
    faces = [],
    neighbors = [];
  const lookup = (v) => {
    let i = vertices.findIndex((p) => p.distanceToSquared(v) < 0.000001);
    if (i < 0) {
      i = vertices.length;
      vertices.push(v);
      neighbors.push(new Set());
    }
    return i;
  };
  for (let i = 0; i < attr.count; i += 3) {
    const f = [0, 1, 2].map((j) =>
      lookup(new THREE.Vector3().fromBufferAttribute(attr, i + j)),
    );
    faces.push(f);
    for (let j = 0; j < 3; j++) {
      neighbors[f[j]].add(f[(j + 1) % 3]);
      neighbors[f[j]].add(f[(j + 2) % 3]);
    }
  }
  ico.dispose();
  const point = (i, j) =>
    vertices[i]
      .clone()
      .multiplyScalar(2)
      .add(vertices[j])
      .normalize()
      .multiplyScalar(radius);
  const positions = [],
    normals = [],
    colors = [];
  const panel = (points, color) => {
    const center = points
        .reduce((p, v) => p.add(v), new THREE.Vector3())
        .normalize()
        .multiplyScalar(radius),
      normal = center.clone().normalize();
    const u = points[0].clone().sub(center).normalize(),
      v = new THREE.Vector3().crossVectors(normal, u).normalize();
    points.sort(
      (a, b) =>
        Math.atan2(a.clone().sub(center).dot(v), a.clone().sub(center).dot(u)) -
        Math.atan2(b.clone().sub(center).dot(v), b.clone().sub(center).dot(u)),
    );
    for (let i = 0; i < points.length; i++)
      for (const p of [center, points[i], points[(i + 1) % points.length]]) {
        positions.push(...p.toArray());
        normals.push(...p.clone().normalize().toArray());
        colors.push(color.r, color.g, color.b);
      }
  };
  vertices.forEach((_, i) =>
    panel(
      [...neighbors[i]].map((j) => point(i, j)),
      new THREE.Color(0x162e3b),
    ),
  );
  faces.forEach(([a, b, c]) =>
    panel(
      [
        point(a, b),
        point(b, a),
        point(b, c),
        point(c, b),
        point(c, a),
        point(a, c),
      ],
      new THREE.Color(0xfff4d8),
    ),
  );
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const ball = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  ball.castShadow = true;
  return ball;
}
