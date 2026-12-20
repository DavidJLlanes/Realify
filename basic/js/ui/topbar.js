/* ═══════════════════════════════════════════════════════════════
   REALIFY BASIC · BARRA SUPERIOR
   Dos filas de píldoras de cristal sobre la foto. Fila 1: Cancelar y OK. Fila 2: deshacer/rehacer y, a la derecha, Comparar (mantener
   pulsado: se ve el original; también la tecla C) y el menú «···».
   Cancelar cierra la foto (si hay cambios pide un segundo toque); OK guarda una copia y se apaga mientras no haya cambios.
   Entradas: montarBarraSuperior(escenario, { alCerrar, alGuardar, acciones }). Salidas: nada (escucha app/store.js).
   Límites: la lógica de deshacer y guardar vive en app/; aquí sólo se conectan los botones.
   ═══════════════════════════════════════════════════════════════ */
import { deshacer, rehacer } from "../app/session.js";
import { leer, poner, suscribir } from "../app/store.js";
import { h } from "./dom.js";
import { icono } from "./icons.js";
import { crearMenu } from "./menu.js";

export function montarBarraSuperior(escenario, { alCerrar, alGuardar, acciones }) {
  let armado = 0;
  const cancelar = h("button", { class: "pildora texto", onclick: () => {
    if (!armado && cancelar.dataset.sucio) { cancelar.textContent = "¿Descartar?"; armado = setTimeout(() => { armado = 0; cancelar.textContent = "Cancelar"; }, 3000); return; }
    clearTimeout(armado); armado = 0; cancelar.textContent = "Cancelar"; alCerrar();
  } }, "Cancelar");
  const ok = h("button", { class: "pildora texto fuerte", onclick: alGuardar }, "OK");
  const atras = h("button", { class: "boton-icono", "aria-label": "Deshacer", onclick: deshacer }, icono("undo"));
  const adelante = h("button", { class: "boton-icono", "aria-label": "Rehacer", onclick: rehacer }, icono("redo"));
  /* Comparar: mientras se mantiene pulsado (dedo, ratón o la tecla C) se ve la foto original. */
  const comparar = h("button", { class: "boton-icono", "aria-label": "Comparar con el original (mantener pulsado)", title: "Mantén pulsado para ver el original" }, icono("comparar"));
  const ver = si => { if (leer().comparar !== si && (!si || leer().sucio)) poner({ comparar: si }); };
  comparar.addEventListener("pointerdown", e => { e.preventDefault(); comparar.setPointerCapture?.(e.pointerId); ver(true); });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) comparar.addEventListener(ev, () => ver(false));
  comparar.addEventListener("contextmenu", e => e.preventDefault());              // sin el menú del toque largo de iOS/Android
  addEventListener("keydown", e => { if (e.key.toLowerCase() === "c" && !e.repeat && !e.ctrlKey && !e.metaKey && !e.target.matches?.("input, textarea")) ver(true); });
  addEventListener("keyup", e => { if (e.key.toLowerCase() === "c") ver(false); });
  addEventListener("blur", () => ver(false));
  const mas = h("button", { class: "boton-icono", "aria-label": "Más opciones", "aria-haspopup": "menu", "aria-expanded": "false" }, icono("mas"));
  const zonaMas = h("div", { class: "ancla-menu" }, h("div", { class: "pildora grupo" }, comparar, mas));

  escenario.append(h("header", { class: "barra barra-sup" },
    h("div", { class: "fila" }, cancelar, ok),
    h("div", { class: "fila" }, h("div", { class: "pildora grupo" }, atras, adelante), zonaMas)));
  crearMenu(mas, acciones);

  suscribir(e => {
    atras.disabled = !e.puedeDeshacer; adelante.disabled = !e.puedeRehacer; ok.disabled = !e.sucio; comparar.disabled = !e.sucio;
    comparar.classList.toggle("pulsado", !!e.comparar);
    cancelar.dataset.sucio = e.sucio ? "1" : "";
  });
}
