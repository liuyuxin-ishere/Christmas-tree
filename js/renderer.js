/*
  功能：初始化 WebGL2，编译着色器，管理粒子、羽毛缓冲和帧缓冲，并完成天空、倒影、羽毛、粒子与泛光绘制。
*/
import {
  FEATHER_FS,
  FEATHER_VS,
  PARTICLE_FS,
  PARTICLE_VS,
  QUAD_FS,
  QUAD_VS,
  RIBBON_FS,
  RIBBON_VS,
  SKY_FS,
  SKY_VS
} from "./shaders.js?v=8";
import { updateRibbonMesh } from "./ribbon.js?v=8";
import { feathersVisible, ribbonVisible } from "./quality.js?v=8";

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s));
  }
  return s;
}

function program(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p));
  }
  return p;
}

function locations(gl, prog, names) {
  const map = {};
  for (const name of names) map[name] = gl.getUniformLocation(prog, name);
  return map;
}

function makeStarTexture(gl) {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(size, size);
  const cx = (size - 1) * 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x - cx) / cx;
      const ny = (y - cx) / cx;
      const ax = Math.abs(nx);
      const ay = Math.abs(ny);
      const diamond = Math.max(0, 1 - (ax * 1.15 + ay * 1.15));
      const rayX = Math.exp(-ay * 14.0) * Math.max(0, 1 - ax);
      const rayY = Math.exp(-ax * 14.0) * Math.max(0, 1 - ay);
      const diag = Math.exp(-Math.abs(ax - ay) * 18.0) * Math.max(0, 1 - Math.hypot(nx, ny) * 1.15) * 0.22;
      const core = Math.exp(-(nx * nx + ny * ny) * 18.0);
      const star = Math.min(1, diamond * 0.95 + Math.max(rayX, rayY) * 0.92 + diag + core);
      const i = (y * size + x) * 4;
      img.data[i] = Math.min(255, Math.floor((0.72 + core * 0.28) * 255));
      img.data[i + 1] = Math.min(255, Math.floor((0.78 + core * 0.22) * 255));
      img.data[i + 2] = 255;
      img.data[i + 3] = Math.floor(star * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  return tex;
}

function makeFBO(gl, w, h, depth) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  let depthBuf = null;
  if (depth) {
    depthBuf = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depthBuf);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthBuf);
  }
  return { fbo, tex, w, h, depthBuf };
}

function disposeFBO(gl, target) {
  if (!target) return;
  gl.deleteFramebuffer(target.fbo);
  gl.deleteTexture(target.tex);
  if (target.depthBuf) gl.deleteRenderbuffer(target.depthBuf);
}

export function createRenderer(canvas, scene, feathers, mesh, ribbon, options = {}) {
  const quality = options.quality || { mobile: !!options.mobile, aurora: true, reflection: true, bloom: true, dprCap: options.mobile ? 1 : 1.75, skyDiv: 1, bloomDiv: options.mobile ? 4 : 2, reflectDiv: 4, auroraCurtains: 3, auroraOctaves: 4, skipIdleFeathers: true, skipIdleRibbon: true };
  const mobile = !!quality.mobile;
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    alpha: false,
    premultipliedAlpha: false,
    powerPreference: mobile ? "low-power" : "high-performance"
  });
  if (!gl) return null;

  const skyProg = program(gl, SKY_VS, SKY_FS);
  const ptProg = program(gl, PARTICLE_VS, PARTICLE_FS);
  const featherProg = program(gl, FEATHER_VS, FEATHER_FS);
  const ribbonProg = program(gl, RIBBON_VS, RIBBON_FS);
  const quadProg = program(gl, QUAD_VS, QUAD_FS);
  const skyU = locations(gl, skyProg, ["uRes", "uTime", "uGlow", "uVortex", "uTheme", "uMobile", "uOctaves", "uCurtains", "uTint"]);
  const ptU = locations(gl, ptProg, ["uProj", "uView", "uDpr", "uViewH", "uPointScale", "uReflect", "uTime", "uSpin", "uVortex", "uCollapse", "uBurst", "uGather", "uRibbon", "uTop", "uIcePhase", "uBurstAge", "uTheme", "uFarCut", "uRibbonEase", "uOccludeOnly", "uStar"]);
  const featherU = locations(gl, featherProg, ["uProj", "uView", "uReflect"]);
  const ribbonU = locations(gl, ribbonProg, ["uProj", "uView", "uReflect", "uGrow", "uOccluded", "uCol"]);
  const quadU = locations(gl, quadProg, ["uTex", "uBloom", "uDir", "uPass"]);
  const starTex = makeStarTexture(gl);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const bufHome = gl.createBuffer();
  const bufFrom = gl.createBuffer();
  const bufBurst = gl.createBuffer();
  const bufMeta = gl.createBuffer();
  const bufExtra = gl.createBuffer();
  const bufShape = gl.createBuffer();
  const bufDepth = gl.createBuffer();

  function bindAttr(buf, loc, size, data, divisor) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    if (divisor) gl.vertexAttribDivisor(loc, divisor);
  }

  bindAttr(bufHome, 0, 3, scene.home);
  bindAttr(bufFrom, 1, 3, scene.from);
  bindAttr(bufBurst, 2, 3, scene.burst);
  bindAttr(bufMeta, 3, 4, scene.meta);
  bindAttr(bufExtra, 4, 4, scene.extra);
  bindAttr(bufShape, 5, 4, scene.shape);
  bindAttr(bufDepth, 6, 1, scene.depth);

  const featherVao = gl.createVertexArray();
  gl.bindVertexArray(featherVao);
  const meshPos = gl.createBuffer();
  const meshNrm = gl.createBuffer();
  const meshIdx = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, meshPos);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, meshNrm);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.normals, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, meshIdx);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
  const instPos = gl.createBuffer();
  const instRot = gl.createBuffer();
  const instScale = gl.createBuffer();
  const instCol = gl.createBuffer();
  const instAlp = gl.createBuffer();
  bindAttr(instPos, 2, 3, feathers.pos, 1);
  bindAttr(instRot, 3, 3, feathers.rot, 1);
  bindAttr(instScale, 4, 1, feathers.scale, 1);
  bindAttr(instCol, 5, 3, feathers.col, 1);
  bindAttr(instAlp, 6, 1, feathers.alp, 1);

  const ribbonVao = gl.createVertexArray();
  gl.bindVertexArray(ribbonVao);
  const ribbonPos = gl.createBuffer();
  const ribbonNrm = gl.createBuffer();
  const ribbonUv = gl.createBuffer();
  const ribbonIdx = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, ribbonPos);
  gl.bufferData(gl.ARRAY_BUFFER, ribbon.positions, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, ribbonNrm);
  gl.bufferData(gl.ARRAY_BUFFER, ribbon.normals, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, ribbonUv);
  gl.bufferData(gl.ARRAY_BUFFER, ribbon.uvs, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ribbonIdx);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ribbon.indices, gl.STATIC_DRAW);

  let width = 0, height = 0, dpr = 1;
  let sceneFBO, skyFBO, brightFBO, blurFBO, reflectFBO;

  function resize() {
    const nextDpr = Math.min(devicePixelRatio || 1, quality.dprCap);
    const nextW = Math.floor(innerWidth * nextDpr);
    const nextH = Math.floor(innerHeight * nextDpr);
    if (nextW === width && nextH === height && sceneFBO) return;
    dpr = nextDpr;
    width = nextW;
    height = nextH;
    canvas.width = width;
    canvas.height = height;
    disposeFBO(gl, sceneFBO);
    disposeFBO(gl, skyFBO);
    disposeFBO(gl, brightFBO);
    disposeFBO(gl, blurFBO);
    disposeFBO(gl, reflectFBO);
    sceneFBO = makeFBO(gl, width, height, true);
    skyFBO = quality.skyDiv > 1
      ? makeFBO(gl, Math.max(1, Math.floor(width / quality.skyDiv)), Math.max(1, Math.floor(height / quality.skyDiv)), false)
      : null;
    brightFBO = makeFBO(gl, Math.max(1, Math.floor(width / quality.bloomDiv)), Math.max(1, Math.floor(height / quality.bloomDiv)), false);
    blurFBO = makeFBO(gl, Math.max(1, Math.floor(width / quality.bloomDiv)), Math.max(1, Math.floor(height / quality.bloomDiv)), false);
    reflectFBO = makeFBO(gl, Math.max(1, Math.floor(width / quality.reflectDiv)), Math.max(1, Math.floor(height / quality.reflectDiv)), true);
  }

  function upload(state) {
    if (!quality.skipIdleFeathers || feathersVisible(state)) {
      gl.bindBuffer(gl.ARRAY_BUFFER, instPos);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, feathers.pos);
      gl.bindBuffer(gl.ARRAY_BUFFER, instRot);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, feathers.rot);
      gl.bindBuffer(gl.ARRAY_BUFFER, instScale);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, feathers.scale);
      gl.bindBuffer(gl.ARRAY_BUFFER, instCol);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, feathers.col);
      gl.bindBuffer(gl.ARRAY_BUFFER, instAlp);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, feathers.alp);
    }
    if (!quality.skipIdleRibbon || ribbonVisible(state)) {
      gl.bindBuffer(gl.ARRAY_BUFFER, ribbonPos);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, ribbon.positions);
      gl.bindBuffer(gl.ARRAY_BUFFER, ribbonNrm);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, ribbon.normals);
    }
  }

  function drawSky(time, state, themeName, resW, resH) {
    gl.useProgram(skyProg);
    gl.uniform2f(skyU.uRes, resW, resH);
    gl.uniform1f(skyU.uTime, time);
    gl.uniform1f(skyU.uGlow, Math.max(state.gather, state.collapse * 0.55));
    gl.uniform1f(skyU.uVortex, Math.max(state.vortex, state.icePhase ? 1 : 0));
    gl.uniform1f(skyU.uTheme, themeName === "ice" || state.icePhase ? 0 : themeName === "chroma" ? 2 : 1);
    gl.uniform1f(skyU.uMobile, mobile ? 1 : 0);
    gl.uniform1f(skyU.uOctaves, quality.auroraOctaves);
    gl.uniform1f(skyU.uCurtains, quality.aurora ? quality.auroraCurtains : 0);
    const tint = themeName === "ice" || state.icePhase
      ? [0.55, 0.8, 1]
      : themeName === "chroma" ? [0.95, 0.72, 0.45] : [1, 0.45, 0.75];
    gl.uniform3fv(skyU.uTint, tint);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function drawParticles(proj, view, reflect, time, state, themeName, idleSpin, camDist, occludeOnly) {
    gl.useProgram(ptProg);
    gl.uniformMatrix4fv(ptU.uProj, false, proj);
    gl.uniformMatrix4fv(ptU.uView, false, view);
    gl.uniform1f(ptU.uDpr, dpr);
    gl.uniform1f(ptU.uViewH, height);
    gl.uniform1f(ptU.uPointScale, reflect ? reflectFBO.h / Math.max(1, height) : 1);
    gl.uniform1f(ptU.uReflect, reflect ? 1 : 0);
    gl.uniform1f(ptU.uTime, time);
    gl.uniform1f(ptU.uSpin, idleSpin + time * 0.12);
    gl.uniform1f(ptU.uVortex, state.vortex);
    gl.uniform1f(ptU.uCollapse, state.collapse);
    gl.uniform1f(ptU.uBurst, state.burst);
    gl.uniform1f(ptU.uGather, state.gather);
    gl.uniform1f(ptU.uRibbon, state.ribbon);
    gl.uniform1f(ptU.uTop, state.top);
    gl.uniform1f(ptU.uIcePhase, state.icePhase ? 1 : 0);
    gl.uniform1f(ptU.uBurstAge, state.burstAge || 0);
    gl.uniform1f(ptU.uTheme, themeName === "ice" ? 0 : themeName === "chroma" ? 2 : 1);
    gl.uniform1f(ptU.uFarCut, (camDist || 16) + 8.0);
    gl.uniform1f(ptU.uRibbonEase, state.ribbonEase ? 1 : 0);
    gl.uniform1f(ptU.uOccludeOnly, occludeOnly ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, starTex);
    gl.uniform1i(ptU.uStar, 0);
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.POINTS, 0, scene.N);
  }

  function drawRibbon(proj, view, reflect, state, themeName, occluded) {
    if (!ribbonVisible(state)) return;
    gl.useProgram(ribbonProg);
    gl.uniformMatrix4fv(ribbonU.uProj, false, proj);
    gl.uniformMatrix4fv(ribbonU.uView, false, view);
    gl.uniform1f(ribbonU.uReflect, reflect ? 1 : 0);
    gl.uniform1f(ribbonU.uGrow, state.ribbon);
    gl.uniform1f(ribbonU.uOccluded, occluded ? 1 : 0);
    const col = themeName === "ice" ? [0.93, 1.0, 1.0] : themeName === "chroma" ? [1.0, 0.84, 0.45] : [1.0, 0.84, 0.99];
    gl.uniform3fv(ribbonU.uCol, col);
    gl.bindVertexArray(ribbonVao);
    gl.drawElements(gl.TRIANGLES, ribbon.count, gl.UNSIGNED_SHORT, 0);
  }

  function drawSceneObjects(proj, view, reflect, time, state, themeName, idleSpin, camDist) {
    const ribbonOn = ribbonVisible(state);
    const occlude = ribbonOn && !reflect;
    if (occlude) {
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      gl.colorMask(false, false, false, false);
      drawParticles(proj, view, reflect, time, state, themeName, idleSpin, camDist, true);
      gl.colorMask(true, true, true, true);
    }
    gl.disable(gl.DEPTH_TEST);
    if (!quality.skipIdleFeathers || feathersVisible(state)) drawFeathers(proj, view, reflect);
    drawParticles(proj, view, reflect, time, state, themeName, idleSpin, camDist, false);
    if (ribbonOn) {
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(false);
      if (occlude) {
        gl.depthFunc(gl.GREATER);
        drawRibbon(proj, view, reflect, state, themeName, true);
      }
      gl.depthFunc(gl.LEQUAL);
      drawRibbon(proj, view, reflect, state, themeName, false);
      gl.depthMask(true);
      gl.depthFunc(gl.LESS);
      gl.disable(gl.DEPTH_TEST);
    }
  }

  function drawFeathers(proj, view, reflect) {
    gl.useProgram(featherProg);
    gl.uniformMatrix4fv(featherU.uProj, false, proj);
    gl.uniformMatrix4fv(featherU.uView, false, view);
    gl.uniform1f(featherU.uReflect, reflect ? 1 : 0);
    gl.bindVertexArray(featherVao);
    gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0, feathers.N);
  }

  function blit(src, dst, pass, dirx, diry, bloomTex) {
    if (pass > 2.5 && pass < 3.5) gl.enable(gl.BLEND);
    else gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fbo : null);
    gl.viewport(0, 0, dst ? dst.w : width, dst ? dst.h : height);
    gl.useProgram(quadProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(quadU.uTex, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, bloomTex || src.tex);
    gl.uniform1i(quadU.uBloom, 1);
    gl.uniform2f(quadU.uDir, dirx, diry);
    gl.uniform1f(quadU.uPass, pass);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function draw(time, state, themeName, proj, view, idleSpin, camDist) {
    if (quality.reflection) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, reflectFBO.fbo);
      gl.viewport(0, 0, reflectFBO.w, reflectFBO.h);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      drawSceneObjects(proj, view, true, time, state, themeName, idleSpin, camDist);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFBO.fbo);
    gl.viewport(0, 0, width, height);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.clearColor(0.01, 0.015, 0.04, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (quality.aurora) {
      if (skyFBO) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, skyFBO.fbo);
        gl.viewport(0, 0, skyFBO.w, skyFBO.h);
        drawSky(time, state, themeName, skyFBO.w, skyFBO.h);
        blit(skyFBO, sceneFBO, 4, 0, 0);
      } else {
        drawSky(time, state, themeName, width, height);
      }
    }
    if (quality.reflection) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      blit(reflectFBO, sceneFBO, 3, 0, 0);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    drawSceneObjects(proj, view, false, time, state, themeName, idleSpin, camDist);

    if (quality.bloom) {
      blit(sceneFBO, brightFBO, 0, 0, 0);
      blit(brightFBO, blurFBO, 1, 1.6 / brightFBO.w, 1.6 / brightFBO.h);
      blit(sceneFBO, null, 2, 0, 0, blurFBO.tex);
    } else {
      blit(sceneFBO, null, 4, 0, 0);
    }
  }

  addEventListener("resize", resize);
  resize();

  return {
    resize,
    upload,
    draw,
    updateRibbon(time, state, idleSpin) {
      if (quality.skipIdleRibbon && !ribbonVisible(state)) return;
      updateRibbonMesh(ribbon, time, state, idleSpin);
    },
    getSize() {
      return { width, height, dpr };
    },
    finish() {
      gl.finish();
    }
  };
}
