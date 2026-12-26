/*
  功能：作为页面入口，串联粒子动画、立体羽毛、WebGL 渲染、镜头交互、主题切换和重播。
*/
import { clamp, lookAt, perspective } from "./math.js?v=8";
import { createParticles } from "./particles.js?v=8";
import { createPerf } from "./perf.js?v=8";
import { createFeathers, updateFeathers } from "./feathers.js?v=8";
import { fallbackFeatherMesh, loadFeatherMesh } from "./gltf.js?v=8";
import { createRenderer } from "./renderer.js?v=8";
import { createRibbonMesh } from "./ribbon.js?v=8";
import { debugTimeline, timeline } from "./timeline.js?v=8";
import { createHud } from "./hud.js?v=8";
import { createAudio } from "./audio.js?v=8";
import { createQuality, feathersVisible } from "./quality.js?v=8";

const canvas = document.getElementById("c");
const mobile = innerWidth < 760 || (/iPhone|iPad|Android/i.test(navigator.userAgent) && innerWidth < 1100);
const quality = createQuality(mobile);
const scene = createParticles({ mobile });
const feathers = createFeathers(mobile ? 280 : 920);
let mesh;
try {
  mesh = await loadFeatherMesh();
} catch (err) {
  mesh = fallbackFeatherMesh();
}
const ribbon = createRibbonMesh();
const renderer = createRenderer(canvas, scene, feathers, mesh, ribbon, { mobile, quality });

if (!renderer) {
  document.body.innerHTML = "<p style='padding:24px'>当前浏览器不支持 WebGL2。</p>";
} else {
  const hud = createHud();
  const perf = createPerf(scene);
  const audio = createAudio();
  let themeName = "rose";
  document.body.dataset.theme = themeName;
  let yaw = 0.08, pitch = -0.02, dist = 15.8;
  let dragging = false, lastX = 0, lastY = 0;
  let startTime = performance.now();
  let idleSpin = 0;
  let debugStage = null;
  let debugStart = 0;
  let debugEase = "decay2";
  const targetFps = quality.fps;
  const frameInterval = 1000 / targetFps;
  let lastFrame = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    if (now - lastFrame < frameInterval) return;
    lastFrame += frameInterval;
    if (now - lastFrame > frameInterval) lastFrame = now;
    const workStart = performance.now();
    const time = debugStage ? (now - debugStart) / 1000 : (now - startTime) / 1000;
    const state = debugStage ? debugTimeline(debugStage, time, debugEase) : timeline(time);
    if (!debugStage && time > 16) idleSpin += 0.0025;
    if (feathersVisible(state)) updateFeathers(feathers, time, state);
    renderer.updateRibbon(time, state, idleSpin);
    renderer.upload(state);
    hud.update(state);
    audio.update(state);

    const { width, height } = renderer.getSize();
    const aspect = width / height;
    const fitDist = dist * (aspect < 1.15 ? 1.28 : 1);
    const eye = [
      Math.sin(yaw) * Math.cos(pitch) * fitDist,
      3.55 + Math.sin(pitch) * fitDist * 0.32,
      Math.cos(yaw) * Math.cos(pitch) * fitDist
    ];
    const proj = perspective(Math.PI / 4.2, aspect, 0.1, 80);
    const view = lookAt(eye, [0, 3.15, 0]);
    renderer.draw(time, state, themeName, proj, view, idleSpin, fitDist);
    if (!document.getElementById("perf").hidden) renderer.finish();
    const work = performance.now() - workStart;
    if (!document.getElementById("perf").hidden) perf.update(now, work);
    window.__christmasPerf = Object.assign(window.__christmasPerf || {}, { workMs: work, particles: scene.N });
  }

  canvas.addEventListener("pointerdown", (e) => {
    audio.unlock();
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    yaw -= (e.clientX - lastX) * 0.005;
    pitch = clamp(pitch + (e.clientY - lastY) * 0.004, -0.35, 0.55);
    lastX = e.clientX; lastY = e.clientY;
  });
  canvas.addEventListener("pointerup", () => { dragging = false; });
  canvas.addEventListener("wheel", (e) => {
    dist = clamp(dist + e.deltaY * 0.01, 7.5, 18);
  }, { passive: true });

  function replay() {
    debugStage = null;
    startTime = performance.now();
    idleSpin = 0;
    hud.reset();
    audio.reset();
    document.getElementById("easeBar").hidden = true;
    document.querySelectorAll("[data-stage]").forEach((b) => b.classList.remove("active"));
  }
  document.getElementById("replay").addEventListener("click", replay);
  function setDebugUi(on) {
    const bar = document.getElementById("debugBar");
    const easeBar = document.getElementById("easeBar");
    const perfEl = document.getElementById("perf");
    bar.hidden = !on;
    easeBar.hidden = !on || debugStage !== "ribbon";
    perfEl.hidden = !on;
    document.body.classList.toggle("debug-on", on);
    document.getElementById("debugToggle").classList.toggle("active", on);
  }
  document.getElementById("debugToggle").addEventListener("click", () => {
    setDebugUi(document.getElementById("debugBar").hidden);
  });
  document.querySelectorAll("[data-stage]").forEach((btn) => {
    btn.addEventListener("click", () => {
      debugStage = btn.dataset.stage;
      debugStart = performance.now();
      idleSpin = 0;
      hud.reset();
      audio.reset();
      document.getElementById("easeBar").hidden = debugStage !== "ribbon";
      document.querySelectorAll("[data-stage]").forEach((b) => b.classList.toggle("active", b === btn));
    });
  });
  document.querySelectorAll("[data-ease]").forEach((btn) => {
    btn.addEventListener("click", () => {
      debugEase = btn.dataset.ease;
      debugStage = "ribbon";
      debugStart = performance.now();
      idleSpin = 0;
      hud.reset();
      audio.reset();
      document.getElementById("easeBar").hidden = false;
      document.querySelectorAll("[data-ease]").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll("[data-stage]").forEach((b) => b.classList.toggle("active", b.dataset.stage === "ribbon"));
    });
  });
  const unlockAudio = () => audio.unlock();
  addEventListener("touchstart", unlockAudio, { passive: true });
  addEventListener("pointerdown", unlockAudio);
  let musicArmed = false;
  document.getElementById("musicToggle").addEventListener("click", () => {
    const btn = document.getElementById("musicToggle");
    audio.unlock();
    if (!musicArmed) {
      musicArmed = true;
      audio.setEnabled(true);
      btn.textContent = "音乐开";
      btn.classList.add("active");
      return;
    }
    const next = !audio.isEnabled();
    audio.setEnabled(next);
    btn.textContent = next ? "音乐开" : "音乐关";
    btn.classList.toggle("active", next);
  });
  document.querySelectorAll("[data-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      themeName = btn.dataset.theme;
      document.body.dataset.theme = themeName;
      document.querySelectorAll("[data-theme]").forEach((b) => b.classList.toggle("active", b === btn));
    });
  });

  requestAnimationFrame(frame);
}
