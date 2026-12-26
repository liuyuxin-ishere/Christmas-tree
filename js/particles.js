/*
  功能：生成树体、螺旋光带、爱心、地面光环、雪花和细小羽毛碎屑，并按时间轴更新它们的位置与颜色。
*/
import { TREE_H, TREE_R, themes } from "./config.js?v=8";
import { clamp, heartPoint, lerp, rand, starPoint, windField } from "./math.js?v=8";

export function createParticles(quality = {}) {
  const particles = [];
  const addParticle = (p) => particles.push(p);
  const mobile = !!quality.mobile;
  const treeCount = mobile ? 26000 : 88000;
  const ribbonCount = mobile ? 2800 : 9200;
  const goldCount = mobile ? 2400 : 5200;
  const vortexCount = mobile ? 1400 : 3600;
  const coneLayer = () => 1 - Math.sqrt(1 - Math.random());

  for (let i = 0; i < treeCount; i++) {
    const layer = coneLayer();
    const y = layer * TREE_H;
    const cone = (1 - layer) * TREE_R;
    const jag = 0.82 + 0.18 * Math.sin(layer * 26 + i * 0.17);
    const surface = Math.random() < 0.66;
    const r = (surface ? 0.72 + Math.random() * 0.28 : Math.sqrt(Math.random()) * 0.9) * cone * jag;
    const a = Math.random() * Math.PI * 2;
    addParticle({
      kind: "tree",
      tx: Math.cos(a) * r,
      ty: y,
      tz: Math.sin(a) * r,
      sx: rand(-7.5, 7.5),
      sy: rand(-1, 8),
      sz: rand(-7.5, 7.5),
      hx: rand(-10.5, 10.5),
      hy: rand(-2, 10),
      hz: rand(-10.5, 10.5),
      size: rand(0.58, 1.28),
      seed: Math.random(),
      hue: Math.random(),
      depth: cone > 0.05 ? r / cone : 1
    });
  }

  for (let i = 0; i < ribbonCount; i++) {
    const u = i / ribbonCount;
    const y = u * TREE_H;
    const r = (1 - u) * TREE_R + 0.12;
    const a = u * Math.PI * 2 * 5.8;
    const wobble = (Math.random() - 0.5) * 0.055;
    addParticle({
      kind: "ribbon",
      tx: Math.cos(a) * (r + wobble),
      ty: y + wobble * 0.4,
      tz: Math.sin(a) * (r + wobble),
      sx: rand(-6, 6),
      sy: rand(0, 7),
      sz: rand(-6, 6),
      hx: Math.cos(a) * (r + 2.6),
      hy: y + rand(-0.3, 0.3),
      hz: Math.sin(a) * (r + 2.6),
      size: rand(0.52, 0.86),
      seed: Math.random(),
      hue: u
    });
  }

  for (let i = 0; i < 18; i++) {
    addParticle({
      kind: "ribbonHead",
      tx: 0, ty: 0.92, tz: 0,
      sx: 0, sy: 0.92, sz: 0,
      hx: 0, hy: 0.92, hz: 0,
      size: 8.2,
      seed: Math.random(),
      hue: i / 18
    });
  }

  const topStarCount = mobile ? 900 : 2800;
  for (let i = 0; i < topStarCount; i++) {
    const t = i / topStarCount;
    const [x, y] = starPoint(t);
    addParticle({
      kind: "top",
      tx: x * 0.74,
      ty: TREE_H + 0.7 + y * 0.74,
      tz: 0,
      hx: 0, hy: TREE_H + 0.55, hz: 0,
      sx: rand(-2, 2), sy: TREE_H + rand(1, 3), sz: rand(-2, 2),
      size: rand(1.08, 1.72),
      seed: Math.random(),
      hue: t,
      starX: x * 0.74,
      starY: y * 0.74,
      heartX: 0,
      heartY: 0,
      fill: false
    });
    const hp = heartPoint(t * Math.PI * 2);
    particles[particles.length - 1].heartX = hp[0] * 0.98;
    particles[particles.length - 1].heartY = hp[1] * 0.98;
  }

  const topHeartCount = mobile ? 280 : 900;
  for (let i = 0; i < topHeartCount; i++) {
    const t = i / topHeartCount;
    const hp = heartPoint(t * Math.PI * 2);
    const inset = 0.78 + Math.random() * 0.16;
    addParticle({
      kind: "top",
      tx: 0,
      ty: TREE_H + 0.66,
      tz: 0,
      hx: 0, hy: TREE_H + 0.55, hz: 0,
      sx: rand(-1.2, 1.2), sy: TREE_H + rand(0.6, 2.2), sz: rand(-1.2, 1.2),
      size: rand(1.0, 1.55),
      seed: Math.random(),
      hue: t,
      starX: hp[0] * 0.14,
      starY: hp[1] * 0.14,
      heartX: hp[0] * inset,
      heartY: hp[1] * inset,
      fill: false
    });
  }

  for (let ring = 0; ring < 2; ring++) {
    const count = 420 + ring * 80;
    const base = 2.7 + ring * 0.85;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rand(-0.02, 0.02);
      const r = base + rand(-0.05, 0.05);
      addParticle({
        kind: "ring",
        tx: Math.cos(a) * r,
        ty: 0.015,
        tz: Math.sin(a) * r,
        sx: Math.cos(a) * r,
        sy: 0.015,
        sz: Math.sin(a) * r,
        hx: Math.cos(a) * (r + 3),
        hy: 0.015,
        hz: Math.sin(a) * (r + 3),
        size: rand(0.55, 0.95),
        seed: Math.random(),
        hue: Math.random()
      });
    }
  }

  for (let i = 0; i < goldCount; i++) {
    addParticle({
      kind: "gold",
      tx: 0, ty: 0, tz: 0,
      sx: rand(-6, 6), sy: rand(0, 7), sz: rand(-6, 6),
      hx: rand(-7, 7), hy: rand(-1, 8), hz: rand(-7, 7),
      size: rand(0.78, 1.45),
      seed: Math.random(),
      hue: Math.random()
    });
    const layer = coneLayer();
    const y = layer * TREE_H;
    const cone = (1 - layer) * TREE_R * 0.94;
    const r = (0.55 + Math.random() * 0.45) * cone;
    const a = Math.random() * Math.PI * 2;
    particles[particles.length - 1].tx = Math.cos(a) * r;
    particles[particles.length - 1].ty = y;
    particles[particles.length - 1].tz = Math.sin(a) * r;
  }

  for (let i = 0; i < 10; i++) {
    const layer = 0.16 + (i / 9) * 0.68;
    const y = layer * TREE_H;
    const cone = (1 - layer) * TREE_R;
    const a = i * 2.399963 + 0.35;
    const r = cone * (0.38 + (i % 3) * 0.12);
    addParticle({
      kind: "ornament",
      tx: Math.cos(a) * r,
      ty: y,
      tz: Math.sin(a) * r,
      sx: rand(-6, 6),
      sy: rand(0, 7),
      sz: rand(-6, 6),
      hx: rand(-8, 8),
      hy: rand(-1, 8),
      hz: rand(-8, 8),
      size: 8.6 + (i % 3) * 0.7,
      seed: Math.random(),
      hue: i / 10
    });
  }

  for (let c = 0; c < 3; c++) {
    const layer = 0.28 + c * 0.22;
    const y = layer * TREE_H;
    const cone = (1 - layer) * TREE_R;
    const a = c * 2.2 + 0.8;
    const maxR = Math.max(0.2, cone * 0.9 - 0.4);
    const r = Math.min(maxR, cone * 0.32);
    addParticle({
      kind: "glow",
      tx: Math.cos(a) * r,
      ty: y,
      tz: Math.sin(a) * r,
      sx: rand(-6, 6),
      sy: rand(0, 7),
      sz: rand(-6, 6),
      hx: rand(-8, 8),
      hy: rand(-1, 8),
      hz: rand(-8, 8),
      size: 0.8,
      seed: Math.random(),
      hue: c / 3
    });
  }

  const glintCount = mobile ? 280 : 900;
  for (let i = 0; i < glintCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = rand(0.4, 5.4);
    addParticle({
      kind: "glint",
      tx: Math.cos(a) * r,
      ty: 0.01,
      tz: Math.sin(a) * r,
      sx: Math.cos(a) * r,
      sy: 0.01,
      sz: Math.sin(a) * r,
      hx: Math.cos(a) * (r + 2),
      hy: 0.01,
      hz: Math.sin(a) * (r + 2),
      size: rand(0.7, 1.5),
      seed: Math.random(),
      hue: Math.random()
    });
  }

  const snowCount = mobile ? 220 : 700;
  for (let i = 0; i < snowCount; i++) {
    addParticle({
      kind: "snow",
      tx: rand(-10, 10),
      ty: rand(0, 10),
      tz: rand(-10, 10),
      sx: rand(-10, 10),
      sy: rand(0, 10),
      sz: rand(-10, 10),
      hx: rand(-10, 10),
      hy: rand(0, 10),
      hz: rand(-10, 10),
      size: rand(0.7, 1.5),
      seed: Math.random(),
      hue: Math.random()
    });
  }

  const shardCount = mobile ? 180 : 700;
  for (let i = 0; i < shardCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = rand(0.45, 7.2);
    addParticle({
      kind: "shard",
      tx: Math.cos(a) * r,
      ty: rand(-0.4, 6.5),
      tz: Math.sin(a) * r,
      sx: Math.cos(a) * r * 0.3,
      sy: rand(1.5, 4.5),
      sz: Math.sin(a) * r * 0.3,
      hx: Math.cos(a + 1.7) * (r + 4.2),
      hy: rand(-1, 8),
      hz: Math.sin(a + 1.7) * (r + 4.2),
      size: rand(1.4, 2.4),
      seed: Math.random(),
      hue: Math.random()
    });
  }

  for (let i = 0; i < vortexCount; i++) {
    const arm = i % 3;
    const r = Math.pow(Math.random(), 0.58) * 8.1 + 0.28;
    const a = arm * (Math.PI * 2 / 3) + r * 0.62 + rand(-0.16, 0.16);
    addParticle({
      kind: "vortex",
      tx: Math.cos(a) * r,
      ty: 3.05,
      tz: Math.sin(a) * r,
      sx: Math.cos(a) * r,
      sy: 3.05,
      sz: Math.sin(a) * r,
      hx: Math.cos(a + 1.3) * (r + 4.5),
      hy: rand(-1.2, 8.2),
      hz: Math.sin(a + 1.3) * (r + 4.5),
      size: rand(0.7, 1.45),
      seed: Math.random(),
      hue: Math.random(),
      radius: r,
      angle: a,
      spin: 0.28 + 0.95 / (0.45 + r),
      diskY: rand(-0.38, 0.38)
    });
  }

  for (let ring = 0; ring < 3; ring++) {
    const count = 720;
    const radius = 2.15 + ring * 1.35;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      addParticle({
        kind: "orbit",
        tx: Math.cos(a) * radius,
      ty: 3.15,
      tz: Math.sin(a) * radius,
      sx: Math.cos(a) * radius,
      sy: 3.15,
      sz: Math.sin(a) * radius,
      hx: Math.cos(a) * radius,
      hy: 3.15,
        hz: Math.sin(a) * radius,
        size: rand(1.2, 1.95),
        seed: Math.random(),
        hue: ring / 3,
        radius,
        angle: a,
        tilt: ring * 0.18
      });
    }
  }

  for (let i = 0; i < 183; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = Math.pow(Math.random(), 0.55) * 1.15;
    const sx = Math.sin(phi) * Math.cos(theta) * r;
    const sy = Math.cos(phi) * r;
    const sz = Math.sin(phi) * Math.sin(theta) * r;
    addParticle({
      kind: "core",
      tx: sx,
      ty: 3.15 + sy,
      tz: sz,
      sx,
      sy: 3.15 + sy,
      sz,
      hx: sx,
      hy: 3.15 + sy,
      hz: sz,
      size: rand(1.1, 1.9),
      seed: Math.random(),
      hue: Math.random(),
      angle: theta,
      spin: 0.92
    });
  }

  const N = particles.length;
  const home = new Float32Array(N * 3);
  const from = new Float32Array(N * 3);
  const burst = new Float32Array(N * 3);
  const meta = new Float32Array(N * 4);
  const extra = new Float32Array(N * 4);
  const shape = new Float32Array(N * 4);
  const depth = new Float32Array(N);
  const kindId = {
    tree: 1, ribbon: 2, vortex: 3, shard: 3, ribbonHead: 4, glow: 5,
    gold: 6, top: 7, ring: 8, glint: 9, snow: 10, orbit: 11, core: 12, ornament: 13
  };
  for (let i = 0; i < N; i++) {
    const p = particles[i];
    home[i * 3] = p.tx; home[i * 3 + 1] = p.ty; home[i * 3 + 2] = p.tz;
    from[i * 3] = p.sx; from[i * 3 + 1] = p.sy; from[i * 3 + 2] = p.sz;
    burst[i * 3] = p.hx; burst[i * 3 + 1] = p.hy; burst[i * 3 + 2] = p.hz;
    meta[i * 4] = p.size;
    meta[i * 4 + 1] = p.seed;
    meta[i * 4 + 2] = p.hue;
    meta[i * 4 + 3] = kindId[p.kind] || 1;
    extra[i * 4] = p.radius || 0;
    extra[i * 4 + 1] = p.angle || 0;
    extra[i * 4 + 2] = p.spin || 0;
    extra[i * 4 + 3] = p.diskY || p.tilt || 0;
    shape[i * 4] = p.starX || 0;
    shape[i * 4 + 1] = p.starY || 0;
    shape[i * 4 + 2] = p.heartX || 0;
    shape[i * 4 + 3] = p.heartY || 0;
    depth[i] = p.depth || 0.7;
  }
  return { particles, N, home, from, burst, meta, extra, shape, depth };
}

function chromaTone(seed) {
  const tones = [
    [1.0, 0.86, 0.28],
    [1.0, 0.45, 0.78],
    [0.35, 0.78, 1.0]
  ];
  return tones[Math.floor(seed * 3) % 3];
}

function themeGlow(themeName) {
  if (themeName === "ice") return [0.62, 0.86, 1.0];
  if (themeName === "chroma") return [0.95, 0.72, 0.55];
  return [1.0, 0.52, 0.8];
}

function mixColor(theme, p, state, time, themeName) {
  if (p.kind === "snow") return [0.85, 0.92, 1.0];
  if (p.kind === "gold") {
    if (themeName === "ice") return [0.62, 0.86, 1.0];
    if (themeName === "chroma") return chromaTone(p.seed);
    return [1.0, 0.8, 0.34];
  }
  if (p.kind === "glow") {
    if (themeName === "ice") return [0.22, 0.52, 1.0];
    if (themeName === "chroma") return [1.0, 1.0, 1.0];
    return [1.0, 0.86, 0.08];
  }
  if (p.kind === "glint" || p.kind === "ornament") {
    if (themeName === "chroma") return chromaTone(p.kind === "ornament" ? p.hue : p.seed);
    return themeGlow(themeName);
  }
  if (p.kind === "core") return [1.0, 0.96, 1.0];
  if (p.kind === "orbit") {
    if (p.hue < 0.34) return [0.45, 0.88, 1.0];
    if (p.hue < 0.67) return [1.0, 0.42, 0.82];
    return [0.75, 0.7, 1.0];
  }
  if (p.kind === "shard" || p.kind === "vortex") {
    if (state.icePhase) return [0.9 + p.hue * 0.1, 0.95, 1.0];
    return [1.0, 0.5 + p.hue * 0.28, 0.84];
  }
  let a = theme.a, b = theme.b, c = theme.c;
  if (state.icePhase && themeName !== "chroma") {
    a = themes.ice.a; b = themes.ice.b; c = themes.ice.c;
  }
  if (themeName === "chroma") {
    return chromaTone(p.seed);
  }
  if (p.kind === "ribbon" || p.kind === "ribbonHead") {
    if (themeName === "ice") return [0.86, 0.95, 1.0];
    if (themeName === "chroma") return chromaTone(p.hue);
    return [1.0, 0.78, 0.92];
  }
  if (p.kind === "top") {
    if (themeName === "ice") return [0.82, 0.94, 1.0];
    if (themeName === "chroma") return chromaTone(p.hue);
    return [1.0, 0.42, 0.78];
  }
  if (p.kind === "ring") {
    if (themeName === "chroma") return chromaTone(p.hue);
    return themeGlow(themeName);
  }
  const k = p.seed;
  const shade = 0.68 + (p.depth || 0.7) * 0.32;
  return [
    lerp(a[0], c[0], k * 0.34) * shade,
    lerp(a[1], c[1], k * 0.22) * shade,
    lerp(a[2], b[2], k * 0.12) * shade
  ];
}

export function updateParticles(scene, time, state, themeName, idleSpin) {
  const { particles, N, pos, col, siz, kind, alp } = scene;
  const theme = themes[themeName];
  const spin = idleSpin + time * 0.12;

  for (let i = 0; i < N; i++) {
    const p = particles[i];
    let x, y, z, s = p.size, a = 1;
    if (p.kind === "snow") {
      const wind = windField(time, p.seed);
      x = p.tx + wind.x * 1.35;
      y = ((p.ty - time * (0.25 + p.seed * 0.3) + wind.y) % 10 + 10) % 10;
      z = p.tz + wind.z * 1.35;
      a = 0.42;
    } else if (p.kind === "shard" || p.kind === "vortex") {
      const galaxyR = p.kind === "vortex" ? p.radius : (0.4 + p.seed * 7.6);
      const swirl = time * (p.spin || (0.28 + 0.9 / (0.45 + galaxyR))) + (p.angle || p.hue * Math.PI * 2);
      const r = galaxyR * (1 - state.collapse);
      const dx = Math.cos(swirl) * r;
      const dz = Math.sin(swirl) * r;
      const dy = (p.diskY || Math.sin(p.seed * 12.0) * 0.45) * (1 - state.collapse);
      const tilt = 0.2618;
      let vx = dx;
      let vy = 3.05 + dy * Math.cos(tilt) - dz * Math.sin(tilt);
      let vz = dy * Math.sin(tilt) + dz * Math.cos(tilt);
      const ball = 0.42 + p.seed * 0.55;
      const theta = p.seed * Math.PI * 2;
      const phi = Math.acos(2 * p.hue - 1);
      const bx = Math.sin(phi) * Math.cos(theta) * ball;
      const by = 3.05 + Math.cos(phi) * ball;
      const bz = Math.sin(phi) * Math.sin(theta) * ball;
      vx = lerp(vx, bx, state.collapse);
      vy = lerp(vy, by, state.collapse);
      vz = lerp(vz, bz, state.collapse);
      if (state.collapse > 0 && state.burst <= 0.02 && state.gather <= 0) {
        const wind = windField(time, p.seed);
        vx += wind.x * (1 - state.collapse);
        vy += wind.y * (1 - state.collapse);
        vz += wind.z * (1 - state.collapse);
      }
      if (state.burst > 0.02 || state.gather > 0) {
        x = vx; y = vy; z = vz;
        a = 0;
      } else {
        x = vx; y = vy; z = vz;
        a = state.icePhase ? 0.82 : state.vortex;
      }
      s = p.size * (0.82 + 0.28 * Math.sin(time * 3 + p.seed * 9)) * (1 - state.collapse * 0.35);
      if (state.collapse > 0.7 && state.burst <= 0.02) a *= 0.08 + (1 - state.collapse) * 0.2;
    } else if (p.kind === "orbit" || p.kind === "core") {
      if (p.kind === "orbit") {
        const ang = p.angle + time * (1.3 + p.hue);
        const radius = p.radius * (1 - state.collapse);
        x = Math.cos(ang) * radius;
        z = Math.sin(ang) * radius;
        y = 3.15 + Math.sin(ang * 2 + p.tilt) * 0.22 * (1 - state.collapse);
      } else {
        const ang = time * p.spin;
        const c = Math.cos(ang), s = Math.sin(ang);
        x = p.tx * c - p.tz * s;
        z = p.tx * s + p.tz * c;
        y = p.ty;
      }
      a = Math.max(state.vortex, state.burst * 0.35) * (1 - state.gather);
      if (p.kind === "orbit" && state.icePhase) a = 0;
      if (p.kind === "core" && state.collapse > 0.7 && state.burst <= 0.02) a *= 0.12;
    } else {
      let gather = state.gather;
      if (p.kind === "ribbon" || p.kind === "ribbonHead") gather *= state.ribbon;
      if (p.kind === "ring" || p.kind === "glint") gather *= Math.max(state.ribbon, state.gather);
      if (p.kind === "ribbon" || p.kind === "ribbonHead") {
        const rise = state.ribbonEase
          ? Math.max(0, Math.min(1, state.ribbon))
          : 1 - Math.pow(1 - Math.max(0, Math.min(1, state.ribbon)), 2.4);
        const climb = p.kind === "ribbonHead"
          ? rise
          : (p.hue + time * 0.11) % 1;
        const rr = (1 - climb) * TREE_R + (p.kind === "ribbonHead" ? 0.05 : 0.12);
        const ang = climb * Math.PI * 2 * 5.8 + time * 0.9;
        const tx = Math.cos(ang) * rr;
        const ty = 0.92 + climb * (TREE_H - 0.92);
        const tz = Math.sin(ang) * rr;
        if (p.kind === "ribbonHead") {
          x = tx; y = ty; z = tz;
        } else if (state.gather > 0) {
          x = lerp(p.hx, tx, gather);
          y = lerp(p.hy, ty, gather);
          z = lerp(p.hz, tz, gather);
        } else {
          x = tx; y = ty; z = tz;
        }
        if (p.kind === "ribbon" && p.hue > state.ribbon) a = 0;
      } else if (state.gather > 0) {
        x = lerp(p.hx, p.tx, gather);
        y = lerp(p.hy, p.ty, gather);
        z = lerp(p.hz, p.tz, gather);
      } else if (state.burst > 0.02) {
        x = lerp(0, p.hx, state.burst);
        y = lerp(3.1, p.hy, state.burst);
        z = lerp(0, p.hz, state.burst);
      } else {
        x = p.sx;
        y = p.sy;
        z = p.sz;
      }
      if (p.kind === "top") {
        const useHeart = themeName === "rose";
        const grow = Math.max(0, state.top);
        const sx = useHeart ? p.heartX : p.starX;
        const sy = useHeart ? p.heartY : p.starY;
        const base = useHeart ? -0.926 : -0.74;
        x = sx * grow;
        y = TREE_H + 0.06 + (sy - base) * grow;
        z = 0;
      }
      if (p.kind === "tree" || p.kind === "gold" || p.kind === "ornament" || p.kind === "glow") {
        y += Math.sin(time * 1.6 + p.seed * 12) * 0.012;
      }
      if (p.kind === "ornament") {
        s = p.size * (0.9 + 0.16 * Math.sin(time * 2.4 + p.seed * 8));
      }
      if (p.kind === "ribbonHead") {
        const pulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(time * 7.2 + p.hue * 8));
        const appear = Math.max(0, Math.min(1, state.ribbon / 0.20));
        const disappear = 1 - Math.max(0, Math.min(1, (state.ribbon - 0.97) / 0.03));
        const headScale = appear * appear * (3 - 2 * appear) * (disappear * disappear * (3 - 2 * disappear));
        s = p.size * (0.86 + pulse * 0.28) * headScale;
        a = headScale > 0.01 ? Math.min(1, 0.34 + pulse * 0.12) * headScale : 0;
      } else if (p.kind === "glow") {
        const breath = 0.5 + 0.5 * Math.sin(time * 1.7 + p.hue * 8.4);
        s = 0.8 * (0.94 + breath * 0.12);
        a = state.gather > 0.02 ? (0.42 + breath * 0.2) * state.gather : 0;
      } else {
        a = p.kind === "ribbon" ? 0 : p.kind === "glint" ? 0.62 : p.kind === "tree" ? 0.8 : p.kind === "ring" ? 0.3 : p.kind === "top" ? 0.7 : p.kind === "ornament" ? 0.68 : 0.92;
        if (p.kind === "top") a *= state.top;
        else if (p.kind === "ribbon") a = 0;
        else if (state.gather > 0) a *= Math.max(state.gather, state.burst);
        else a *= state.burst;
      }
    }

    const ca = Math.cos(spin), sa = Math.sin(spin);
    const rx = x * ca - z * sa;
    const rz = x * sa + z * ca;
    pos[i * 3] = rx;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = rz;
    const c = mixColor(theme, p, state, time, themeName);
    const twinkle = 0.78 + 0.32 * Math.sin(time * 4.2 + p.seed * 20);
    const tip = p.kind === "tree" ? Math.max(0.46, 1 - p.ty / TREE_H * 0.46) : 1;
    const boost = p.kind === "ribbonHead" ? 0.78 : p.kind === "glow" ? 1.02 : p.kind === "ornament" ? 1.02 : p.kind === "top" ? 0.82 : p.kind === "core" ? 1.18 : p.kind === "ribbon" ? 1.2 : p.kind === "gold" ? 1.22 : 1.0;
    const cap = p.kind === "ribbonHead" ? 0.92 : 1.06;
    col[i * 3] = Math.min(cap, c[0] * twinkle * boost * tip) * 0.8;
    col[i * 3 + 1] = Math.min(cap, c[1] * twinkle * boost * tip) * 0.8;
    col[i * 3 + 2] = Math.min(cap, c[2] * twinkle * boost * tip) * 0.8;
    siz[i] = p.kind === "tree" ? s * (0.7 + 0.3 * (1 - p.ty / TREE_H)) : s;
    alp[i] = a;
    kind[i] = p.kind === "glow" ? 5 : p.kind === "ribbonHead" ? 4 : p.kind === "ribbon" ? 2 : 1;
  }
}
