/*
  功能：生成银河状开场羽毛和炸开阶段的立体羽毛实例，并在坍缩阶段叠加与飘雪相同的风场。
*/
import { rand } from "./math.js?v=8";

function noise1(t, seed) {
  return Math.sin(t * 0.42 + seed * 12.3) * 0.64
    + Math.sin(t * 0.73 + seed * 7.1) * 0.26
    + Math.sin(t * 1.05 + seed * 3.7) * 0.10;
}

export function createFeathers(count = 920) {
  const items = [];
  for (let i = 0; i < count; i++) {
    const arm = i % 3;
    const r = Math.pow(Math.random(), 0.58) * 8.1 + 0.28;
    const twist = r * 0.62;
    const a = arm * (Math.PI * 2 / 3) + twist + rand(-0.16, 0.16);
    const core = Math.max(0, 1 - r / 8.1);
    items.push({
      seed: Math.random(),
      hue: Math.random(),
      radius: r,
      angle: a,
      height: 3.05 + rand(-0.55, 0.55) * (0.45 + core * 0.9),
      diskY: rand(-0.42, 0.42) * (0.4 + core),
      spin: 0.28 + 0.95 / (0.45 + r),
      scale: rand(0.34, 0.92) * (0.82 + core * 0.28),
      scaleNoise: rand(0.1, 0.28),
      scaleRand: rand(-0.16, 0.16),
      noiseFreq: rand(0.22, 0.58),
      rotNoise: [rand(0.08, 0.22), rand(0.08, 0.22), rand(0.08, 0.22)],
      rotRand: [rand(-0.9, 0.9), rand(-0.9, 0.9), rand(-0.9, 0.9)],
      burstX: Math.cos(a + 1.3) * (r + rand(3.4, 8.2)),
      burstY: rand(-1.6, 8.8),
      burstZ: Math.sin(a + 1.3) * (r + rand(3.4, 8.2))
    });
  }
  return {
    items,
    N: count,
    pos: new Float32Array(count * 3),
    rot: new Float32Array(count * 3),
    scale: new Float32Array(count),
    col: new Float32Array(count * 3),
    alp: new Float32Array(count)
  };
}

export function updateFeathers(feathers, time, state) {
  const { items, N, pos, rot, scale, col, alp } = feathers;
  const burst = state.burst;
  const pull = state.collapse;
  const showFeathers = burst > 0.02 || state.gather > 0;
  for (let i = 0; i < N; i++) {
    const p = items[i];
    const swirl = time * p.spin + p.angle;
    const radius = p.radius * (1 - pull);
    const dx = Math.cos(swirl) * radius;
    const dz = Math.sin(swirl) * radius;
    const dy = (p.height - 3.05 + p.diskY) * (1 - pull);
    const tilt = 0.2618;
    const vx = dx;
    const vy = 3.05 + dy * Math.cos(tilt) - dz * Math.sin(tilt);
    const vz = dy * Math.sin(tilt) + dz * Math.cos(tilt);
    let x = 0, y = 3.05, z = 0, a = 0;
    if (showFeathers) {
      const spread = state.gather > 0 ? 1 : burst;
      x = p.burstX * spread;
      y = 3.05 + (p.burstY - 3.05) * spread;
      z = p.burstZ * spread;
      const age = state.burstAge || 0;
      const volume = Math.max(0, Math.min(1, (p.scale - 0.34) / 0.7));
      const leftSpeed = 0.46 - volume * 0.24;
      const downSpeed = 0.38 - volume * 0.2;
      x -= age * leftSpeed;
      y -= age * downSpeed;
      a = Math.min(1, Math.max(burst, 1 - state.gather) * 1.15);
    }
    if (state.gather > 0) a *= 1 - state.gather;
    const nScale = noise1(time * p.noiseFreq, p.seed);
    const nRot = noise1(time * p.noiseFreq * 1.31, p.hue);
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    rot[i * 3] = time * p.spin * 0.28 + p.seed * 6 + nRot * p.rotNoise[0] + p.rotRand[0];
    rot[i * 3 + 1] = time * (0.18 + p.hue * 0.16) + p.angle + nScale * p.rotNoise[1] + p.rotRand[1];
    rot[i * 3 + 2] = p.seed * 4 + nRot * p.rotNoise[2] + p.rotRand[2];
    scale[i] = p.scale * (burst > 0.05 ? 1.35 : 1) * (1 + nScale * p.scaleNoise + p.scaleRand) * (1 - pull * 0.22);
    if (state.icePhase) {
      col[i * 3] = 0.9 + p.hue * 0.1;
      col[i * 3 + 1] = 0.94 + p.hue * 0.05;
      col[i * 3 + 2] = 1.0;
    } else {
      col[i * 3] = 1.0;
      col[i * 3 + 1] = 0.72 + p.hue * 0.18;
      col[i * 3 + 2] = 0.86 + p.hue * 0.1;
    }
    alp[i] = a;
  }
}
