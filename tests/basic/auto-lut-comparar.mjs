/* ═══════════════════════════════════════════════════════════════
   PRUEBA · AUTO CON IA, LUT .CUBE, COMPARAR Y NITIDEZ AL TAMAÑO FINAL (compilación 368)
   Motor: una LUT identidad (17³) deja la foto igual (±1); los pesos de Auto con IA sobre una imagen fija coinciden con los de
   referencia (calculados con NumPy sobre los pesos originales); con escala < 1 la nitidez de la vista previa es más suave que a 1.
   Interfaz (móvil y escritorio): Auto calcula y guarda los pesos y la foto cambia; «+ LUT» carga un .cube, lo aplica y aparece en
   la fila; mantener pulsado Comparar enseña el original y al soltar vuelve. Protecciones (369): Auto no apaga el blanco, no hunde
   las sombras ni tiñe el blanco y negro; la saturación de los estilos de Basic no se sale de la gama.
   Uso: node tests/basic/auto-lut-comparar.mjs (CHROME_EXE si hace falta). Salidas: OK / FALLO.
   ═══════════════════════════════════════════════════════════════ */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { abrir, RAIZ } from "../ia/lib/navegador.mjs";

const fallos = [], exige = (c, m) => { if (!c) fallos.push(m); };
const FOTO = path.join(RAIZ, "assets/skies", "atardecer-dorado.jpg");
/* .cube de prueba: 9³ que calienta (más rojo, menos azul). */
const CUBE = path.join(os.tmpdir(), "calido-prueba.cube");
{ const N = 9, l = ["TITLE \"calido\"", "LUT_3D_SIZE 9"];
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) l.push([Math.min(1, r / 8 * 1.15), g / 8, b / 8 * 0.8].map(v => v.toFixed(5)).join(" "));
  fs.writeFileSync(CUBE, l.join("\n")); }

const { page, errs, cerrar } = await abrir("escritorio");
await page.goto(page.url().replace(/\/[^/]*$/, "/") + "basic/"); await page.waitForTimeout(400);
const m = await page.evaluate(async () => {
  const E = await import("/js/filters/lut/engine.js"), A = await import("/js/ai/autolut.js"), D = await import("/basic/js/engine/detalle.js");
  const N = 17, data = new Float32Array(N * N * N * 3);
  for (let b = 0, i = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++, i += 3) { data[i] = r / 16; data[i + 1] = g / 16; data[i + 2] = b / 16; }
  const id = { size: N, dim: 3, min: [0, 0, 0], max: [1, 1, 1], data };
  const s = new Uint8ClampedArray(64 * 64 * 4); for (let i = 0; i < s.length; i += 4) { s[i] = (i * 7) & 255; s[i + 1] = (i * 13) & 255; s[i + 2] = (i * 29) & 255; s[i + 3] = 255; }
  const d = new Uint8ClampedArray(s); E.applyCubeLutPreciso(d, id, 100);
  let maxId = 0; for (let i = 0; i < s.length; i++) maxId = Math.max(maxId, Math.abs(s[i] - d[i]));
  // pesos de Auto con una imagen fija (degradado) frente a NumPy
  const w = 96, h = 64, img = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; img[i] = 30 + x; img[i + 1] = 50 + y; img[i + 2] = 80 + (x + y) / 2; img[i + 3] = 255; }
  const modelo = await A.cargarAutoLut("/assets/models/autolut/autolut-fivek.bin"), p = A.pesosAuto(modelo, img, w, h);
  // nitidez: energía de alta frecuencia con escala 0,3 frente a 1
  const borde = () => { const q = new Uint8ClampedArray(200 * 200 * 4); for (let i = 0; i < q.length; i += 4) { const x = (i / 4) % 200; q[i] = q[i + 1] = q[i + 2] = x < 100 ? 60 : 190; q[i + 3] = 255; } return q; };
  const energia = q => { let e = 0; for (let y = 0; y < 200; y++) for (let x = 90; x < 110; x++) { const i = (y * 200 + x) * 4; e += Math.abs(q[i] - q[i + 4]); } return e; };
  const a1 = borde(), a3 = borde(); D.pasoNitidez(a1, 200, 200, { nitidez: 80 }, { escala: 1 }); D.pasoNitidez(a3, 200, 200, { nitidez: 80 }, { escala: 0.3 });
  // Protecciones (fotos reales, 369): con los pesos de una paloma blanca, el blanco sigue blanco y las sombras no se hunden;
  // una foto en blanco y negro sigue sin color; la saturación de los estilos no recorta.
  const Q = await import("/basic/js/engine/autoia.js"), S = await import("/basic/js/engine/estilo.js"), P = await import("/basic/js/engine/pipeline.js");
  await P.cargarAutoIA();
  const rampa = new Uint8ClampedArray(256 * 4); for (let v = 0; v < 256; v++) { rampa[v * 4] = rampa[v * 4 + 1] = rampa[v * 4 + 2] = v; rampa[v * 4 + 3] = 255; }
  const wPal = [1.35049, 0.02169, -1.14751], ra = new Uint8ClampedArray(rampa);
  Q.pasoAuto(ra, { auto: 100, _w: wPal });
  const bn = new Uint8ClampedArray(64 * 64 * 4); for (let i = 0; i < bn.length; i += 4) bn[i] = bn[i + 1] = bn[i + 2] = (i / 4) % 251, bn[i + 3] = 255;
  Q.pasoAuto(bn, { auto: 100, _w: [1.5257, 0.01591, -1.2023] });
  let tinte = 0; for (let i = 0; i < bn.length; i += 4) tinte = Math.max(tinte, Math.max(bn[i], bn[i + 1], bn[i + 2]) - Math.min(bn[i], bn[i + 1], bn[i + 2]));
  let recorta = 0; for (let r = 0; r < 256; r += 15) for (let g = 0; g < 256; g += 15) for (let b = 0; b < 256; b += 15) { const o = S.saturar(r, g, b, 1.8); if (o.some(v => v < -0.5 || v > 255.5)) recorta++; }
  return { maxId, p, e1: energia(a1), e3: energia(a3), blanco: ra[255 * 4], s32: ra[32 * 4], tinte, recorta };
});
exige(m.maxId <= 1, "LUT identidad: cambia la foto en " + m.maxId);
const REF = [1.5993, 1.3167, -1.3433];
console.log("pesos Auto (prueba):", m.p.map(v => v.toFixed(4)).join(", "));
exige(m.p.every((v, i) => Math.abs(v - REF[i]) < 0.02), "pesos de Auto distintos de la referencia " + m.p + " vs " + REF);
exige(m.blanco >= 250 && m.s32 >= 12, "Auto: blanco " + m.blanco + " (≥250) y gris 32 → " + m.s32 + " (≥12)");
exige(m.tinte <= 2, "Auto: una foto en blanco y negro coge color " + m.tinte);
exige(m.recorta === 0, "saturación de los estilos: " + m.recorta + " colores se salen de la gama");
exige(m.e3 < m.e1, "la nitidez de la vista previa reducida debe ser más suave " + [m.e3, m.e1]);
if (errs.length) fallos.push("errores (motor): " + errs.join(" | "));
await cerrar();

for (const tipo of ["escritorio", "movil"]) {
  const t = await abrir(tipo), pg = t.page;
  await pg.goto(pg.url().replace(/\/[^/]*$/, "/") + "basic/"); await pg.waitForTimeout(500);
  await pg.setInputFiles("input[type=file]", FOTO); await pg.waitForTimeout(1500);
  const media = () => pg.evaluate(() => { const c = document.querySelector(".foto canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let r = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 400) { r += d[i]; b += d[i + 2]; n++; } return [r / n, b / n]; });
  const rec = () => pg.evaluate(async () => { const r = (await import("/basic/js/app/session.js")).receta(); return { auto: r.ajustes.auto || 0, ia: r.ia, estilo: r.estilo }; });
  const m0 = await media();
  // Auto con IA
  await pg.locator('.ajuste.auto').click(); await pg.waitForTimeout(2500);
  const r1 = await rec(); exige(r1.ia?.w?.length === 3 && r1.auto === 100, tipo + ": Auto no guardó los pesos " + JSON.stringify(r1));
  const m1 = await media(); exige(Math.abs(m1[0] - m0[0]) + Math.abs(m1[1] - m0[1]) > 1, tipo + ": Auto no cambia la foto " + [m0, m1]);
  // Comparar
  const boton = pg.getByLabel("Comparar con el original (mantener pulsado)"), caja = await boton.boundingBox();
  await pg.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2); await pg.mouse.down(); await pg.waitForTimeout(400);
  const viendo = await pg.evaluate(async () => { const S = await import("/basic/js/app/session.js"); return document.querySelector(".foto canvas") === S.original(); });
  await pg.mouse.up(); await pg.waitForTimeout(400);
  const vuelto = await pg.evaluate(async () => { const S = await import("/basic/js/app/session.js"); return document.querySelector(".foto canvas") !== S.original(); });
  exige(viendo && vuelto, tipo + ": Comparar no enseña el original mientras se pulsa " + [viendo, vuelto]);
  // + LUT
  await pg.getByRole("tab", { name: "Estilos" }).click(); await pg.waitForTimeout(1200);
  await pg.locator('.estilos input[type=file], .panel input[type=file][accept*=".cube"]').first().setInputFiles(CUBE); await pg.waitForTimeout(1800);
  const r2 = await rec(); exige(!!r2.estilo.lut, tipo + ": la LUT no se eligió " + JSON.stringify(r2.estilo));
  const m2 = await media(); exige(m2[0] - m2[1] > m1[0] - m1[1] + 3, tipo + ": la LUT cálida no se nota " + [m1, m2]);
  exige(await pg.locator('.ajuste.estilo[data-clave^="lut:"]').count() >= 1, tipo + ": la LUT no aparece en la fila");
  const fin = await pg.evaluate(async () => { const R = await import("/basic/js/app/render.js"); const c = await R.renderFinal(); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let r = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4000) { r += d[i]; b += d[i + 2]; n++; } return [r / n, b / n]; });
  exige(fin[0] - fin[1] > m0[0] - m0[1] + 3, tipo + ": el resultado final no lleva la LUT " + [fin, m0]);
  if (t.errs.length) fallos.push(tipo + ": errores de página: " + t.errs.join(" | "));
  await t.cerrar();
}
console.log(fallos.length ? "FALLO\n  - " + fallos.join("\n  - ") : "OK");
process.exit(fallos.length ? 1 : 0);
