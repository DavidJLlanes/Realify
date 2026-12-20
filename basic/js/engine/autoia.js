/* ═══════════════════════════════════════════════════════════════
   REALIFY BASIC · MOTOR · AUTO CON IA
   Aplica la LUT 3D adaptativa del modelo de Auto (js/ai/autolut.js) con los pesos que la red calculó para esta foto (se guardan en la
   receta, `ia.w`, así deshacer y el resultado final no tienen que volver a ejecutar la red) y la intensidad del mando Auto (0–100).
   Entradas: cargarAutoIA() (async, una vez) · pasoAuto(datos RGBA, { auto: 0–100, _w: [p0, p1, p2] }) · URL_AUTO.
   Salidas: pasoAuto modifica los datos en su sitio. Límites: sin DOM; sin el modelo cargado no hace nada.
   ═══════════════════════════════════════════════════════════════ */
import { cargarAutoLut, lutAuto } from "../../../js/ai/autolut.js";
import { applyCubeLutPreciso } from "../../../js/filters/lut/engine.js";

export const URL_AUTO = new URL("../../../assets/models/autolut/autolut-fivek.bin", import.meta.url).href;
let modelo = null, hecha = { clave: "", lut: null };

export async function cargarAutoIA() { return (modelo ||= await cargarAutoLut(URL_AUTO)); }
export const hayAuto = a => !!(a.auto && a._w);

export function pasoAuto(d, a) {
  if (!modelo || !hayAuto(a)) return;
  const clave = a._w.join(",");
  if (hecha.clave !== clave) hecha = { clave, lut: lutAuto(modelo, a._w) };
  applyCubeLutPreciso(d, hecha.lut, a.auto, { trilineal: true });      // la red se entrenó con interpolación trilineal
}
