/* ═══════════════════════════════════════════════════════════════
   REALIFY BASIC · MOTOR · VUELTA A 8 BITS (una sola vez)
   Final de la parte en coma flotante de la cadena (color → luces → contraste → viñeta): pasa la luz lineal a 8 bits UNA vez, con
   tramado, en vez de redondear tras cada ajuste (cada redondeo intermedio acumulaba error: bandas en cielos y sombras «sucias»).
   · Hombro suave: si algún ajuste dejó luces por encima del blanco (exposición alta sin recuperar), en vez de recortarlas de golpe
     se comprime el tramo alto (desde el 80 % de luminancia) con una curva suave que llega justo al blanco: se conserva la gradación
     del cielo y el sol no queda como una mancha plana. Si nada pasa del blanco, no se toca (la foto sale idéntica).
   · Gama: lo que aún no cabe se acerca al gris de su misma luminancia (no se recorta un canal, que cambiaría el tono).
   Entradas: a8bits(lin Float32Array RGBA lineal, w, h, { p3 }). Salidas: Uint8ClampedArray RGBA codificado (curva sRGB, que es
   también la de Display P3). Límites: sin DOM.
   ═══════════════════════════════════════════════════════════════ */
import { enc01 } from "../../../js/editor/adjust/premiumcolor.js";
import { LUMA_P3, LUMA_SRGB } from "./color.js";

const RODILLA = 0.8;
const tri = i => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return ((h & 255) + ((h >>> 8) & 255)) / 256 - 1; };

/** Luminancia máxima de la imagen (percentil 99,95 %, para que unos pocos píxeles sueltos no decidan la curva). */
function techo(lin, [wr, wg, wb]) {
  const hist = new Uint32Array(1025), n = lin.length / 4;
  let alguno = false;
  for (let i = 0; i < lin.length; i += 4) {
    const y = wr * lin[i] + wg * lin[i + 1] + wb * lin[i + 2];
    if (y > 1) alguno = true;
    hist[Math.min(1024, Math.max(0, Math.round(y * 128)))]++;       // 0..8 en pasos de 1/128
  }
  if (!alguno) return 1;
  let quedan = Math.ceil(n * 0.0005);
  for (let k = 1024; k > 0; k--) { quedan -= hist[k]; if (quedan <= 0) return Math.max(1, k / 128); }
  return 1;
}

export function a8bits(lin, w, h, { p3 = false } = {}) {
  const W = p3 ? LUMA_P3 : LUMA_SRGB, [wr, wg, wb] = W, out = new Uint8ClampedArray(lin.length);
  const top = techo(lin, W), comprime = top > 1.0001;
  /* Curva racional sobre el tramo alto: f(K) = K, pendiente 1 en K (sin escalón) y f(techo) = 1 justo. */
  const span = top - RODILLA, ka = 1 / (1 - RODILLA) - 1 / span;
  const hombro = y => (y <= RODILLA ? y : RODILLA + (y - RODILLA) / (1 + (y - RODILLA) * ka));
  const rgb = [0, 0, 0];
  for (let i = 0, px = 0; i < lin.length; i += 4, px++) {
    let r = lin[i], g = lin[i + 1], b = lin[i + 2];
    let Y = wr * r + wg * g + wb * b;
    if (comprime && Y > RODILLA) { const k = hombro(Y) / Y; r *= k; g *= k; b *= k; Y *= k; }
    rgb[0] = r; rgb[1] = g; rgb[2] = b;
    const gris = Y < 0 ? 0 : Y > 1 ? 1 : Y;
    let t = 1;
    for (let c = 0; c < 3; c++) {
      const v = rgb[c];
      if (v > 1) t = Math.min(t, (1 - gris) / (v - gris)); else if (v < 0) t = Math.min(t, gris / (gris - v));
    }
    if (t < 1) { t = Math.max(0, t); for (let c = 0; c < 3; c++) rgb[c] = gris + (rgb[c] - gris) * t; }
    const d = tri(px) * 0.5;
    out[i] = Math.round(enc01(rgb[0]) + d); out[i + 1] = Math.round(enc01(rgb[1]) + d); out[i + 2] = Math.round(enc01(rgb[2]) + d);
    out[i + 3] = Math.round(lin[i + 3] * 255);
  }
  return out;
}
