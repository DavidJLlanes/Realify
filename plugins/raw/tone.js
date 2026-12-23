import { linearReader } from './source.js';
import { displayLight } from './profile.js';
// Shared tonal model. GPU and export consume the same high precision gain LUT.
// Contrast acts in perceptual lightness; zone controls smoothly change log odds.
export const LUT_SIZE=4096;
export const toLinear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
export const toSrgb=x=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055;
export const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export const toneKey=(s,head=1,profile=null)=>[s.exposure,s.contrast,s.shadows,s.highlights,s.whites,s.blacks,s.dehaze,head,profile?profile.key+profile.curve[40]+profile.curve[110]:''].join(',');
export function toneLightness(x,s){
  if(x<=0)return 0;
  const exposure=2**(s.exposure||0),linear=toLinear(x);
  // A normalized photographic shoulder approaches white continuously on exposure
  // increases; lowering exposure retains the linear stop relationship.
  x=toSrgb(exposure>=1?linear*exposure/(1+(exposure-1)*linear):linear*exposure);
  if(x>=1)return 1;
  let odds=Math.log(x/(1-x))*2**((s.contrast||0)*.010+(s.dehaze||0)*.003);
  x=1/(1+Math.exp(-odds));
  const shift=(s.shadows||0)*.017*(1-smooth(.04,.68,x))
    +(s.highlights||0)*.017*smooth(.32,.96,x)
    +(s.blacks||0)*.012*(1-smooth(0,.32,x))
    +(s.whites||0)*.012*smooth(.68,1,x)-(s.dehaze||0)*.0025;
  return 1/(1+Math.exp(-(odds+shift*Math.LN2)));
}
/* `head` y `profile` (sólo RAW): la tabla llega hasta la luz máxima de la fuente y parte de la curva del perfil (profile.js). La
   exposición actúa sobre la escena, antes de la curva: bajarla recupera las altas luces reconstruidas. */
export function buildToneLUT(s,head=1,profile=null){
  const lut=new Float32Array(LUT_SIZE);
  if(head!==1||profile){
    const e=2**(s.exposure||0),rest={...s,exposure:0};let prev=0;
    for(let i=1;i<LUT_SIZE;i++){
      const linear=(i/(LUT_SIZE-1))**2*head,output=Math.max(prev,toLinear(toneLightness(toSrgb(Math.min(.9995,displayLight(linear*e,profile))),rest)));
      lut[i]=output/linear;prev=output;
    }
    lut[0]=lut[1];return lut;
  }
  let previous=0;
  for(let i=1;i<LUT_SIZE;i++){
    const linear=(i/(LUT_SIZE-1))**2;
    const output=Math.max(previous,toLinear(toneLightness(toSrgb(linear),s)));
    lut[i]=output/linear;previous=output;
  }
  lut[0]=lut[1];return lut;
}
export function toneGain(luminance,lut,head=1){
  const index=Math.sqrt(Math.max(0,Math.min(1,luminance/head)))*(LUT_SIZE-1),lo=Math.floor(index),t=index-lo;
  return lut[lo]*(1-t)+lut[Math.min(lo+1,LUT_SIZE-1)]*t;
}
const WB_PRESETS={camera:[1,1,1],daylight:[1,1,1],cloudy:[1.08,1,.92],shade:[1.16,1,.84],tungsten:[.72,1,1.35],fluorescent:[.92,.92,1.18],flash:[1.04,1,.97]};
const wbBase=s=>s.wb==='auto'?(s.autoWb||[1,1,1]):(WB_PRESETS[s.wb]||WB_PRESETS.camera);
export function wbGains(s){
  const base=wbBase(s);
  const warm=(s.temperature||0)/100,tint=(s.tint||0)/100;
  const gain=[base[0]*2**(warm*.55+tint*.15),base[1]*2**(-tint*.3),base[2]*2**(-warm*.55+tint*.15)];
  const norm=.2126*gain[0]+.7152*gain[1]+.0722*gain[2];
  return gain.map(v=>v/norm);
}
/* Cuentagotas de punto blanco: temperatura y matiz que dejan NEUTRO el
   color `rgb` (luz lineal, el mismo espacio al que se aplican las
   ganancias: vale para el revelado de siempre y para el Premium), sin
   tocar el preajuste de balance elegido. Deshace exactamente wbGains:
     r·base_r·2^(.55w+.15t) = b·base_b·2^(−.55w+.15t)  →  w
     g·base_g·2^(−.3t) = √(R·B)                         →  t
   `limited` avisa si hizo falta más de ±100 y se ha recortado. */
export function wbFromNeutral(rgb,s){
  const base=wbBase(s),L=v=>Math.log2(Math.max(v,1e-6));
  const lr=L(rgb[0]*base[0]),lg=L(rgb[1]*base[1]),lb=L(rgb[2]*base[2]);
  const w=(lb-lr)/1.1,t=(lg-(lr+lb)/2)/.45;
  const temperature=Math.round(w*100),tint=Math.round(t*100);
  const clamp=v=>Math.max(-100,Math.min(100,v));
  return {wb:s.wb,temperature:clamp(temperature),tint:clamp(tint),limited:Math.abs(temperature)>100||Math.abs(tint)>100};
}
/* Igual, pero si con el preajuste actual no basta el recorrido de
   Temperatura/Matiz (una bombilla, una sombra muy azul), prueba los
   demás preajustes y se queda con el que necesita menos corrección. */
export function wbPickNeutral(rgb,s){
  const first=wbFromNeutral(rgb,s);
  if(!first.limited)return first;
  let best=first,score=Infinity;
  for(const wb of ['camera','auto','daylight','cloudy','shade','tungsten','fluorescent','flash']){
    const r=wbFromNeutral(rgb,{...s,wb}),raw=wbFromNeutralRaw(rgb,{...s,wb}),sc=Math.max(Math.abs(raw[0]),Math.abs(raw[1]));
    if(sc<score){score=sc;best=r;}
  }
  return best;
}
function wbFromNeutralRaw(rgb,s){
  const base=wbBase(s),L=v=>Math.log2(Math.max(v,1e-6));
  const lr=L(rgb[0]*base[0]),lg=L(rgb[1]*base[1]),lb=L(rgb[2]*base[2]);
  return [(lb-lr)/1.1*100,(lg-(lr+lb)/2)/.45*100];
}
export function autoWhiteBalance(source){
  let pixels,width,height,channels=4,linear=false,read=null;
  if(source.data){({data:pixels,width,height}=source);channels=source.channels||3;linear=true;read=linearReader(source);}
  else{
    const c=typeof document==='undefined'?new OffscreenCanvas(64,64):document.createElement('canvas');c.width=c.height=64;
    const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,0,0,64,64);pixels=ctx.getImageData(0,0,64,64).data;width=height=64;
  }
  const sums=[0,0,0];let count=0;
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const i=(Math.min(height-1,Math.floor((y+.5)*height/64))*width+Math.min(width-1,Math.floor((x+.5)*width/64)))*channels;
    const rgb=[0,1,2].map(k=>linear?read(i+(channels===1?0:k)):toLinear(pixels[i+k]/255));
    const l=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
    if(l<.02||l>.85||Math.max(...rgb)>.98)continue;
    rgb.forEach((v,k)=>sums[k]+=v);count++;
  }
  if(!count)return [1,1,1];const mean=(sums[0]+sums[1]+sums[2])/3;
  return sums.map(v=>Math.max(.65,Math.min(1.55,mean/Math.max(v,1e-6))));
}
