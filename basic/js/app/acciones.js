/* ═══════════════════════════════════════════════════════════════
   REALIFY BASIC · ACCIONES DEL MENÚ «···»
   La lista de opciones del menú: abrir otra foto, guardar copia, elegir P3 o sRGB al guardar (sólo con una foto de gama amplia), volver al original y las dos de traspaso (abrir la foto en Realify y
   cambiar de app) y, en el iPhone instalado, emparejar a mano con Realify. Cada opción es { texto, icono, ver?(estado), alTocar }.
   Entradas: crearAcciones({ guardar, avisar }). Salidas: la lista para ui/topbar.js.
   Límites: sólo declara; el trabajo está en app/files.js, app/session.js y app/traspaso.js.
   ═══════════════════════════════════════════════════════════════ */
import { alternarSrgb, guardaEnSrgb } from "./color.js";
import { pedirArchivo } from "./files.js";
import { volverAlOriginal } from "./session.js";
import { emparejar, enviarARealify, irARealify } from "./traspaso.js";
import { usaRelevo } from "../../../js/core/relevo.js";

export const crearAcciones = ({ guardar, avisar }) => [
  { texto: "Abrir otra foto", icono: "abrir", alTocar: pedirArchivo },
  { texto: "Guardar copia", icono: "guardar", alTocar: guardar },
  { texto: () => (guardaEnSrgb() ? "Guardar con todo el color (P3)" : "Guardar en sRGB (más compatible)"), icono: "guardar", ver: e => e.foto?.espacio === "display-p3",
    alTocar: () => avisar(alternarSrgb() ? "Se guardará en sRGB" : "Se guardará en Display P3") },
  { texto: "Volver al original", icono: "original", ver: e => e.sucio, alTocar: volverAlOriginal },
  { texto: "Abrir en Realify Pro", icono: "enviar", ver: e => !!e.foto, alTocar: () => enviarARealify(avisar) },
  { texto: "Cambiar a Realify Pro", icono: "cambiar", alTocar: () => irARealify(avisar) },
  { texto: "Emparejar con Realify Pro", icono: "enlazar", ver: () => usaRelevo(), alTocar: () => emparejar(avisar) },   // sólo iPhone instalado
];
