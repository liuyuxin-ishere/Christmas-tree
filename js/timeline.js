/*
  功能：按开场秒数计算旋涡旋转、坍缩、爆炸、重聚、光带、爱心和祝福出现的进度。
*/
import { sat, smooth } from "./math.js?v=8";

export function ribbonEase(t, name = "smooth") {
  const x = sat(t);
  if (name === "decay") return 1 - Math.pow(1 - x, 1.6);
  if (name === "decay2") return 1 - (1 - x) * (1 - x);
  if (name === "linear") return x;
  if (name === "accel2") return x * x;
  if (name === "slowfastslow") return x * x * (3 - 2 * x);
  return smooth(x);
}

export function timeline(t) {
  const collapse = smooth(sat((t - 1.7) / 0.5));
  const vortex = t < 2.2 ? 1 : 1 - smooth(sat((t - 2.2) / 0.35));
  const iceGrow = 0;
  const burst = smooth(sat((t - 2.2) / 0.4)) * (1 - smooth(sat((t - 3.15) / 0.95)));
  const gather = smooth(sat((t - 3.15) / 1.35));
  const rose = smooth(sat((t - 4.4) / 0.8));
  const ribbon = gather >= 0.995 ? ribbonEase(sat((t - 4.6) / 5.2), "decay2") : 0;
  const top = ribbon >= 0.995 ? smooth(sat((t - 9.9) / 1.2)) : 0;
  const heart = 0;
  const wish = t > 11.4;
  const icePhase = t < 2.2;
  const burstAge = Math.max(0, t - 2.2);
  return { vortex, collapse, iceGrow, burst, gather, rose, top, ribbon, ribbonEase: "decay2", heart, wish, icePhase, burstAge, t };
}

export function debugTimeline(stage, t, easeName = "decay2") {
  const base = {
    vortex: 0,
    collapse: 0,
    iceGrow: 0,
    burst: 0,
    gather: 0,
    rose: 1,
    top: 0,
    ribbon: 0,
    heart: 0,
    wish: false,
    icePhase: false,
    burstAge: 0,
    t
  };
  if (stage === "vortex") {
    return { ...base, vortex: 1, icePhase: true, rose: 0 };
  }
  if (stage === "collapse") {
    return { ...base, vortex: 1, collapse: smooth(sat(t / 0.5)), icePhase: true, rose: 0 };
  }
  if (stage === "burst") {
    return { ...base, collapse: 1, burst: 1, burstAge: t, rose: 0 };
  }
  if (stage === "gather") {
    return { ...base, collapse: 1, gather: 1, rose: 1 };
  }
  if (stage === "ribbon") {
    return { ...base, collapse: 1, gather: 1, rose: 1, ribbon: ribbonEase(sat(t / 5.2), easeName), ribbonEase: easeName };
  }
  return { ...base, collapse: 1, gather: 1, rose: 1, ribbon: 1, top: smooth(sat(t / 1.2)), heart: 0 };
}
