/* ═══════════════════════════════════════════════════════════════
   REVELADOR RAW · COLOR DE LA CÁMARA Y BALANCE EN KELVIN
   Con la matriz de color y los multiplicadores que LibRaw lee del archivo se traduce una temperatura (K) y un matiz a lo que el
   sensor habría registrado con esa luz. Cambiar el balance equivale a rehacer los multiplicadores de la cámara:
       salida' = C · diag(nuevos / originales) · C⁻¹ · salida        (C = cámara → espacio lineal de trabajo)
   así que no hace falta volver a decodificar el RAW, y «Como se tomó» es exactamente la identidad.
   Entradas: metadatos de LibRaw (cameraOf) y ajustes { wbRaw, kelvin, kelvinTint }.
   Salidas:  matrices 3×3 (wbMatrix), kelvin y matiz (asShot, neutralToKelvin).
   Límites:  una sola matriz por cámara (la de luz día de LibRaw): con luz muy cálida los kelvin pueden diferir algo de los de
   Lightroom, que mezcla dos. Sin DOM: lo usan también los workers.
   ═══════════════════════════════════════════════════════════════ */
import { invert3, mul3, SRGB_TO_2020, Y2020 } from "./premium/core.js";

/** Preajustes de luz (kelvin, matiz), los habituales de los reveladores. */
export const LIGHTS = { daylight: [5500, 10], cloudy: [6500, 10], shade: [7500, 10], tungsten: [2850, 0], fluorescent: [3800, 21], flash: [5500, 0] };
export const KELVIN_MIN = 2000, KELVIN_MAX = 12000, TINT_MAX = 150;
const TINT_SCALE = 3000;                                     // matiz por unidad de distancia (uv de 1960) al cuerpo negro

const XYZ_TO_SRGB = [[3.2404542, -1.5371385, -0.4985314], [-0.969266, 1.8760108, 0.041556], [0.0556434, -0.2040259, 1.0572252]];
const apply = (m, v) => m.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Datos de color de la cámara: { mul, toRgb (cámara equilibrada → sRGB lineal), fromXyz (XYZ → cámara) } o null si el archivo no los trae. */
export function cameraOf(metadata) {
  const c = metadata?.color_data;
  if (!c || (metadata.colors && metadata.colors !== 3)) return null;
  const toRgb = c.rgb_cam?.slice(0, 3).map(r => r.slice(0, 3).map(Number));
  let fromXyz = c.cam_xyz?.slice(0, 3).map(r => r.slice(0, 3).map(Number));
  let mul = c.cam_mul?.slice(0, 3).map(Number);
  if (!mul?.every(v => v > 0)) mul = c.pre_mul?.slice(0, 3).map(Number);
  const det = m => m && m.length === 3 && m.flat().every(Number.isFinite) ? Math.abs(m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])) : 0;
  if (!mul?.every(v => v > 0) || det(toRgb) < 1e-4) return null;
  /* Los DNG no traen `cam_xyz`: se deduce de la matriz que LibRaw ya ha normalizado (filas que suman 1) y de sus multiplicadores de luz día */
  if (det(fromXyz) < 1e-4) {
    const pre = c.pre_mul?.slice(0, 3).map(Number); if (!pre?.every(v => v > 0)) return null;
    fromXyz = mul3(invert3(toRgb), XYZ_TO_SRGB).map((r, i) => r.map(v => v / pre[i]));
  }
  return { mul: mul.map(v => v / mul[1]), toRgb, fromXyz };
}

/* Cuerpo negro en uv (CIE 1960), aproximación racional de Krystek (1985), válida de 1000 a 15 000 K. */
const planck = T => [
  (0.860117757 + 1.54118254e-4 * T + 1.28641212e-7 * T * T) / (1 + 8.42420235e-4 * T + 7.08145163e-7 * T * T),
  (0.317398726 + 4.22806245e-5 * T + 4.20481691e-8 * T * T) / (1 - 2.89741816e-5 * T + 1.61456053e-7 * T * T)];
/* Normal unitaria a la curva, hacia el verde (v mayor). */
const normal = T => { const a = planck(T * 0.995), b = planck(T * 1.005), du = b[0] - a[0], dv = b[1] - a[1], n = Math.hypot(du, dv) * (du < 0 ? -1 : 1); return [-dv / n, du / n]; };

/** XYZ (Y = 1) de una luz de T kelvin con ese matiz. */
export function xyzOf(T, tint = 0) {
  const p = planck(T), n = normal(T), d = tint / TINT_SCALE, u = p[0] + n[0] * d, v = p[1] + n[1] * d;
  return [1.5 * u / v, 1, (2 - 0.5 * u - 5 * v) / v];
}
/** { kelvin, tint } de un blanco XYZ. */
export function kelvinOf([X, Y, Z]) {
  const s = X + 15 * Y + 3 * Z, u = 4 * X / s, v = 6 * Y / s, dist = m => { const p = planck(1e6 / m); return (p[0] - u) ** 2 + (p[1] - v) ** 2; };
  let best = 70, bd = Infinity;
  for (let m = 67; m <= 600; m += 3) { const d = dist(m); if (d < bd) { bd = d; best = m; } }
  let a = Math.max(66.7, best - 3), b = best + 3;
  for (let i = 0; i < 40; i++) { const c = a + (b - a) / 3, d = b - (b - a) / 3; if (dist(c) < dist(d)) b = d; else a = c; }
  const T = 2e6 / (a + b), p = planck(T), n = normal(T);
  return { kelvin: T, tint: ((u - p[0]) * n[0] + (v - p[1]) * n[1]) * TINT_SCALE };
}
const tidy = ({ kelvin, tint }) => ({ kelvin: clamp(Math.round(kelvin / 10) * 10, KELVIN_MIN, KELVIN_MAX), tint: clamp(Math.round(tint), -TINT_MAX, TINT_MAX) });

const multipliers = (cam, kelvin, tint) => apply(cam.fromXyz, xyzOf(kelvin, tint)).map(v => 1 / Math.max(v, 1e-4));
/** Temperatura y matiz con los que se tomó la foto. */
export const asShot = cam => tidy(kelvinOf(apply(invert3(cam.fromXyz), cam.mul.map(v => 1 / v))));

/* Cámara equilibrada → espacio lineal de trabajo */
const camTo = (cam, space) => space === "rec2020" ? mul3(SRGB_TO_2020, cam.toRgb) : cam.toRgb;

/** Matriz 3×3 del balance elegido en el espacio de trabajo ("srgb" | "rec2020"), o null si es «Como se tomó» o no hay datos de cámara.
    Conserva la luminosidad de los neutros. */
export function wbMatrix(s, cam, space = "srgb") {
  if (!cam || !s || (s.wbRaw || "camera") === "camera") return null;
  const m = multipliers(cam, s.kelvin, s.kelvinTint), d = m.map((v, i) => v / cam.mul[i]), C = camTo(cam, space), Ci = invert3(C);
  const M = mul3(C.map(r => r.map((v, j) => v * d[j])), Ci), Y = space === "rec2020" ? Y2020 : [0.2126, 0.7152, 0.0722];
  const y = M.reduce((a, r, i) => a + Y[i] * (r[0] + r[1] + r[2]), 0);
  return M.map(r => r.map(v => v / y));
}
/** Kelvin y matiz que dejan neutro un color `rgb` (lineal, ANTES de balance, en `space`). `limited`: se ha quedado en el tope. */
export function neutralToKelvin(rgb, cam, space = "srgb") {
  const c = apply(invert3(camTo(cam, space)), rgb).map((v, i) => Math.max(v, 1e-6) / cam.mul[i]);
  const r = kelvinOf(apply(invert3(cam.fromXyz), c)), t = tidy(r);
  return { ...t, limited: Math.abs(r.tint) > TINT_MAX || r.kelvin < KELVIN_MIN || r.kelvin > KELVIN_MAX };
}
/** Une las ganancias relativas de siempre con la matriz en kelvin: matriz final por filas. */
export const wbCombined = (gains, M) => M ? M.map((r, i) => r.map(v => v * gains[i])) : [[gains[0], 0, 0], [0, gains[1], 0], [0, 0, gains[2]]];
