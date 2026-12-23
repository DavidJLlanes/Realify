import { GROUPS as TODOS_LOS_GRUPOS, CONTROLS, control, controlsFor as allControlsFor, normalize, valueText } from "./state.js";
import { p3Supported } from "../../js/core/colorspace.js";
// «Espacio de color» (sólo Premium, sólo al revelar un RAW) sólo se ofrece si el navegador trabaja con lienzos Display P3
let offerSpace = false, offer = { raw: false, look: false };
const controlsFor = group => allControlsFor(group).filter(item => (item.key !== "space" || offerSpace) && (!item.only || (item.only === "photo" ? !offer.raw : offer[item.only])));
import { Preview } from "./preview.js";
import { RenderWorker } from "./render-client.js";
import { toast } from "../../js/core/toast.js";
import { autoWhiteBalance, wbPickNeutral, toLinear } from './tone.js';
import { isLinearSource, linearReader } from './source.js';
import { LIGHTS, asShot, neutralToKelvin } from './camera.js';
import { PIPETTE_SVG } from '../../js/ui/kit/wbpick.js';
import { SRGB_TO_2020, outSpaceOf } from './premium/core.js';
import { premiumSwitch, premiumPref, dockPremium } from "../../js/ui/kit/premium.js";
import { outputSharpen, outputSharpen16, tiff16 } from "./premium/output.js";
import { canvasFromHi, hiAllowed } from "../../js/core/hisrc.js";

const canvasCopy = source => {
  const canvas=document.createElement("canvas"); canvas.width=source.width; canvas.height=source.height;
  canvas.getContext("2d",{willReadFrequently:true}).drawImage(source,0,0); return canvas;
};

const metaLine = metadata => {
  const cam=[metadata?.camera_make||metadata?.make,metadata?.camera_model||metadata?.model].filter(Boolean).join(" ");
  const make=cam || "RAW";
  const l=metadata?.lens, lens=typeof l==="string"?l:(l?.Lens||l?.LensModel||l?.makernotes?.Lens||l?.lens||"");
  // (los datos de objetivo de LibRaw son un objeto; antes salía «[object Object]»)
  const iso=metadata?.iso_speed || metadata?.iso || metadata?.common?.real_ISO;
  return [make,lens,iso ? `ISO ${Math.round(iso)}` : ""].filter(Boolean).join(" · ");
};

export function openDeveloper({ title="Revelado fotográfico", source, metadata=null, initial=null, onAccept, onClose=null, onSettingChange=null, outputSize=null, acceptLabel="Abrir en Realify", fileName="revelado", hiSrc=null, sidecar=null }) {
  // «Motor RAW» (LibRaw) sólo existe al revelar un archivo RAW: sobre una foto ya revelada no hay nada que decodificar de nuevo.
  const GROUPS = onSettingChange ? TODOS_LOS_GRUPOS : TODOS_LOS_GRUPOS.filter(([key]) => key !== "motor");
  offerSpace = p3Supported() && isLinearSource(source);
  // RAW con datos de color de la cámara: balance en kelvin y perfil de tono (camera.js, profile.js)
  const camera=isLinearSource(source)?source.camera||null:null, shot=camera?asShot(camera):null;
  const state=normalize(initial), initialState=structuredClone(state), history=[], future=[];
  let workingSource=source, engineTimer=0, engineVersion=0, engineBusy=false, enginePending=null;
  state.autoWb=autoWhiteBalance(source);
  offer={raw:!!camera,look:!!state.look};
  if(shot&&state.wbRaw==='camera'){state.kelvin=shot.kelvin;state.kelvinTint=shot.tint;}
  // Automático: el gris medio de la foto, expresado en kelvin
  const autoShot=camera?neutralToKelvin(state.autoWb.map(v=>1/v),camera,source.space==='rec2020'?'rec2020':'srgb'):null;
  const presetWb=key=>{const v=key==='camera'?[shot.kelvin,shot.tint]:key==='auto'?[autoShot.kelvin,autoShot.tint]:LIGHTS[key];if(v){state.kelvin=v[0];state.kelvinTint=v[1];}};
  if(camera&&state.wbRaw!=='camera'&&state.wbRaw!=='custom')presetWb(state.wbRaw);
  let activeGroup="luz", activeKey="exposure", showingOriginal=false, zoom=1, previewZoom=1, closed=false, accepting=false, histogramTimer=0, finalWorker=null;
  const root=document.createElement("section"); root.id="rawDeveloper"; root.className="raw-developer";
  root.innerHTML=`
    <header class="raw-topbar">
      <button class="raw-cancel" type="button">Cancelar</button>
      <div class="raw-title"><b>${title}</b><span>${metaLine(metadata)}</span></div>
      <div class="raw-actions"><span class="raw-premium-slot"></span><button type="button" data-action="tiff16" class="raw-tiff" hidden title="Guardar el revelado a resolución completa en TIFF de 16 bits por canal">TIFF 16 bits</button><button type="button" data-action="undo" aria-label="Deshacer">↶</button><button type="button" data-action="redo" aria-label="Rehacer">↷</button><button class="primary" type="button" data-action="accept">${acceptLabel}</button></div>
    </header>
    <main class="raw-workspace">
      <aside class="raw-left">
        <div class="raw-hist"><span>Histograma</span><canvas width="256" height="76"></canvas></div>
        <div class="raw-meta"><b>Archivo RAW</b><span>${metaLine(metadata) || "Datos de cámara no disponibles"}</span></div>
      </aside>
      <div class="raw-preview"><canvas></canvas><div class="raw-zoom">100 %</div><button class="raw-wbpick" type="button" aria-pressed="false" title="Cuentagotas de balance de blancos: toca un punto que deba ser blanco o gris neutro" aria-label="Cuentagotas de balance de blancos">${PIPETTE_SVG}</button><button class="raw-fit" type="button" title="Encajar vista">⌗</button><div class="raw-wbpick-hint" hidden>Toca un punto blanco o gris neutro</div></div>
      <aside class="raw-controls"><div class="raw-groups"></div><div class="raw-control-list"></div></aside>
    </main>
    <footer class="raw-mobile-controls">
      <select aria-label="Grupo de revelado" class="raw-mobile-group">${GROUPS.map(([key,label])=>`<option value="${key}">${label}</option>`).join("")}</select>
      <select aria-label="Ajuste" class="raw-mobile-control"></select>
      <div class="raw-mobile-slider"></div>
    </footer>`;
  document.body.appendChild(root);
  const preview=root.querySelector(".raw-preview canvas");
  const hist=root.querySelector(".raw-hist canvas"), histCtx=hist.getContext("2d");
  const list=root.querySelector(".raw-control-list"), groups=root.querySelector(".raw-groups");
  const mobileGroup=root.querySelector(".raw-mobile-group"), mobileControl=root.querySelector(".raw-mobile-control"), mobileSlider=root.querySelector(".raw-mobile-slider");
  const histSample=document.createElement("canvas");histSample.width=128;histSample.height=80;
  const sampleCtx=histSample.getContext("2d",{willReadFrequently:true});
  const drawHist=canvas=>{
    clearTimeout(histogramTimer);
    if(matchMedia("(max-width:900px)").matches)return;
    histogramTimer=setTimeout(()=>{
      if(closed)return;
      sampleCtx.clearRect(0,0,128,80);sampleCtx.drawImage(canvas,0,0,128,80);
      const data=sampleCtx.getImageData(0,0,128,80).data,bins=new Uint32Array(256);
      for(let i=0;i<data.length;i+=4)bins[Math.round(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])]++;
      const top=Math.max(1,...bins),w=hist.width,h=hist.height;histCtx.clearRect(0,0,w,h);histCtx.fillStyle="#9ab7ff";
      bins.forEach((v,i)=>histCtx.fillRect(i,h-v/top*h,1,Math.max(1,v/top*h)));
    },160);
  };
  const renderer=new Preview(preview,source,{onDraw:drawHist,onError:error=>toast(error.message,"err")});
  source=null; // workingSource/renderer own it; don't retain the initial RAW.
  /* Interruptor Premium (corona): mismo revelador, otro motor. En un
     RAW vuelve a revelar con LibRaw en Rec.2020, DHT y margen de altas
     luces; la vista previa cambia al momento con lo que ya hay. */
  const tiffButton=root.querySelector('[data-action=tiff16]');
  const premiumUI=()=>{premium.set(state.premium);root.classList.toggle('is-premium',state.premium);tiffButton.hidden=!(state.premium&&workingSource?.linear);};
  const setPremium=(on,{track=true}={})=>{
    if(accepting||closed||state.premium===on)return;
    if(track)remember();
    state.premium=on;premiumPref.set('raw',on);premiumUI();schedule();
    engineChange(structuredClone(state),{engine:true,key:'premium'});
  };
  const premium=premiumSwitch({checked:state.premium,onChange:on=>setPremium(on)});
  root.querySelector('.raw-premium-slot').replaceWith(premium);
  // Móvil: a la izquierda de la barra de arriba, la del botón de aplicar
  dockPremium(premium,{mobile:sw=>root.querySelector('.raw-topbar').prepend(sw),desktop:sw=>root.querySelector('.raw-actions').prepend(sw)});
  const schedule=()=>{if(closed)return;renderer.update(state,showingOriginal);root.querySelector(".raw-zoom").textContent=`${Math.round(previewZoom*100)} %`;};
  const engineChange=(next,item)=>{
    if(!item.engine||!onSettingChange||closed)return;
    // Premium parte siempre de Rec.2020: cambiar sólo el espacio de salida no obliga a revelar de nuevo con LibRaw
    if(item.key==='space'&&next.premium)return;
    enginePending={next,item,version:++engineVersion};
    clearTimeout(engineTimer);
    const launch=async()=>{
      if(closed||engineBusy||!enginePending)return;
      const pending=enginePending;enginePending=null;engineBusy=true;
      try{
        const result=await onSettingChange(pending.next,pending.item);
        if(result&&pending.version===engineVersion&&!closed){workingSource=result;renderer.setSource(result);schedule();}
      }catch(error){if(!closed)toast(error?.message||"No se pudo actualizar el motor RAW","err");}
      finally{engineBusy=false;if(enginePending&&!closed){clearTimeout(engineTimer);engineTimer=setTimeout(launch,180);}}
    };
    engineTimer=setTimeout(launch,180);
  };
  const remember=()=>{ history.push(structuredClone(state)); if(history.length>50)history.shift(); future.length=0; };
  const setValue=(item,value,{track=false}={})=>{
    if(accepting||closed)return;
    const next=item.type==='choice'?value:Math.max(item.min,Math.min(item.max,+Number(value).toFixed(6)));
    if(state[item.key]===next)return;
    if(track)remember();state[item.key]=next;
    if(item.key==='wbRaw')presetWb(next);
    else if(item.key==='kelvin'||item.key==='kelvinTint')state.wbRaw=state.kelvin===shot?.kelvin&&state.kelvinTint===shot?.tint?'camera':'custom';
    sync(false);schedule();
  };
  // Valor al que vuelve un mando con doble clic: cero, salvo el balance en kelvin, que vuelve al de la toma
  const homeOf=item=>item.key==='kelvin'?shot?.kelvin??5500:item.key==='kelvinTint'?shot?.tint??0:0;
  const groupButtons=()=>{ groups.innerHTML=GROUPS.map(([key,label])=>`<button type="button" class="${key===activeGroup?"on":""}" data-group="${key}">${label}</button>`).join(""); groups.querySelectorAll("button").forEach(button=>button.addEventListener("click",()=>{activeGroup=button.dataset.group; activeKey=controlsFor(activeGroup)[0].key; sync();})); };
  const field=(item,mobile=false)=>{
    if(item.type==="action") return `<div class="raw-field raw-action"><span>${mobile?"":item.label}</span><button type="button" data-key="${item.key}">${item.button}</button></div>`;
    if(item.type==="choice") return `<label class="raw-field raw-choice"><span>${mobile?"":item.label}</span><select data-key="${item.key}">${item.options.map(([v,label])=>`<option value="${v}"${state[item.key]===v?" selected":""}>${label}</option>`).join("")}</select></label>`;
    if(item.type==="toggle") return `<label class="raw-field raw-toggle"><span>${item.label}<b>${valueText(item,state[item.key])}</b></span><input aria-label="${item.label}" data-key="${item.key}" type="checkbox"${state[item.key]?" checked":""}></label>`;
    if(item.type==="text") return `<label class="raw-field raw-text"><span>${item.label}<b>${valueText(item,state[item.key])}</b></span><input aria-label="${item.label}" data-key="${item.key}" type="text" value="${String(state[item.key]||"").replace(/&/g,"&amp;").replace(/"/g,"&quot;")}" placeholder="Opcional"></label>`;
    return `<div class="raw-field" role="group" aria-label="${item.label}"><span>${mobile?"":item.label}<b>${valueText(item,state[item.key])}</b></span><div class="raw-slider-row"><button type="button" class="raw-step" data-step="-1" aria-label="Disminuir ${item.label}" title="Disminuir ${item.label}">−</button><input aria-label="${item.label}" title="Doble clic o doble toque: restablecer" data-key="${item.key}" type="range" min="${item.min}" max="${item.max}" step="${item.step||1}" value="${state[item.key]}"><button type="button" class="raw-step" data-step="1" aria-label="Aumentar ${item.label}" title="Aumentar ${item.label}">+</button></div></div>`;
  };
  const wireFields=host=>host.querySelectorAll('[data-key]').forEach(input=>{
    const item=control(input.dataset.key);
    if(item.type==='action'){input.addEventListener('click',pickXmp);return;}
    if(item.type==='choice'){input.addEventListener('change',()=>{setValue(item,input.value,{track:true});engineChange(structuredClone(state),item);});return;}
    if(item.type==='toggle'){input.addEventListener('change',()=>{remember();state[item.key]=input.checked;sync(false);schedule();engineChange(structuredClone(state),item);});return;}
    if(item.type==='text'){input.addEventListener('change',()=>{remember();state[item.key]=input.value.trim();sync(false);schedule();engineChange(structuredClone(state),item);});return;}
    let started=false,tap=null,down=null,suppressTap=false;
    const home=homeOf(item),reset=()=>{setValue(item,home,{track:true});started=false;};
    input.addEventListener('input',()=>{
      if(accepting||closed)return;
      if(suppressTap){input.value=String(home);reset();return;}
      if(!started&&+input.value!==state[item.key]){remember();started=true;}
      setValue(item,input.value);
      engineChange(structuredClone(state),item);
    });
    input.addEventListener('change',()=>{if(suppressTap){input.value=String(home);reset();return;}setValue(item,input.value,{track:!started});started=false;engineChange(structuredClone(state),item);});
    input.addEventListener('dblclick',event=>{event.preventDefault();reset();});
    input.addEventListener('pointerdown',event=>{
      started=false;
      if(event.pointerType!=='touch'){suppressTap=false;return;}
      const now=performance.now();
      suppressTap=!!tap&&now-tap.time<350&&Math.hypot(event.clientX-tap.x,event.clientY-tap.y)<28;
      down={x:event.clientX,y:event.clientY,time:now};
      if(suppressTap){event.preventDefault();tap=null;reset();}
    });
    input.addEventListener('pointerup',event=>{
      if(event.pointerType==='touch'&&down){
        if(!suppressTap&&performance.now()-down.time<250&&Math.hypot(event.clientX-down.x,event.clientY-down.y)<12)tap={x:event.clientX,y:event.clientY,time:performance.now()};
        else tap=null;
      }
      down=null;started=false;
      if(suppressTap){input.value=String(home);reset();}
    });
    input.addEventListener('pointercancel',()=>{tap=null;down=null;started=false;});
    input.addEventListener('keydown',event=>{suppressTap=false;if(event.key==='Backspace'||event.key==='Delete'){event.preventDefault();reset();}});
    input.closest('.raw-field').querySelectorAll('[data-step]').forEach(button=>button.addEventListener('click',()=>setValue(item,state[item.key]+Number(button.dataset.step)*(item.step||1),{track:true})));
  });
  const mobileOptions=()=>{ mobileControl.innerHTML=controlsFor(activeGroup).map(item=>`<option value="${item.key}">${item.label}</option>`).join(""); mobileControl.value=activeKey; const item=control(activeKey); mobileSlider.innerHTML=field(item,true); wireFields(mobileSlider); };
  const sync=(full=true)=>{
    if(full){ groupButtons(); list.innerHTML=controlsFor(activeGroup).map(item=>field(item)).join(""); wireFields(list); mobileGroup.value=activeGroup; mobileOptions(); }
    root.querySelectorAll(".raw-field input").forEach(input=>{const item=control(input.dataset.key); if(!item)return; if(item.type==='toggle')input.checked=!!state[item.key]; else input.value=state[item.key];});
    root.querySelectorAll('.raw-field select').forEach(input=>input.value=state[input.dataset.key]);
    root.querySelectorAll(".raw-field b").forEach(value=>{const item=control(value.closest(".raw-field")?.querySelector("[data-key]")?.dataset.key); if(item)value.textContent=valueText(item,state[item.key]);});
  };
  /* ── Ajustes de Lightroom (.xmp): xmp.js los traduce y aquí se aplican como un solo paso de deshacer ── */
  const applyXmp=async file=>{
    try{
      const X=await import('./xmp.js'),{patch,applied,skipped}=X.toSettings(X.parseXmp(await X.readXmp(file)),{raw:!!camera});
      if(closed||accepting)return;
      if(!applied.length&&!Object.keys(patch).length){toast('Ese .xmp no trae ajustes que se puedan trasladar'+(skipped.length?` (${skipped.join(', ')})`:''),'err');return;}
      remember();
      const before=structuredClone(state);
      Object.assign(state,normalize({...state,...patch}));
      if(camera&&patch.wbRaw&&patch.wbRaw!=='custom')presetWb(patch.wbRaw);
      offer.look=!!state.look;sync();schedule();
      if(before.lensProfile!==state.lensProfile)engineChange(structuredClone(state),{engine:true,key:'lensProfile'});
      toast(`Ajustes de Lightroom aplicados (aproximados): ${applied.length}.${skipped.length?` No se trasladan: ${skipped.join(', ')}.`:''}`,'ok');
    }catch(error){if(!closed)toast(error?.message||'No se pudo leer el .xmp','err');}
  };
  // Sin filtro de tipos: iOS deja en gris los .xmp si se pide esa extensión
  const pickXmp=()=>{
    if(accepting||closed)return;
    const input=document.createElement('input');input.type='file';input.className='raw-xmp-input';input.hidden=true;root.appendChild(input);
    input.addEventListener('change',()=>{const file=input.files[0];input.remove();if(file)applyXmp(file);});
    input.addEventListener('cancel',()=>input.remove());
    input.click();
  };
  mobileGroup.addEventListener("change",()=>{activeGroup=mobileGroup.value;activeKey=controlsFor(activeGroup)[0].key;sync();});
  mobileControl.addEventListener("change",()=>{activeKey=mobileControl.value;mobileOptions();});
  root.querySelector(".raw-cancel").addEventListener("click",()=>close());
  const afterHistory=wasPremium=>{offer.look=!!state.look;premiumUI();if(wasPremium!==state.premium){premiumPref.set('raw',state.premium);engineChange(structuredClone(state),{engine:true,key:'premium'});}};
  root.querySelector("[data-action=undo]").addEventListener("click",()=>{const previous=history.pop();if(!previous)return;const was=state.premium;future.push(structuredClone(state));Object.assign(state,previous);offer.look=!!state.look;sync();schedule();afterHistory(was);});
  root.querySelector("[data-action=redo]").addEventListener("click",()=>{const next=future.pop();if(!next)return;const was=state.premium;history.push(structuredClone(state));Object.assign(state,next);offer.look=!!state.look;sync();schedule();afterHistory(was);});
  tiffButton.addEventListener("click",async()=>{
    if(accepting||closed||!workingSource?.linear)return;
    accepting=true;const label=tiffButton.textContent;tiffButton.disabled=true;
    let worker=null;
    try{
      while((engineBusy||enginePending)&&!closed)await new Promise(resolve=>setTimeout(resolve,30));
      if(closed)return;
      const settings=structuredClone(state),{width,height}=workingSource;
      worker=new RenderWorker();
      await worker.setSource(workingSource);
      const pixels=await worker.render16(settings,width,height,percent=>{if(!closed)tiffButton.textContent=`TIFF… ${percent} %`;});
      const { download }=await import("../../js/io/export/export.js");
      download(tiff16(pixels,width,height,settings.premium?outSpaceOf(settings):"srgb"),`${fileName}-16bits.tif`);
      toast(`TIFF de 16 bits guardado (${width} × ${height})`,"ok");
    }catch(error){if(!closed)toast(error?.message||"No se pudo guardar el TIFF de 16 bits","err");}
    finally{worker?.dispose();accepting=false;if(!closed){tiffButton.disabled=false;tiffButton.textContent=label;}}
  });
  root.querySelector("[data-action=accept]").addEventListener("click",async()=>{
    if(accepting||closed)return;accepting=true;
    const button=root.querySelector("[data-action=accept]"),settings=structuredClone(state);
    button.disabled=true;button.textContent="Revelando…";
    root.querySelectorAll("input,select,.raw-step,.raw-groups button,[data-action=undo],[data-action=redo]").forEach(input=>input.disabled=true);
    let bitmap;
    try{
      // Never export an obsolete source while LibRaw is decoding an
      // engine change (or start both expensive operations together).
      while((engineBusy||enginePending)&&!closed)await new Promise(resolve=>setTimeout(resolve,30));
      if(closed)return;
      finalWorker=new RenderWorker();
      let result;
      if(workingSource.linear){
        const {width,height}=workingSource;
        renderer.dispose();
        await finalWorker.setSource(workingSource,{transfer:true});
        workingSource=null;
        const [outW,outH]=outputSize?outputSize(width,height):[width,height];
        const progress=percent=>{if(!closed)button.textContent=`Revelando… ${percent} %`;};
        if(settings.premium&&hiAllowed(outW,outH)){
          /* Premium: el revelado llega al editor con sus 16 bits por canal
             (fase 4): el lienzo es su redondeo a 8 y la capa guarda los 16
             para la exportación en coma flotante (js/core/hisrc.js). */
          const pixels=await finalWorker.render16(settings,width,height,progress,outW,outH);
          outputSharpen16(pixels,outW,outH,outW/width);
          result=canvasFromHi(pixels,outW,outH,outSpaceOf(settings));
          result.hi16={data:pixels,w:outW,h:outH};
        }else if(settings.premium){
          result=await finalWorker.renderPremium(settings,width,height,progress,outW,outH);
          outputSharpen(result,outW/width);
        }else result=await finalWorker.renderToCanvas(settings,width,height,progress,outW,outH);
      }else if(settings.premium&&hiSrc&&hiSrc.w===workingSource.width&&hiSrc.h===workingSource.height&&hiAllowed(hiSrc.w,hiSrc.h)){
        /* Foto con origen de 16 bits (Revelado fotográfico Premium): el revelado parte de los 16 bits, no del lienzo de 8, y sale en 16 bits */
        const w=hiSrc.w,h=hiSrc.h;
        await finalWorker.setSource({raster16:true,width:w,height:h,data:hiSrc.data});
        const pixels=await finalWorker.render16(settings,w,h,percent=>{if(!closed)button.textContent=`Revelando… ${percent} %`;});
        outputSharpen16(pixels,w,h,1);
        result=canvasFromHi(pixels,w,h,outSpaceOf(settings));
        result.hi16={data:pixels,w,h};
      }else{
        await finalWorker.setSource(workingSource);
        bitmap=await finalWorker.render(settings);
        if(closed)return;
        result=canvasCopy(bitmap);
        bitmap.close();bitmap=null;
      }
      if(closed){result.width=result.height=1;return;}
      finalWorker.dispose();finalWorker=null;
      renderer.dispose();workingSource=null;
      await onAccept(result,settings);close();
    }catch(error){if(!closed){toast(error?.message||"No se pudo aplicar el revelado","err");if(renderer.closed)close();}}
    finally{bitmap?.close();finalWorker?.dispose();finalWorker=null;accepting=false;if(!closed){root.querySelectorAll("input,select,button").forEach(input=>input.disabled=false);button.textContent=acceptLabel;}}
  });
  const rawPreview=root.querySelector(".raw-preview");
  const previewPointers=new Map();let previewPinch=null,previewDrag=null;
  let previewPan={x:0,y:0};
  const paintPreviewTransform=()=>{renderer.canvas.style.transform=`translate(${previewPan.x}px,${previewPan.y}px) scale(${previewZoom})`;root.querySelector(".raw-zoom").textContent=`${Math.round(previewZoom*100)} %`;};
  const setPreviewZoom=(next)=>{previewZoom=Math.max(1,Math.min(4,next));if(previewZoom===1)previewPan={x:0,y:0};paintPreviewTransform();};
  root.querySelector(".raw-fit").addEventListener("click",()=>{zoom=1;previewPan={x:0,y:0};setPreviewZoom(1);});
  root.querySelector(".raw-preview").addEventListener("dblclick",()=>setPreviewZoom(previewZoom===1?1.8:1));
  rawPreview.addEventListener("wheel",event=>{event.preventDefault();setPreviewZoom(previewZoom*(event.deltaY<0?1.12:1/1.12));},{passive:false});
  /* ── Cuentagotas de punto blanco ──
     Se lee la vista previa ANTES de revelar (el proxy que recibe el
     motor, en luz lineal y en el mismo espacio al que se aplican las
     ganancias: sRGB lineal en el revelado de siempre, Rec.2020 en el
     Premium), promediando un pequeño entorno para no depender de un
     píxel con ruido. Se ajustan Temperatura y Matiz para que ese punto
     quede neutro, sin cambiar el preajuste de balance. */
  const wbButton=root.querySelector(".raw-wbpick"),wbHint=root.querySelector(".raw-wbpick-hint");
  let picking=false,pickDown=null;
  const setPicking=on=>{picking=on;wbButton.classList.toggle("on",on);wbButton.setAttribute("aria-pressed",String(on));wbHint.hidden=!on;rawPreview.classList.toggle("is-picking",on);};
  wbButton.addEventListener("click",()=>{if(accepting||closed)return;setPicking(!picking);});
  const sampleNeutral=(clientX,clientY)=>{
    const proxy=renderer.proxy,rect=renderer.canvas.getBoundingClientRect();
    if(!proxy||!rect.width||!rect.height)return null;
    const pw=proxy.width,ph=proxy.height;
    const u=(clientX-rect.left)/rect.width,v=(clientY-rect.top)/rect.height;
    if(u<0||v<0||u>1||v>1)return null;
    const cx=Math.min(pw-1,Math.floor(u*pw)),cy=Math.min(ph-1,Math.floor(v*ph)),rad=Math.max(1,Math.round(Math.max(pw,ph)/300));
    const sum=[0,0,0];let n=0,clipped=0;
    if(isLinearSource(proxy)){
      const read=linearReader(proxy),ch=proxy.channels;
      for(let y=Math.max(0,cy-rad);y<=Math.min(ph-1,cy+rad);y++)for(let x=Math.max(0,cx-rad);x<=Math.min(pw-1,cx+rad);x++){
        const i=(y*pw+x)*ch;for(let k=0;k<3;k++)sum[k]+=read(i+(ch===1?0:k));n++;
      }
    }else{
      const x0=Math.max(0,cx-rad),y0=Math.max(0,cy-rad),w=Math.min(pw-1,cx+rad)-x0+1,h=Math.min(ph-1,cy+rad)-y0+1;
      const d=proxy.getContext("2d",{willReadFrequently:true}).getImageData(x0,y0,w,h).data;
      for(let i=0;i<d.length;i+=4){for(let k=0;k<3;k++){sum[k]+=toLinear(d[i+k]/255);if(d[i+k]>=250)clipped++;}n++;}
    }
    if(!n)return null;
    let rgb=sum.map(v=>v/n);
    // El motor Premium aplica el balance en Rec.2020: una foto normal (o
    // un RAW revelado en sRGB) se pasa a ese espacio antes de resolverlo.
    if(state.premium&&!(isLinearSource(proxy)&&proxy.space==='rec2020'))rgb=SRGB_TO_2020.map(row=>row[0]*rgb[0]+row[1]*rgb[1]+row[2]*rgb[2]);
    return {rgb,clipped:clipped>n};
  };
  const pickWhite=(clientX,clientY)=>{
    const s=sampleNeutral(clientX,clientY);
    if(!s){toast("Toca dentro de la foto");return;}
    const lum=.2126*s.rgb[0]+.7152*s.rgb[1]+.0722*s.rgb[2];
    if(lum<.004){toast("Ese punto es casi negro: elige una zona gris o blanca con algo de luz");return;}
    if(camera){
      // Balance en kelvin: la muestra está en el espacio del revelado (Rec.2020 en Premium, sRGB lineal en el de siempre)
      const k=neutralToKelvin(s.rgb,camera,state.premium?'rec2020':'srgb');
      remember();state.wbRaw='custom';state.kelvin=k.kelvin;state.kelvinTint=k.tint;activeGroup="perfil";activeKey="kelvin";
      sync();schedule();setPicking(false);
      if(k.limited)toast("Ese punto tiene un tono muy fuerte: la corrección se ha quedado en el límite");
      else toast(`Balance ajustado: ${k.kelvin} K, matiz ${k.tint}`,"ok");
      return;
    }
    const r=wbPickNeutral(s.rgb,state),presetChanged=r.wb!==state.wb;
    remember();state.wb=r.wb;state.temperature=r.temperature;state.tint=r.tint;
    if(activeGroup!=="perfil"){activeGroup="perfil";activeKey="temperature";}
    sync();schedule();setPicking(false);
    if(r.limited)toast("Ese punto tiene un tono muy fuerte: la corrección se ha quedado en el límite");
    else if(s.clipped)toast("Ese punto está quemado: el balance puede no ser exacto; mejor un gris claro");
    else toast(`Balance ajustado${presetChanged?` (${control("wb").options.find(o=>o[0]===r.wb)?.[1]||r.wb})`:""}: temperatura ${r.temperature}, matiz ${r.tint}`,"ok");
  };
  rawPreview.addEventListener("pointerdown",event=>{
    if(event.target.closest("button"))return;
    if(picking&&event.isPrimary){event.preventDefault();pickDown={id:event.pointerId,x:event.clientX,y:event.clientY};return;}
    if(event.pointerType==="mouse"){
      if(event.button!==0||previewZoom<=1)return;
      event.preventDefault();previewDrag={id:event.pointerId,x:event.clientX,y:event.clientY,px:previewPan.x,py:previewPan.y};rawPreview.classList.add("is-panning");
      try{rawPreview.setPointerCapture(event.pointerId);}catch{};
      return;
    }
    if(event.pointerType!=="touch")return;
    previewPointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    try{rawPreview.setPointerCapture(event.pointerId);}catch{}
    if(previewPointers.size===2){event.preventDefault();showingOriginal=false;previewDrag=null;rawPreview.classList.add("is-panning");const [a,b]=[...previewPointers.values()];previewPinch={d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),z:previewZoom,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,px:previewPan.x,py:previewPan.y};schedule();}
    else if(previewZoom>1){event.preventDefault();previewDrag={id:event.pointerId,x:event.clientX,y:event.clientY,px:previewPan.x,py:previewPan.y};rawPreview.classList.add("is-panning");}
    else{showingOriginal=true;schedule();}
  });
  rawPreview.addEventListener("pointerup",event=>{
    if(!picking||pickDown?.id!==event.pointerId)return;
    const moved=Math.hypot(event.clientX-pickDown.x,event.clientY-pickDown.y);pickDown=null;
    if(moved<14)pickWhite(event.clientX,event.clientY);
  });
  rawPreview.addEventListener("pointermove",event=>{
    if(picking&&pickDown)return;
    if(previewDrag?.id===event.pointerId&&previewPointers.size<2){previewPan={x:previewDrag.px+event.clientX-previewDrag.x,y:previewDrag.py+event.clientY-previewDrag.y};paintPreviewTransform();return;}
    if(event.pointerType!=="touch")return;
    if(previewPointers.has(event.pointerId))previewPointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(previewPinch&&previewPointers.size===2){const [a,b]=[...previewPointers.values()];const cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;previewPan={x:previewPinch.px+cx-previewPinch.cx,y:previewPinch.py+cy-previewPinch.cy};setPreviewZoom(previewPinch.z*Math.hypot(a.x-b.x,a.y-b.y)/previewPinch.d);}
  });
  const endPreviewPointer=event=>{
    if(event.pointerType==="mouse"){if(previewDrag?.id===event.pointerId){previewDrag=null;rawPreview.classList.remove("is-panning");}return;}
    if(event.pointerType!=="touch")return;
    previewPointers.delete(event.pointerId);if(previewPointers.size<2){previewPinch=null;if(previewZoom<=1)rawPreview.classList.remove("is-panning");}
    if(previewPointers.size<2&&previewZoom>1&&previewPointers.size===1){const [p]=[...previewPointers.entries()];previewDrag={id:p[0],x:p[1].x,y:p[1].y,px:previewPan.x,py:previewPan.y};}
    if(!previewPointers.size){previewDrag=null;rawPreview.classList.remove("is-panning");showingOriginal=false;schedule();}
  };
  rawPreview.addEventListener("pointerup",endPreviewPointer);rawPreview.addEventListener("pointercancel",endPreviewPointer);
  const onKey=event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="z"){event.preventDefault();root.querySelector(event.shiftKey?"[data-action=redo]":"[data-action=undo]").click();}if(event.key==="Escape"){if(picking){setPicking(false);return;}close();}if(event.key==="0")root.querySelector(".raw-fit").click();};
  const close=()=>{if(closed)return;closed=true;clearTimeout(histogramTimer);clearTimeout(engineTimer);enginePending=null;workingSource=null;renderer.dispose();finalWorker?.dispose();document.removeEventListener("keydown",onKey,true);root.remove();onClose?.();};
  document.addEventListener("keydown",onKey,true); sync(); premiumUI(); schedule();
  if(sidecar)applyXmp(sidecar);
  return { close, state, initialState };
}
