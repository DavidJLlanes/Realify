/* ═══════════════════════════════════════════════════════════════
   REALIFY BASIC · PANEL DE ESTILOS
   Una sola fila deslizante con «Original», «+ LUT» (cargar una tabla .cube de Lightroom, Photoshop, DaVinci…), las tablas que ya
   haya cargado la persona (con una × para quitarlas) y todos los estilos prediseñados de Realify, cada uno con su miniatura hecha
   con la foto del usuario y su nombre. Al elegir uno aparece encima la regla de intensidad (0–100, 100 por defecto).
   Entradas: montarEstilos(contenedor). Salidas: { desmontar() }.
   Límites: sólo escribe `estilo` en la sesión; el cálculo es del motor (engine/estilo.js). El catálogo se carga al entrar en la pestaña.
   ═══════════════════════════════════════════════════════════════ */
import { cambiarEstilo, cerrarPaso, original, receta } from "../../app/session.js";
import { suscribir } from "../../app/store.js";
import { anadirLut, asegurarLut, borrarLut, listarLuts } from "../../app/luts.js";
import { cargarEstilos } from "../../engine/estilo.js";
import { avisar } from "../../ui/aviso.js";
import { h } from "../../ui/dom.js";
import { icono } from "../../ui/icons.js";
import { crearRegla } from "../../ui/ruler.js";
import { crearFila } from "../../ui/strip.js";
import { crearMiniaturas } from "./thumbs.js";

const LADO = 112;

export async function montarEstilos(contenedor) {
  const [catalogo, luts] = await Promise.all([cargarEstilos(), listarLuts()]), { LOOKS } = catalogo, fila = crearFila("estilos");
  const regla = crearRegla({ min: 0, max: 100, valor: 100, def: 100, formato: v => v + " %", alCambiar: k => cambiarEstilo({ k }), alSoltar: cerrarPaso });
  const mini = crearMiniaturas(original(), LADO, catalogo);
  const boton = (clave, nombre, onclick) => h("button", { class: "ajuste estilo", role: "option", "data-clave": clave, ...(clave.startsWith("n:") ? { "data-n": clave.slice(2) } : {}), onclick },
    h("span", { class: "mini" }), h("span", { class: "nombre" }, nombre));
  const elegir = n => { cambiarEstilo({ n, lut: null }); cerrarPaso(); };
  const elegirLut = id => { cambiarEstilo({ n: -1, lut: id }); cerrarPaso(); };

  /* «+ LUT»: un selector de archivos .cube. */
  const entrada = h("input", { type: "file", accept: ".cube,text/plain", hidden: true });
  entrada.addEventListener("change", async () => {
    const f = entrada.files?.[0]; entrada.value = "";
    if (!f) return;
    try { const t = await anadirLut(f); fila.el.insertBefore(botonLut(t), primerLook()); elegirLut(t.id); avisar(`LUT «${t.nombre}» cargada`); }
    catch (e) { avisar("No se pudo cargar la LUT: " + (e.message || e)); }
  });
  const mas = h("button", { class: "ajuste estilo cargar", role: "option", "aria-label": "Cargar una LUT (.cube)", onclick: () => entrada.click() },
    h("span", { class: "mini" }, icono("subir")), h("span", { class: "nombre" }, "+ LUT"));

  function botonLut(t) {
    const b = boton("lut:" + t.id, t.nombre, () => elegirLut(t.id));
    const quitar = h("span", { class: "quitar", role: "button", "aria-label": `Quitar la LUT ${t.nombre}`, onclick: async e => {
      e.stopPropagation();
      if (!confirm(`¿Quitar la LUT «${t.nombre}»?`)) return;
      await borrarLut(t.id); b.remove();
      if (receta().estilo.lut === t.id) { cambiarEstilo({ lut: null }); cerrarPaso(); }
    } }, icono("cerrar"));
    b.append(quitar);
    pintarLut(b, t.id);
    return b;
  }
  async function pintarLut(b, id) {
    const t = await asegurarLut(id);
    if (t) b.firstChild.replaceChildren(mini.canvasLut(id, t));
  }

  const looks = LOOKS.map((l, i) => boton("n:" + i, l.name, () => elegir(i)));
  const primerLook = () => looks[0] || null;
  fila.el.append(boton("n:-1", "Original", () => elegir(-1)), mas, ...luts.map(botonLut), ...looks, entrada);

  /* Las miniaturas de los estilos se pintan por tandas para que el panel aparezca al momento. */
  let vivo = true, siguiente = -1;
  const lienzo = c => { const x = Object.assign(document.createElement("canvas"), { width: LADO, height: LADO }); x.getContext("2d").drawImage(c, 0, 0); return x; };
  const pintar = () => {
    if (!vivo) return;
    for (let k = 0; k < 6 && siguiente < looks.length; k++, siguiente++) {
      const b = siguiente < 0 ? fila.el.firstChild : looks[siguiente];
      b.firstChild.replaceChildren(lienzo(mini.canvas(siguiente)));
    }
    if (siguiente < looks.length) requestAnimationFrame(pintar);
  };

  const claveActual = () => { const e = receta().estilo; return e.lut ? "lut:" + e.lut : "n:" + e.n; };
  function sincronizar() {
    const e = receta().estilo, k = claveActual();
    fila.el.querySelectorAll(".estilo[data-clave]").forEach(b => b.setAttribute("aria-selected", String(b.dataset.clave === k)));
    regla.el.hidden = e.n < 0 && !e.lut;
    regla.poner(e.k, 0, 100, 100, v => v + " %");
  }
  contenedor.append(regla.el, fila.el);
  sincronizar(); requestAnimationFrame(pintar);
  setTimeout(() => { const b = fila.el.querySelector(`[data-clave="${claveActual()}"]`); if (b && claveActual() !== "n:-1") fila.centrar(b, false); }, 0);
  const baja = suscribir(sincronizar);
  return { desmontar() { vivo = false; baja(); contenedor.replaceChildren(); } };
}
