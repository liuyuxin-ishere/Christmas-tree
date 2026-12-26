/*
  功能：统计帧率、帧耗时和粒子规模，并在左上角显示高低数值的影响说明。
*/
export function createPerf(scene) {
  const el = document.getElementById("perf");
  let last = performance.now();
  let frames = 0;
  let fps = 0;
  let frameMs = 0;
  let workMs = 0;
  let acc = 0;

  function update(now, work) {
    const dt = now - last;
    last = now;
    frames += 1;
    acc += dt;
    frameMs = frameMs * 0.9 + dt * 0.1;
    workMs = workMs * 0.9 + (work || 0) * 0.1;
    if (acc >= 400) {
      fps = frames * 1000 / acc;
      frames = 0;
      acc = 0;
      const fpsLow = fps < 28;
      const fpsHigh = fps > 64;
      const msHigh = workMs > 16;
      el.innerHTML = [
        `FPS ${fps.toFixed(0)}  ${fpsHigh ? "偏高" : fpsLow ? "偏低" : "正常"}`,
        `帧间隔 ${frameMs.toFixed(1)}ms`,
        `渲染耗时 ${workMs.toFixed(1)}ms  ${msHigh ? "偏高" : "正常"}`,
        `粒子 ${scene.N}`,
        fpsLow || msHigh
          ? "偏低影响：动画顿挫、拖影，手机更容易发热掉帧"
          : fpsHigh
            ? "偏高影响：画面流畅，但持续高负载仍会增加发热"
            : "正常影响：帧率稳定，发热和流畅度比较均衡"
      ].join("<br>");
      window.__christmasPerf = { fps, frameMs, workMs, particles: scene.N };
    }
  }

  return { update };
}
