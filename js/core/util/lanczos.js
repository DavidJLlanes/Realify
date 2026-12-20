/* ═══════════════════════════════════════════════════════════════
   UTILIDAD · REDUCCIÓN LANCZOS-3 EN LUZ LINEAL (sin DOM)
   Reduce una imagen RGBA de 8 bits con el filtro Lanczos de 3 lóbulos, el estándar de los editores para reducir: más nítido que el
   suavizado del navegador (bilineal) y sin los dientes de sierra del vecino más próximo. Se hace en LUZ LINEAL (la media de un
   blanco y un negro es un gris del 50 % de luz, no uno oscuro), así que las texturas finas no se oscurecen al reducir, y con el
   color premultiplicado por el alfa (sin halos en los bordes transparentes). Separable: primero en horizontal, luego en vertical.
   Entradas: lanczosReduce(src Uint8ClampedArray, sw, sh, dw, dh) · lanczosCabe(sw, sh, dw, dh, maxBytes).
   Salidas: Uint8ClampedArray RGBA de dw × dh · boolean (si la memoria intermedia cabe en el tope).
   Límites: pensado para reducir (para ampliar también funciona, como Lanczos normal). Memoria intermedia: dw · sh · 4 floats.
   ═══════════════════════════════════════════════════════════════ */
const DEC = new Float32Array(256);
for(let i = 0; i < 256; i++){ const v = i / 255; DEC[i] = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }
const ENC_N = 4096, ENC = new Float32Array(ENC_N + 2);
for(let i = 0; i <= ENC_N + 1; i++){ const v = Math.min(1, (i / ENC_N) ** 2); ENC[i] = (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255; }
const enc = v => { if(v <= 0) return 0; if(v >= 1) return 255; const t = Math.sqrt(v) * ENC_N, i = t | 0; return ENC[i] + (ENC[i + 1] - ENC[i]) * (t - i); };

const sinc = x => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));
const lanczos3 = x => (x <= -3 || x >= 3 ? 0 : sinc(x) * sinc(x / 3));

/** Pesos de cada salida: { ini, pesos } normalizados. Al reducir el núcleo se estira (escala) para que filtre lo que se pierde. */
function pesos(origen, destino){
  const escala = origen / destino, ancho = Math.max(1, escala), soporte = 3 * ancho, out = [];
  for(let o = 0; o < destino; o++){
    const centro = (o + 0.5) * escala - 0.5, ini = Math.max(0, Math.ceil(centro - soporte)), fin = Math.min(origen - 1, Math.floor(centro + soporte));
    const p = new Float32Array(fin - ini + 1); let s = 0;
    for(let k = ini; k <= fin; k++){ const v = lanczos3((k - centro) / ancho); p[k - ini] = v; s += v; }
    for(let k = 0; k < p.length; k++) p[k] /= s || 1;
    out.push({ ini, p });
  }
  return out;
}

/** ¿Cabe la memoria intermedia (dw · sh · 4 floats) en `maxBytes`? */
export const lanczosCabe = (sw, sh, dw, dh, maxBytes) => dw * sh * 16 + dw * dh * 4 <= maxBytes;

export function lanczosReduce(src, sw, sh, dw, dh){
  /* 1) Horizontal, fila a fila, a luz lineal premultiplicada (r·a, g·a, b·a, a). */
  const H = pesos(sw, dw), tmp = new Float32Array(dw * sh * 4), fila = new Float32Array(sw * 4);
  for(let y = 0; y < sh; y++){
    for(let x = 0, i = y * sw * 4; x < sw; x++, i += 4){
      const a = src[i + 3] / 255, j = x * 4;
      fila[j] = DEC[src[i]] * a; fila[j + 1] = DEC[src[i + 1]] * a; fila[j + 2] = DEC[src[i + 2]] * a; fila[j + 3] = a;
    }
    for(let x = 0, o = y * dw * 4; x < dw; x++, o += 4){
      const { ini, p } = H[x]; let r = 0, g = 0, b = 0, a = 0;
      for(let k = 0, j = ini * 4; k < p.length; k++, j += 4){ const q = p[k]; r += fila[j] * q; g += fila[j + 1] * q; b += fila[j + 2] * q; a += fila[j + 3] * q; }
      tmp[o] = r; tmp[o + 1] = g; tmp[o + 2] = b; tmp[o + 3] = a;
    }
  }
  /* 2) Vertical, y vuelta a 8 bits (despremultiplicando). */
  const V = pesos(sh, dh), out = new Uint8ClampedArray(dw * dh * 4);
  for(let y = 0; y < dh; y++){
    const { ini, p } = V[y];
    for(let x = 0; x < dw; x++){
      let r = 0, g = 0, b = 0, a = 0;
      for(let k = 0, j = (ini * dw + x) * 4; k < p.length; k++, j += dw * 4){ const q = p[k]; r += tmp[j] * q; g += tmp[j + 1] * q; b += tmp[j + 2] * q; a += tmp[j + 3] * q; }
      const o = (y * dw + x) * 4;
      if(a <= 1e-6){ out[o] = out[o + 1] = out[o + 2] = out[o + 3] = 0; continue; }
      const ia = 1 / Math.min(1, a);
      out[o] = enc(r * ia); out[o + 1] = enc(g * ia); out[o + 2] = enc(b * ia); out[o + 3] = Math.min(1, a) * 255;
    }
  }
  return out;
}
