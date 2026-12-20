/* ═══════════════════════════════════════════════════════════════
   VIBRANCE PREMIUM · motor (sin DOM)
   Saturación y vibrance en OKLab, COMPARTIDOS por «Vibrance» de Realify Pro (modo Premium 👑) y por el paso de color de Realify Basic.
   · Saturación: multiplica el croma por igual en todos los colores.
   · Vibrance: sube más el croma de los colores apagados (peso = 1 − croma/0,18) y protege la piel (matiz 20–80°, croma 0,03–0,16).
     En negativo apaga más los colores vivos que los apagados.
   Entradas: factorCroma(lab, sat, vib) → multiplicador del croma · vibrancePremium(data, { vibrance, saturation }, { fast, escala, p3 }).
   Salidas: vibrancePremium modifica data RGBA de 8 bits (luz lineal, mapeo de gama y tramado de applyColorMap).
   Límites: `escala` = fuerza de vibrance a 100 (Basic 0,45; Pro 0,9).
   ═══════════════════════════════════════════════════════════════ */
import { applyColorMap, toLab, toRgb, DEC } from "./premiumcolor.js";

export const CROMA_REF = 0.18;

/** Multiplicador del croma (a, b de OKLab) para saturación `sat` (1 = igual) y vibrance `vib` (ya escalado, −1..1 aprox.). */
export function factorCroma(lab, sat, vib){
  const C = Math.hypot(lab[1], lab[2]), hue = Math.atan2(lab[2], lab[1]) * 180 / Math.PI;
  const piel = hue > 20 && hue < 80 && C > 0.03 && C < 0.16 ? 0.5 : 1;     // la piel se protege
  const peso = vib > 0 ? Math.max(0, 1 - C / CROMA_REF) : 0.5 + 0.5 * Math.min(1, C / CROMA_REF);
  return sat * (1 + vib * peso * piel);
}

/* OKLab está definido sobre las primarias sRGB. Con un color en Display P3 se pasa antes a sRGB lineal (puede salir de 0..1; OKLab
   lo admite) y se vuelve a P3 al final: así el matiz y el croma son los de verdad y la protección de la piel acierta. */
const P3_A_SRGB = [1.2249401, -0.2249404, 0, -0.0420569, 1.0420571, 0, -0.0196376, -0.0786361, 1.0982735];
const SRGB_A_P3 = [0.8224621, 0.1775380, 0, 0.0331941, 0.9668058, 0, 0.0170827, 0.0723974, 0.9105199];
const por = (M, r, g, b, o) => { o[0] = M[0] * r + M[1] * g + M[2] * b; o[1] = M[3] * r + M[4] * g + M[5] * b; o[2] = M[6] * r + M[7] * g + M[8] * b; };

/** Aplica saturación y vibrance (−100..100 ambas) a una luz lineal r, g, b; escribe el resultado lineal en `rgb`. p3 = el color está en Display P3. */
export function saturaOKLab(r, g, b, sat, vib, lab, rgb, p3 = false){
  r = Math.max(0, r); g = Math.max(0, g); b = Math.max(0, b);
  if(p3){ por(P3_A_SRGB, r, g, b, rgb); r = rgb[0]; g = rgb[1]; b = rgb[2]; }
  toLab(r, g, b, lab);
  const k = factorCroma(lab, sat, vib);
  toRgb(lab[0], lab[1] * k, lab[2] * k, rgb);
  if(p3) por(SRGB_A_P3, rgb[0], rgb[1], rgb[2], rgb);
}

export function vibrancePremium(data, p, { fast = false, escala = 0.9, p3 = false } = {}){
  const sat = 1 + (p.saturation || 0) / 100, vib = (p.vibrance || 0) / 100 * escala, lab = [0, 0, 0];
  if(sat === 1 && !vib) return;
  const [wr, wg, wb] = p3 ? [0.22897456, 0.69173852, 0.07928691] : [0.2126, 0.7152, 0.0722];
  applyColorMap(data, (R, G, B, rgb) => {
    saturaOKLab(DEC[R], DEC[G], DEC[B], sat, vib, lab, rgb, p3);
    const Y = wr * rgb[0] + wg * rgb[1] + wb * rgb[2];
    return Y < 0 ? 0 : Y > 1 ? 1 : Y;
  }, { fast });
}
