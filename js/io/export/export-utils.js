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
/* JPEG con MozJPEG (js/io/formats/codecs.js): más calidad por byte que el del navegador y color 4:4:4 en calidad alta. Necesita una
   copia de los píxeles y el doble en la memoria del códec, así que sólo hasta 12 MP en móviles y 24 MP en ordenadores; si no
   puede (o falla al cargar), devuelve null y se usa toBlob, como siempre. */
async function jpegMoz(canvas, quality, space){
  const n = canvas.width * canvas.height, coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  if(!n || n > (coarse || (navigator.deviceMemory || 8) <= 4 ? 12e6 : 24e6)) return null;
  try{
    const x = canvas.getContext("2d", { willReadFrequently: true });
    if(!x) return null;
    const px = x.getImageData(0, 0, canvas.width, canvas.height, { colorSpace: space === "display-p3" ? "display-p3" : "srgb" }).data;
    return await (await import("../formats/codecs.js")).encodeMozJpeg(px, canvas.width, canvas.height, { quality: quality ?? 0.92 });
  }catch(err){ console.warn("[jpeg] MozJPEG no disponible; se usa el del navegador", err); return null; }
}

export async function canvasToBlob(canvas, type, quality, { space = "srgb" } = {}){
  const blob = (type === "image/jpeg" && await jpegMoz(canvas, quality, space)) || await new Promise(res => canvas.toBlob(res, type, quality));
  if(!blob || space !== "display-p3") return blob;
  return (await import("../formats/icc-embed.js")).ensureIcc(blob, "display-p3");
}
