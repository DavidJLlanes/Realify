/* ═══════════════════════════════════════════════════════════════
   REALIFY BASIC · TABLAS .CUBE DEL USUARIO
   Las LUT 3D que la persona carga (las que exportan Lightroom, Photoshop, DaVinci Resolve, Capture One…) se leen con el mismo
   lector de Realify (js/filters/lut/engine.js, parseCube), se guardan en IndexedDB para la próxima vez y aparecen en Estilos con
   su miniatura. El motor las recibe ya leídas (registrarLut) y las aplica con interpolación tetraédrica.
   Entradas: listarLuts() · anadirLut(archivo) · borrarLut(id) · asegurarLut(id) · lutsDe(receta).
   Salidas: [{ id, nombre }] · la tabla añadida · { id: tabla } para el trabajador del resultado final.
   Límites: tablas 3D y 1D de hasta 65³; en una ventana privada (sin IndexedDB) duran sólo mientras la app está abierta.
   ═══════════════════════════════════════════════════════════════ */
import { parseCube } from "../../../js/filters/lut/engine.js";

const DB = "realify-basic", ALMACEN = "luts", memoria = new Map();
let registrar = null;
const motor = async () => (registrar ||= (await import("../engine/estilo.js")).registrarLut);

function abrirDb() {
  return new Promise((ok, mal) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ALMACEN, { keyPath: "id" });
    r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
  });
}
async function operar(modo, fn) {
  try {
    const db = await abrirDb();
    return await new Promise((ok, mal) => { const tx = db.transaction(ALMACEN, modo), r = fn(tx.objectStore(ALMACEN)); tx.oncomplete = () => ok(r?.result); tx.onerror = () => mal(tx.error); });
  } catch { return undefined; }
}

/** Las tablas guardadas, en el orden en que se cargaron. */
export async function listarLuts() {
  const todas = (await operar("readonly", a => a.getAll())) || [];
  for (const t of todas) memoria.set(t.id, t);
  return [...memoria.values()].sort((a, b) => a.creada - b.creada).map(({ id, nombre }) => ({ id, nombre }));
}

/** Lee un .cube, lo guarda y lo devuelve ({ id, nombre }). Lanza un error legible si el archivo no vale. */
export async function anadirLut(archivo) {
  if (archivo.size > 8 * 1024 * 1024) throw new Error("La tabla es demasiado grande (más de 8 MB).");
  const tabla = parseCube(await archivo.text());
  if (tabla.dim === 3 && tabla.size > 65) throw new Error("Tablas de hasta 65 × 65 × 65.");
  const nombre = archivo.name.replace(/\.cube$/i, "").slice(0, 40) || "LUT";
  const t = { id: "lut-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nombre, creada: Date.now(), ...tabla };
  memoria.set(t.id, t);
  await operar("readwrite", a => a.put(t));
  (await motor())(t.id, t);
  return { id: t.id, nombre };
}

export async function borrarLut(id) { memoria.delete(id); await operar("readwrite", a => a.delete(id)); }

/** Deja la tabla `id` registrada en el motor (la lee de IndexedDB si hace falta). Devuelve la tabla o null. */
export async function asegurarLut(id) {
  if (!memoria.has(id)) { const t = await operar("readonly", a => a.get(id)); if (t) memoria.set(id, t); }
  const t = memoria.get(id) || null;
  if (t) (await motor())(id, t);
  return t;
}

/** Las tablas que necesita una receta, para mandarlas al trabajador del resultado final. */
export async function lutsDe(receta) {
  const id = receta.estilo?.lut;
  if (!id) return {};
  const t = await asegurarLut(id);
  return t ? { [id]: { size: t.size, dim: t.dim, min: t.min, max: t.max, data: t.data } } : {};
}
