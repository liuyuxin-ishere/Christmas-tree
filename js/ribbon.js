/*
  功能：生成并更新缠绕树身的丝带面片，负责旋转攀升、离地衰减和展开进度。
*/
import { TREE_H, TREE_R } from "./config.js?v=8";

const SEGMENTS = 240;
const WIDTH = 0.28;
const BOTTOM = 0.92;

export function createRibbonMesh() {
  const vertCount = (SEGMENTS + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = new Uint16Array(SEGMENTS * 6);
  for (let i = 0; i <= SEGMENTS; i++) {
    const u = i / SEGMENTS;
    uvs[i * 4] = u;
    uvs[i * 4 + 1] = 0;
    uvs[i * 4 + 2] = u;
    uvs[i * 4 + 3] = 1;
  }
  for (let i = 0; i < SEGMENTS; i++) {
    const a = i * 2;
    indices[i * 6] = a;
    indices[i * 6 + 1] = a + 1;
    indices[i * 6 + 2] = a + 2;
    indices[i * 6 + 3] = a + 1;
    indices[i * 6 + 4] = a + 3;
    indices[i * 6 + 5] = a + 2;
  }
  return { positions, normals, uvs, indices, count: indices.length, segments: SEGMENTS };
}

export function updateRibbonMesh(mesh, time, state, idleSpin = 0) {
  const { positions, normals, segments } = mesh;
  const grow = state.ribbonEase
    ? Math.max(0, Math.min(1, state.ribbon))
    : 1 - Math.pow(1 - Math.max(0, Math.min(1, state.ribbon)), 2.4);
  const spin = idleSpin + time * 0.12;
  const ca = Math.cos(spin), sa = Math.sin(spin);
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const visible = u <= grow + 0.001;
    const climb = Math.min(u, grow);
    const y = BOTTOM + climb * (TREE_H - BOTTOM);
    const radius = (1 - climb) * TREE_R + 0.16;
    const ang = climb * Math.PI * 2 * 5.8 + time * 0.9;
    const cx = Math.cos(ang) * radius;
    const cz = Math.sin(ang) * radius;
    const tx = -Math.sin(ang);
    const tz = Math.cos(ang);
    const twist = climb * Math.PI * 2 * 1.6 + time * 0.7;
    const sx = Math.cos(twist) * tx;
    const sy = Math.sin(twist);
    const sz = Math.cos(twist) * tz;
    const fade = visible ? 1 : 0;
    const half = WIDTH * 0.5 * fade;
    const i0 = i * 2;
    const i1 = i0 + 1;
    const p0x = cx + sx * half;
    const p0z = cz + sz * half;
    const p1x = cx - sx * half;
    const p1z = cz - sz * half;
    positions[i0 * 3] = p0x * ca - p0z * sa;
    positions[i0 * 3 + 1] = y + sy * half;
    positions[i0 * 3 + 2] = p0x * sa + p0z * ca;
    positions[i1 * 3] = p1x * ca - p1z * sa;
    positions[i1 * 3 + 1] = y - sy * half;
    positions[i1 * 3 + 2] = p1x * sa + p1z * ca;
    const nx = Math.cos(ang);
    const nz = Math.sin(ang);
    normals[i0 * 3] = nx * ca - nz * sa;
    normals[i0 * 3 + 1] = 0.15;
    normals[i0 * 3 + 2] = nx * sa + nz * ca;
    normals[i1 * 3] = nx * ca - nz * sa;
    normals[i1 * 3 + 1] = 0.15;
    normals[i1 * 3 + 2] = nx * sa + nz * ca;
  }
}
