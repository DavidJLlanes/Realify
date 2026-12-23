/* ═══════════════════════════════════════════════════════════════
   REVELADOR RAW · PERFIL DE TONO DE PARTIDA
   Un RAW lineal sale plano. El perfil es la curva con la que se empieza a revelar:
     · «Como la cámara»: se deduce del JPEG que la cámara guarda dentro del RAW, igualando los histogramas de luminosidad (qué luz de
       la escena acabó en qué tono) y la intensidad media del color. Método general de igualación de histogramas, código propio.
     · «Estándar»: curva fotográfica genérica; también se usa si el RAW no trae JPEG o no es fiable.
     · «Neutro»: sin curva.
   Representación: NODES valores de log2(luz de salida) para log2(luz de escena) entre LO y HI.
   Entradas: fuente lineal reducida (Rec.2020) y píxeles RGBA del JPEG. Salidas: { curve, sat }. Sin DOM.
   ═══════════════════════════════════════════════════════════════ */
import { MID, SHOULDER, Y2020, SRGB_TO_2020, OK_M1_2020, OK_M2, srgbDecode } from "./premium/core.js";

export const LO = -14, HI = 6, NODES = 161;
const STEP = (HI - LO) / (NODES - 1), TOP = -0.0007;
const soft = z => z > 30 ? z : Math.log1p(Math.exp(z));

/** Curva fílmica de siempre del modo Premium (contraste c, desplazamiento en EV), en log2 → log2. */
const filmic = (L, c, ev = 0) => { const lin = MID + c * (L + ev - MID); return Math.min(TOP, -soft(-SHOULDER * lin) / SHOULDER); };
const GENERIC = Float32Array.from({ length: NODES }, (_, i) => filmic(LO + i * STEP, 1.3, 0.45));

const at = (curve, L) => { const f = Math.max(0, Math.min(NODES - 1, (L - LO) / STEP)), k = Math.min(NODES - 2, Math.floor(f)); return curve[k] + (curve[k + 1] - curve[k]) * (f - k); };
export const curveAt = at;

const percentiles = (values, qs) => { const v = Float32Array.from(values).sort(); return qs.map(q => v[Math.min(v.length - 1, Math.floor(q * (v.length - 1)))]); };
const chroma = (r, g, b) => {                                 // croma OKLab de un color lineal Rec.2020
  const M = OK_M1_2020, l = Math.cbrt(M[0][0] * r + M[0][1] * g + M[0][2] * b), m = Math.cbrt(M[1][0] * r + M[1][1] * g + M[1][2] * b), s = Math.cbrt(M[2][0] * r + M[2][1] * g + M[2][2] * b);
  return Math.hypot(OK_M2[1][0] * l + OK_M2[1][1] * m + OK_M2[1][2] * s, OK_M2[2][0] * l + OK_M2[2][1] * m + OK_M2[2][2] * s);
};

/** `raw`: Float32 RGBA lineal Rec.2020 (resizeLinear «premium»); `jpg`: RGBA de 8 bits en sRGB. Devuelve { curve, sat } o null si no es fiable. */
export function matchCamera(raw, jpg) {
  const ry = [], jy = [];
  for (let i = 0; i < raw.length; i += 4) ry.push(Math.log2(Math.max(1e-6, Y2020[0] * raw[i] + Y2020[1] * raw[i + 1] + Y2020[2] * raw[i + 2])));
  for (let i = 0; i < jpg.length; i += 4) jy.push(Math.log2(Math.max(1e-6, 0.2126 * srgbDecode(jpg[i] / 255) + 0.7152 * srgbDecode(jpg[i + 1] / 255) + 0.0722 * srgbDecode(jpg[i + 2] / 255))));
  if (ry.length < 1000 || jy.length < 1000) return null;
  const qs = Array.from({ length: 199 }, (_, i) => (i + 1) / 200).concat([0.997, 0.999]), rq = percentiles(ry, qs), jq = percentiles(jy, qs);
  // Diferencia con la curva genérica en los tramos con información (ni negro cerrado ni blanco quemado)
  const pts = [];
  for (let i = 0; i < qs.length; i++) if (jq[i] > -9 && jq[i] < -0.05 && rq[i] > LO + 1 && (!pts.length || rq[i] > pts.at(-1)[0] + 0.02)) pts.push([rq[i], jq[i]]);
  if (pts.length < 8 || pts.at(-1)[0] - pts[0][0] < 1) return null;
  const mid = pts.map(p => p[1] - at(GENERIC, p[0])).sort((a, b) => a - b)[pts.length >> 1];
  if (Math.abs(mid) > 3) return null;                          // el JPEG no corresponde a esta toma
  const diff = new Float32Array(NODES), x0 = pts[0], x1 = pts.at(-1);
  for (let k = 0, j = 0; k < NODES; k++) {
    const L = LO + k * STEP;
    if (L <= x0[0]) diff[k] = x0[1] - at(GENERIC, x0[0]);
    else if (L >= x1[0]) diff[k] = (x1[1] - at(GENERIC, x1[0])) * GENERIC[k] / at(GENERIC, x1[0]);   // se funde con el blanco
    else { while (pts[j + 1][0] < L) j++; const a = pts[j], b = pts[j + 1], t = (L - a[0]) / (b[0] - a[0]); diff[k] = a[1] + (b[1] - a[1]) * t - GENERIC[k]; }
  }
  const curve = new Float32Array(NODES), R = 5;
  for (let k = 0; k < NODES; k++) { let s = 0, n = 0; for (let d = -R; d <= R; d++) { const q = k + d; if (q < 0 || q >= NODES) continue; const w = R + 1 - Math.abs(d); s += diff[q] * w; n += w; } curve[k] = GENERIC[k] + s / n; }
  // Pendiente dentro de lo razonable y sin pasar del blanco
  for (let k = 1; k < NODES; k++) curve[k] = Math.min(TOP, Math.max(curve[k - 1], Math.min(curve[k - 1] + 3 * STEP, curve[k])));
  // Intensidad media del color: la del JPEG frente a la del RAW con esta curva
  let cr = 0, cj = 0, nr = 0, nj = 0;
  for (let i = 0; i < raw.length; i += 4) {
    const y = Y2020[0] * raw[i] + Y2020[1] * raw[i + 1] + Y2020[2] * raw[i + 2]; if (y < 1e-5) continue;
    const o = 2 ** at(curve, Math.log2(y)); if (o < 0.01 || o > 0.85) continue;
    cr += chroma(raw[i] * o / y, raw[i + 1] * o / y, raw[i + 2] * o / y); nr++;
  }
  const W = SRGB_TO_2020;
  for (let i = 0; i < jpg.length; i += 4) {
    const r = srgbDecode(jpg[i] / 255), g = srgbDecode(jpg[i + 1] / 255), b = srgbDecode(jpg[i + 2] / 255), y = 0.2126 * r + 0.7152 * g + 0.0722 * b; if (y < 0.01 || y > 0.85) continue;
    cj += chroma(W[0][0] * r + W[0][1] * g + W[0][2] * b, W[1][0] * r + W[1][1] * g + W[1][2] * b, W[2][0] * r + W[2][1] * g + W[2][2] * b); nj++;
  }
  const sat = nr > 200 && nj > 200 && cr / nr > 0.008 ? Math.max(0.85, Math.min(1.4, (cj / nj) / (cr / nr))) : 1;
  return { curve: Array.from(curve, v => +v.toFixed(4)), sat: +sat.toFixed(3) };
}

/** Perfil vigente para unos ajustes y una fuente: { key, curve, sat } o null (neutro, o foto que no es RAW). */
export function profileOf(s, source) {
  if (!source?.camera || !s?.profile || s.profile === "linear") return null;
  const own = s.profile === "camera" ? source.camera.look : null;
  return own ? { key: "camera", curve: own.curve, sat: own.sat } : { key: "standard", curve: GENERIC, sat: 1.12 };
}
/** Luz de escena → luz de pantalla (0..1) con el perfil; sin él, recta con un hombro suave por encima de 0,6 para no recortar el margen. */
export const displayLight = (v, profile) => v <= 0 ? 0 : profile ? 2 ** at(profile.curve, Math.log2(v)) : v < 0.6 ? v : 0.6 + 0.4 * (1 - Math.exp(-(v - 0.6) / 0.4));

/* Premium: en vez de sustituir la curva fílmica se desplaza la luz de entrada para que, con los mandos a cero, el resultado sea el del
   perfil; así Contraste, Blancos y Negros siguen actuando igual. Tabla de CURVE_N valores de log2 para log2 entre LO y HI. */
export const CURVE_N = 256;
export function sceneCurve(profile) {
  if (!profile) return null;
  return Float32Array.from({ length: CURVE_N }, (_, i) => {
    const lo = Math.min(-0.0015, at(profile.curve, LO + (HI - LO) * i / (CURVE_N - 1)));
    return MID + (-Math.log(Math.expm1(-SHOULDER * lo)) / SHOULDER - MID) / 1.1;
  });
}
export const sceneCurveAt = (t, L) => { const f = Math.max(0, Math.min(CURVE_N - 1, (L - LO) / (HI - LO) * (CURVE_N - 1))), k = Math.min(CURVE_N - 2, f | 0); return t[k] + (t[k + 1] - t[k]) * (f - k); };

/** Ruido, ruido de color y enfoque de partida según el ISO. */
export function detailForIso(iso) {
  const ev = Math.max(0, Math.log2(Math.max(50, iso || 100) / 100));
  return { noise: Math.round(Math.min(50, Math.max(0, ev - 2) * 8)), colorNoise: Math.round(Math.min(75, 20 + ev * 7)), sharpen: Math.round(Math.max(12, 32 - ev * 2.5)) };
}
