/* ═══════════════════════════════════════════════════════════════
   IA · AUTO CON LUT 3D ADAPTATIVA (sin DOM)
   «Learning Image-adaptive 3D Lookup Tables for High Performance Photo Enhancement in Real-time» (Zeng et al., IEEE TPAMI 2020;
   código Apache-2.0, pesos entrenados con MIT-Adobe FiveK, licencia de investigación NO comercial: ver docs/MODELOS.md).
   Una red diminuta (≈ 270 000 parámetros) mira la foto reducida a 256 × 256 y da 3 pesos; la tabla de color de la foto es la mezcla
   de 3 tablas 3D (33³) aprendidas con esos pesos. Imita el retoque de un fotógrafo experto (el «C» de FiveK): exposición, contraste
   y color globales. La red se ejecuta aquí en JavaScript puro (sin ONNX: son 5 convoluciones), en unos 100–300 ms.
   Entradas: cargarAutoLut(url) → modelo · pesosAuto(modelo, rgba, w, h) → [p0, p1, p2] · lutAuto(modelo, pesos) → tabla (formato
   de parseCube, js/filters/lut/engine.js).
   Salidas: la tabla se aplica con applyCubeLutPreciso(datos, tabla, intensidad, { trilineal: true }) (la red se entrenó con trilineal).
   Límites: entrenado con fotos sRGB; con una foto Display P3 da un resultado parecido pero no idéntico.
   Formato del archivo (tools/models/autolut-empaquetar.py): «RLUT», u32 longitud de la cabecera JSON, la cabecera y los datos
   (tablas en uint8 con mínimo y escala, la primera relativa a la identidad; capas de la red en float16).
   ═══════════════════════════════════════════════════════════════ */

const modelos = new Map();

function f16(u16){
  const out = new Float32Array(u16.length);
  for(let i = 0; i < u16.length; i++){
    const h = u16[i], s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, m = h & 1023;
    out[i] = e === 0 ? s * m * 2 ** -24 : e === 31 ? (m ? NaN : s * Infinity) : s * (1 + m / 1024) * 2 ** (e - 15);
  }
  return out;
}

/** Lee el archivo del modelo (ArrayBuffer). */
export function leerAutoLut(buf){
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  if(String.fromCharCode(...u8.subarray(0, 4)) !== "RLUT") throw new Error("No es un modelo de Auto con IA");
  const n = dv.getUint32(4, true), cab = JSON.parse(new TextDecoder().decode(u8.subarray(8, 8 + n)));
  const base = 8 + n + ((4 - (8 + n) % 4) % 4), d = cab.dim, N = d * d * d;
  const luts = cab.luts.map(l => {
    const q = u8.subarray(base + l.offset, base + l.offset + 3 * N), t = new Float32Array(3 * N);
    for(let i = 0; i < 3 * N; i++) t[i] = l.min + q[i] * l.escala;
    if(l.identidad) for(let c = 0; c < 3; c++) for(let b = 0; b < d; b++) for(let g = 0; g < d; g++) for(let r = 0; r < d; r++)
      t[c * N + (b * d + g) * d + r] += (c === 0 ? r : c === 1 ? g : b) / (d - 1);
    return t;                                   // [canal][azul][verde][rojo]
  });
  const capas = {};
  for(const c of cab.capas){
    const cuenta = c.forma.reduce((a, b) => a * b, 1);
    capas[c.nombre] = f16(new Uint16Array(buf.slice(base + c.offset, base + c.offset + cuenta * 2)));
  }
  return { dim: d, luts, capas };
}

/** Descarga (una vez) y lee el modelo. */
export function cargarAutoLut(url){
  if(!modelos.has(url)) modelos.set(url, fetch(url).then(r => { if(!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); })
    .then(leerAutoLut).catch(e => { modelos.delete(url); throw e; }));
  return modelos.get(url);
}

/* ── la red (Classifier de Image-Adaptive-3DLUT) ─────────────────────────── */
/* Reducción bilineal a S×S (align_corners = false, como nn.Upsample) → planos [3][S][S] en 0..1. */
function reducir(rgba, w, h, S = 256){
  const out = new Float32Array(3 * S * S);
  for(let y = 0; y < S; y++){
    const sy = Math.min(h - 1, Math.max(0, (y + 0.5) * h / S - 0.5)), y0 = Math.floor(sy), y1 = Math.min(h - 1, y0 + 1), fy = sy - y0;
    for(let x = 0; x < S; x++){
      const sx = Math.min(w - 1, Math.max(0, (x + 0.5) * w / S - 0.5)), x0 = Math.floor(sx), x1 = Math.min(w - 1, x0 + 1), fx = sx - x0;
      for(let c = 0; c < 3; c++){
        const p = (yy, xx) => rgba[(yy * w + xx) * 4 + c];
        out[c * S * S + y * S + x] = ((p(y0, x0) * (1 - fx) + p(y0, x1) * fx) * (1 - fy) + (p(y1, x0) * (1 - fx) + p(y1, x1) * fx) * fy) / 255;
      }
    }
  }
  return out;
}
/* Convolución k×k con paso s y relleno p sobre planos [Cin][H][W] → [Co][Ho][Wo]. */
function conv(x, Cin, H, W, w, b, Co, k, s, p){
  const Ho = Math.floor((H + 2 * p - k) / s) + 1, Wo = Math.floor((W + 2 * p - k) / s) + 1, out = new Float32Array(Co * Ho * Wo);
  for(let o = 0; o < Co; o++){
    const salida = o * Ho * Wo; out.fill(b[o], salida, salida + Ho * Wo);
    for(let c = 0; c < Cin; c++){
      const plano = c * H * W, wb = (o * Cin + c) * k * k;
      for(let ky = 0; ky < k; ky++) for(let kx = 0; kx < k; kx++){
        const peso = w[wb + ky * k + kx];
        if(!peso) continue;
        for(let yo = 0; yo < Ho; yo++){
          const yi = yo * s - p + ky;
          if(yi < 0 || yi >= H) continue;
          const fila = plano + yi * W, fo = salida + yo * Wo;
          for(let xo = 0; xo < Wo; xo++){
            const xi = xo * s - p + kx;
            if(xi >= 0 && xi < W) out[fo + xo] += peso * x[fila + xi];
          }
        }
      }
    }
  }
  return { x: out, H: Ho, W: Wo };
}
const lrelu = x => { for(let i = 0; i < x.length; i++) if(x[i] < 0) x[i] *= 0.2; return x; };
function inorm(x, C, n, g, b){
  for(let c = 0; c < C; c++){
    let m = 0, v = 0; const o = c * n;
    for(let i = 0; i < n; i++) m += x[o + i];
    m /= n;
    for(let i = 0; i < n; i++){ const d = x[o + i] - m; v += d * d; }
    const k = g[c] / Math.sqrt(v / n + 1e-5);
    for(let i = 0; i < n; i++) x[o + i] = (x[o + i] - m) * k + b[c];
  }
  return x;
}

/** Los 3 pesos de mezcla para esta foto (RGBA de 8 bits, cualquier tamaño). */
export function pesosAuto(modelo, rgba, w, h){
  const P = modelo.capas, S = 256;
  let a = { x: reducir(rgba, w, h, S), H: S, W: S }, C = 3;
  const capa = (nw, nb, Co, ng, nbn) => {
    a = conv(a.x, C, a.H, a.W, P[nw], P[nb], Co, 3, 2, 1); C = Co; lrelu(a.x);
    if(ng) inorm(a.x, C, a.H * a.W, P[ng], P[nbn]);
  };
  capa("model.1.weight", "model.1.bias", 16, "model.3.weight", "model.3.bias");
  capa("model.4.weight", "model.4.bias", 32, "model.6.weight", "model.6.bias");
  capa("model.7.weight", "model.7.bias", 64, "model.9.weight", "model.9.bias");
  capa("model.10.weight", "model.10.bias", 128, "model.12.weight", "model.12.bias");
  capa("model.13.weight", "model.13.bias", 128);
  const fin = conv(a.x, C, a.H, a.W, P["model.16.weight"], P["model.16.bias"], 3, 8, 1, 0);
  return Array.from(fin.x);
}

/** Tabla de la foto: la mezcla de las 3 tablas con los pesos, en el formato de parseCube (rojo el que corre más rápido). */
export function lutAuto(modelo, pesos){
  const d = modelo.dim, N = d * d * d, data = new Float32Array(3 * N);
  for(let i = 0; i < N; i++) for(let c = 0; c < 3; c++){
    let v = 0;
    for(let k = 0; k < modelo.luts.length; k++) v += pesos[k] * modelo.luts[k][c * N + i];
    data[i * 3 + c] = v;
  }
  return { size: d, dim: 3, min: [0, 0, 0], max: [1, 1, 1], data };
}
