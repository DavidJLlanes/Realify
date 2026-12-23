import { buildToneLUT, toneGain, wbGains, toLinear } from './tone.js';
import { isLinearSource, linearReader, toOutputMatrix, headOf } from './source.js';
import { wbMatrix, wbCombined } from './camera.js';
import { profileOf } from './profile.js';
import { lookTable, applyLook } from './look.js';
import { outSpaceOf } from './premium/core.js';
import { normalize } from './state.js';
import { renderPremiumCanvas } from './premium/render.js';
const clamp = value => Math.max(0, Math.min(255, value));
const srgbToLinear = value => {
  value /= 255; return value <= .04045 ? value / 12.92 : Math.pow((value + .055) / 1.055, 2.4);
};
const LINEAR = Float32Array.from({length:256},(_,i)=>srgbToLinear(i));
const linearToSrgb = value => 255 * (value <= .0031308 ? 12.92 * value : 1.055 * Math.pow(value, 1 / 2.4) - .055);
const grainAt = (x, y) => {
  let value=(Math.imul(x,374761393)+Math.imul(y,668265263))>>>0;
  value=Math.imul(value^(value>>>13),1274126177)>>>0;
  return ((value^(value>>>16))&255)/255-.5;
};

const copy = source => {
  const canvas = typeof document === "undefined" ? new OffscreenCanvas(source.width, source.height) : document.createElement("canvas"); canvas.width = source.width; canvas.height = source.height;
  canvas.getContext("2d", { willReadFrequently:true }).drawImage(source, 0, 0); return canvas;
};

const blur = (data, width, height, radius) => {
  if(radius < 1) return data;
  const out = new Uint8ClampedArray(data.length), r = Math.min(4, Math.max(1, Math.round(radius)));
  // Sliding vertical sums: O(pixels), independent of the neighbourhood area.
  // Only three scanlines of sums are needed instead of another full image.
  const sums=new Float64Array(width*3);
  const addRow=(y,sign)=>{for(let x=0;x<width;x++){const i=(y*width+x)*4,j=x*3;sums[j]+=sign*data[i];sums[j+1]+=sign*data[i+1];sums[j+2]+=sign*data[i+2];}};
  for(let y=0;y<=Math.min(r,height-1);y++)addRow(y,1);
  for(let y=0;y<height;y++){
    const rows=Math.min(height-1,y+r)-Math.max(0,y-r)+1;
    let rr=0,gg=0,bb=0;
    for(let x=0;x<=Math.min(r,width-1);x++){rr+=sums[x*3];gg+=sums[x*3+1];bb+=sums[x*3+2];}
    for(let x=0;x<width;x++){
      const n=rows*(Math.min(width-1,x+r)-Math.max(0,x-r)+1),i=(y*width+x)*4;
      out[i]=rr/n;out[i+1]=gg/n;out[i+2]=bb/n;out[i+3]=data[i+3];
      if(x-r>=0){const j=(x-r)*3;rr-=sums[j];gg-=sums[j+1];bb-=sums[j+2];}
      if(x+r+1<width){const j=(x+r+1)*3;rr+=sums[j];gg+=sums[j+1];bb+=sums[j+2];}
    }
    if(y-r>=0)addRow(y-r,-1);
    if(y+r+1<height)addRow(y+r+1,1);
  }
  return out;
};

export function renderPhoto(source, settings, { preview = false, region = null } = {}) {
  settings=normalize(settings);
  // Revelado Premium: flujo de escena en coma flotante (plugins/raw/premium/)
  if(settings.premium)return renderPremiumCanvas(source,settings,{region});
  const linear=isLinearSource(source),sw=source.width,sh=source.height;
  if(region&&!linear)throw new Error('El renderizado por franjas requiere datos RAW lineales');
  const ox=region?.x||0,oy=region?.y||0,w=region?.width||sw,h=region?.height||sh;
  const canvas=typeof document==='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  // Salida en Display P3 (sólo RAW): lienzo, datos y matriz de Rec.2020 → P3 (los mandos son los de siempre; ver plugins/raw/README.md)
  const space=linear?outSpaceOf(settings):'srgb',conv=linear?toOutputMatrix(source,space):null;
  const ctx=canvas.getContext('2d',{willReadFrequently:true,colorSpace:space,forceSrgb:space==='srgb'&&linear});
  if(!linear)ctx.drawImage(source,0,0);
  const image=linear?ctx.createImageData(w,h):ctx.getImageData(0,0,w,h),data=image.data;
  const input=linear?source.data:new Uint8ClampedArray(data),channels=linear?source.channels:4,scale=source.scale||65535;
  const head=linear?headOf(source):1,profile=linear?profileOf(settings,source):null,lut=buildToneLUT(settings,head,profile),look=lookTable(settings),lk=[0,0,0];
  const wbm=wbCombined(wbGains(settings),linear?wbMatrix(settings,source.camera,'srgb'):null),sat=(1+settings.saturation/100)*(profile?.sat||1),vibrance=settings.vibrance/100;
  const angle=settings.hue*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle),max=Math.max(sw,sh),ca=settings.ca*.000015;
  // Luz lineal real: los datos de LibRaw llevan la curva BT.709 (ver source.js › linearReader)
  const read=linear?linearReader(source):null;
  const raw3=(x,y)=>{const i=(y*sw+x)*channels;return channels===1?[read(i),read(i),read(i)]:[read(i),read(i+1),read(i+2)];};
  const component=(x,y,k)=>{
    if(conv){const v=raw3(x,y);return Math.max(0,conv[k][0]*v[0]+conv[k][1]*v[1]+conv[k][2]*v[2]);}
    const i=(y*sw+x)*channels+(channels===1?0:k);return linear?read(i):LINEAR[input[i]];};
  const sample=(x,y,k)=>{
    x=Math.max(0,Math.min(sw-1,x));y=Math.max(0,Math.min(sh-1,y));
    const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(sw-1,x0+1),y1=Math.min(sh-1,y0+1),tx=x-x0,ty=y-y0;
    // Interpolate encoded RGB for raster sources, matching the GPU input texture.
    if(!linear){const value=(xx,yy)=>input[(yy*w+xx)*4+k]/255;return toLinear((value(x0,y0)*(1-tx)+value(x1,y0)*tx)*(1-ty)+(value(x0,y1)*(1-tx)+value(x1,y1)*tx)*ty);}
    return (component(x0,y0,k)*(1-tx)+component(x1,y0,k)*tx)*(1-ty)+(component(x0,y1,k)*(1-tx)+component(x1,y1,k)*tx)*ty;
  };
  for(let y=0; y<h; y++) for(let x=0; x<w; x++) {
    const i=(y*w+x)*4;
    const gx=x+ox,gy=y+oy;
    let r,g,b;
    if(conv){const v=raw3(gx,gy);r=Math.max(0,conv[0][0]*v[0]+conv[0][1]*v[1]+conv[0][2]*v[2]);g=Math.max(0,conv[1][0]*v[0]+conv[1][1]*v[1]+conv[1][2]*v[2]);b=Math.max(0,conv[2][0]*v[0]+conv[2][1]*v[1]+conv[2][2]*v[2]);}
    else{r=component(gx,gy,0);g=component(gx,gy,1);b=component(gx,gy,2);}
    if(ca){r=sample(gx+(gx+.5-sw/2)*ca,gy+(gy+.5-sh/2)*ca,0);b=sample(gx-(gx+.5-sw/2)*ca,gy-(gy+.5-sh/2)*ca,2);}
    {const r0=r,g0=g,b0=b;r=Math.max(0,wbm[0][0]*r0+wbm[0][1]*g0+wbm[0][2]*b0);g=Math.max(0,wbm[1][0]*r0+wbm[1][1]*g0+wbm[1][2]*b0);b=Math.max(0,wbm[2][0]*r0+wbm[2][1]*g0+wbm[2][2]*b0);}
    const lum=.2126*r+.7152*g+.0722*b,gain=toneGain(lum,lut,head);
    r*=gain;g*=gain;b*=gain;
    const l=Math.max(0,Math.min(1,.2126*r+.7152*g+.0722*b));
    const chroma=(Math.max(r,g,b)-Math.min(r,g,b))/Math.max(Math.max(r,g,b),1e-6);
    const saturation=sat*(1+vibrance*(1-chroma)*.75);
    r=l+(r-l)*saturation;g=l+(g-l)*saturation;b=l+(b-l)*saturation;
    if(angle){const cb=(b-l)/1.8556,cr=(r-l)/1.5748;r=l+1.5748*(cr*cos-cb*sin);b=l+1.8556*(cr*sin+cb*cos);g=(l-.2126*r-.0722*b)/.7152;}
    // Compress chroma towards the same luminance instead of clipping channels.
    const hi=Math.max(r,g,b)-l,lo=Math.min(r,g,b)-l;
    const gamut=Math.min(1,hi>0?(1-l)/hi:1,lo<0?-l/lo:1);
    r=l+(r-l)*gamut;g=l+(g-l)*gamut;b=l+(b-l)*gamut;
    if(look){applyLook(look,linearToSrgb(Math.max(0,r))/255,linearToSrgb(Math.max(0,g))/255,linearToSrgb(Math.max(0,b))/255,lk);r=toLinear(lk[0]);g=toLinear(lk[1]);b=toLinear(lk[2]);}
    const dx=(gx-sw/2)/(max/2), dy=(gy-sh/2)/(max/2), edge=Math.min(1, dx*dx+dy*dy);
    const vig=2**(-(settings.vignette-settings.lensVignette)/100*Math.pow(edge,1.3)*2.8);   // paso a paso (EV) en la esquina: −100 = 2,8 EV; igual que el sombreador de gpu-preview.js
    const n=grainAt(gx,gy)*settings.grain/100*.035*(1-l*l)*255;
    data[i]=clamp(linearToSrgb(Math.max(0,r*vig))+n);data[i+1]=clamp(linearToSrgb(Math.max(0,g*vig))+n);data[i+2]=clamp(linearToSrgb(Math.max(0,b*vig))+n);data[i+3]=linear?255:input[i+3];
  }
  const detail=Math.max(Math.abs(settings.clarity||0),Math.abs(settings.texture||0),settings.sharpen||0,settings.noise||0,settings.colorNoise||0);
  if(detail) {
    // Both neighbourhoods are computed before writing. Each output pixel
    // only reads its own original channels, so a full original copy is
    // unnecessary. Skip neighbourhoods unused by the selected controls.
    const original=data;
    const fine=settings.sharpen||settings.texture?blur(original,w,h,1):original;
    const soft=settings.noise||settings.colorNoise||settings.clarity?blur(original,w,h,2):original;
    for(let i=0;i<data.length;i+=4){
      const l=(.2126*original[i]+.7152*original[i+1]+.0722*original[i+2])/255;
      const f=(.2126*fine[i]+.7152*fine[i+1]+.0722*fine[i+2])/255;
      const b=(.2126*soft[i]+.7152*soft[i+1]+.0722*soft[i+2])/255;
      const gate=Math.exp(-(((l-b)/.08)**2)),noise=settings.noise/100*.8*gate,colorNoise=settings.colorNoise/100*.95*gate;
      const edge=l-f,sharp=Math.sign(edge)*Math.max(0,Math.abs(edge)-.003)*settings.sharpen/100;
      const local=sharp+edge*settings.texture/100*.35+(l-b)*settings.clarity/100*.6*4*l*(1-l);
      const target=l+(b-l)*noise+Math.max(-.08,Math.min(.08,local));
      for(let c=0;c<3;c++){const chroma=original[i+c]/255-l,softChroma=soft[i+c]/255-b;data[i+c]=clamp((target+chroma+(softChroma-chroma)*colorNoise)*255);}
    }
  }
  ctx.putImageData(image,0,0); return canvas;
}

export function histogram(source) {
  const canvas=copy(source), data=canvas.getContext("2d",{willReadFrequently:true}).getImageData(0,0,canvas.width,canvas.height).data;
  const bins=Array.from({length:256},()=>0); for(let i=0;i<data.length;i+=4) bins[Math.round(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])]++;
  const top=Math.max(1,...bins); return bins.map(v=>v/top);
}
