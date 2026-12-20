/* ═══════════════════════════════════════════════════════════════
   REALIFY BASIC · MOTOR · ESTILO
   Aplica un look prediseñado de Realify (js/filters/looks/catalog.js: curvas por canal, saturación y virado) a la imagen y lo mezcla
   con el original según la intensidad. Es la primera etapa de la cadena, así que los ajustes de Ajustar trabajan encima del estilo.
   También una tabla .cube que haya cargado el usuario (Lightroom, Photoshop, DaVinci…), con interpolación tetraédrica.
   Entradas: cargarEstilos() (async, una vez) · registrarLut(id, tabla) · pasoEstilo(datos RGBA, { _e: posición + 1, _l: id de la tabla, _k: intensidad 0–100 }).
   Salidas: catálogo { LOOKS, LOOK_CATS } tras cargarEstilos(); pasoEstilo modifica los datos en su sitio.
   Límites: sin DOM. El catálogo (≈ 100 KB) se carga sólo al elegir un estilo o abrir uno guardado.
   ═══════════════════════════════════════════════════════════════ */
import { applyCubeLutPreciso } from "../../../js/filters/lut/engine.js";

let cat = null;
const LUTS = new Map();

export async function cargarEstilos() { return (cat ||= await import("../../../js/filters/looks/catalog.js")); }
/** Tablas .cube del usuario (app/luts.js las lee de IndexedDB y las registra aquí; el trabajador, del mensaje). */
export const registrarLut = (id, lut) => { LUTS.set(id, lut); };

/* Saturación de los estilos en Basic: escala el color alrededor de la luz (no la cambia) y, al subirla, se acerca al borde
   de la gama con un hombro suave en vez de recortar: los amarillos y azules claros conservan su textura (revisión con fotos
   reales, compilación 369: con la saturación HSL de los estilos vivos la hierba al sol y la piedra clara quedaban planas). */
const sal = [0, 0, 0];
export function saturar(r, g, b, f) {
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  let k = f;
  if (f > 1) {
    let tope = Infinity;                                                  // cuánto se puede escalar sin salir de 0–255
    for (const c of [r, g, b]) { const dc = c - y; if (dc > 1e-3) tope = Math.min(tope, (255 - y) / dc); else if (dc < -1e-3) tope = Math.min(tope, y / -dc); }
    if (tope < Infinity) { const x = (f - 1) / Math.max(1e-3, tope - 1); k = tope <= 1 ? 1 : 1 + (tope - 1) * Math.tanh(x); }
  }
  sal[0] = y + (r - y) * k; sal[1] = y + (g - y) * k; sal[2] = y + (b - y) * k;
  return sal;
}

export function pasoEstilo(d, a) {
  if (a._l) { const lut = LUTS.get(a._l); if (lut) applyCubeLutPreciso(d, lut, a._k); return; }     // LUT 3D: tetraédrica, sin bandas
  const look = cat?.LOOKS[a._e - 1], t = Math.max(0, Math.min(1, a._k / 100));
  if (!look || !t) return;
  const orig = t < 1 ? new Uint8ClampedArray(d) : null;
  cat.applyLook(d, look, { saturar });
  if (orig) for (let i = 0; i < d.length; i += 4) {
    d[i] = orig[i] + (d[i] - orig[i]) * t; d[i + 1] = orig[i + 1] + (d[i + 1] - orig[i + 1]) * t; d[i + 2] = orig[i + 2] + (d[i + 2] - orig[i + 2]) * t;
  }
}
