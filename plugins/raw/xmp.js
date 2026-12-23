/* ═══════════════════════════════════════════════════════════════
   REVELADOR RAW · AJUSTES DE LIGHTROOM / CAMERA RAW (.xmp)
   Lee los ajustes de revelado (espacio de nombres «crs») de un .xmp suelto, de un preajuste .xmp de Lightroom o del XMP que lleve dentro un
   DNG, JPEG o TIFF, y los traduce a los mandos del revelador. Lo que no tiene deslizador (curvas, mezclador HSL, blanco y negro, gradación)
   va a `look` (look.js).
   Entradas: readXmp(file) → texto; parseXmp(texto) → campos; toSettings(campos, { raw }) → { patch, applied, skipped }.
   Límites:  aproximado: los algoritmos son los de Realify, no los de Adobe. No se trasladan máscaras, recorte, geometría, borrados ni
   perfiles creativos: se informa de lo que había y no se ha pasado. Usa DOMParser (hilo principal).
   ═══════════════════════════════════════════════════════════════ */
const CRS = "http://ns.adobe.com/camera-raw-settings/1.0/", RDF = "http://www.w3.org/1999/02/22-rdf-syntax-ns#";
const COLORS = ["Red", "Orange", "Yellow", "Green", "Aqua", "Blue", "Purple", "Magenta"];

/** Texto XMP de un archivo: el propio .xmp o el paquete que lleve dentro. */
export async function readXmp(file) {
  if (file.size > 300 * 1024 * 1024) throw new Error("El archivo es demasiado grande");
  const u8 = new Uint8Array(await file.arrayBuffer()), find = (s, from = 0, end = u8.length) => { const n = s.length, c0 = s.charCodeAt(0); for (let i = u8.indexOf(c0, from); i >= 0 && i + n <= end; i = u8.indexOf(c0, i + 1)) { let k = 1; while (k < n && u8[i + k] === s.charCodeAt(k)) k++; if (k === n) return i; } return -1; };
  for (let from = 0; ;) {                                       // el primero que lleve ajustes de revelado (un DNG puede traer varios paquetes)
    const a = find("<x:xmpmeta", from); if (a < 0) break;
    const b = find("</x:xmpmeta>", a); if (b < 0) break;
    const t = new TextDecoder().decode(u8.subarray(a, b + 12)); if (t.includes("camera-raw-settings")) return t;
    from = b + 12;
  }
  const text = u8.length < 8e6 ? new TextDecoder().decode(u8) : "";
  if (text.includes("camera-raw-settings") && text.includes("<rdf:RDF")) return text.slice(text.indexOf("<rdf:RDF"), text.indexOf("</rdf:RDF>") + 10).replace("<rdf:RDF", text.includes("xmlns:rdf=") ? "<rdf:RDF" : `<rdf:RDF xmlns:rdf="${RDF}"`);
  throw new Error("Ese archivo no contiene ajustes de revelado de Lightroom o Camera Raw");
}

/** Campos crs: { nombre: texto | [textos] | true (estructura) }. Sólo los del propio documento, no los de un perfil creativo anidado. */
export function parseXmp(text) {
  const xml = new DOMParser().parseFromString(text.trim(), "application/xml");
  if (xml.querySelector("parsererror")) throw new Error("El .xmp está dañado o no se puede leer");
  const root = xml.getElementsByTagNameNS(RDF, "RDF")[0], out = {};
  for (const d of root ? [...root.children].filter(e => e.localName === "Description") : []) {
    for (const a of d.attributes) if (a.namespaceURI === CRS) out[a.localName] = a.value;
    for (const e of d.children) if (e.namespaceURI === CRS) {
      const list = [...e.children].find(c => ["Seq", "Bag", "Alt"].includes(c.localName));
      if (list) { const li = [...list.children]; out[e.localName] = li.some(x => x.children.length || x.attributes.length > 1) ? li.length > 0 : li.map(x => x.textContent.trim()); if (e.localName === "Look") out.Look = true; }
      else out[e.localName] = e.children.length || e.attributes.length ? true : e.textContent.trim();
    }
  }
  if (!Object.keys(out).length) throw new Error("Ese archivo no contiene ajustes de revelado de Lightroom o Camera Raw");
  return out;
}

/**
 * Traduce los campos a ajustes del revelador. `raw`: la foto es un RAW con datos de cámara (temperatura en kelvin).
 * Sólo se tocan los mandos que el .xmp define: un preajuste parcial respeta el resto.
 */
export function toSettings(c, { raw = false } = {}) {
  const patch = {}, applied = [], skipped = [], has = k => c[k] !== undefined && c[k] !== "", num = (...ks) => { for (const k of ks) if (has(k) && typeof c[k] === "string" && Number.isFinite(parseFloat(c[k]))) return parseFloat(c[k]); return null; };
  const yes = k => /^true$/i.test(String(c[k])), lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const put = (label, key, v, f = 1, a = -100, b = 100) => { if (v === null) return; patch[key] = +lim(v * f, a, b).toFixed(2); if (v) applied.push(label); };

  // Balance de blancos
  const T = num("Temperature"), tint = num("Tint"), wb = c.WhiteBalance;
  if (raw && wb === "As Shot") patch.wbRaw = "camera";
  else if (raw && wb === "Auto") patch.wbRaw = "auto";
  else if (raw && T !== null && T >= 1000) { patch.wbRaw = "custom"; patch.kelvin = lim(T, 2000, 12000); patch.kelvinTint = lim(tint || 0, -150, 150); applied.push("balance de blancos"); if (T > 12000) skipped.push("temperatura por encima de 12 000 K"); }
  else if (!raw) { const it = num("IncrementalTemperature"), ii = num("IncrementalTint"); if (it || ii) { put("balance de blancos", "temperature", it || 0, 0.8); patch.tint = lim((ii || 0) * 0.8, -100, 100); } else if (T !== null && T >= 1000 && wb !== "As Shot") skipped.push("temperatura en kelvin (sólo en RAW)"); }

  // Luz, presencia y color. Los factores igualan la fuerza de nuestros mandos, algo distinta de la de Adobe.
  put("exposición", "exposure", num("Exposure2012", "Exposure"), 1, -5, 5);
  put("contraste", "contrast", num("Contrast2012", "Contrast"), 0.7);
  put("altas luces", "highlights", num("Highlights2012"));
  put("sombras", "shadows", num("Shadows2012"));
  put("blancos", "whites", num("Whites2012"));
  put("negros", "blacks", num("Blacks2012"));
  if (num("Highlights2012") === null && num("HighlightRecovery")) put("altas luces", "highlights", -num("HighlightRecovery"));
  if (num("Shadows2012") === null && num("FillLight")) put("sombras", "shadows", num("FillLight"));
  put("textura", "texture", num("Texture"));
  put("claridad", "clarity", num("Clarity2012", "Clarity"));
  put("neblina", "dehaze", num("Dehaze"));
  put("intensidad", "vibrance", num("Vibrance"));
  put("saturación", "saturation", num("Saturation"));
  // Detalle, óptica y efectos
  put("enfoque", "sharpen", num("Sharpness"), 0.7, 0, 100);
  put("ruido", "noise", num("LuminanceSmoothing"), 0.8, 0, 100);
  put("ruido de color", "colorNoise", num("ColorNoiseReduction"), 1, 0, 100);
  put("grano", "grain", num("GrainAmount"), 0.7, 0, 100);
  put("viñeta", "vignette", num("PostCropVignetteAmount"), -1);
  if (raw && num("LensProfileEnable") !== null) { patch.lensProfile = num("LensProfileEnable") === 1; if (patch.lensProfile) applied.push("perfil de lente"); }
  put("viñeteo de lente", "lensVignette", num("VignetteAmount", "LensManualVignetteAmount"));
  if (raw && typeof c.CameraProfile === "string") patch.profile = /^camera /i.test(c.CameraProfile) ? "camera" : "standard";

  // Curvas, mezclador, blanco y negro y gradación → look.js
  const look = {}, points = k => Array.isArray(c[k]) ? c[k].map(p => p.split(",").map(Number)).filter(p => p.length === 2 && p.every(Number.isFinite)) : null;
  const line = p => !p || p.length < 2 || p.every(q => Math.abs(q[0] - q[1]) < 0.5);
  for (const [k, s] of [["curve", ""], ["curveR", "Red"], ["curveG", "Green"], ["curveB", "Blue"]]) { const p = points(`ToneCurvePV2012${s}`) || (s ? null : points("ToneCurve")); if (!line(p)) look[k] = p; }
  const zone = n => num(`Parametric${n}`) || 0;
  if (["Shadows", "Darks", "Lights", "Highlights"].some(zone)) look.param = { shadows: zone("Shadows"), darks: zone("Darks"), lights: zone("Lights"), highlights: zone("Highlights"), splits: [num("ParametricShadowSplit") ?? 25, num("ParametricMidtoneSplit") ?? 50, num("ParametricHighlightSplit") ?? 75] };
  if (look.curve || look.curveR || look.curveG || look.curveB || look.param) applied.push("curva de tonos");
  const eight = p => COLORS.map(n => num(p + n) || 0), hsl = { h: eight("HueAdjustment"), s: eight("SaturationAdjustment"), l: eight("LuminanceAdjustment") }, bn = yes("ConvertToGrayscale") || /monochrome|b&w/i.test(String(c.Treatment || ""));
  if (bn) { look.gray = eight("GrayMixer"); applied.push("blanco y negro"); }
  else if ([...hsl.h, ...hsl.s, ...hsl.l].some(Boolean)) { look.hsl = hsl; applied.push("mezclador de color"); }
  const z = (h, s, l) => ({ hue: num(h) || 0, sat: num(s) || 0, lum: num(l) || 0 });
  const grade = { shadow: z("SplitToningShadowHue", "SplitToningShadowSaturation", "ColorGradeShadowLum"), mid: z("ColorGradeMidtoneHue", "ColorGradeMidtoneSat", "ColorGradeMidtoneLum"), high: z("SplitToningHighlightHue", "SplitToningHighlightSaturation", "ColorGradeHighlightLum"), global: z("ColorGradeGlobalHue", "ColorGradeGlobalSat", "ColorGradeGlobalLum"), blend: num("ColorGradeBlending") ?? 50, balance: num("SplitToningBalance") || 0 };
  if (["shadow", "mid", "high", "global"].some(k => grade[k].sat || grade[k].lum)) { look.grade = grade; applied.push("gradación de color"); }
  const mentions = Object.keys(c).some(k => /^(ToneCurve|Parametric|HueAdj|SaturationAdj|LuminanceAdj|GrayMixer|SplitToning|ColorGrade|ConvertToGray)/.test(k));
  if (Object.keys(look).length) { patch.look = look; patch.lookOn = true; } else if (mentions) patch.look = null;

  // Lo que había y no se traslada
  const some = (label, ...ks) => { if (ks.some(k => c[k] === true || (Array.isArray(c[k]) && c[k].length))) skipped.push(label); };
  some("máscaras y ajustes locales", "MaskGroupBasedCorrections", "GradientBasedCorrections", "CircularGradientBasedCorrections", "PaintBasedCorrections");
  some("borrados y pecas", "RetouchAreas", "RetouchInfo"); some("ojos rojos", "RedEyeInfo");
  if (yes("HasCrop") && [["CropTop", 0], ["CropLeft", 0], ["CropBottom", 1], ["CropRight", 1], ["CropAngle", 0]].some(([k, d]) => Math.abs((num(k) ?? d) - d) > 1e-4)) skipped.push("recorte y giro");
  if (["PerspectiveVertical", "PerspectiveHorizontal", "PerspectiveRotate", "PerspectiveUpright", "LensManualDistortionAmount"].some(num)) skipped.push("geometría");
  if (["RedHue", "RedSaturation", "GreenHue", "GreenSaturation", "BlueHue", "BlueSaturation", "ShadowTint"].some(num)) skipped.push("calibración");
  if (c.Look === true) skipped.push("perfil creativo");
  if (["DefringePurpleAmount", "DefringeGreenAmount"].some(num)) skipped.push("eliminar halo");
  if (["PointColors"].some(k => Array.isArray(c[k]) && c[k].length)) skipped.push("color de punto");
  return { patch, applied: [...new Set(applied)], skipped };
}
