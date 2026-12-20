/* ═══════════════════════════════════════════════════════════════
   REALIFY BASIC · AUTO CON IA (lado de la página)
   Ejecuta una vez por foto la red de Auto (js/ai/autolut.js) sobre la foto reducida y deja en la receta sus 3 pesos con la
   intensidad al 100 %. El motor (engine/autoia.js) aplica la tabla resultante en la vista previa y en el resultado final.
   Entradas: pesosDeLaFoto() → Promise<[p0, p1, p2]>. Límites: el modelo (0,87 MB, incluido en la web) se descarga la primera vez;
   sin él (sin conexión la primera vez) lanza un error y el panel recurre al Auto clásico, que rellena los deslizadores.
   ═══════════════════════════════════════════════════════════════ */
import { original } from "./session.js";

let hecho = { foto: null, pesos: null };

export async function pesosDeLaFoto() {
  const o = original();
  if (!o) throw new Error("sin foto");
  if (hecho.foto === o) return hecho.pesos;
  const [{ pesosAuto }, { cargarAutoIA }] = await Promise.all([import("../../../js/ai/autolut.js"), import("../engine/autoia.js")]);
  const modelo = await cargarAutoIA();
  /* La red mira la foto a 256 × 256: basta con una copia de 512 px (rápida y con poca memoria). */
  const k = Math.min(1, 512 / Math.max(o.width, o.height)), w = Math.max(1, Math.round(o.width * k)), h = Math.max(1, Math.round(o.height * k));
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h }), x = c.getContext("2d", { willReadFrequently: true });
  x.imageSmoothingQuality = "high"; x.drawImage(o, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h, { colorSpace: "srgb" });                  // la red se entrenó con sRGB
  c.width = 0; c.height = 0;
  const pesos = pesosAuto(modelo, d.data, w, h).map(v => Math.round(v * 1e5) / 1e5);
  hecho = { foto: o, pesos };
  return pesos;
}
