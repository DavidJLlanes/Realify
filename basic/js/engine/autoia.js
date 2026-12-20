/* ═══════════════════════════════════════════════════════════════
   REALIFY BASIC · MOTOR · AUTO CON IA
   Aplica la LUT 3D adaptativa del modelo de Auto (js/ai/autolut.js) con los pesos que la red calculó para esta foto (se guardan en la
   receta, `ia.w`, así deshacer y el resultado final no tienen que volver a ejecutar la red) y la intensidad del mando Auto (0–100).
   Entradas: cargarAutoIA() (async, una vez) · pasoAuto(datos RGBA, { auto: 0–100, _w: [p0, p1, p2] }) · URL_AUTO.
   Salidas: pasoAuto modifica los datos en su sitio. Límites: sin DOM; sin el modelo cargado no hace nada.
   Protecciones (revisión con fotos reales, compilación 369): el modelo se entrenó con fotos sin revelar (FiveK) y sobre JPEG ya
   revelados hunde las sombras (32 → 0) y apaga los blancos (255 → 215 en una paloma blanca). La tabla se corrige en sus nodos:
   suelo de luz en las sombras y en las luces, que vuelve hacia la luz de entrada con el tono de la entrada. Y en fotos en blanco
   y negro o viradas (poco color en toda la foto) sólo se toma la luz de la tabla: el virado original se conserva, sin dominantes.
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
  if (hecha.clave !== clave) hecha = { clave, lut: proteger(lutAuto(modelo, a._w)) };
  const mono = esMonocroma(d), orig = mono ? new Uint8ClampedArray(d) : null;
  applyCubeLutPreciso(d, hecha.lut, a.auto, { trilineal: true });      // la red se entrenó con interpolación trilineal
  if (mono) soloLuz(d, orig);
}

const luz = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Corrige la tabla en sus nodos: la luz de salida no baja de un suelo que en las sombras profundas y en las luces altas
 *  vuelve hacia la de entrada; lo que falta se añade con el color de entrada (sombras y blancos no cambian de tono). */
export function proteger(lut) {
  const n = lut.size, s = n - 1, D = lut.data;
  for (let b = 0, i = 0; b < n; b++) for (let g = 0; g < n; g++) for (let r = 0; r < n; r++, i += 3) {
    const ri = r / s, gi = g / s, bi = b / s, yi = luz(ri, gi, bi), yo = luz(D[i], D[i + 1], D[i + 2]);
    const suelo = Math.max(yi * 0.8 * (1 - suave(0.04, 0.3, yi)), yi * suave(0.75, 1, yi));
    if (yo < suelo && yi > 0) { const k = (suelo - yo) / yi; D[i] += ri * k; D[i + 1] += gi * k; D[i + 2] += bi * k; }
    // Saturación: los colores apagados pueden ganar hasta un 60 %; los ya intensos, casi nada (no se pasan de vivos).
    const ci = Math.max(ri, gi, bi) - Math.min(ri, gi, bi), co = Math.max(D[i], D[i + 1], D[i + 2]) - Math.min(D[i], D[i + 1], D[i + 2]);
    const tope = ci * (1.05 + 0.55 * (1 - suave(0.15, 0.6, ci)));
    if (co > tope && co > 1e-4) { const y = luz(D[i], D[i + 1], D[i + 2]), k = tope / co; for (let c = 0; c < 3; c++) D[i + c] = y + (D[i + c] - y) * k; }
  }
  return lut;
}

/** ¿Foto en blanco y negro o virada? Color medio muy bajo y casi ningún píxel con color (muestra de ~4000 píxeles). */
export function esMonocroma(d) {
  const paso = Math.max(4, Math.floor(d.length / 4 / 4000) * 4);
  let n = 0, suma = 0, vivos = 0;
  for (let i = 0; i < d.length; i += paso) {
    const r = d[i], g = d[i + 1], b = d[i + 2], c = Math.max(r, g, b) - Math.min(r, g, b);
    suma += c; if (c > 24) vivos++; n++;
  }
  return n > 0 && suma / n < 10 && vivos / n < 0.03;
}

/** Fotos monocromas: de la tabla sólo la luz; cada píxel conserva el color (virado) de la entrada. */
function soloLuz(d, o) {
  for (let i = 0; i < d.length; i += 4) {
    const yi = luz(o[i], o[i + 1], o[i + 2]), yo = luz(d[i], d[i + 1], d[i + 2]);
    if (yi < 0.5) { d[i] = d[i + 1] = d[i + 2] = yo; continue; }
    const k = yo / yi; d[i] = o[i] * k; d[i + 1] = o[i + 1] * k; d[i + 2] = o[i + 2] * k;
  }
}
