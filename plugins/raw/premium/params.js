/* ═══════════════════════════════════════════════════════════════
   REVELADO PREMIUM · PARÁMETROS
   Traduce los ajustes del revelador a las cifras que consumen por igual la GPU (gpu.js) y la CPU (cpu.js).
   Entradas: ajustes normalizados, ganancias relativas (tone.js › wbGains) y la fuente (datos de cámara y perfil).
   Salidas:  premiumParams(...). Sin DOM.
   ═══════════════════════════════════════════════════════════════ */
import { Y2020, OUT_SPACES, outSpaceOf, epsFine, epsChroma } from "./core.js";
import { wbMatrix, wbCombined } from "../camera.js";
import { profileOf, sceneCurve } from "../profile.js";
import { lookTable } from "../look.js";

/* ── parámetros derivados de los ajustes ─────────────────────── */
/* `wb` son las ganancias relativas de siempre (tone.js › wbGains),
   renormalizadas con la luminancia de Rec.2020 para que el balance no
   cambie el brillo. */
export function premiumParams(s, wb, source = null){
  /* RAW con datos de cámara: balance en kelvin como matriz (camera.js) y curva del perfil (profile.js). `wb` queda como el blanco
     resultante por canal, que es lo que necesita la fusión HDR. */
  const M = wbMatrix(s, source?.camera, "rec2020"), profile = profileOf(s, source);
  const wbm = wbCombined(wb, M);
  if(M) wb = wbm.map(r => r[0] + r[1] + r[2]);
  const norm = Y2020[0] * wb[0] + Y2020[1] * wb[1] + Y2020[2] * wb[2];
  const space = outSpaceOf(s);
  return {
    space, out: OUT_SPACES[space],
    wb: wb.map(v => v / norm),
    wbm: wbm.map(r => r.map(v => v / norm)),
    curve: sceneCurve(profile), look: lookTable(s),
    exposure: 2 ** (s.exposure || 0),
    noise: (s.noise || 0) / 100, colorNoise: (s.colorNoise || 0) / 100,
    epsFine: epsFine(s.noise || 0), epsChroma: epsChroma(s.colorNoise || 0),
    dehaze: (s.dehaze || 0) / 100,
    shadows: (s.shadows || 0) / 100, highlights: (s.highlights || 0) / 100,
    clarity: (s.clarity || 0) / 100, texture: (s.texture || 0) / 100, sharpen: (s.sharpen || 0) / 100,
    contrast: 1.1 * 2 ** ((s.contrast || 0) / 100 * 0.8),
    white: (s.whites || 0) / 100 * 0.6,           // desplazamiento del punto blanco, en EV
    blacks: (s.blacks || 0) / 100 * 0.04,
    saturation: (1 + (s.saturation || 0) / 100) * (profile && Math.abs(profile.sat - 1) > 0.02 ? profile.sat : 1), vibrance: (s.vibrance || 0) / 100,
    hue: (s.hue || 0) * Math.PI / 180,
    lensVignette: (s.lensVignette || 0) / 100, vignette: (s.vignette || 0) / 100,
    ca: (s.ca || 0) * 0.000015, grain: (s.grain || 0) / 100
  };
}
