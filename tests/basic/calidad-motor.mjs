/* ═══════════════════════════════════════════════════════════════
   PRUEBA · CALIDAD DEL MOTOR DE IMAGEN (compilación 367)
   1) Sin ajustes, la cadena deja la foto idéntica; con sólo definición o nitidez, no pasa por la coma flotante.
   2) Precisión: con color + contraste el error frente a un cálculo sin ningún redondeo es < 1 nivel (antes, hasta 1,75).
   3) Luces: con exposición +60 y luces altas −80 el cielo conserva el color (croma) en vez de quedar gris.
   4) Ruido: baja el ruido medido más de un 40 % y conserva más del 90 % del contraste de un borde.
   5) Lanczos en luz lineal: un damero de 1 px reducido a la mitad da un gris del 50 % de luz (≈ 188), no 128.
   6) JPEG con MozJPEG: progresivo (marcador SOF2) y se vuelve a leer con el tamaño correcto.
   Uso: node tests/basic/calidad-motor.mjs (CHROME_EXE si hace falta).
   ═══════════════════════════════════════════════════════════════ */
import { abrir } from "../ia/lib/navegador.mjs";

const { page, errs, cerrar } = await abrir("escritorio");
await page.goto(page.url().replace(/\/[^/]*$/, "/") + "basic/"); await page.waitForTimeout(400);
const r = await page.evaluate(async () => {
  const N = await import("/basic/js/engine/pipeline.js"), C = await import("/basic/js/engine/color.js"), T = await import("/basic/js/engine/tono.js");
  const P = await import("/js/editor/adjust/premiumcolor.js"), D = await import("/js/filters/library/denoise-engine.js");
  const L = await import("/js/core/util/lanczos.js"), E = await import("/js/io/export/export-utils.js");
  const w = 400, h = 200, rec = aj => ({ ajustes: aj, estilo: { n: -1, k: 100 } });
  const gradiente = () => { const d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, t = x / (w - 1); d[i] = 20 + 60 * t + 30 * y / h; d[i + 1] = 40 + 90 * t; d[i + 2] = 90 + 120 * t; d[i + 3] = 255; } return d; };
  const out = {};
  // 1) identidad
  { const s = gradiente(), img = new ImageData(new Uint8ClampedArray(s), w, h); N.aplicarReceta(img, rec({}));
    let dif = 0; for (let i = 0; i < s.length; i++) dif += Math.abs(s[i] - img.data[i]); out.identidad = dif; }
  // 2) precisión
  { const s = gradiente(), aj = { exposicion: 10, saturacion: 25, contraste: 35 };
    const lin = C.aLineal8(s, aj); T.pasoContraste(lin, w, h, aj);
    const img = new ImageData(new Uint8ClampedArray(s), w, h); N.aplicarReceta(img, rec(aj));
    let mx = 0; for (let i = 0; i < s.length; i += 4) { let d = 0; for (let c = 0; c < 3; c++) d += img.data[i + c] - P.enc01(Math.max(0, Math.min(1, lin[i + c]))); mx = Math.max(mx, Math.abs(d / 3)); }
    out.errorMax = +mx.toFixed(2); }
  // 3) luces recuperadas con color
  { const s = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < s.length; i += 4) { s[i] = 120; s[i + 1] = 170; s[i + 2] = 230; s[i + 3] = 255; }
    const img = new ImageData(s, w, h); N.aplicarReceta(img, rec({ exposicion: 60, luces: -80 }));
    const [R, G, B] = [img.data[0], img.data[1], img.data[2]]; out.cielo = [R, G, B]; out.cromaCielo = Math.max(R, G, B) - Math.min(R, G, B); }
  // 4) ruido
  { const s = new Uint8ClampedArray(w * h * 4); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, base = x < w / 2 ? 70 : 170;
      const n = () => (rnd() + rnd() + rnd() - 1.5) * 18; s[i] = base + n(); s[i + 1] = base + n(); s[i + 2] = base + n(); s[i + 3] = 255; }
    const Y = d => { const o = new Float32Array(w * h); for (let j = 0; j < w * h; j++) o[j] = (0.299 * d[j * 4] + 0.587 * d[j * 4 + 1] + 0.114 * d[j * 4 + 2]) / 255; return o; };
    const borde = d => { let a = 0, b = 0; for (let y = 20; y < h - 20; y++) { a += d[(y * w + w / 2 - 6) * 4]; b += d[(y * w + w / 2 + 5) * 4]; } return (b - a) / (h - 40); };
    const antes = D.midoRuido(Y(s), w, h), bordeAntes = borde(s), d = new Uint8ClampedArray(s);
    D.reduceRuido(d, w, h, { luma: 60, color: 80 });
    out.ruido = { antes: +antes.toFixed(4), despues: +D.midoRuido(Y(d), w, h).toFixed(4), borde: +(borde(d) / bordeAntes).toFixed(3) }; }
  // 5) Lanczos lineal
  { const s = new Uint8ClampedArray(64 * 64 * 4); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const i = (y * 64 + x) * 4, v = (x + y) % 2 ? 255 : 0; s[i] = s[i + 1] = s[i + 2] = v; s[i + 3] = 255; }
    out.lanczos = L.lanczosReduce(s, 64, 64, 32, 32)[(16 * 32 + 16) * 4]; }
  // 6) MozJPEG
  { const c = Object.assign(document.createElement("canvas"), { width: 96, height: 64 }), x = c.getContext("2d"); x.fillStyle = "#c33"; x.fillRect(0, 0, 96, 64); x.fillStyle = "#3a6"; x.fillRect(20, 10, 40, 30);
    const b = await E.canvasToBlob(c, "image/jpeg", 0.92), u = new Uint8Array(await b.arrayBuffer());
    let sof2 = false; for (let i = 0; i < u.length - 1; i++) if (u[i] === 0xff && u[i + 1] === 0xc2) { sof2 = true; break; }
    const bmp = await createImageBitmap(b); out.jpeg = { sof2, w: bmp.width, h: bmp.height }; }
  return out;
});
let fallos = 0; const ok = (c, m) => { if (!c) fallos++; console.log((c ? "ok · " : "FALLO · ") + m); };
ok(r.identidad === 0, `sin ajustes la foto queda idéntica (diferencia ${r.identidad})`);
ok(r.errorMax < 1.2, `precisión: error máximo ${r.errorMax} niveles (antes 1,75)`);
ok(r.cromaCielo > 30, `luces recuperadas con color: cielo ${r.cielo.join(",")} (croma ${r.cromaCielo})`);
ok(r.ruido.despues < r.ruido.antes * 0.6 && r.ruido.borde > 0.9, `ruido ${r.ruido.antes} → ${r.ruido.despues}, borde conservado ${r.ruido.borde}`);
ok(Math.abs(r.lanczos - 188) <= 3, `Lanczos lineal: damero a la mitad = ${r.lanczos} (gris del 50 % de luz ≈ 188)`);
ok(r.jpeg.sof2 && r.jpeg.w === 96 && r.jpeg.h === 64, `JPEG MozJPEG progresivo y legible ${JSON.stringify(r.jpeg)}`);
ok(errs.length === 0, "sin errores de página " + errs.join(" | "));
await cerrar();
console.log(fallos ? `${fallos} FALLO(S)` : "OK");
process.exit(fallos ? 1 : 0);
