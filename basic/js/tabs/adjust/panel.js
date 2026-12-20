/* ═══════════════════════════════════════════════════════════════
   REALIFY BASIC · PANEL DE AJUSTAR
   Fila con «Auto» (con IA: una LUT 3D adaptativa, con su intensidad) y los 15 ajustes (cada uno con un anillo que muestra su valor) y, debajo, la regla del ajuste elegido. Arrastrar la
   regla cambia la receta en vivo; al soltar se cierra un paso de historial.
   Entradas: montarAjustar(contenedor). Salidas: { desmontar() }.
   Doble toque en un ajuste lo pone a 0.
   Límites: la interfaz no calcula píxeles: sólo escribe valores en la sesión (app/session.js) y el motor los aplica.
   ═══════════════════════════════════════════════════════════════ */
import { cambiar, cambiarAuto, cerrarPaso, receta } from "../../app/session.js";
import { avisar } from "../../ui/aviso.js";
import { medirAutoActual } from "../../app/render.js";
import { suscribir } from "../../app/store.js";
import { h } from "../../ui/dom.js";
import { icono } from "../../ui/icons.js";
import { crearRegla } from "../../ui/ruler.js";
import { alDobleToque, crearFila } from "../../ui/strip.js";
import { AJUSTES } from "./params.js";

const anillo = (v, min, max) => {
  const f = v >= 0 ? v / (max || 1) : v / (min || 1), g = Math.min(1, Math.abs(f)) * 360;
  return v === 0 ? "none" : v > 0 || min === 0 ? `conic-gradient(var(--acento) ${g}deg, transparent 0)` : `conic-gradient(transparent ${360 - g}deg, var(--acento) 0)`;
};

/* Auto con IA: un mando más (0–100 %, la intensidad de la LUT adaptativa que calcula la red para esta foto). */
const AUTO = { id: "auto", texto: "Auto", icono: "wand-sparkles", min: 0, max: 100, def: 0 };

export function montarAjustar(contenedor) {
  let elegido = AJUSTES[0], calculando = false;
  const fila = crearFila("ajustes");
  const regla = crearRegla({ alCambiar: v => cambiar({ [elegido.id]: v }), alSoltar: cerrarPaso });

  /* Al elegir Auto la primera vez se calcula con IA (≈ 0,3–1 s) y se pone al 100 %; la regla ajusta su intensidad. Si el modelo no
     carga (sin conexión la primera vez), el Auto clásico: mide la foto y rellena los deslizadores. */
  async function ponerAuto() {
    const r = receta();
    if (r.ia && (r.ajustes.auto || 0) > 0) return;
    if (r.ia) { cambiar({ auto: 100 }); cerrarPaso(); return; }
    if (calculando) return;
    calculando = true; auto.classList.add("calculando");
    try {
      const { pesosDeLaFoto } = await import("../../app/autoia.js");
      cambiarAuto(await pesosDeLaFoto(), 100); cerrarPaso();
    } catch (e) {
      console.warn("Basic · Auto con IA no disponible:", e);
      avisar("Auto con IA no disponible ahora: se usa el Auto clásico");
      cambiar((await medirAutoActual()).ajustes); cerrarPaso();
    } finally { calculando = false; auto.classList.remove("calculando"); }
  }
  const auto = h("button", { class: "ajuste auto", role: "option", "data-id": "auto", onclick: () => { elegir(AUTO); ponerAuto(); } },
    h("span", { class: "disco" }, icono(AUTO.icono)), h("span", { class: "nombre" }, AUTO.texto));
  alDobleToque(auto, () => { cambiar({ auto: 0 }); cerrarPaso(); });
  const botones = AJUSTES.map(a => h("button", { class: "ajuste", role: "option", "data-id": a.id, onclick: () => elegir(a) },
    h("span", { class: "disco" }, icono(a.icono)), h("span", { class: "nombre" }, a.texto)));
  botones.forEach((b, i) => alDobleToque(b, () => { cambiar({ [AJUSTES[i].id]: 0 }); cerrarPaso(); }));   // doble toque en el ajuste: a cero
  fila.el.append(auto, ...botones);

  function elegir(a) { elegido = a; sincronizar(); fila.centrar(a === AUTO ? auto : botones[AJUSTES.indexOf(a)]); }
  function sincronizar() {
    const vals = receta().ajustes;
    [auto, ...botones].forEach((b, i) => {
      const a = i ? AJUSTES[i - 1] : AUTO, v = vals[a.id] || 0;
      b.setAttribute("aria-selected", String(a === elegido));
      b.firstChild.style.setProperty("--anillo", anillo(v, a.min, a.max));
      b.classList.toggle("activo", v !== 0);
    });
    regla.poner(vals[elegido.id] || 0, elegido.min, elegido.max, elegido.def);
  }

  contenedor.append(regla.el, fila.el);
  sincronizar();
  const baja = suscribir(sincronizar);
  return { desmontar() { baja(); contenedor.replaceChildren(); } };
}
