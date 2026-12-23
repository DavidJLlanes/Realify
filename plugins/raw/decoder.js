import LibRaw from "./vendor/libraw-wasm/dist/index.js";
import { linearSource, resizeLinear } from './source.js';
import { cameraOf } from './camera.js';
import { matchCamera } from './profile.js';
import { premiumEngine, PREMIUM_OUTPUT_COLOR, RAW_BASE_EV, outSpaceOf } from './premium/core.js';
export { RAW_EXTENSIONS, isRawFile } from "../../js/io/raw-formats.js";

const drawData = image => {
  if(!image?.data || !image?.width || !image?.height) throw new Error("LibRaw no devolvió píxeles revelados");
  const pixels=image.width*image.height, source=image.data;
  /* LibRaw-Wasm devuelve RGB (3 componentes), mientras Canvas ImageData
     exige RGBA. Las miniaturas bitmap también pueden llegar con RGB. */
  const channels=image.colors || Math.round(source.length/pixels);
  if(![1,3,4].includes(channels) || source.length<pixels*channels) throw new Error("LibRaw devolvió un formato de píxel no compatible");
  const is16=source instanceof Uint16Array || image.bits>8;
  const rgba=new Uint8ClampedArray(pixels*4);
  for(let px=0,si=0,di=0;px<pixels;px++,si+=channels,di+=4){
    const value=at=>is16?Math.round(source[si+at]/257):source[si+at];
    if(channels===1) rgba[di]=rgba[di+1]=rgba[di+2]=value(0);
    else { rgba[di]=value(0);rgba[di+1]=value(1);rgba[di+2]=value(2); }
    rgba[di+3]=channels===4?value(3):255;
  }
  const canvas = document.createElement("canvas");
  canvas.width = image.width; canvas.height = image.height;
  canvas.getContext("2d", { willReadFrequently:true }).putImageData(new ImageData(rgba, image.width, image.height), 0, 0);
  return canvas;
};

const listNumbers=value=>{
  if(Array.isArray(value))return value.map(Number);
  if(typeof value!=='string'||!value.trim())return null;
  const values=value.split(/[;,\s]+/).map(Number);
  return values.every(Number.isFinite)?values:null;
};
/* Negro por canal: para LibRaw «automático» es −1000001; un −1 lo toma como un nivel real y, en las cámaras cuyo negro es 0 (muchas
   Nikon), la foto salía negra. Vacío o negativo = automático. */
const BLACK_AUTO=-1000001;
const channelBlack=value=>{const v=listNumbers(value);return [0,1,2,3].map(i=>v&&v[i]>=0?v[i]:BLACK_AUTO);};
const optionalText=value=>typeof value==='string'&&value.trim()?value.trim():null;
/* Premium: Rec.2020, demosaico DHT y margen de altas luces (ver
   premium/core.js › premiumEngine). */
/* Revelado de siempre en Display P3: LibRaw entrega Rec.2020 (sin recortar a sRGB) y el revelado lo pasa a P3 (plugins/raw/pipeline.js, plugins/raw/source.js) */
const wideStandard = settings => !settings.premium && outSpaceOf(settings) === 'display-p3';
const engineSettings = settings => settings.premium ? { ...settings, ...premiumEngine(settings) } : wideStandard(settings) ? { ...settings, outputColor: PREMIUM_OUTPUT_COLOR } : settings;
/* Con las altas luces reconstruidas (modo ≥ 1) LibRaw divide toda la foto por la relación entre el mayor y el menor multiplicador del
   balance para que nada se recorte: sale entre 1 y 1,5 pasos más oscura. `hl` es esa relación, y el revelado la devuelve en coma flotante. */
function highlightScale(settings, metadata){
  if(!(settings.highlight > 0) || settings.noAutoScale || metadata?.is_foveon) return 1;
  const c = metadata?.color_data, valid = m => m && m[0] > 0 && m[1] > 0 && m[2] > 0;
  const m = [listNumbers(settings.userMul), c?.cam_mul, c?.pre_mul].find(valid);
  if(!m) return 1;
  const v = [m[0], m[1], m[2], m[3] > 0 ? m[3] : m[1]].map(Number);
  return Math.max(1, Math.min(8, Math.max(...v) / Math.min(...v)));
}
const sourceMeta = (settings, metadata, camera) => {
  const e = engineSettings(settings);
  return { space: e.outputColor === PREMIUM_OUTPUT_COLOR && (settings.premium || wideStandard(settings)) ? 'rec2020' : 'srgb',
           gain: settings.premium && e.expCorrec && !settings.expCorrec ? 1 / e.expShift : 1,
           base: 2 ** RAW_BASE_EV, hl: highlightScale(e, metadata), camera };
};
const rawOptions = settings => rawOptionsFor(engineSettings(settings));
const rawOptionsFor = settings => ({
  bright: settings.bright,
  threshold: settings.threshold,
  autoBrightThr: settings.autoBrightThr,
  adjustMaximumThr: settings.adjustMaximumThr,
  expShift: settings.expShift,
  expPreser: settings.expPreser,
  halfSize: settings.halfSize,
  fourColorRgb: settings.fourColorRgb,
  // Siempre el balance de la cámara: los demás se calculan sobre él (camera.js, tone.js) sin volver a decodificar
  useCameraWb: true,
  useAutoWb: false,
  useCameraMatrix: settings.useCameraMatrix,
  outputColor: settings.outputColor,
  outputBps: settings.outputBps,
  outputTiff: settings.outputTiff,
  outputFlags: settings.outputFlags,
  userFlip: settings.userFlip,
  userQual: settings.userQual,
  userBlack: settings.userBlack,
  userCblack: channelBlack(settings.userCblack),
  userSat: settings.userSat,
  medPasses: settings.medPasses,
  useFujiRotate: settings.useFujiRotate,
  greenMatching: settings.greenMatching,
  dcbIterations: settings.dcbIterations,
  dcbEnhanceFl: settings.dcbEnhanceFl,
  fbddNoiserd: settings.fbddNoiserd,
  expCorrec: settings.expCorrec,
  noAutoScale: settings.noAutoScale,
  noInterpolation: settings.noInterpolation,
  greybox: listNumbers(settings.greybox), cropbox:listNumbers(settings.cropbox),
  aber:listNumbers(settings.aber), gamm:listNumbers(settings.gamm), userMul:listNumbers(settings.userMul),
  outputProfile: optionalText(settings.outputProfile),
  cameraProfile: optionalText(settings.cameraProfile),
  badPixels: optionalText(settings.badPixels),
  darkFrame: optionalText(settings.darkFrame),
  noAutoBright: settings.noAutoBright ?? true,
  highlight: settings.highlight
});

/* «Corrección de lente por perfil» (plugins/raw/lens.js): sobre los datos lineales, antes del revelado. Sin perfil, el RAW sigue como estaba y se avisa. */
async function lensStep(source, settings, file, metadata){
  if(!settings.lensProfile) return source;
  try{
    const { correctLinearSource } = await import("./lens.js"), { toast, status } = await import("../../js/core/toast.js");
    status("Corrigiendo la lente…");
    const r = await correctLinearSource(source, file, metadata, { onProgress: p => status(`Corrigiendo la lente… ${Math.round(p * 100)} %`) });
    status("");
    toast(r.name ? `Lente corregida antes del revelado · ${r.name}` : "No hay perfil de lente para este RAW: se revela sin corregirla", r.name ? "ok" : "");
    return r.source;
  }catch(err){ console.error(err); return source; }
}

/* Curva y color de la cámara a partir del JPEG incrustado (profile.js › matchCamera). Sin JPEG utilizable, null: se usa el perfil estándar. */
const LOOK_SIDE = 360;
async function thumbPixels(image){
  if(!image?.data) return null;
  let pic = null;
  if(image.format === "bitmap") pic = drawData(image);
  else if(image.format === "jpeg") pic = await createImageBitmap(new Blob([image.data], { type:"image/jpeg" }), { resizeWidth:LOOK_SIDE, resizeQuality:"medium" });
  if(!pic) return null;
  const c = document.createElement("canvas"), k = Math.min(1, LOOK_SIDE / pic.width); c.width = Math.max(1, Math.round(pic.width * k)); c.height = Math.max(1, Math.round(pic.height * k));
  const x = c.getContext("2d", { willReadFrequently:true }); x.drawImage(pic, 0, 0, c.width, c.height); pic.close?.();
  return x.getImageData(0, 0, c.width, c.height).data;
}
function cameraLook(source, jpg){
  if(!jpg) return null;
  const k = Math.min(1, LOOK_SIDE / source.width);
  return matchCamera(resizeLinear(source, Math.max(1, Math.round(source.width * k)), Math.max(1, Math.round(source.height * k)), "premium").data, jpg);
}

export class RawDecoder {
  static async open(file, settings = {}, { thumbnailOnly = false } = {}) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const raw = new LibRaw();
    try {
      /* Transfer directly; reread the File for subsequent engine changes.
         Terminate WASM after decoding instead of retaining its large heap. */
      await raw.open(bytes, rawOptions(settings));
      const metadata = await raw.metadata(true);
      if(thumbnailOnly) return new RawDecoder(file, null, raw, metadata || {}, null);
      const camera = cameraOf(metadata);
      let jpg = null;
      if(camera && settings.profile === "camera") try{ jpg = await thumbPixels(await raw.thumbnailData()); }catch(err){ console.warn("[raw] sin JPEG de la cámara", err?.message || err); }
      let source = linearSource(await raw.imageData(), sourceMeta(settings, metadata, camera));
      raw.dispose();
      if(jpg) camera.look = cameraLook(source, jpg);
      source = await lensStep(source, settings, file, metadata || {});
      const decoder = new RawDecoder(file, null, null, metadata || {}, source);
      decoder.camera = camera;
      return decoder;
    } catch(error) {
      raw.dispose();
      throw new Error(`No se pudo revelar este RAW: ${error?.message || error}`);
    }
  }

  constructor(file, bytes, raw, metadata, canvas) {
    this.file = file; this.bytes = bytes; this.raw = raw;
    this.metadata = metadata; this.source = canvas;
  }

  async renderBase(settings) {
    if(this.closed) throw new Error('Decodificador cerrado');
    const raw = this.raw = new LibRaw();
    try {
      const bytes = new Uint8Array(await this.file.arrayBuffer());
      if(this.closed) throw new Error('Decodificador cerrado');
      await raw.open(bytes, rawOptions(settings));
      return await lensStep(linearSource(await raw.imageData(), sourceMeta(settings, this.metadata, this.camera)), settings, this.file, this.metadata || {});
    } finally {
      raw.dispose();
      if(this.raw === raw) this.raw = null;
    }
  }

  async thumbnail() {
    const image = await this.raw.thumbnailData();
    if (!image?.data) throw new Error("El archivo no incluye una previsualización");
    if (image.format === "bitmap") return drawData(image);
    if (image.format === "jpeg") {
      const bitmap = await createImageBitmap(new Blob([image.data], { type:"image/jpeg" }));
      const canvas = document.createElement("canvas");
      canvas.width = image.width || bitmap.width; canvas.height = image.height || bitmap.height;
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close?.();
      return canvas;
    }
    throw new Error("La previsualización incrustada no es JPEG ni bitmap");
  }

  dispose() { this.closed = true; this.raw?.dispose(); this.raw = null; this.bytes = null; this.source = null; }
}
