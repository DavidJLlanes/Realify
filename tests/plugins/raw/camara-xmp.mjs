/* ═══════════════════════════════════════════════════════════════
   PRUEBA · RAW: NEGRO Y EXPOSICIÓN, KELVIN, PERFIL DE CÁMARA, ISO Y .XMP DE LIGHTROOM (2.6.0)
   DNG sintéticos (sin fotografías): negro por canal vacío o antiguo, compensación de las altas luces reconstruidas, balance en kelvin,
   curva deducida del JPEG, GPU = CPU con todo a la vez, lector .xmp e interfaz en móvil y escritorio (importar, abrir RAW + .xmp).
   Entradas: CHROME_EXE (opcional) · RAW_REALES (opcional): carpeta con RAW reales para comprobar que ninguno sale negro ni oscuro.
   ═══════════════════════════════════════════════════════════════ */
import fs from "node:fs";
import path from "node:path";
import { abrir } from "../../ia/lib/navegador.mjs";
let fallos = 0; const exige = (ok, t) => { console.log((ok ? "  bien " : "  FALLO ") + t); if (!ok) fallos++; };
const XMP = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:crs="http://ns.adobe.com/camera-raw-settings/1.0/"
 crs:Version="15.0" crs:WhiteBalance="Custom" crs:Temperature="4300" crs:Tint="+12" crs:Exposure2012="+0.75" crs:Contrast2012="+20" crs:Highlights2012="-60" crs:Shadows2012="+35" crs:Whites2012="0" crs:Blacks2012="-10" crs:Clarity2012="+15" crs:Vibrance="+18" crs:Saturation="-5" crs:Sharpness="40" crs:LuminanceSmoothing="10" crs:ColorNoiseReduction="25" crs:PostCropVignetteAmount="-20" crs:SaturationAdjustmentGreen="-40" crs:HueAdjustmentBlue="+10" crs:SplitToningShadowHue="220" crs:SplitToningShadowSaturation="15" crs:SplitToningBalance="0" crs:HasCrop="True" crs:CropTop="0.1" crs:CropLeft="0" crs:CropBottom="1" crs:CropRight="1" crs:CropAngle="0">
 <crs:ToneCurvePV2012><rdf:Seq><rdf:li>0, 10</rdf:li><rdf:li>64, 58</rdf:li><rdf:li>192, 200</rdf:li><rdf:li>255, 255</rdf:li></rdf:Seq></crs:ToneCurvePV2012>
 <crs:Look><rdf:Description crs:Name="Adobe Color"><crs:Parameters><rdf:Description crs:Exposure2012="+3"/></crs:Parameters></rdf:Description></crs:Look>
 <crs:MaskGroupBasedCorrections><rdf:Seq><rdf:li><rdf:Description crs:What="Correction"/></rdf:li></rdf:Seq></crs:MaskGroupBasedCorrections>
</rdf:Description></rdf:RDF></x:xmpmeta>`;

for (const modo of ["escritorio", "movil"]) {
  console.log("== " + modo);
  const { page, errs, cerrar } = await abrir(modo);
  if (modo === "escritorio") {
    const r = await page.evaluate(async XMP => {
      const { colorDng } = await import("/tests/plugins/raw/dng-color-fixture.js"), { RawDecoder } = await import("/plugins/raw/decoder.js"), { defaults, normalize } = await import("/plugins/raw/state.js");
      const { linearReader, resizeLinear } = await import("/plugins/raw/source.js"), { renderPhoto } = await import("/plugins/raw/pipeline.js"), { GPUPreview } = await import("/plugins/raw/gpu-preview.js"), { PremiumGPU } = await import("/plugins/raw/premium/gpu.js");
      const C = await import("/plugins/raw/camera.js"), P = await import("/plugins/raw/profile.js"), X = await import("/plugins/raw/xmp.js"), out = {};
      const W = 320, H = 200, neutral = [1, 0.92, 0.67];
      const scene = (x, y) => { const v = y < 60 ? 0.18 : 0.02 + 0.7 * x / W, t = y > 130 ? [1, 0.55, 0.3 + y / 400] : [1, 1, 1]; return neutral.map((n, i) => n * v * t[i]); };
      const file = new File([colorDng(W, H, scene, { black: 0, neutral })], "a.dng"), abre = s => RawDecoder.open(file, { ...defaults(), ...s });
      const gris = d => { const rd = linearReader(d.source), i = (30 * W + 160) * 3; return [0, 1, 2].map(k => +rd(i + k).toFixed(4)); };
      // 1. Negro y exposición
      const vacio = await abre({ userCblack: "" }), viejo = await abre({ userCblack: "-1,-1,-1,-1" }), recorta = await abre({ highlight: 0 }), prem = await abre({ premium: true });
      out.gris = { vacio: gris(vacio), viejo: gris(viejo), recorta: gris(recorta), prem: gris(prem) }; out.hl = vacio.source.hl;
      // 2. Kelvin
      const cam = vacio.source.camera; out.shot = C.asShot(cam);
      out.ref = [[0.9505, 1, 1.089], [0.9568, 1, 0.9214], [1.0985, 1, 0.3558]].map(v => Math.round(C.kelvinOf(v).kelvin));
      out.identidad = C.wbMatrix({ wbRaw: "custom", kelvin: out.shot.kelvin, kelvinTint: out.shot.tint }, cam).flat().map((v, i) => Math.abs(v - (i % 4 ? 0 : 1))).reduce((a, b) => Math.max(a, b));
      const inv = (await import("/plugins/raw/premium/core.js")).invert3(C.wbMatrix({ wbRaw: "custom", kelvin: 4000, kelvinTint: 15 }, cam)); out.cuentagotas = C.neutralToKelvin(inv.map(r => r[0] + r[1] + r[2]), cam);
      const px = (s, d = vacio) => { const c = renderPhoto(d.source, normalize({ ...defaults(), ...s })); return [...c.getContext("2d").getImageData(160, 30, 1, 1).data].slice(0, 3); };
      out.frio = px({ wbRaw: "custom", kelvin: 3000 }); out.calido = px({ wbRaw: "custom", kelvin: 9000 }); out.tal = px({});
      // 3. Perfil: una curva conocida aplicada a la escena se recupera
      const lin = resizeLinear(vacio.source, W, H, "premium").data, jpg = new Uint8ClampedArray(lin.length), enc = v => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055), f = v => { const q = 1.6 * v ** 1.25; return q / (q ** 2 + 1) ** 0.5; };
      const T = [[1.6605, -0.5876, -0.0728], [-0.1246, 1.1329, -0.0083], [-0.0182, -0.1006, 1.1187]];
      for (let i = 0; i < lin.length; i += 4) { const y = 0.2627 * lin[i] + 0.678 * lin[i + 1] + 0.0593 * lin[i + 2], k = f(y) / y; for (let c = 0; c < 3; c++) jpg[i + c] = enc(Math.max(0, Math.min(1, k * (T[c][0] * lin[i] + T[c][1] * lin[i + 1] + T[c][2] * lin[i + 2])))); jpg[i + 3] = 255; }
      const m = P.matchCamera(lin, jpg); out.perfil = m && [0.05, 0.18, 0.4].map(v => +(P.curveAt(m.curve, Math.log2(v)) - Math.log2(f(v))).toFixed(2)); out.sat = m?.sat;
      out.monotona = m && m.curve.every((v, i) => !i || v >= m.curve[i - 1]); out.absurdo = P.matchCamera(lin, new Uint8ClampedArray(lin.length).fill(255));
      out.iso = [100, 800, 6400].map(i => Object.values(P.detailForIso(i)));
      // 4. .xmp
      const campos = X.parseXmp(await X.readXmp(new File([XMP], "a.xmp"))), t = X.toSettings(campos, { raw: true }); out.xmp = t;
      const u8 = new Uint8Array(5000 + XMP.length); u8.set(new TextEncoder().encode(XMP), 3000); out.incrustado = (await X.readXmp(new File([u8], "a.dng"))).length > 500;
      out.malo = await X.readXmp(new File(["hola"], "x.xmp")).then(() => "", e => e.message);
      out.parcial = Object.keys(X.toSettings({ Exposure2012: "+0.50" }, { raw: true }).patch); out.foto = X.toSettings({ IncrementalTemperature: "20", Temperature: "5000" }, { raw: false }).patch;
      // 5. GPU = CPU con kelvin, perfil y aspecto importado, en los dos modos
      out.gpu = [];
      for (const premium of [false, true]) {
        const d = premium ? prem : vacio; d.source.camera.look = m;
        const proxy = resizeLinear(d.source, W, H, premium ? "premium" : "standard"), gpu = new GPUPreview(document.createElement("canvas")); gpu.setSource(proxy); const pg = premium ? new PremiumGPU(gpu) : null, gl = gpu.gl;
        for (const s of [{ profile: "camera" }, { ...t.patch, profile: "standard", noise: 0, sharpen: 0, clarity: 0, texture: 0, colorNoise: 0, lensProfile: false }]) {
          const st = normalize({ ...defaults(), ...s, premium });
          premium ? pg.render(st, false, [W, H]) : gpu.render(st);
          const g = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, g);
          const c = renderPhoto(proxy, st).getContext("2d").getImageData(0, 0, W, H).data; let sum = 0, max = 0;
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) { const e = Math.abs(g[((H - 1 - y) * W + x) * 4 + k] - c[(y * W + x) * 4 + k]); sum += e; max = Math.max(max, e); }
          out.gpu.push([+(sum / (W * H * 3)).toFixed(3), max]);
        }
        pg?.dispose(); gpu.dispose();
      }
      return out;
    }, XMP);
    const cerca = (a, b, e) => a.every((v, i) => Math.abs(v - b[i]) <= e);
    exige(cerca(r.gris.vacio, r.gris.recorta, 0.004), `gris con altas luces reconstruidas ${r.gris.vacio} = sin reconstruir ${r.gris.recorta} (×${r.hl.toFixed(2)} devuelto)`);
    exige(cerca(r.gris.viejo, r.gris.vacio, 0.001) && r.gris.vacio[1] > 0.2, `negro por canal antiguo (−1) y vacío: ${r.gris.viejo} · ${r.gris.vacio}`);
    exige(cerca(r.gris.prem, r.gris.vacio, 0.006), `Premium con la misma exposición: ${r.gris.prem}`);
    exige(cerca(r.ref, [6504, 5503, 2856], 12), `kelvin de D65, D55 y A: ${r.ref}`);
    exige(r.identidad < 0.01, `«Como se tomó» ${r.shot.kelvin} K / ${r.shot.tint} es la identidad (${r.identidad.toFixed(4)})`);
    exige(r.cuentagotas.kelvin === 4000 && r.cuentagotas.tint === 15, `cuentagotas: ${JSON.stringify(r.cuentagotas)}`);
    exige(r.frio[2] > r.frio[0] + 15 && r.calido[0] > r.calido[2] + 15 && Math.abs(r.tal[0] - r.tal[2]) <= 3, `3000 K enfría ${r.frio}, 9000 K calienta ${r.calido}, de origen neutro ${r.tal}`);
    exige(r.perfil && r.perfil.every(v => Math.abs(v) < 0.25) && r.monotona, `perfil de cámara: error en EV ${r.perfil}, color ×${r.sat}`);
    exige(r.absurdo === null, "un JPEG que no corresponde se descarta");
    exige(r.iso[0][0] === 0 && r.iso[2][0] > r.iso[1][0] && r.iso[2][2] < r.iso[0][2], `ruido, ruido de color y enfoque por ISO: ${JSON.stringify(r.iso)}`);
    const p = r.xmp.patch;
    exige(p.kelvin === 4300 && p.kelvinTint === 12 && p.exposure === 0.75 && p.highlights === -60 && p.vignette === 20 && p.look.curve.length === 4 && p.look.hsl.s[3] === -40 && p.look.grade.shadow.sat === 15, "el .xmp se traduce (y no se cuela la exposición del perfil anidado)");
    exige(["máscaras y ajustes locales", "recorte y giro", "perfil creativo"].every(k => r.xmp.skipped.includes(k)), `avisa de lo que no pasa: ${r.xmp.skipped.join(", ")}`);
    exige(r.incrustado && /no contiene/.test(r.malo) && r.parcial.join() === "exposure" && r.foto.temperature === 16 && !r.foto.kelvin, "XMP incrustado, archivo ajeno, preajuste parcial y foto normal");
    exige(r.gpu.every(g => g[0] < 0.6 && g[1] <= 6), `GPU frente a CPU (media, máx de 255): ${JSON.stringify(r.gpu)}`);
  }
  // Interfaz: RAW + .xmp elegidos juntos con el selector de siempre
  const dng = Buffer.from(await page.evaluate(async () => { const { colorDng } = await import("/tests/plugins/raw/dng-color-fixture.js"); return [...colorDng(320, 200, (x, y) => [1, 0.92, 0.67].map((n, i) => n * (0.05 + 0.5 * x / 320) * (y > 100 ? [1, 0.6, 0.4][i] : 1)), { neutral: [1, 0.92, 0.67] })]; }));
  const elige = files => page.setInputFiles("#filePicker", files), raw = { name: "foto.dng", mimeType: "image/x-adobe-dng", buffer: dng }, xmp = { name: "foto.xmp", mimeType: "", buffer: Buffer.from(XMP) };
  const revela = async files => { await elige(files); await page.getByText("Revelar RAW", { exact: true }).last().click(); await page.waitForSelector(".raw-developer"); await page.waitForTimeout(700); };
  const zona = modo === "movil" ? ".raw-mobile-slider" : ".raw-control-list";
  const mando = async (g, k) => { if (modo === "movil") { await page.selectOption(".raw-mobile-group", g); await page.selectOption(".raw-mobile-control", k); } else await page.click(`.raw-groups [data-group=${g}]`); return page.locator(`${zona} [data-key=${k}]`); };
  await revela([raw]);
  const shot = +await (await mando("perfil", "kelvin")).inputValue();
  exige(shot > 3000 && shot < 9000, `temperatura de la toma: ${shot} K`);
  exige(+await (await mando("detalle", "sharpen")).inputValue() > 0 && +await (await mando("detalle", "colorNoise")).inputValue() > 0, "enfoque y ruido de color de partida según el ISO");
  exige(await page.locator(modo === "movil" ? ".raw-mobile-group option" : ".raw-groups button").last().textContent() === "Avanzado", "el motor queda el último, en «Avanzado»");
  await (await mando("perfil", "wbRaw")).selectOption("tungsten");
  exige(+await (await mando("perfil", "kelvin")).inputValue() === 2850, "Tungsteno pone 2850 K");
  const [sel] = await Promise.all([page.waitForEvent("filechooser"), (await mando("perfil", "xmp")).click()]); await sel.setFiles(xmp); await page.waitForTimeout(900);
  const aviso = await page.locator("#toast").textContent();
  exige(+await (await mando("perfil", "kelvin")).inputValue() === 4300 && /No se trasladan/.test(aviso), `importar .xmp: ${aviso.slice(0, 120)}…`);
  exige(await (await mando("perfil", "lookOn")).isChecked(), "curvas y color importados, con su interruptor");
  if (process.env.CAPTURAS) { await mando("perfil", "xmp"); await page.screenshot({ path: `${process.env.CAPTURAS}/raw-${modo}.png` }); }
  await page.evaluate(() => document.querySelector(".raw-cancel").click());
  await revela([raw, xmp]); await page.waitForTimeout(700);
  exige(+await (await mando("luz", "exposure")).inputValue() === 0.75, "RAW + .xmp abiertos juntos: ajustes puestos");
  await page.click("[data-action=accept]"); await page.waitForSelector(".raw-developer", { state: "detached", timeout: 30000 });
  exige(await page.evaluate(async () => (await import("/js/core/doc.js")).doc.w === 320), "abierto en Realify");
  exige(!errs.length, "sin errores de consola " + errs.join(" | "));
  if (modo === "escritorio" && process.env.RAW_REALES) for (const f of fs.readdirSync(process.env.RAW_REALES).filter(f => /\.(cr2|cr3|nef|arw|raf|dng|orf|rw2|pef)$/i.test(f))) {
    await page.route("**/zzraw/x", r => r.fulfill({ body: fs.readFileSync(path.join(process.env.RAW_REALES, f)) }), { times: 1 });
    const v = await page.evaluate(async f => { const { RawDecoder } = await import("/plugins/raw/decoder.js"), { defaults } = await import("/plugins/raw/state.js"), { resizeLinear } = await import("/plugins/raw/source.js"), { displayLight, profileOf } = await import("/plugins/raw/profile.js"); const s = { ...defaults(), profile: "camera" }, d = await RawDecoder.open(new File([await (await fetch("/zzraw/x")).arrayBuffer()], f), s), p = resizeLinear(d.source, 200, 130, "premium").data, pr = profileOf(s, d.source); let a = 0; for (let i = 0; i < p.length; i += 4) a = Math.max(a, displayLight(p[i + 1], pr)); return { max: +a.toFixed(3), perfil: pr?.key, hl: +d.source.hl.toFixed(2) }; }, f);
    exige(v.max > 0.3, `${f}: ${JSON.stringify(v)}`);
  }
  await cerrar();
}
console.log(fallos ? `FALLO: ${fallos}` : "OK · RAW: cámara, kelvin, perfil y .xmp"); process.exit(fallos ? 1 : 0);
