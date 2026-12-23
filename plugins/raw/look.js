/* ═══════════════════════════════════════════════════════════════
   REVELADOR RAW · ASPECTO IMPORTADO (curvas, mezclador, blanco y negro y gradación)
   Los ajustes de Lightroom que Realify no tiene como deslizador se reúnen en una sola tabla de color 3D de 33³ que se aplica al final del
   revelado (antes de viñeta y grano), igual en la CPU y en la GPU. Todos son funciones del color de un píxel, así que caben enteros.
   Entradas: look = { curve, curveR, curveG, curveB: [[x, y]…] 0–255, param: { shadows, darks, lights, highlights, splits },
             hsl: { h, s, l: 8 valores −100…100 }, gray: 8 valores | null, grade: { shadow, mid, high, global: { hue, sat, lum }, blend, balance } }
             (todo opcional). Orden de los ocho colores: rojo, naranja, amarillo, verde, aguamarina, azul, púrpura, magenta.
   Salidas:  lookTable(look) → Float32Array RGBA (33³), en caché; applyLook para la CPU.
   Límites:  aproximación propia; no es el motor de Adobe. Sin DOM.
   ═══════════════════════════════════════════════════════════════ */
import { curveFunction } from "../../js/editor/adjust/curves.js";
import { rgbToHsl, hslToRgb } from "../../js/core/util/color.js";
import { clamp01 } from "../../js/core/util/math.js";
import { mul3, OK_M1_2020, SRGB_TO_2020, OK_M2, OK_M2_INV, OK_M1_INV_SRGB, srgbDecode, srgbEncode } from "./premium/core.js";

export const LOOK_N = 33;
const HUES = [0, 30, 60, 120, 180, 240, 280, 320];
const M1 = mul3(OK_M1_2020, SRGB_TO_2020), mv = (m, v) => m.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const toLab = rgb => mv(OK_M2, mv(M1, rgb.map(srgbDecode)).map(Math.cbrt));
const fromLab = lab => mv(OK_M1_INV_SRGB, mv(OK_M2_INV, lab).map(v => v * v * v));
/* Reparto de un tono entre los dos colores vecinos: Σ valores × peso */
const mix = (vals, h) => { for (let i = 0; i < 8; i++) { const a = HUES[i], b = i < 7 ? HUES[i + 1] : 360; if (h >= a && h <= b) { let t = (h - a) / (b - a); t = t * t * (3 - 2 * t); return vals[i] * (1 - t) + vals[(i + 1) % 8] * t; } } return vals[0]; };
const any = v => Array.isArray(v) && v.some(Boolean);
const isCurve = c => Array.isArray(c) && c.length > 1 && c.some(p => Math.abs(p[0] - p[1]) > 0.5);

/** ¿Hay algo que aplicar? */
export function lookActive(l) {
  if (!l || typeof l !== "object") return false;
  const g = l.grade;
  return [l.curve, l.curveR, l.curveG, l.curveB].some(isCurve) || !!(l.param && (l.param.shadows || l.param.darks || l.param.lights || l.param.highlights)) ||
    !!(l.hsl && (any(l.hsl.h) || any(l.hsl.s) || any(l.hsl.l))) || !!l.gray || !!(g && ["shadow", "mid", "high", "global"].some(k => g[k]?.sat || g[k]?.lum));
}

/* Curva paramétrica: cuatro zonas con cruces suaves; extremos fijos y sin inversiones */
function parametric(p) {
  if (!p) return x => x;
  const [a, b, c] = (p.splits || [25, 50, 75]).map(v => v / 100), centers = [a / 2, (a + b) / 2, (b + c) / 2, (1 + c) / 2], widths = [a, b, c - a / 2, 1 - b].map(v => Math.max(0.12, v));
  const vals = [p.shadows, p.darks, p.lights, p.highlights].map(v => (v || 0) / 100 * 0.13), T = new Float32Array(257);
  for (let i = 0; i <= 256; i++) { const x = i / 256; let y = x; for (let k = 0; k < 4; k++) { const d = Math.min(1, Math.abs(x - centers[k]) / widths[k]); y += vals[k] * (1 - d * d) ** 2 * Math.min(1, 8 * x * (1 - x)); } T[i] = Math.max(i ? T[i - 1] : 0, clamp01(y)); }
  return x => { const f = clamp01(x) * 256, k = Math.min(255, f | 0); return T[k] + (T[k + 1] - T[k]) * (f - k); };
}
/* Dirección (a, b) de OKLab de un tono HSL */
const direction = hue => { const lab = toLab(hslToRgb((((hue || 0) % 360) + 360) % 360 / 360, 1, 0.5).map(v => v / 255)), n = Math.hypot(lab[1], lab[2]) || 1; return [lab[1] / n, lab[2] / n]; };

function build(look) {
  const N = LOOK_N, out = new Float32Array(N * N * N * 4), par = parametric(look.param), id = x => x;
  const curveOf = c => { if (!isCurve(c)) return id; const f = curveFunction(c), lo = c.reduce((a, p) => p[0] < a[0] ? p : a), hi = c.reduce((a, p) => p[0] > a[0] ? p : a); return x => { x *= 255; return clamp01((x <= lo[0] ? lo[1] : x >= hi[0] ? hi[1] : f(x)) / 255); }; };
  const master = curveOf(look.curve), ch = [look.curveR, look.curveG, look.curveB].map(curveOf), hsl = look.hsl, gray = look.gray, g = look.grade;
  const zones = g ? ["shadow", "mid", "high", "global"].map(k => { const z = g[k] || {}, d = direction(z.hue); return { a: d[0] * (z.sat || 0) / 100 * 0.13, b: d[1] * (z.sat || 0) / 100 * 0.13, l: (z.lum || 0) / 100 * 0.12 }; }) : null;
  const pivot = g ? 0.5 - (g.balance || 0) / 100 * 0.3 : 0.5, over = g ? 0.15 + (g.blend ?? 50) / 100 * 0.35 : 0;
  const ramp = (x, a, b) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  for (let bi = 0, o = 0; bi < N; bi++) for (let gi = 0; gi < N; gi++) for (let ri = 0; ri < N; ri++, o += 4) {
    let c = [ri / (N - 1), gi / (N - 1), bi / (N - 1)];
    const max = Math.max(...c), chr = max - Math.min(...c), w = Math.min(1, chr / 0.25);           // los casi grises no cambian
    if ((hsl || gray) && chr > 1e-4) {
      const h = hueOf(c);
      if (gray) { const y = srgbEncode(0.2126 * srgbDecode(c[0]) + 0.7152 * srgbDecode(c[1]) + 0.0722 * srgbDecode(c[2])), v = clamp01(y * 2 ** (mix(gray, h) / 100 * 0.9 * chr / Math.max(max, 1e-3))); c = [v, v, v]; }
      else {
        const lab = toLab(c), dh = mix(hsl.h || Z, h) / 100 * 30 * Math.PI / 180, sc = Math.max(0, 1 + mix(hsl.s || Z, h) / 100), q = lab[0] * 2 ** (mix(hsl.l || Z, h) / 100 * 0.35 * w);
        const a = lab[1] * Math.cos(dh) - lab[2] * Math.sin(dh), b = lab[1] * Math.sin(dh) + lab[2] * Math.cos(dh);
        c = fit([q, a * sc, b * sc]);
      }
    }
    c = c.map((v, k) => ch[k](master(par(v))));
    if (zones) {
      const lab = toLab(c), x = lab[0], sh = 1 - ramp(x, pivot - over, pivot + over), hi = 1 - sh, md = 4 * sh * hi, k = Math.min(1, 6 * x * (1.02 - x) + 0.15), z = [sh, md, hi, 1];
      for (let i = 0; i < 4; i++) { lab[0] += zones[i].l * z[i]; lab[1] += zones[i].a * z[i] * k; lab[2] += zones[i].b * z[i] * k; }
      c = fit(lab);
    }
    out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 1;
  }
  return out;
}
const Z = [0, 0, 0, 0, 0, 0, 0, 0];
const hueOf = c => rgbToHsl(c[0] * 255, c[1] * 255, c[2] * 255)[0] * 360;
/* OKLab → sRGB codificado dentro de gama, bajando sólo el croma */
function fit(lab) {
  const L = Math.max(0, Math.min(1, lab[0])); let lo = 0, hi = 1, c = fromLab([L, lab[1], lab[2]]);
  const ok = v => v.every(x => x >= -1e-4 && x <= 1.0001);
  if (!ok(c)) { for (let i = 0; i < 10; i++) { const t = (lo + hi) / 2; if (ok(fromLab([L, lab[1] * t, lab[2] * t]))) lo = t; else hi = t; } c = fromLab([L, lab[1] * lo, lab[2] * lo]); }
  return c.map(v => srgbEncode(clamp01(v)));
}

let last = { key: "", table: null };
export const lookKey = s => s?.look && s.lookOn !== false && lookActive(s.look) ? JSON.stringify(s.look) : "";
/** Tabla 3D de los ajustes (o null). */
export function lookTable(s) {
  const key = lookKey(s); if (!key) return null;
  if (last.key !== key) last = { key, table: build(s.look) };
  return last.table;
}
/** Aplica la tabla (trilineal) a un color sRGB codificado 0..1; escribe en `o`. */
export function applyLook(T, r, g, b, o) {
  const N = LOOK_N, m = N - 1;
  r = clamp01(r) * m; g = clamp01(g) * m; b = clamp01(b) * m;
  const r0 = Math.min(m - 1, r | 0), g0 = Math.min(m - 1, g | 0), b0 = Math.min(m - 1, b | 0), fr = r - r0, fg = g - g0, fb = b - b0, i = ((b0 * N + g0) * N + r0) * 4, X = 4, Y = N * 4, Zz = N * N * 4;
  for (let c = 0; c < 3; c++) {
    const k = i + c, a = T[k] + (T[k + X] - T[k]) * fr, d = T[k + Y] + (T[k + Y + X] - T[k + Y]) * fr, e = T[k + Zz] + (T[k + Zz + X] - T[k + Zz]) * fr, f = T[k + Zz + Y] + (T[k + Zz + Y + X] - T[k + Zz + Y]) * fr;
    const p = a + (d - a) * fg; o[c] = p + (e + (f - e) * fg - p) * fb;
  }
}
