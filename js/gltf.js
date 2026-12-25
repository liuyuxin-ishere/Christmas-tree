/*
  功能：读取免费羽毛 GLB 模型，解出顶点、法线和索引，供开场与炸开阶段的立体羽毛使用。
*/
import { MeshoptDecoder } from "../assets/meshopt_decoder.module.js";

async function decodeBuffers(json, bin) {
  const buffers = [bin];
  for (let i = 1; i < (json.buffers || []).length; i++) {
    buffers[i] = new Uint8Array(json.buffers[i].byteLength);
  }
  const compressed = (json.bufferViews || []).some((view) => view.extensions && view.extensions.EXT_meshopt_compression);
  if (!compressed) return buffers;
  await MeshoptDecoder.ready;
  for (const view of json.bufferViews) {
    const ext = view.extensions && view.extensions.EXT_meshopt_compression;
    if (!ext) continue;
    const source = bin.subarray(ext.byteOffset || 0, (ext.byteOffset || 0) + ext.byteLength);
    const target = buffers[view.buffer].subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    MeshoptDecoder.decodeGltfBuffer(target, ext.count, ext.byteStride, source, ext.mode, ext.filter || "NONE");
  }
  return buffers;
}

function readChunk(json, buffers, accessorIndex) {
  const acc = json.accessors[accessorIndex];
  const view = json.bufferViews[acc.bufferView];
  const bin = buffers[view.buffer || 0];
  const comps = acc.type === "SCALAR" ? 1 : acc.type === "VEC2" ? 2 : 3;
  const ctype = acc.componentType;
  const bytes = ctype === 5126 ? 4 : ctype === 5123 || ctype === 5122 ? 2 : 1;
  const stride = view.byteStride || comps * bytes;
  const start = (view.byteOffset || 0) + (acc.byteOffset || 0);
  const out = [];
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  for (let i = 0; i < acc.count; i++) {
    const base = start + i * stride;
    for (let c = 0; c < comps; c++) {
      const o = base + c * bytes;
      let v;
      if (ctype === 5126) v = dv.getFloat32(o, true);
      else if (ctype === 5125) v = dv.getUint32(o, true);
      else if (ctype === 5123) v = dv.getUint16(o, true);
      else if (ctype === 5122) v = dv.getInt16(o, true);
      else if (ctype === 5121) v = dv.getUint8(o);
      else v = dv.getInt8(o);
      if (acc.normalized) {
        if (ctype === 5121) v = v / 255;
        else if (ctype === 5123) v = v / 65535;
        else if (ctype === 5120) v = Math.max(v / 127, -1);
        else if (ctype === 5122) v = Math.max(v / 32767, -1);
      }
      out.push(v);
    }
  }
  return out;
}

function applyNode(positions, normals, node) {
  const t = node.translation || [0, 0, 0];
  const s = node.scale || [1, 1, 1];
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = positions[i] * s[0] + t[0];
    positions[i + 1] = positions[i + 1] * s[1] + t[1];
    positions[i + 2] = positions[i + 2] * s[2] + t[2];
  }
  return { positions, normals };
}

function normalizeMesh(positions, normals, indices) {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    minX = Math.min(minX, positions[i]); maxX = Math.max(maxX, positions[i]);
    minY = Math.min(minY, positions[i + 1]); maxY = Math.max(maxY, positions[i + 1]);
    minZ = Math.min(minZ, positions[i + 2]); maxZ = Math.max(maxZ, positions[i + 2]);
  }
  const cx = (minX + maxX) * 0.5, cy = (minY + maxY) * 0.5, cz = (minZ + maxZ) * 0.5;
  const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ) || 1;
  const pos = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    pos[i] = (positions[i] - cx) / span;
    pos[i + 1] = (positions[i + 1] - cy) / span;
    pos[i + 2] = (positions[i + 2] - cz) / span;
  }
  return {
    positions: pos,
    normals: new Float32Array(normals),
    indices: new Uint16Array(indices),
    count: indices.length
  };
}

export async function loadFeatherMesh(url = "./assets/feather.glb") {
  const buf = await fetch(url).then((r) => {
    if (!r.ok) throw new Error("feather glb missing");
    return r.arrayBuffer();
  });
  const bytes = new Uint8Array(buf);
  const view = new DataView(buf);
  let off = 12;
  let json = null;
  let bin = null;
  while (off + 8 <= bytes.length) {
    const clen = view.getUint32(off, true);
    const ctype = String.fromCharCode(bytes[off + 4], bytes[off + 5], bytes[off + 6], bytes[off + 7]);
    off += 8;
    const chunk = bytes.subarray(off, off + clen);
    off += clen;
    if (ctype === "JSON") json = JSON.parse(new TextDecoder().decode(chunk).replace(/\0+$/g, ""));
    if (ctype.startsWith("BIN")) bin = chunk;
  }
  const buffers = await decodeBuffers(json, bin);
  const meshNode = (json.nodes || []).find((n) => n.mesh === 0) || {};
  const positions = [];
  const normals = [];
  const indices = [];
  let vertexBase = 0;
  for (const prim of json.meshes[0].primitives) {
    const p = readChunk(json, buffers, prim.attributes.POSITION);
    const n = readChunk(json, buffers, prim.attributes.NORMAL);
    const idx = readChunk(json, buffers, prim.indices);
    applyNode(p, n, meshNode);
    positions.push(...p);
    normals.push(...n);
    for (const i of idx) indices.push(i + vertexBase);
    vertexBase += p.length / 3;
  }
  return normalizeMesh(positions, normals, indices);
}

export function fallbackFeatherMesh() {
  const positions = [];
  const normals = [];
  const indices = [];
  const pushTri = (a, b, c) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const base = positions.length / 3;
    positions.push(...a, ...b, ...c);
    normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    indices.push(base, base + 1, base + 2);
  };
  const segs = 10;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const y0 = t0 * 1.1 - 0.55, y1 = t1 * 1.1 - 0.55;
    const w0 = Math.sin(t0 * Math.PI) * 0.28, w1 = Math.sin(t1 * Math.PI) * 0.28;
    const shaft0 = [0, y0, 0], shaft1 = [0, y1, 0];
    pushTri(shaft0, [-w0, y0, 0.01], [-w1, y1, 0.01]);
    pushTri(shaft0, [-w1, y1, 0.01], shaft1);
    pushTri(shaft0, shaft1, [w1, y1, 0.01]);
    pushTri(shaft0, [w1, y1, 0.01], [w0, y0, 0.01]);
  }
  return normalizeMesh(positions, normals, indices);
}
