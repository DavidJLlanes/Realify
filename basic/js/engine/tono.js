/* ═══════════════════════════════════════════════════════════════
   REALIFY BASIC · MOTOR · PASOS DE TONO (Premium, en luz lineal)
   Luces altas, sombras y brillantez (motor Premium de «Sombras/Iluminaciones») y contraste y brillo (motor Premium de «Brillo y
   contraste»), los dos en su modo de coma flotante: leen y escriben luz lineal sin volver a 8 bits.
   Luces y sombras son LOCALES a dos escalas: un entorno amplio (zonas: cielo, suelo) y otro medio (objetos), mezclados, para que la
   corrección siga la forma de la escena sin aplanarla ni dejar halos (cada entorno es un filtro guiado, que no cruza los bordes).
   Entradas: pasoLuces(lin, w, h, ajustes, { p3 }) · pasoContraste(lin, w, h, ajustes, { p3 }). Salidas: nada (modifica lin).
   Límites: sin DOM. «Luces altas» en negativo recupera (como en Fotos), también lo que la exposición subió por encima del blanco;
   «Brillantez» abre sombras y contiene luces a la vez.
   ═══════════════════════════════════════════════════════════════ */
import { applyBCPremium, applyShadowsHighlightsPremium } from "../../../js/editor/adjust/adjustments/brightness-contrast.js";

const tope = v => Math.max(-100, Math.min(100, v));
export const hayLuces = a => !!(a.sombras || a.luces || a.brillantez);
export const hayContraste = a => !!(a.contraste || a.brillo);

export function pasoLuces(lin, w, h, a, { p3 = false } = {}) {
  if (!hayLuces(a)) return;
  const b = a.brillantez || 0, lado = Math.max(w, h);
  const p = { shadows: tope((a.sombras || 0) + 0.6 * b), highlights: tope(-(a.luces || 0) + 0.4 * b), tone: 50, lineal: true, p3 };
  /* Dos escalas: el 60 % con el entorno amplio (3,5 % del lado, el de antes) y el 40 % con uno medio (1,2 %). */
  const medio = Float32Array.from(lin);
  applyShadowsHighlightsPremium(lin, w, h, { ...p, radius: Math.max(6, 0.035 * lado) }, 1);
  applyShadowsHighlightsPremium(medio, w, h, { ...p, radius: Math.max(3, 0.012 * lado) }, 1);
  for (let i = 0; i < lin.length; i += 4) {
    lin[i] = lin[i] * 0.6 + medio[i] * 0.4; lin[i + 1] = lin[i + 1] * 0.6 + medio[i + 1] * 0.4; lin[i + 2] = lin[i + 2] * 0.6 + medio[i + 2] * 0.4;
  }
}

export function pasoContraste(lin, w, h, a, { p3 = false } = {}) {
  if (!hayContraste(a)) return;
  applyBCPremium(lin, w, h, { brightness: a.brillo || 0, contrast: a.contraste || 0, protect: 100, pivot: "auto", lineal: true, p3 });
}
