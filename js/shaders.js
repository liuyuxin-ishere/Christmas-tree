/*
  功能：保存天空背景、粒子绘制和后期泛光所需的 WebGL2 着色器源码。
*/
export const SKY_VS = `#version 300 es
  const vec2 verts[3] = vec2[3](vec2(-1,-1), vec2(3,-1), vec2(-1,3));
  out vec2 vUv;
  void main() {
    vec2 p = verts[gl_VertexID];
    vUv = p * 0.5 + 0.5;
    gl_Position = vec4(p, 0.0, 1.0);
  }
`;

export const SKY_FS = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 frag;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uGlow;
  uniform float uVortex;
  uniform float uTheme;
  uniform float uMobile;
  uniform float uOctaves;
  uniform float uCurtains;
  uniform vec3 uTint;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    float a = hash(i), b = hash(i + vec2(1,0)), c = hash(i + vec2(0,1)), d = hash(i + vec2(1,1));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(a,b,u.x), mix(c,d,u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    int oct = int(uOctaves + 0.5);
    for (int i = 0; i < 4; i++) {
      if (i >= oct) break;
      v += a * noise(p);
      p = p * 2.07 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }
  vec3 auroraCurtains(vec2 p) {
    vec3 acc = vec3(0.0);
    int curtains = int(uCurtains + 0.5);
    vec3 low = uTheme < 0.5 ? vec3(0.22, 0.86, 0.98) : vec3(0.12, 0.94, 0.46);
    vec3 mid = uTheme < 0.5 ? vec3(0.38, 0.62, 1.0) : vec3(0.22, 0.78, 0.92);
    vec3 high = uTheme > 1.5 ? vec3(0.95, 0.42, 0.78) : uTheme > 0.5 ? vec3(0.86, 0.36, 0.74) : vec3(0.52, 0.34, 0.95);
    for (int i = 0; i < 3; i++) {
      if (i >= curtains) break;
      float fi = float(i);
      float drift = uTime * (0.03 + fi * 0.012);
      float x = p.x * (1.05 + fi * 0.18) + drift + fi * 2.1;
      float n = fbm(vec2(x * 0.85, uTime * 0.04 + fi * 1.7));
      float wave = sin(x * 1.55 + n * 2.4) * 0.07 + sin(x * 3.1 - uTime * 0.12 + fi) * 0.03;
      float base = 0.16 + fi * 0.08 + wave + (n - 0.5) * 0.1;
      float h = p.y - base;
      float arc = exp(-h * h * (18.0 - fi * 2.0));
      float hang = smoothstep(0.08, -0.02, h) * smoothstep(-0.42, -0.06, h);
      float rise = smoothstep(-0.02, 0.06, h) * (1.0 - smoothstep(0.12, 0.46, h));
      float fold = 0.55 + 0.45 * fbm(vec2(x * 1.6 + 3.0, h * 1.4 - uTime * 0.035 + fi));
      float rays = 0.42 + 0.58 * pow(0.5 + 0.5 * sin((p.x + n * 0.28) * (34.0 + fi * 8.0) + uTime * 0.28), 1.6);
      rays *= 0.7 + 0.3 * sin(p.x * 19.0 - h * 6.0 + fi + uTime * 0.16);
      float mask = 0.58 + 0.42 * smoothstep(0.02, 0.5, abs(p.x));
      float curtain = (arc * 0.95 + hang * 0.72 + rise * 0.55) * fold * mask;
      float k = clamp((h + 0.28) / 0.62, 0.0, 1.0);
      vec3 c = mix(low, mid, smoothstep(0.0, 0.45, k));
      c = mix(c, high, smoothstep(0.42, 1.0, k));
      float breath = 0.86 + 0.14 * sin(uTime * 0.31 + fi * 1.5);
      acc += c * curtain * rays * breath * (0.78 - fi * 0.14);
    }
    return acc;
  }
  void main() {
    vec2 uv = vUv;
    vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
    vec3 col = mix(vec3(0.003, 0.005, 0.016), vec3(0.012, 0.02, 0.055), uv.y);

    float stars = step(0.9972, hash(floor(gl_FragCoord.xy * 0.85)));
    stars += step(0.9945, hash(floor(gl_FragCoord.xy * 0.37 + 19.0))) * 0.55;
    stars += step(0.991, hash(floor(gl_FragCoord.xy * 0.16 + 7.0))) * 0.28;
    col += stars * vec3(0.82, 0.88, 1.0);

    col += auroraCurtains(p) * 0.42;
    float treeShade = exp(-p.x * p.x * 1.55) * smoothstep(-0.42, 0.18, p.y) * (1.0 - smoothstep(0.62, 0.95, p.y));
    col *= 1.0 - treeShade * 0.46;
    col *= 0.72;

    float mountain = 0.13 + 0.085 * noise(vec2(p.x * 1.8, 2.0)) + 0.04 * noise(vec2(p.x * 5.6, 4.0));
    float ground = 1.0 - smoothstep(mountain - 0.01, mountain + 0.01, p.y + 0.2);
    col = mix(col, vec3(0.002, 0.004, 0.01), ground);

    float water = 1.0 - smoothstep(-0.3, -0.02, p.y);
    vec3 refl = vec3(0.006, 0.008, 0.02) + col * 0.16 + uTint * uGlow * 0.28 * exp(-abs(p.x) * 0.95);
    float rip = 0.035 * sin(p.x * 42.0 + uTime * 1.6) * sin(p.y * 78.0 - uTime * 1.3);
    col = mix(col, refl + rip, water * 0.94);

    float core = exp(-dot(p, p) * 14.0) * uVortex;
    float flareH = exp(-abs(p.y) * 36.0) * exp(-abs(p.x) * 2.4) * uVortex;
    float flareV = exp(-abs(p.x) * 36.0) * exp(-abs(p.y) * 2.6) * uVortex;
    col += vec3(1.0, 0.97, 1.0) * (core * 0.38 + flareH * 0.2 + flareV * 0.16);

    float vign = 1.0 - smoothstep(0.25, 1.25, length(p * vec2(0.85, 1.0)));
    col *= vign;
    frag = vec4(col, 1.0);
  }
`;

export const PARTICLE_VS = `#version 300 es
  layout(location=0) in vec3 aHome;
  layout(location=1) in vec3 aFrom;
  layout(location=2) in vec3 aBurst;
  layout(location=3) in vec4 aMeta;
  layout(location=4) in vec4 aExtra;
  layout(location=5) in vec4 aShape;
  layout(location=6) in float aDepth;
  uniform mat4 uProj;
  uniform mat4 uView;
  uniform float uDpr;
  uniform float uViewH;
  uniform float uReflect;
  uniform float uTime;
  uniform float uSpin;
  uniform float uVortex;
  uniform float uCollapse;
  uniform float uBurst;
  uniform float uGather;
  uniform float uRibbon;
  uniform float uTop;
  uniform float uIcePhase;
  uniform float uBurstAge;
  uniform float uTheme;
  uniform float uFarCut;
  uniform float uRibbonEase;
  uniform float uPointScale;
  out vec3 vCol;
  out float vKind;
  out float vAlpha;

  float hash(float n) { return fract(sin(n) * 43758.5453); }
  vec3 wind(float t, float seed) {
    return vec3(
      sin(t * 0.35 + seed * 6.2) * 0.55 + sin(t * 0.9 + seed * 2.1) * 0.22,
      sin(t * 0.5 + seed * 4.0) * 0.12,
      cos(t * 0.28 + seed * 5.4) * 0.4
    );
  }
  vec3 chroma(float seed) {
    float k = floor(seed * 3.0);
    if (k < 0.5) return vec3(1.0, 0.86, 0.28);
    if (k < 1.5) return vec3(1.0, 0.45, 0.78);
    return vec3(0.35, 0.78, 1.0);
  }
  vec3 themeGlow() {
    if (uTheme < 0.5) return vec3(0.62, 0.86, 1.0);
    if (uTheme > 1.5) return vec3(0.95, 0.72, 0.55);
    return vec3(1.0, 0.52, 0.8);
  }
  vec3 themeA() {
    if (uIcePhase > 0.5 && uTheme < 1.5) return vec3(0.82, 0.94, 1.0);
    if (uTheme < 0.5) return vec3(0.82, 0.94, 1.0);
    if (uTheme > 1.5) return vec3(1.0, 0.45, 0.85);
    return vec3(1.0, 0.22, 0.58);
  }
  vec3 themeB() {
    if (uIcePhase > 0.5 && uTheme < 1.5) return vec3(0.48, 0.78, 1.0);
    if (uTheme < 0.5) return vec3(0.48, 0.78, 1.0);
    if (uTheme > 1.5) return vec3(0.35, 0.85, 1.0);
    return vec3(0.92, 0.06, 0.42);
  }
  vec3 themeC() {
    if (uIcePhase > 0.5 && uTheme < 1.5) return vec3(1.0, 0.96, 0.82);
    if (uTheme < 0.5) return vec3(1.0, 0.96, 0.82);
    if (uTheme > 1.5) return vec3(1.0, 0.9, 0.4);
    return vec3(1.0, 0.78, 0.4);
  }

  void main() {
    float size0 = aMeta.x;
    float seed = aMeta.y;
    float hue = aMeta.z;
    float kind = aMeta.w;
    float x, y, z, s = size0, a = 1.0;
    vec3 w = wind(uTime, seed);

    if (kind > 9.5 && kind < 10.5) {
      x = aHome.x + w.x * 1.35;
      y = mod(aHome.y - uTime * (0.25 + seed * 0.3) + w.y + 10.0, 10.0);
      z = aHome.z + w.z * 1.35;
      a = 0.42;
    } else if (kind > 2.5 && kind < 3.5) {
      float galaxyR = aExtra.x > 0.01 ? aExtra.x : (0.4 + seed * 7.6);
      float spin = aExtra.z > 0.01 ? aExtra.z : (0.28 + 0.9 / (0.45 + galaxyR));
      float swirl = uTime * spin + (aExtra.y != 0.0 ? aExtra.y : hue * 6.2831853);
      float r = galaxyR * (1.0 - uCollapse);
      float dx = cos(swirl) * r;
      float dz = sin(swirl) * r;
      float dy = (aExtra.w != 0.0 ? aExtra.w : sin(seed * 12.0) * 0.45) * (1.0 - uCollapse);
      float tilt = 0.2618;
      vec3 v = vec3(dx, 3.05 + dy * cos(tilt) - dz * sin(tilt), dy * sin(tilt) + dz * cos(tilt));
      float ball = 0.42 + seed * 0.55;
      float theta = seed * 6.2831853;
      float phi = acos(2.0 * hue - 1.0);
      vec3 b = vec3(sin(phi) * cos(theta) * ball, 3.05 + cos(phi) * ball, sin(phi) * sin(theta) * ball);
      v = mix(v, b, uCollapse);
      if (uCollapse > 0.0 && uBurst <= 0.02 && uGather <= 0.0) v += w * (1.0 - uCollapse);
      x = v.x; y = v.y; z = v.z;
      a = (uBurst > 0.02 || uGather > 0.0) ? 0.0 : (uIcePhase > 0.5 ? 0.82 : uVortex);
      s = size0 * (0.82 + 0.28 * sin(uTime * 3.0 + seed * 9.0)) * (1.0 - uCollapse * 0.35);
      if (uCollapse > 0.7 && uBurst <= 0.02) a *= 0.08 + (1.0 - uCollapse) * 0.2;
    } else if (kind > 10.5 && kind < 12.5) {
      if (kind < 11.5) {
        float ang = aExtra.y + uTime * (1.3 + hue);
        float radius = aExtra.x * (1.0 - uCollapse);
        x = cos(ang) * radius;
        z = sin(ang) * radius;
        y = 3.15 + sin(ang * 2.0 + aExtra.w) * 0.22 * (1.0 - uCollapse);
      } else {
        float ang = uTime * aExtra.z;
        float c = cos(ang), sn = sin(ang);
        x = aHome.x * c - aHome.z * sn;
        z = aHome.x * sn + aHome.z * c;
        y = aHome.y;
      }
      a = max(uVortex, uBurst * 0.35) * (1.0 - uGather);
      if (kind < 11.5 && uIcePhase > 0.5) a = 0.0;
      if (kind > 11.5 && uCollapse > 0.7 && uBurst <= 0.02) a *= 0.12;
    } else {
      float gather = uGather;
      if (kind > 1.5 && kind < 2.5 || kind > 3.5 && kind < 4.5) gather *= uRibbon;
      if (kind > 7.5 && kind < 9.5) gather *= max(uRibbon, uGather);
      if (kind > 1.5 && kind < 2.5 || kind > 3.5 && kind < 4.5) {
        float rise = uRibbonEase > 0.5 ? clamp(uRibbon, 0.0, 1.0) : 1.0 - pow(1.0 - clamp(uRibbon, 0.0, 1.0), 2.4);
        float climb = kind > 3.5 ? rise : mod(hue + uTime * 0.11, 1.0);
        float rr = (1.0 - climb) * 2.72 + (kind > 3.5 ? 0.05 : 0.12);
        float ang = climb * 6.2831853 * 5.8 + uTime * 0.9;
        vec3 tpos = vec3(cos(ang) * rr, 0.92 + climb * (6.55 - 0.92), sin(ang) * rr);
        vec3 p = uGather > 0.0 && kind < 3.5 ? mix(aBurst, tpos, gather) : tpos;
        if (kind > 3.5) p = tpos;
        x = p.x; y = p.y; z = p.z;
      } else if (uGather > 0.0) {
        vec3 p = mix(aBurst, aHome, gather);
        x = p.x; y = p.y; z = p.z;
      } else if (uBurst > 0.02) {
        vec3 p = mix(vec3(0.0, 3.1, 0.0), aBurst, uBurst);
        x = p.x; y = p.y; z = p.z;
      } else {
        x = aFrom.x; y = aFrom.y; z = aFrom.z;
      }
      if (kind > 6.5 && kind < 7.5) {
        float grow = max(0.0, uTop);
        bool heart = uTheme > 0.5 && uTheme < 1.5;
        float sx = heart ? aShape.z : aShape.x;
        float sy = heart ? aShape.w : aShape.y;
        float base = heart ? -0.926 : -0.74;
        x = sx * grow;
        y = 6.55 + 0.06 + (sy - base) * grow;
        z = 0.0;
      }
      if (kind < 1.5 || (kind > 5.5 && kind < 6.5) || kind > 12.5 || kind > 4.5 && kind < 5.5) {
        y += sin(uTime * 1.6 + seed * 12.0) * 0.012;
      }
      if (kind > 12.5) s = size0 * (0.9 + 0.16 * sin(uTime * 2.4 + seed * 8.0));
      if (kind > 3.5 && kind < 4.5) {
        float pulse = 0.55 + 0.45 * (0.5 + 0.5 * sin(uTime * 7.2 + hue * 8.0));
        float appear = smoothstep(0.0, 0.20, uRibbon);
        float disappear = 1.0 - smoothstep(0.97, 1.0, uRibbon);
        float headScale = appear * disappear;
        s = size0 * (0.86 + pulse * 0.28) * headScale;
        a = headScale > 0.01 ? min(1.0, 0.34 + pulse * 0.12) * headScale : 0.0;
      } else if (kind > 4.5 && kind < 5.5) {
        float breath = 0.5 + 0.5 * sin(uTime * 1.7 + hue * 8.4);
        s = 0.8 * (0.94 + breath * 0.12);
        a = uGather > 0.02 ? (0.42 + breath * 0.2) * uGather : 0.0;
      } else {
        a = kind > 1.5 && kind < 2.5 ? 0.0 : kind > 8.5 && kind < 9.5 ? 0.62 : kind < 1.5 ? 0.8 : kind > 7.5 && kind < 8.5 ? 0.3 : kind > 6.5 && kind < 7.5 ? 0.7 : kind > 12.5 ? 0.68 : 0.92;
        if (kind > 6.5 && kind < 7.5) a *= uTop;
        else if (kind > 1.5 && kind < 2.5) a = 0.0;
        else if (uGather > 0.0) a *= max(uGather, uBurst);
        else a *= uBurst;
      }
    }

    float ca = cos(uSpin), sa = sin(uSpin);
    vec3 p = vec3(x * ca - z * sa, y, x * sa + z * ca);
    if (uReflect > 0.5 && kind > 2.5 && kind < 4.5) {
      vCol = vec3(0.0); vKind = kind; vAlpha = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }
    if (uReflect > 0.5) p.y = -p.y * 0.96 - 0.01;
    vec4 mv = uView * vec4(p, 1.0);
    bool keepNear = kind < 1.5 || (kind > 3.5 && kind < 5.5) || (kind > 5.5 && kind < 8.5) || kind > 12.5;
    if ((!keepNear && -mv.z > uFarCut) || a < 0.01) {
      vCol = vec3(0.0); vKind = kind; vAlpha = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      return;
    }
    gl_Position = uProj * mv;

    vec3 col;
    if (kind > 9.5 && kind < 10.5) col = vec3(0.85, 0.92, 1.0);
    else if (kind > 5.5 && kind < 6.5) {
      if (uTheme < 0.5) col = vec3(0.62, 0.86, 1.0);
      else if (uTheme > 1.5) col = chroma(seed);
      else col = vec3(1.0, 0.8, 0.34);
    } else if (kind > 4.5 && kind < 5.5) {
      if (uTheme < 0.5) col = vec3(0.22, 0.52, 1.0);
      else if (uTheme > 1.5) col = vec3(1.0);
      else col = vec3(1.0, 0.86, 0.08);
    } else if (kind > 8.5 && kind < 9.5 || kind > 12.5) {
      col = uTheme > 1.5 ? chroma(kind > 12.5 ? hue : seed) : themeGlow();
    } else if (kind > 11.5 && kind < 12.5) col = vec3(1.0, 0.96, 1.0);
    else if (kind > 10.5 && kind < 11.5) {
      if (hue < 0.34) col = vec3(0.45, 0.88, 1.0);
      else if (hue < 0.67) col = vec3(1.0, 0.42, 0.82);
      else col = vec3(0.75, 0.7, 1.0);
    } else if (kind > 2.5 && kind < 3.5) {
      col = uIcePhase > 0.5 ? vec3(0.9 + hue * 0.1, 0.95, 1.0) : vec3(1.0, 0.5 + hue * 0.28, 0.84);
    } else if (uTheme > 1.5) col = chroma(seed);
    else if (kind > 1.5 && kind < 2.5 || kind > 3.5 && kind < 4.5) {
      if (uTheme < 0.5) col = vec3(0.86, 0.95, 1.0);
      else col = vec3(1.0, 0.78, 0.92);
    } else if (kind > 6.5 && kind < 7.5) {
      if (uTheme < 0.5) col = vec3(0.82, 0.94, 1.0);
      else col = vec3(1.0, 0.42, 0.78);
    } else if (kind > 7.5 && kind < 8.5) col = themeGlow();
    else {
      float shade = 0.68 + aDepth * 0.32;
      col = vec3(
        mix(themeA().r, themeC().r, seed * 0.34) * shade,
        mix(themeA().g, themeC().g, seed * 0.22) * shade,
        mix(themeA().b, themeB().b, seed * 0.12) * shade
      );
    }
    float twinkle = 0.78 + 0.32 * sin(uTime * 4.2 + seed * 20.0);
    float tip = kind < 1.5 ? max(0.46, 1.0 - aHome.y / 6.55 * 0.46) : 1.0;
    float boost = kind > 3.5 && kind < 4.5 ? 0.78 : kind > 4.5 && kind < 5.5 ? 1.02 : kind > 12.5 ? 1.02 : kind > 6.5 && kind < 7.5 ? 0.82 : kind > 11.5 && kind < 12.5 ? 1.18 : kind > 1.5 && kind < 2.5 ? 1.2 : kind > 5.5 && kind < 6.5 ? 1.22 : 1.0;
    float cap = kind > 3.5 && kind < 4.5 ? 0.92 : 1.06;
    vCol = min(vec3(cap), col * twinkle * boost * tip) * (uReflect > 0.5 ? 0.94 : 1.0) * 0.8;
    vKind = kind > 4.5 && kind < 5.5 ? 5.0 : kind > 3.5 && kind < 4.5 ? 4.0 : kind > 1.5 && kind < 2.5 ? 2.0 : 1.0;
    vAlpha = a * (uReflect > 0.5 ? 0.9 : 1.0);
    if (kind < 1.5) s = s * (0.7 + 0.3 * (1.0 - aHome.y / 6.55));
    if (kind > 4.5 && kind < 5.5) gl_PointSize = s * uProj[1][1] * uViewH * 0.5 / max(0.1, -mv.z);
    else gl_PointSize = s * uDpr * (68.0 / max(1.0, -mv.z));
    gl_PointSize *= uPointScale;
  }
`;

export const PARTICLE_FS = `#version 300 es
  precision highp float;
  in vec3 vCol;
  in float vKind;
  in float vAlpha;
  uniform sampler2D uStar;
  uniform float uOccludeOnly;
  out vec4 frag;
  void main() {
    if (vAlpha < 0.01) discard;
    if (uOccludeOnly > 0.5) {
      bool treeBody = vKind < 1.5 || (vKind > 4.5 && vKind < 6.5) || vKind > 12.5;
      if (!treeBody) discard;
    }
    vec2 uv = gl_PointCoord * 2.0 - 1.0;
    float alpha;
    if (vKind > 3.5) {
      vec4 tex = texture(uStar, gl_PointCoord);
      float star = tex.a;
      float core = tex.r;
      alpha = star * vAlpha;
      frag = vec4((vCol * (0.72 + core * 0.45) + vec3(1.0) * (core * 0.22 + star * 0.08)) * vAlpha, alpha);
    } else if (vKind > 2.5) {
      float shaft = 1.0 - smoothstep(0.03, 0.1, abs(uv.x));
      float vaneW = 0.42 * (1.0 - abs(uv.y) * 0.35);
      float vane = 1.0 - smoothstep(vaneW, vaneW + 0.12, abs(uv.x));
      float tip = 1.0 - smoothstep(0.82, 1.0, abs(uv.y));
      alpha = max(shaft, vane) * tip * vAlpha;
      frag = vec4(vCol * (0.82 + shaft * 0.28) * vAlpha, alpha);
    } else {
      float r = dot(uv, uv);
      if (r > 1.0) discard;
      float glow = exp(-r * 3.8);
      float core = exp(-r * 17.0);
      alpha = glow * vAlpha;
      frag = vec4((vCol * (0.74 + glow * 0.72) + vCol * core * 0.88) * vAlpha, alpha);
    }
    if (uOccludeOnly > 0.5 && alpha < 0.16) discard;
  }
`;

export const RIBBON_VS = `#version 300 es
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNrm;
  layout(location=2) in vec2 aUv;
  uniform mat4 uProj;
  uniform mat4 uView;
  uniform float uReflect;
  out vec3 vNrm;
  out vec2 vUv;
  out float vAlpha;
  void main() {
    vec3 world = aPos;
    vec3 nrm = aNrm;
    if (uReflect > 0.5) {
      world.y = -world.y * 0.96 - 0.01;
      nrm.y = -nrm.y;
    }
    gl_Position = uProj * uView * vec4(world, 1.0);
    vNrm = nrm;
    vUv = aUv;
    vAlpha = uReflect > 0.5 ? 0.42 : 1.0;
  }
`;

export const RIBBON_FS = `#version 300 es
  precision highp float;
  in vec3 vNrm;
  in vec2 vUv;
  in float vAlpha;
  uniform vec3 uCol;
  uniform float uGrow;
  uniform float uOccluded;
  out vec4 frag;
  void main() {
    if (vUv.x > uGrow + 0.002 || vAlpha < 0.02) discard;
    float edge = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
    float ground = 0.42 + 0.58 * smoothstep(0.92, 3.6, mix(0.92, 6.55, vUv.x));
    float silk = 0.55 + 0.45 * sin(vUv.y * 3.14159);
    vec3 n = normalize(vNrm);
    vec3 l = normalize(vec3(0.3, 0.85, 0.4));
    float ndotl = 0.42 + 0.58 * abs(dot(n, l));
    float glow = 0.55 + 0.45 * edge;
    vec3 col = uCol * ndotl * silk * glow * 1.02 + vec3(1.0) * edge * 0.12;
    float alpha = vAlpha * edge * ground * (0.63 + 0.48 * uGrow);
    if (uOccluded > 0.5) {
      col *= 0.38;
      alpha *= 0.28;
    }
    frag = vec4(col, alpha);
  }
`;

export const FEATHER_VS = `#version 300 es

  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNrm;
  layout(location=2) in vec3 iPos;
  layout(location=3) in vec3 iRot;
  layout(location=4) in float iScale;
  layout(location=5) in vec3 iCol;
  layout(location=6) in float iAlpha;
  uniform mat4 uProj;
  uniform mat4 uView;
  uniform float uReflect;
  out vec3 vNrm;
  out vec3 vCol;
  out float vAlpha;
  out vec3 vView;
  vec3 rotX(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
  }
  vec3 rotY(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
  }
  vec3 rotZ(vec3 p, float a) {
    float c = cos(a), s = sin(a);
    return vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z);
  }
  void main() {
    if (iAlpha < 0.02) {
      vAlpha = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    vec3 local = rotZ(rotY(rotX(aPos * iScale, iRot.x), iRot.y), iRot.z);
    vec3 nrm = rotZ(rotY(rotX(aNrm, iRot.x), iRot.y), iRot.z);
    vec3 world = local + iPos;
    if (uReflect > 0.5) {
      world.y = -world.y * 0.96 - 0.01;
      nrm.y = -nrm.y;
    }
    vec4 mv = uView * vec4(world, 1.0);
    gl_Position = uProj * mv;
    vNrm = nrm;
    vCol = iCol;
    vAlpha = iAlpha * (uReflect > 0.5 ? 0.45 : 1.0);
    vView = -mv.xyz;
  }
`;

export const FEATHER_FS = `#version 300 es
  precision highp float;
  in vec3 vNrm;
  in vec3 vCol;
  in float vAlpha;
  in vec3 vView;
  out vec4 frag;
  void main() {
    if (vAlpha < 0.02) discard;
    vec3 n = normalize(vNrm);
    vec3 v = normalize(vView);
    vec3 l = normalize(vec3(0.35, 0.85, 0.4));
    float ndotl = abs(dot(n, l));
    float fres = pow(1.0 - abs(dot(n, v)), 1.6);
    float spec = pow(max(dot(reflect(-l, n), v), 0.0), 18.0);
    vec3 col = vCol * (0.38 + ndotl * 0.62) + vec3(1.0) * (fres * 0.28 + spec * 0.22);
    frag = vec4(col, vAlpha * (0.7 + fres * 0.18));
  }
`;

export const QUAD_VS = `#version 300 es
  const vec2 verts[3] = vec2[3](vec2(-1,-1), vec2(3,-1), vec2(-1,3));
  out vec2 vUv;
  void main() {
    vec2 p = verts[gl_VertexID];
    vUv = p * 0.5 + 0.5;
    gl_Position = vec4(p, 0.0, 1.0);
  }
`;

export const QUAD_FS = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 frag;
  uniform sampler2D uTex;
  uniform sampler2D uBloom;
  uniform vec2 uDir;
  uniform float uPass;
  void main() {
    if (uPass < 0.5) {
      vec3 c = texture(uTex, vUv).rgb;
      float b = max(max(c.r, c.g), c.b);
      frag = vec4(c * smoothstep(0.42, 0.9, b), 1.0);
    } else if (uPass < 1.5) {
      vec3 c = texture(uTex, vUv).rgb * 0.28;
      c += texture(uTex, vUv + vec2(uDir.x, 0.0)).rgb * 0.12;
      c += texture(uTex, vUv - vec2(uDir.x, 0.0)).rgb * 0.12;
      c += texture(uTex, vUv + vec2(0.0, uDir.y)).rgb * 0.12;
      c += texture(uTex, vUv - vec2(0.0, uDir.y)).rgb * 0.12;
      c += texture(uTex, vUv + uDir).rgb * 0.06;
      c += texture(uTex, vUv - uDir).rgb * 0.06;
      c += texture(uTex, vUv + vec2(uDir.x, -uDir.y)).rgb * 0.06;
      c += texture(uTex, vUv + vec2(-uDir.x, uDir.y)).rgb * 0.06;
      frag = vec4(c, 1.0);
    } else if (uPass < 2.5) {
      vec3 base = texture(uTex, vUv).rgb;
      vec3 bloom = texture(uBloom, vUv).rgb;
      vec3 col = base + bloom * 0.5;
      col = col / (col + vec3(1.14));
      col = pow(col, vec3(0.92));
      frag = vec4(col, 1.0);
    } else if (uPass < 3.5) {
      vec4 refl = texture(uTex, vUv);
      float water = 1.0 - smoothstep(0.0, 0.28, vUv.y);
      frag = vec4(refl.rgb, refl.a * water);
    } else {
      frag = vec4(texture(uTex, vUv).rgb, 1.0);
    }
  }
`;
