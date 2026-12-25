/*
  功能：提供随机数、插值、夹取、平滑过渡、飘雪风场，以及爱心和星星轮廓点的计算。
*/
export function rand(a = 1, b) {
  if (b === undefined) { b = a; a = 0; }
  return a + Math.random() * (b - a);
}

export function lerp(a, b, t) { return a + (b - a) * t; }

export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

export function smooth(t) { return t * t * (3 - 2 * t); }

export function sat(t) { return clamp(t, 0, 1); }

export function windField(time, seed) {
  return {
    x: Math.sin(time * 0.35 + seed * 6.2) * 0.55 + Math.sin(time * 0.9 + seed * 2.1) * 0.22,
    y: Math.sin(time * 0.5 + seed * 4.0) * 0.12,
    z: Math.cos(time * 0.28 + seed * 5.4) * 0.4
  };
}

export function heartPoint(t) {
  const x = 16 * Math.sin(t) ** 3;
  const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [x / 18, y / 18];
}

export function starPoint(t) {
  const spikes = 5;
  const verts = spikes * 2;
  const x = ((t % 1) + 1) % 1 * verts;
  const i = Math.floor(x);
  const f = x - i;
  const point = (idx) => {
    const a = (idx / verts) * Math.PI * 2 - Math.PI / 2;
    const r = idx % 2 === 0 ? 1 : 0.42;
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  const a = point(i % verts);
  const b = point((i + 1) % verts);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

export function hsv(h, s, v) {
  const i = Math.floor(h * 6), f = h * 6 - i;
  const p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  switch (i % 6) {
    case 0: return [v, t, p];
    case 1: return [q, v, p];
    case 2: return [p, v, t];
    case 3: return [p, q, v];
    case 4: return [t, p, v];
    default: return [v, p, q];
  }
}

export function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  return new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0
  ]);
}

export function lookAt(eye, target) {
  let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
  let zl = Math.hypot(zx, zy, zz); zx /= zl; zy /= zl; zz /= zl;
  let xx = zz, xy = 0, xz = -zx;
  let xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
  let yx = zy * xz - zz * xy;
  let yy = zz * xx - zx * xz;
  let yz = zx * xy - zy * xx;
  return new Float32Array([
    xx, yx, zx, 0,
    xy, yy, zy, 0,
    xz, yz, zz, 0,
    -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
    -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
    -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
    1
  ]);
}
