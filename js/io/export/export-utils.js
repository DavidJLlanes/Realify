export function sanitizeFilename(s){
  return String(s).replace(/[\\/:*?"<>|]/g, "").trim();
}

export function safeWebFilename(s){
  const normalized = String(s || "imagen").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return normalized.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "imagen";
}

/** Codifica un lienzo (`toBlob`) y, si sus números son Display P3, se asegura de que el archivo lleve su perfil ICC: sin él, cualquier
    visor los toma por sRGB y los colores salen cambiados (no todos los navegadores lo incrustan solos; ver io/formats/icc-embed.js).
    `space`: el del lienzo, "srgb" (por defecto) o "display-p3". Devuelve null si el navegador no pudo codificarlo. */
export async function canvasToBlob(canvas, type, quality, { space = "srgb" } = {}){
  const blob = await new Promise(res => canvas.toBlob(res, type, quality));
  if(!blob || space !== "display-p3") return blob;
  return (await import("../formats/icc-embed.js")).ensureIcc(blob, "display-p3");
}
