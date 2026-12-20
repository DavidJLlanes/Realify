/* ═══════════════════════════════════════════════════════════════
   REALIFY BASIC · COLOR (Display P3)
   Las fotos de iPhone vienen en Display P3, con colores más saturados de los que caben en sRGB. Basic trabajaba sólo en sRGB y el
   navegador los recortaba al abrir la foto. Aquí se reutiliza el mecanismo de Realify (js/core/colorspace.js): al abrir cada foto se
   mira si tiene colores fuera de sRGB y, si es así, todos los lienzos y ImageData de Basic se crean en P3 (lo hace un parche global del
   navegador, así que ni el motor ni la interfaz tienen que saber nada). Al guardar, el archivo lleva su perfil ICC; la persona puede
   elegir sRGB (más compatible) desde el menú «···».
   Entradas: listo (promesa: el módulo ya está cargado) · elegirEspacio(fuente) · alternarSrgb() · codificar(lienzo, tipo, calidad, opciones).
   Salidas: espacioActual() → "display-p3" | "srgb" · guardaEnSrgb() · codificar → Blob con el perfil de color que corresponda.
   Límites: sin Display P3 en el navegador (iOS anterior a 15) todo sigue en sRGB. La preferencia de sRGB se guarda en localStorage.
   ═══════════════════════════════════════════════════════════════ */
const CLAVE = "basic.guardarSrgb";
let CS = null, srgb = false;
try { srgb = localStorage.getItem(CLAVE) === "1"; } catch { /* sin almacenamiento */ }

/* El parche de lienzos debe estar puesto antes de crear el primero: quien abre una foto espera a `listo`. */
export const listo = import("../../../js/core/colorspace.js")
  .then(m => { CS = m; m.installColorSpace(); })
  .catch(e => console.warn("Basic · color: se trabaja en sRGB", e));

/** Espacio en que trabaja la foto abierta ahora. */
export const espacioActual = () => CS?.workSpace() ?? "srgb";

/** Decide el espacio de una foto recién decodificada (P3 si tiene colores fuera de sRGB) y lo deja activo. Devuelve el elegido. */
export function elegirEspacio(fuente) {
  if (!CS) return "srgb";
  CS.setWorkSpaceOverride(CS.hasWideGamut(fuente) ? "display-p3" : "srgb");
  return CS.workSpace();
}

export const guardaEnSrgb = () => srgb;
export function alternarSrgb() {
  srgb = !srgb;
  try { localStorage.setItem(CLAVE, srgb ? "1" : "0"); } catch { /* sin almacenamiento */ }
  return srgb;
}

/** Imagen de píxeles con la etiqueta de color de la foto: el trabajador de cálculo puede devolverla sin ella. */
export function conEspacio(img) {
  const e = espacioActual();
  return (img.colorSpace || "srgb") === e ? img : new ImageData(img.data, img.width, img.height, { colorSpace: e });
}

/** Archivo del lienzo. En una foto P3 conserva P3 con su perfil, salvo que la persona haya pedido sRGB (o `conservar` sea falso: el
    traspaso a Realify Pro siempre conserva el color completo). Devuelve null si el navegador no pudo codificarlo. */
export async function codificar(lienzo, tipo, calidad, { respetarPreferencia = true } = {}) {
  const { canvasToBlob } = await import("../../../js/io/export/export-utils.js");
  if (espacioActual() !== "display-p3") return canvasToBlob(lienzo, tipo, calidad);
  if (!(respetarPreferencia && srgb)) return canvasToBlob(lienzo, tipo, calidad, { space: "display-p3" });
  const convertido = CS.toSrgbCanvas(lienzo);
  try { return await canvasToBlob(convertido, tipo, calidad); }
  finally { convertido.width = 0; convertido.height = 0; }
}
