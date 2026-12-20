/* ═══════════════════════════════════════════════════════════════
   MOTOR DE REDUCCIÓN DE RUIDO (luminancia y color por separado · sin DOM)
   El ruido de una foto tiene dos partes que se tratan distinto:
     · COLOR (motas de colores, sobre todo en sombras): vive en frecuencias bajas y el ojo apenas ve detalle de color, así que se
       puede quitar mucho. Filtro guiado CONJUNTO: los canales de color (Cb, Cr) se suavizan en un radio amplio usando la
       luminancia como guía, de modo que el color no se sale de los bordes (sin halos de color).
     · LUMINANCIA (grano): es donde está el detalle, así que se quita poco y con cuidado. Filtro guiado sobre la propia
       luminancia con un umbral que sale del RUIDO MEDIDO en la foto (método de Immerkær): los bordes y texturas más fuertes que
       el ruido se conservan; lo que está a la altura del ruido, se alisa. Se devuelve un 15 % del grano para no dejar «plástico».
   Entradas: reduceRuido(data RGBA 8 bits, w, h, { luma 0–100, color 0–100 }) · midoRuido(Y, w, h).
   Salidas: reduceRuido modifica data en su sitio (un solo redondeo); midoRuido → desviación típica del ruido (0..1).
   Límites: radios relativos al lado corto (la vista previa reducida y el resultado final se parecen); sin IA (para eso, SCUNet).
   ═══════════════════════════════════════════════════════════════ */
import { boxBlurFloat } from "../../editor/selection/refineedge-math.js";
import { guidedBase } from "./basic/local-contrast-engine.js";

/** Desviación típica del ruido de una luminancia 0..1 (Immerkær, 1996: un filtro que anula bordes y rampas y deja el ruido). */
export function midoRuido(Y, w, h){
  if(w < 3 || h < 3) return 0;
  let s = 0, n = 0;
  const paso = Math.max(1, Math.round(Math.sqrt(w * h / 250000)));       // con una muestra basta, y en fotos grandes ahorra tiempo
  for(let y = 1; y < h - 1; y += paso) for(let x = 1; x < w - 1; x += paso){
    const i = y * w + x;
    const v = Y[i - w - 1] - 2 * Y[i - w] + Y[i - w + 1] - 2 * Y[i - 1] + 4 * Y[i] - 2 * Y[i + 1] + Y[i + w - 1] - 2 * Y[i + w] + Y[i + w + 1];
    s += Math.abs(v); n++;
  }
  return n ? Math.sqrt(Math.PI / 2) * s / (6 * n) : 0;
}

/* Filtro guiado conjunto: suaviza p con la guía I (He et al.). */
function guiado(I, p, w, h, r, eps){
  const n = w * h, Ip = new Float32Array(n), II = new Float32Array(n);
  for(let i = 0; i < n; i++){ Ip[i] = I[i] * p[i]; II[i] = I[i] * I[i]; }
  const mI = boxBlurFloat(I, w, h, r), mp = boxBlurFloat(p, w, h, r), mIp = boxBlurFloat(Ip, w, h, r), mII = boxBlurFloat(II, w, h, r);
  const a = new Float32Array(n), b = new Float32Array(n);
  for(let i = 0; i < n; i++){
    const cov = mIp[i] - mI[i] * mp[i], v = mII[i] - mI[i] * mI[i];
    a[i] = cov / (v + eps); b[i] = mp[i] - a[i] * mI[i];
  }
  const ma = boxBlurFloat(a, w, h, r), mb = boxBlurFloat(b, w, h, r), out = new Float32Array(n);
  for(let i = 0; i < n; i++) out[i] = ma[i] * I[i] + mb[i];
  return out;
}

export function reduceRuido(d, w, h, { luma = 0, color = 0 } = {}){
  const kl = Math.max(0, Math.min(1, luma / 100)), kc = Math.max(0, Math.min(1, color / 100));
  if(!kl && !kc) return;
  const n = w * h, Y = new Float32Array(n), Cb = new Float32Array(n), Cr = new Float32Array(n);
  for(let i = 0, j = 0; j < n; i += 4, j++){
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, y = 0.299 * r + 0.587 * g + 0.114 * b;
    Y[j] = y; Cb[j] = b - y; Cr[j] = r - y;
  }
  const lado = Math.min(w, h), sigma = Math.max(0.002, midoRuido(Y, w, h));
  let Y2 = Y, Cb2 = Cb, Cr2 = Cr;
  if(kc){
    const r = Math.max(2, Math.round(lado * (0.004 + 0.008 * kc)));
    const eps = (0.015 + 0.06 * kc) ** 2;
    const fb = guiado(Y, Cb, w, h, r, eps), fr = guiado(Y, Cr, w, h, r, eps);
    Cb2 = new Float32Array(n); Cr2 = new Float32Array(n);
    for(let j = 0; j < n; j++){ Cb2[j] = Cb[j] + (fb[j] - Cb[j]) * kc; Cr2[j] = Cr[j] + (fr[j] - Cr[j]) * kc; }
  }
  if(kl){
    const r = Math.max(1, Math.round(lado / 900));
    const eps = (sigma * (0.8 + 2.4 * kl)) ** 2;                 // a la altura del ruido medido: lo más fuerte (bordes, textura) se queda
    const f = guidedBase(Y, w, h, r, eps), mezcla = kl * 0.85;    // un 15 % del grano vuelve: sin aspecto de plástico
    Y2 = new Float32Array(n);
    for(let j = 0; j < n; j++) Y2[j] = Y[j] + (f[j] - Y[j]) * mezcla;
  }
  for(let i = 0, j = 0; j < n; i += 4, j++){
    const y = Y2[j], r = y + Cr2[j], b = y + Cb2[j], g = (y - 0.299 * r - 0.114 * b) / 0.587;
    d[i] = r * 255; d[i + 1] = g * 255; d[i + 2] = b * 255;          // Uint8ClampedArray: recorta y redondea al más cercano
  }
}
