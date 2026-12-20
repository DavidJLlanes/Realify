/* ═══════════════════════════════════════════════════════════════
   REALIFY BASIC · MOTOR · CADENA DE EDICIÓN
   Aplica la receta en el orden de revelado de un editor de fotos:
     1. ruido (sobre la foto tal cual llega: si se limpiara después, los ajustes de tono ya habrían amplificado el ruido)
     2. estilo (un look prediseñado, con su intensidad)
     3–6. color → luces y sombras → contraste y brillo → viñeta, en luz LINEAL y COMA FLOTANTE (Float32Array): ningún redondeo entre
        ellos y lo que pase del blanco se conserva hasta el final
     7. vuelta a 8 bits, una sola vez, con hombro suave y tramado (lineal.js)
     8. definición y 9. nitidez, al final: el enfoque es lo último que se hace, sobre la imagen ya terminada.
   aplicarReceta calcula la imagen entera (resultado final). crearCadena(base) es para la vista previa en vivo: guarda el resultado de
   cada etapa y, al mover un deslizador, sólo recalcula esa etapa y las siguientes.
   Antes del estilo va Auto con IA (una LUT 3D adaptativa, autoia.js), si está puesto.
   Entradas: aplicarReceta(imageData, receta, { rapido, p3, escala }) · crearCadena(imageData, { escala }) → { render(receta, { rapido }) }.
   escala = tamaño de la vista previa / tamaño final (la nitidez se calcula para el tamaño final).
   Salidas: aplicarReceta devuelve el mismo imageData (con los píxeles nuevos); render devuelve un ImageData que no se debe modificar.
   Límites: sin DOM. rapido sólo acelera el paso de color (tabla 33³) para la vista previa. p3: la foto está en Display P3 (si no se
   dice, se mira la etiqueta del ImageData).
   ═══════════════════════════════════════════════════════════════ */
import { aLineal8, hayColor } from "./color.js";
import { pasoEstilo } from "./estilo.js";
import { pasoContraste, pasoLuces, hayLuces, hayContraste } from "./tono.js";
import { pasoDefinicion, pasoNitidez, pasoRuido } from "./detalle.js";
import { pasoVineta, hayVineta } from "./vineta.js";
import { pasoAuto } from "./autoia.js";
import { a8bits } from "./lineal.js";

export { esNeutra } from "./neutra.js";
export { cargarEstilos, registrarLut } from "./estilo.js";
export { cargarAutoIA } from "./autoia.js";

const flotante = a => hayColor(a) || hayLuces(a) || hayContraste(a) || hayVineta(a);
/* tipo "u8": modifica una copia RGBA de 8 bits · "f32": modifica una copia de la luz lineal · entrada/salida: cambian de formato. */
const ETAPAS = [
  { claves: ["ruido"], tipo: "u8", aplicar: (d, w, h, a) => pasoRuido(d, w, h, a) },
  { claves: ["auto", "_ia"], activa: a => a.auto && a._w, tipo: "u8", aplicar: (d, w, h, a) => pasoAuto(d, a) },
  { claves: ["_e", "_l", "_k"], activa: a => a._e || a._l, tipo: "u8", aplicar: (d, w, h, a) => pasoEstilo(d, a) },
  { claves: ["negro", "temperatura", "tinte", "exposicion", "saturacion", "intensidad", "_f"], activa: flotante, tipo: "entrada",
    convertir: (img, a, o) => aLineal8(img.data, a, o) },
  { claves: ["sombras", "luces", "brillantez"], tipo: "f32", aplicar: (d, w, h, a, o) => pasoLuces(d, w, h, a, o) },
  { claves: ["contraste", "brillo"], tipo: "f32", aplicar: (d, w, h, a, o) => pasoContraste(d, w, h, a, o) },
  { claves: ["vineta"], tipo: "f32", aplicar: (d, w, h, a) => pasoVineta(d, w, h, a) },
  { claves: ["_f"], activa: flotante, tipo: "salida", convertir: (f, a, o) => a8bits(f.lin, f.width, f.height, o) },
  { claves: ["definicion"], tipo: "u8", aplicar: (d, w, h, a) => pasoDefinicion(d, w, h, a) },
  { claves: ["nitidez"], tipo: "u8", aplicar: (d, w, h, a, o) => pasoNitidez(d, w, h, a, o) },
];
/* Los valores de la receta que ven las etapas: los ajustes más el estilo (_e = posición + 1, 0 = ninguno; _l = tabla .cube;
   _k = intensidad), los pesos de Auto con IA (_w; _ia, su clave de caché) y _f
   (1 si hay alguna etapa en coma flotante: cambia cómo entran y salen los datos). */
function valores(r) {
  const lut = r.estilo?.lut || 0, w = r.ia?.w || null;
  const a = { ...(r.ajustes || {}), _e: !lut && r.estilo && r.estilo.n >= 0 ? r.estilo.n + 1 : 0, _l: lut, _k: r.estilo ? r.estilo.k : 100,
    _w: w, _ia: w ? w.join(",") : 0 };
  a._f = flotante(a) ? 1 : 0;
  return a;
}
const activa = (e, a) => (e.activa ? !!e.activa(a) : e.claves.some(k => a[k]));
const nuevaImagen = (data, w, h, cs) => new ImageData(data, w, h, cs ? { colorSpace: cs } : undefined);

/* Una etapa: devuelve la salida nueva (la entrada nunca se modifica, para que la vista previa pueda reutilizarla). */
function ejecutar(e, entrada, a, o) {
  const { width: w, height: h } = entrada, cs = entrada.colorSpace;
  if (e.tipo === "u8") { const s = nuevaImagen(new Uint8ClampedArray(entrada.data), w, h, cs); e.aplicar(s.data, w, h, a, o); return s; }
  if (e.tipo === "f32") { const lin = Float32Array.from(entrada.lin); e.aplicar(lin, w, h, a, o); return { lin, width: w, height: h, colorSpace: cs }; }
  if (e.tipo === "entrada") return { lin: e.convertir(entrada, a, o), width: w, height: h, colorSpace: cs };
  return nuevaImagen(e.convertir(entrada, a, o), w, h, cs);
}

export function aplicarReceta(img, receta, { rapido = false, p3, escala = 1 } = {}) {
  const a = valores(receta), o = { rapido, p3: p3 ?? img.colorSpace === "display-p3", escala };
  let cur = img;
  for (const e of ETAPAS) if (activa(e, a)) cur = ejecutar(e, cur, a, o);
  if (cur !== img) img.data.set(cur.data);
  return img;
}

export function crearCadena(base, { escala = 1 } = {}) {
  const cache = [], p3 = base.colorSpace === "display-p3";
  return {
    render(receta, { rapido = false } = {}) {
      const a = valores(receta), o = { rapido, p3, escala };
      let previo = base;
      ETAPAS.forEach((e, i) => {
        const clave = e.claves.map(k => a[k] || 0).join(",") + (rapido ? "r" : ""), c = cache[i];
        if (c && c.clave === clave && c.entrada === previo) { previo = c.salida; return; }
        const salida = activa(e, a) ? ejecutar(e, previo, a, o) : previo;
        cache[i] = { clave, entrada: previo, salida }; previo = salida;
      });
      return previo;
    },
  };
}
