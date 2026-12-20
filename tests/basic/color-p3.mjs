/* ═══════════════════════════════════════════════════════════════
   PRUEBA · COLOR P3, REDUCCIÓN Y GUARDADO DE REALIFY BASIC
   Una foto Display P3 con colores fuera de sRGB se abre en P3 (lienzo y receta), una sRGB sigue en sRGB, el archivo guardado lleva perfil ICC
   (y no lo lleva si se pide sRGB), una foto de más de 16 Mpx se reduce a ese tamaño conservando la proporción, y el resultado
   de un ajuste no cambia los colores al pasar por el cálculo final.
   Uso: node tests/basic/color-p3.mjs   Salidas: OK / FALLO y código de salida.   Variable CHROME_EXE opcional.
   ═══════════════════════════════════════════════════════════════ */
import { abrir } from "../ia/lib/navegador.mjs";

const fallos = [];
const exige = (c, m) => { if (!c) fallos.push(m); };

const { page, errs, cerrar } = await abrir("escritorio");
const base = page.url().replace(/\/[^/]*$/, "/");
await page.goto(base + "basic/"); await page.waitForTimeout(800);

const r = await page.evaluate(async () => {
  const S = await import("/basic/js/app/session.js"), St = await import("/basic/js/app/store.js"), F = await import("/basic/js/app/files.js");
  const C = await import("/basic/js/app/color.js"), R = await import("/basic/js/app/render.js");
  await C.listo;
  const out = {};
  const p3ok = (() => { const c = document.createElement("canvas"); c.width = c.height = 1; return c.getContext("2d", { colorSpace: "display-p3" })?.getContextAttributes?.().colorSpace === "display-p3"; })();
  out.p3ok = p3ok;
  const aArchivo = (c, tipo) => new Promise(ok => c.toBlob(b => ok(new File([b], tipo === "image/png" ? "x.png" : "x.jpg", { type: tipo })), tipo, .95));
  const foto = async (w, h, pinta, espacio) => {          // lienzo de la foto en el espacio dado, relleno por `pinta`
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const x = c.getContext("2d", { colorSpace: espacio }); pinta(x, w, h); return c;
  };
  const esperar = async (ms = 600) => new Promise(s => setTimeout(s, ms));
  /* ¿El PNG lleva un perfil ICC (fragmento iCCP)? Chromium incrusta el suyo en los lienzos P3 y ninguno en los sRGB. */
  const tieneIcc = async blob => { const u = new Uint8Array(await blob.arrayBuffer()); for (let p = 8; p + 8 <= u.length;) { const len = new DataView(u.buffer).getUint32(p); if (String.fromCharCode(...u.slice(p + 4, p + 8)) === "iCCP") return true; p += 12 + len; } return false; };

  /* 1) Foto P3 con rojo P3 puro (fuera de sRGB) */
  if (p3ok) {
    const c = await foto(64, 48, (x, w, h) => { x.fillStyle = "color(display-p3 1 0 0)"; x.fillRect(0, 0, w, h); }, "display-p3");
    await F.abrirArchivo(await aArchivo(c, "image/png")); await esperar();
    out.espacioFoto = St.leer().foto?.espacio;
    out.espacioActual = C.espacioActual();
    out.lienzoOriginal = S.original().getContext("2d").getContextAttributes().colorSpace;
    const px = S.original().getContext("2d").getImageData(2, 2, 1, 1).data;
    out.rojoP3 = [px[0], px[1], px[2]];                    // en un lienzo P3 el rojo P3 puro es 255,0,0 (en sRGB habría perdido el verde y el azul ≠ 0 al recortar)
    /* guardado: P3 con perfil, y sRGB sin él */
    const l = S.original();
    const bP3 = await C.codificar(l, "image/png", undefined);
    out.pngP3 = { icc: await tieneIcc(bP3), tipo: bP3.type };
    C.alternarSrgb();
    const bS = await C.codificar(l, "image/png", undefined);
    out.pngSrgb = { icc: await tieneIcc(bS) };
    const traspaso = await C.codificar(l, "image/png", undefined, { respetarPreferencia: false });
    out.traspasoP3 = await tieneIcc(traspaso);
    C.alternarSrgb();                                       // deja la preferencia como estaba
    /* resultado final de un ajuste: mismo espacio y rojo que sigue siendo rojo saturado */
    S.cambiar({ exposicion: -10 }); S.cerrarPaso();           // oscurecer: el rojo no se sale del rango y la saturación debe conservarse
    const fin = await R.renderFinal();
    out.finalEspacio = fin.getContext("2d").getContextAttributes().colorSpace;
    const q = fin.getContext("2d").getImageData(2, 2, 1, 1).data;
    out.finalRojo = [q[0], q[1], q[2]];
  }

  /* 2) Foto sRGB: se queda en sRGB */
  const s = await foto(64, 48, (x, w, h) => { x.fillStyle = "#336699"; x.fillRect(0, 0, w, h); }, "srgb");
  await F.abrirArchivo(await aArchivo(s, "image/png")); await esperar();
  out.espacioSrgb = St.leer().foto?.espacio;

  /* 3) Más de 16 Mpx: se reduce al tope y conserva la proporción */
  const g = await foto(5000, 3600, (x, w, h) => { const d = x.createLinearGradient(0, 0, w, h); d.addColorStop(0, "#f00"); d.addColorStop(1, "#00f"); x.fillStyle = d; x.fillRect(0, 0, w, h); }, "srgb");
  await F.abrirArchivo(await aArchivo(g, "image/jpeg")); await esperar(1200);
  const o = S.original(); out.grande = { w: o.width, h: o.height, mp: o.width * o.height / 1e6, prop: o.width / o.height };
  return out;
});

if (r.p3ok) {
  exige(r.espacioFoto === "display-p3", "la foto P3 no se abre como display-p3: " + r.espacioFoto);
  exige(r.espacioActual === "display-p3", "espacio de trabajo no es P3: " + r.espacioActual);
  exige(r.lienzoOriginal === "display-p3", "el lienzo de la foto no es P3: " + r.lienzoOriginal);
  exige(r.rojoP3 && r.rojoP3[0] >= 250 && r.rojoP3[1] <= 6 && r.rojoP3[2] <= 6, "el rojo P3 se ha recortado al abrir: " + JSON.stringify(r.rojoP3));
  exige(r.pngP3?.icc, "el PNG guardado en P3 no lleva perfil ICC");
  exige(r.pngSrgb && !r.pngSrgb.icc, "con «guardar en sRGB» el archivo sigue llevando perfil ICC");
  exige(r.traspasoP3, "el traspaso a Realify Pro no conserva el perfil de color aunque se pida sRGB al guardar");
  exige(r.finalEspacio === "display-p3", "el resultado final no está en P3: " + r.finalEspacio);
  exige(r.finalRojo && r.finalRojo[0] >= 150 && r.finalRojo[1] <= 30 && r.finalRojo[2] <= 30, "el rojo perdió saturación tras el cálculo final: " + JSON.stringify(r.finalRojo));
}
exige(r.espacioSrgb === "srgb", "una foto sRGB se abrió como " + r.espacioSrgb);
exige(r.grande && r.grande.mp <= 16.01 && r.grande.mp > 15, "la foto de 18 Mpx no se redujo a ~16 Mpx: " + JSON.stringify(r.grande));
exige(r.grande && Math.abs(r.grande.prop - 5000 / 3600) < 0.01, "la reducción cambió la proporción: " + JSON.stringify(r.grande));
if (errs.length) fallos.push("errores de página: " + errs.join(" | "));
await cerrar();
console.log(fallos.length ? "FALLO\n  - " + fallos.join("\n  - ") : "OK" + (r.p3ok ? "" : " (este navegador no tiene lienzos P3: sólo se probó sRGB y la reducción)"));
process.exit(fallos.length ? 1 : 0);
