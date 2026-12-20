/* ═══════════════════════════════════════════════════════════════
   REALIFY BASIC · PINTADO
   Qué se ve y qué se guarda. Primero la geometría (voltear, girar, enderezar, perspectiva y recorte, en un solo remuestreo) y después
   los ajustes. En la pestaña Recortar se ve el marco entero (para colocar el recorte encima); en las demás, ya recortado.
   Vista: el original si la receta es neutra (o mientras se mantiene «Comparar»); si no, una reducción (del tamaño de la pantalla,
   con un tope según la memoria: 1200–2400 px) con el mismo motor Premium (la nitidez, calculada para el tamaño final), recalculando
   sólo las etapas que cambian y repintando como mucho una vez por fotograma. renderFinal() calcula la foto a resolución completa
   desde el original. Los motores de píxeles se cargan al primer ajuste (import dinámico).
   Entradas: iniciarRender() · vista() · geometria() · renderFinal() · medirAutoActual().
   Salidas: lienzos, la geometría vigente y, en app/store.js, `vistaV` y `dims`.
   Límites: el cálculo final va a un trabajador (engine/worker.js) y la página sigue viva (se avisa con `procesando`); si no hay trabajador, se calcula en el hilo principal.
   ═══════════════════════════════════════════════════════════════ */
import { conEspacio } from "./color.js";
import { calcularGeo } from "../engine/geometria.js";
import { esNeutra, esNeutraRecorte } from "../engine/neutra.js";
import { original, receta } from "./session.js";
import { leer, poner, suscribir } from "./store.js";
import { transformar } from "./transformar.js";

/* Lado largo de la vista previa: el de la pantalla en píxeles reales, con un tope según la memoria del dispositivo (la cadena guarda
   varias copias en coma flotante para responder al momento). iOS no dice su memoria: 1600 px en el iPhone. */
function ladoVista() {
  const movil = matchMedia("(max-width: 900px)").matches || matchMedia("(pointer: coarse)").matches, mem = navigator.deviceMemory;
  const tope = movil ? (mem ? (mem >= 8 ? 2400 : mem >= 4 ? 1800 : 1200) : 1600) : (mem ? (mem >= 8 ? 2400 : 1800) : 2000);
  const pantalla = Math.round(Math.max(screen.width || 0, screen.height || 0) * (devicePixelRatio || 1));
  return Math.max(1200, Math.min(tope, pantalla || tope));
}
const LADO_VISTA = ladoVista();
let motor = null, escalaVista = 1, reducida = null, reducidaDe = null, base = null, claveBase = "", cadena = null, lienzoVista = null, pendiente = false, ultimoError = "", buscando = false;

const cargarMotor = () => (motor ||= import("../engine/pipeline.js"));
const nuevoLienzo = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
/* iOS limita la memoria TOTAL de los lienzos y no la devuelve hasta que el recolector pasa: si se agota, los lienzos nuevos no tienen
   contexto (getContext da null) y se ven negros. Un lienzo que ya no se usa se deja a 0×0 para devolver su memoria al momento. */
export const liberar = c => { if (c && c !== original()) { c.width = 0; c.height = 0; } };
/** Contexto 2D o un error claro (sin memoria de lienzos en iOS getContext devuelve null). */
const ctx2d = (c, op) => { const x = c.getContext("2d", op); if (!x) throw new Error(`sin memoria para un lienzo de ${c.width}×${c.height} (iOS)`); return x; };
const enRecorte = () => !!leer().foto && leer().pestana === "recortar";
const conPerspectiva = r => !!(r.persV || r.persH);

/** Geometría vigente de la foto abierta, en píxeles de la original (o null sin foto). */
export function geometria() { const o = original(); return o ? calcularGeo(receta().recorte, o.width, o.height) : null; }

function prepararReducida() {
  const o = original();
  if (reducidaDe === o) return reducida;
  const k = Math.min(1, LADO_VISTA / Math.max(o.width, o.height)), w = Math.max(1, Math.round(o.width * k)), h = Math.max(1, Math.round(o.height * k));
  liberar(reducida);
  reducida = nuevoLienzo(w, h); const x = ctx2d(reducida); escalaVista = w / o.width;
  x.imageSmoothingQuality = "high"; x.drawImage(o, 0, 0, w, h);
  reducidaDe = o; claveBase = ""; return reducida;
}

/* Imagen de partida de los ajustes: la reducida ya con la geometría. Sólo se rehace si la geometría cambia (mover el recorte
   en la pestaña Recortar no la toca: el marco no cambia). */
function prepararBase() {
  const src = prepararReducida(), r = receta().recorte, o = original(), recortar = !enRecorte();
  const { rect, ...geom } = r, clave = JSON.stringify([geom, recortar ? rect : 0, recortar, o.width]);
  if (clave === claveBase && base) return base;
  const lienzo = esNeutraRecorte(r) ? src : transformar(src, geometria(), { recortar, anchoOriginal: o.width, perspectiva: conPerspectiva(r) });
  base = ctx2d(lienzo, { willReadFrequently: true }).getImageData(0, 0, lienzo.width, lienzo.height);
  if (lienzo !== src) liberar(lienzo);
  claveBase = clave; cadena = null;
  if (!lienzoVista) lienzoVista = nuevoLienzo(base.width, base.height);   // se reutiliza (pintar ajusta el tamaño): no se acumulan lienzos
  return base;
}

/* Lo que la receta necesita cargado antes de calcular: el catálogo de estilos, el modelo de Auto con IA o una tabla .cube. */
async function recursos(r, M) {
  if (!r.estilo.lut && r.estilo.n >= 0) await M.cargarEstilos();
  if (r.ajustes.auto && r.ia) await M.cargarAutoIA();
  if (r.estilo.lut) await (await import("./luts.js")).asegurarLut(r.estilo.lut);
}

/* Mantener pulsado «Comparar» (store.comparar) enseña el original tal cual. */
export function vista() { return !original() ? null : leer().comparar || (esNeutra(receta()) && !enRecorte()) ? original() : lienzoVista || original(); }

function tamano() {
  const o = original(), g = geometria();
  if (!o) return null;
  return esNeutraRecorte(receta().recorte) ? { w: o.width, h: o.height } : enRecorte() ? { w: g.frame.w, h: g.frame.h } : { w: g.salida.w, h: g.salida.h };
}

async function pintar() {
  pendiente = false;
  if (!original()) return;
  const dims = tamano();
  if (esNeutra(receta()) && !enRecorte()) { poner({ vistaV: leer().vistaV + 1, dims }); return; }
  let img = null;
  try {
    const M = await cargarMotor();
    await recursos(receta(), M);
    img = prepararBase();
    cadena ||= M.crearCadena(img, { escala: escalaVista });
    if (lienzoVista.width !== img.width || lienzoVista.height !== img.height) { lienzoVista.width = img.width; lienzoVista.height = img.height; }
    ctx2d(lienzoVista).putImageData(cadena.render(receta(), { rapido: true }), 0, 0);
    ultimoError = "";
  } catch (e) {
    /* Si el motor falla (p. ej. un módulo que no carga en este navegador) nunca se deja la pantalla en negro: se enseña la foto sin
       ajustar y el error queda en el pie del menú «···» para poder diagnosticarlo. Se vuelve a intentar en el siguiente cambio. */
    ultimoError = String(e?.stack || e).split("\n").slice(0, 3).join(" ⏎ ").slice(0, 300);
    console.error("Basic · motor:", e);
    /* El mensaje de Safari no dice qué archivo falló: se busca y se añade al diagnóstico del menú. */
    if (/module/i.test(String(e)) && !buscando) {
      buscando = true;
      import("./diagnostico.js").then(d => d.buscarModuloRoto(new URL("../engine/pipeline.js", import.meta.url).href))
        .then(t => { ultimoError += " · " + t; }, x => { ultimoError += " · diagnóstico: " + x; }).finally(() => { buscando = false; });
    }
    motor = null; cadena = null;
    /* Sin lienzo utilizable se enseña el original (vista() lo devuelve si no hay lienzoVista); el siguiente cambio lo reintenta. */
    liberar(lienzoVista); lienzoVista = null; base = null; claveBase = "";
  }
  poner({ vistaV: leer().vistaV + 1, dims });
}

/** Último error del motor de la vista previa ("" si todo va bien), para el pie del menú «···». */
export const errorMotor = () => ultimoError;

export function iniciarRender() {
  let visto = "";
  suscribir(e => { const k = e.version + "|" + e.pestana; if (k === visto) return; visto = k; if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } });
}

/* El cálculo pesado va a un trabajador (engine/worker.js) para no congelar la página; si no se puede crear o falla, se hace aquí. */
function enSegundoPlano(img, receta, luts) {
  return new Promise(ok => {
    let w;
    try { w = new Worker(new URL("../engine/worker.js", import.meta.url), { type: "module" }); } catch { ok(null); return; }
    const fin = r => { w.terminate(); ok(r); };
    w.onmessage = e => fin(e.data.error ? null : e.data.img);
    w.onerror = () => fin(null);
    const copia = new ImageData(new Uint8ClampedArray(img.data), img.width, img.height);
    w.postMessage({ img: copia, receta, luts, p3: copia.colorSpace === "display-p3" }, [copia.data.buffer]);
  });
}

export async function renderFinal() {
  const o = original(), r = receta();
  if (esNeutra(r)) return o;
  poner({ procesando: true });
  await new Promise(t => setTimeout(t, 40));                 // deja pintar el aviso antes de bloquear
  try {
    const M = await cargarMotor(), { aplicarReceta } = M;
    await recursos(r, M);
    const lienzo = esNeutraRecorte(r.recorte) ? o : transformar(o, geometria(), { recortar: true, anchoOriginal: o.width, perspectiva: conPerspectiva(r.recorte) });
    const datos = ctx2d(lienzo, { willReadFrequently: true }).getImageData(0, 0, lienzo.width, lienzo.height);
    if (lienzo !== o) liberar(lienzo);
    const luts = await (await import("./luts.js")).lutsDe(r);
    const img = await enSegundoPlano(datos, r, luts) || aplicarReceta(datos, r, { rapido: false });
    const c = nuevoLienzo(img.width, img.height); ctx2d(c).putImageData(conEspacio(img), 0, 0);
    return c;
  } finally { poner({ procesando: false }); }
}

export async function medirAutoActual() {
  const [{ medirAuto }] = await Promise.all([import("../engine/auto.js")]);
  return medirAuto(prepararBase());
}

