/* ═══════════════════════════════════════════════════════════════
   UTILIDADES · Lectura de píxeles de un lienzo.
   Una sola copia: antes estaban repetidas, idénticas, en 3 o más archivos (fase 4 de la reorganización).
   ═══════════════════════════════════════════════════════════════ */

export const readPixels = c => c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;

/** Lienzo nuevo de `w`×`h` con `src` reducido a medias sucesivas y un último paso de suavizado "high".
    Una sola llamada con factor menor que 0,5 hace alias en varios navegadores. Los lienzos intermedios se dejan a 0×0 al
    terminar para devolver su memoria enseguida (iOS no la libera hasta que pasa el recolector).
    `colorSpace` ("srgb" | "display-p3") es opcional: sin él, el lienzo toma el del contexto por defecto. */
export function reduceBySteps(src, w, h, { colorSpace } = {}){
  const make = (cw, ch) => {
    const c = document.createElement("canvas"); c.width = cw; c.height = ch;
    const x = c.getContext("2d", colorSpace ? { colorSpace } : undefined);
    if(!x) throw new Error(`sin memoria para un lienzo de ${cw}×${ch}`);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = "high";
    return [c, x];
  };
  const free = c => { if(c !== src){ c.width = 0; c.height = 0; } };
  let cur = src, cw = src.width, ch = src.height;
  while(cw * 0.5 > w && ch * 0.5 > h){
    const [t, tx] = make(Math.max(1, cw >> 1), Math.max(1, ch >> 1));
    tx.drawImage(cur, 0, 0, t.width, t.height);
    free(cur); cur = t; cw = t.width; ch = t.height;
  }
  const [out, ox] = make(w, h);
  ox.drawImage(cur, 0, 0, w, h);
  free(cur);
  return out;
}
