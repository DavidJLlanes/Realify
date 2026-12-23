# Pendiente

Trabajo acordado para más adelante, organizado en **fases numeradas** que se hacen en orden.
Cada fase es corta y se publica sola. Al terminar una tarea se marca `[x]` con la versión
(p. ej. `[x] … (v199)`); al terminar una fase, se marca como hecha en su título.

Leyenda: `[ ]` pendiente · `[~]` en curso · `[x]` hecho.

> El plan de ampliar Realify a editor completo con IA local (fases 0 a 16) vive aparte, en
> [`PLAN_EDITOR_IA_LOCAL.md`](PLAN_EDITOR_IA_LOCAL.md).

## Resumen de lo pendiente (actualizado en la v260, 6 oct 2026)
Las fases 1 a 20 están hechas o evaluadas; lo que sigue son los restos de cada una (el detalle está en su fase).

**Calidad de edición (orden del titular del 20 dic 2026)**
- [x] Precisión entre pasos: color → luces → contraste → viñeta en coma flotante y luz lineal, un solo redondeo (2.4.0, 367).
- [x] Orden de revelado: ruido primero, nitidez y definición al final (2.4.0, 367).
- [x] Exportar mejor: Lanczos-3 en luz lineal al reducir y JPEG con MozJPEG (4:4:4 en calidad alta) (2.4.0, 367).
- [x] Luces y sombras locales a dos escalas y recuperación de lo que la exposición pasa del blanco (2.4.0, 367).
- [x] Reducir ruido con luminancia y color por separado y el ruido medido en la foto (2.4.0, 367).
- [x] Color Display P3: Basic en P3 con perfil (2.3.0, 366); OKLab con las primarias reales en Basic y en Vibrance Premium de Pro (2.4.0, 367).
- [x] Estilos con LUT 3D (`.cube`) en Basic, con interpolación tetraédrica (2.5.0, 368).
- [x] Auto con IA en Basic: LUT 3D adaptativa (0,87 MB; código y pesos Apache-2.0, datos FiveK NO comerciales: `noncommercial: true`) (2.5.0, 368).
- [ ] Fotos de 48 MP a resolución completa por franjas. Primero MEDIR en el iPhone qué tamaño abre y cuánta memoria aguanta; luego
      exportación por franjas en Basic con un codificador JPEG por franjas (canvas.toBlob no admite lienzos de 48 MP en Safari).
- [ ] Fotos de referencia con resultado conocido y métricas (bandas, ΔE) en cada cambio del motor.
- [x] Renombrado `js/analysis/metrics.js` → `plausibility.js` (por si un bloqueador lo toma por rastreador) (2.5.0, 368).
- [x] Guardar encima también la foto arrastrada (Chrome/Edge de ordenador) (2.5.0, 368).
- [x] Congelado de Licuar al píxel (máscara de hasta 2048 px además de la rejilla) (2.5.0, 368).
- [x] Botón de comparar con el original (mantener pulsado o tecla C) en Basic (2.5.0, 368).
- [x] Nitidez calculada para el tamaño final (2.5.0, 368).
- [x] Vista previa de Basic según pantalla y memoria (1200–2400 px) (2.5.0, 368).
- [x] Auto con IA y estilos revisados con 16 fotos reales del titular (2.5.1, 369): protección de sombras, blancos, blanco y negro y
      saturación en Auto; saturación sin recorte en los estilos de Basic.
- [ ] Estilos vivos sobre fotos ya muy claras (Kodak clásico, Technicolor, Neón, Grafiti, Paisaje vívido): la curva de contraste aún
      quema cielos y piedra clara (hasta un 25 % en la foto del campo a contraluz). Posible hombro en las curvas en Basic; decidir con el titular.
- [ ] Auto con IA oscurece y calienta algunas fotos muy claras (mujer en el campo: luz 181 → 166, hierba más naranja): es el criterio
      del modelo; se ajusta con la regla de Auto.

**Depende del titular**
- [x] Receptor de informes de error instalado en el VPS (fase 18, 5 oct 2026): servicio `informe` activo, nginx con
      `/api/informe` (snippet `realify-informe.conf` y `limit_req`) y prueba pública `{"ok": true}`; los informes llegan a
      `djl@djl.red` (el correo se entrega en local en el mismo servidor, así que SPF/DKIM/DMARC de realify.es sólo harían
      falta si algún día se envían a otro proveedor). Falta probarlo una vez desde Ayuda › Informar de un error…
- [x] `huggingface.co` permitido en el entorno de desarrollo: hecho el vocabulario abierto de «Seleccionar por texto» (v246).

**Mejoras de lo último (v245 y v246)**
- [x] HEIC: 10 bits (HEVC Main 10) y metadatos EXIF/XMP. (v257) — falta probar el codificador en un dispositivo real con HEVC.
- [x] CLIPSeg: búsqueda de objetos pequeños con mosaicos finos y diccionario ES→EN ampliado. (v257) — WebGPU sigue sin probar (no hay GPU en el entorno): `localStorage["realify.clipsegGpu"]="1"` para probarlo.
- [ ] Probar «Informar de un error» desde la web en móvil y escritorio.

**Bloqueado**
- [x] Exportar HEIC (v245): con el codificador HEVC del dispositivo (WebCodecs) + empaquetador HEIF propio; sólo aparece donde
      existe. **Falta probarlo en un dispositivo real** (iPhone/Mac con Safari, o Chrome/Edge con codificador por hardware).

**Estilos desde acciones de Photoshop (v260)**
- [x] Lector propio de `.atn`, conversor (`tools/atn/`) y motor de recetas; Estilos a pantalla completa con capa fx. (v260) — 44 Matte + 94 Retro/destellos/bokeh/marcos/glitch.
- [x] Destellos de luz (45) y Bokeh (5) con las imágenes originales a 4000 px (v261); sustituyen a la aproximación por degradados (error de 4 a 78 niveles).
- [x] Licencia de los packs: comprados por el titular (PhotoshopActs.com y «SS -»); datos separables en `assets/estilos/atn-*.json`.

**Fase 20 · cabos sueltos**
- [x] Vocabulario abierto de «Seleccionar por texto» con CLIPSeg (v246).
- [x] Ajustes migrados a coma flotante (v248): Sombras y luces, Tono, Banda tonal, Color selectivo, Equilibrio de color, Mapa de
      degradado, Blanco y negro, los de `applyDirect` y los modos Premium con motor propio.
- [x] Capas con origen de 16 bits recortado o desplazado (v248; los motores y el proyecto lo admiten; girar/recortar aún lo descartan).
- [x] CLAHE Premium: la vista previa difiere de lo aplicado (v248).
- [x] Límite de memoria con imágenes de 12 y 24 MP (v248: JPEG XL baja a 16 MP).

**Color y exportación (fases 2 y 6)**
- [x] WebP con perfil P3 y TIFF de 8 bits con perfil. (v249)
- [x] Herramientas WebGL en P3: Cámara y Vintage (el compositor ya lo era). (v249)
- [x] «Abrir en Realify» desde el revelador RAW en P3 (Premium). (v249)

**IA (fases 3, 5 y 10)**
- [x] Eliminar fondo (U²-Net, MODNet, ISNet): borde refinado a resolución completa (v250); por bloques medido y descartado.
- [x] Máscara por profundidad «viva»: se recalcula sola si cambia la foto de debajo (v250).

**RAW (fase 4)**
- [x] Negro, exposición, perfil de cámara, kelvin, detalle por ISO y .xmp de Lightroom. (2.6.0, 370)
- [ ] Afinar con RAW del titular y, si puede exportarlos, los JPEG de Lightroom con su .xmp: los factores de fuerza de los mandos son estimados.
- [ ] .xmp: recorte y giro, y máscaras sencillas (degradados), que hoy sólo se avisan.
- [ ] El revelador no tiene botón «Cancelar» en el móvil (sólo «Abrir en Realify»): decidir dónde va.
- [x] Revelado RAW sin Premium en Display P3 (v250; aproximado, sin 16 bits).

**Fotos, apilado y lente (fases 7, 8 y 9)**
- [x] Alineación subpíxel en Fusión HDR (precisa, OpenCV) y Unir imágenes (proyección precisa por homografías). (v251)
- [x] Apilar RAW directamente y elegir la referencia por nitidez (ordena las tomas). (v251)
- [x] Documentos: acabado (aclarar el papel, gris, blanco y negro) y varias páginas (PDF). (v251)
- [x] Perspectiva automática con puntos de fuga horizontales (fachadas vistas de lado). (v251)
- [x] Lente: perfiles propios («acm»), recorte del propio archivo, automática (lote/Acciones) y RAW antes del revelado. (v251)
      Pendiente: leer .lcp de Adobe; perfiles propios medidos de móviles concretos; la corrección RAW va después del demosaico (no sobre el mosaico).

**16 bits, precisión y rendimiento (fases 11 a 14)** — hecho en la v252: Realify 👑, Filtro Vintage y Revelado fotográfico 👑 con salida de 16 bits; desenfoque gaussiano, enfoque y ruido en coma flotante nativa (y en la v257 también Desenfoque de superficie, Reducción de ruido por canal, Nitidez inteligente y Desenfoque de lente); estilos de capa, trazo en curso, caché de texturas y teselas en la vista previa de GPU; Redimensionar, Perspectiva y Enderezar conservan los 16 bits; el autoguardado los lleva.
- [ ] Lo que sigue sin 16 bits nativos: el desenfoque con capas con transparencia (necesita premultiplicar), la **entrada de 16 bits en Realify sin Premium** (los intermedios de 16 bits flotantes no dan 16 bits de verdad) y en el lote/«Acciones» de Realify, Vintage y Revelado (siguen en 8 bits).
- [ ] Capas y máscaras con almacenamiento propio de 16 bits/float: las capas siguen siendo lienzos de 8 bits con un origen de 16 bits opcional (`hiSrc`); pintar, borrar o rellenar en 16 bits exigiría cambiar todas las herramientas de pincel y el modelo de capa.
- [ ] Procesado «lazy» por bloques (libvips) en la vista de documentos muy grandes: el compositor de GPU ya compone por teselas, pero la vista en mosaico de 8 bits para ≥ 18 MP (8 MP en móvil) sigue sin pasar por él (a escala de pantalla las capas necesitarían reducirse en el shader).
- [ ] Documentos de más de 40 MP (12 MP en móvil) o con texturas por encima del presupuesto de vídeo siguen con la vista previa de 8 bits.

**Metadatos (fase 15)** — hecho en la v253 y la v255: AVIF, JPEG XL, TIFF y PDF; MakerNote (también AVIF/JXL/TIFF Canon y Nikon); IPTC en PNG/WebP y lectura de PNG/TIFF/RAW; XMP extendido; editor de campos (también quitar y en lote/Acciones); C2PA con firma, cadena, miniaturas y BMFF, y firmar al exportar (JPEG/PNG/AVIF/HEIC).
- [x] Metadatos al exportar en HEIC y OpenEXR (atributos owner, comments, capDate y GPS). (v257)
- [ ] MakerNote: sólo originales little endian; en TIFF sólo Canon y Nikon (otros fabricantes tienen desplazamientos que habría que conocer uno a uno); sin firmar en WebP, JPEG XL, TIFF ni PDF; C2PA: sin lista de confianza ni revocación; las credenciales del original no se conservan al firmar (sin ingredientes).

**PSD/PSB y PDF (fases 16 y 17)**
**Hecho en la v254**: PSD con objetos inteligentes (sin giro/sesgo), texto editable (texto simple), Exposición y Blanco y negro exactos, Tono/Brillo aproximados, «Fusionar si» (gris compuesto), capas de 16 bits, metadatos XMP/EXIF y abrir PSD de 16 bits sin bajarlos a 8. PDF: una página por capa, PDF/X con CMYK, marcas de recorte, fuentes propias, fondo de transparencias y reordenar imágenes.
**Hecho en la v256**: «Fusionar si» por canal (en los tres motores y en PSD), objetos inteligentes con giro/sesgo, texto de punto y de párrafo con giro y fuentes PostScript, Balance de blancos en PSD, y PDF/X con el perfil ICC de la imprenta.
- [ ] PSD: objetos inteligentes con malla (Deformar); texto en círculo, sobre trazado o con caja de fondo; sombra de texto como efecto; fuentes que no estén en la tabla (salen con el nombre de la familia); Bandas sin equivalente; abrir objetos inteligentes de Photoshop cuyo contenido no sea una imagen (PSB, vectores); más opciones de estilos.
- [ ] PDF/X: el perfil ICC se usa sólo para convertir imágenes (intento colorimétrico relativo, sin compensación del punto negro, PCS Lab); sin perfil, el CMYK es matemático; sin validar con un preflight profesional (Acrobat/callas); el texto exige fuente propia; sin PDF/X-4 ni transparencias vivas.

**Evaluado y descartado**
- Pica y Photon (fase 19), cuantizar modelos a INT8/Q4, Fabric.js/TOAST UI como editor completo, Transformers.js como segundo motor,
  image-js como sustituto del pipeline y libvips completo (ver «Descartado y por qué»).

## Reglas que mandan en todas las fases

1. **⚠️ Máxima prioridad: ningún efecto puede pixelar la imagen.** Mantener la calidad está
   por encima de todo. En la v194, 58 de las 90 herramientas de Ajustes y Filtro dejaban la
   capa pixelada (corregido en la v195). En todo efecto, ajuste, filtro, función de IA o
   plugin, nuevo o modificado:
   - El resultado se calcula siempre a **resolución completa**. La vista previa reducida
     sólo vale mientras se mueve un mando; nunca puede quedarse en la capa, en el resultado
     aplicado ni en la exportación.
   - Al soltar un mando, recalcular a resolución completa si el cálculo es rápido
     (`runAdjust` en `js/editor/adjust.js` y `runFilter` en `js/filters/basic.js`).
   - Al montar los mandos de una capa (panel de Propiedades) no repintarla con la vista
     previa: ya tiene el resultado bueno.
   - Lo que se calcule a menor resolución (profundidad, máscaras, desenfoques) se compone
     con la foto original a tamaño real (como Desenfoque por profundidad, v192).
   - Nunca reducir la imagen al abrirla ni al exportarla salvo que el usuario lo pida.
2. **Comprobar cada herramienta que se modifique, una a una** (no todas):
   `node tests/calidad-herramienta.mjs <comando>` (el de su entrada de menú, p. ej.
   `adj.hsl`). Prueba en móvil y escritorio con una imagen de detalle fino de 3000 × 2000.
   Resultado APTO / APTO* (aviso) / FALLO; **no publicar con FALLO**.
3. **Nunca cambiar calidad por memoria o velocidad**: nada de cuantizar modelos a INT8/Q4
   (con GFPGAN, INT8 bajó a 27 dB); fp16/fp32 y la memoria se resuelve por bloques.
4. **Licencias**: los modelos de IA y bibliotecas nuevos deben permitir uso comercial
   (normas del proyecto), aunque el código de Realify sea PolyForm Noncommercial. LGPL y
   MPL sólo como módulos separados y sin modificar.

Origen: auditoría técnica externa (octubre de 2026, «Informe_Auditoria_Tecnica_Realify.pdf»)
revisada contra el código real, más lo hablado en las sesiones. Se han quitado las
propuestas que empeoran la calidad (ver «Descartado»).

---

## Fase 1 · Exportación sin bandas ✅ (v199)
- [x] `renderPrecisionAdjustmentStack` implementada (motor en `js/core/precision-stack.js`):
      capas, las 10 capas de ajuste, los 27 modos de fusión, máscaras, recortes y grupos en
      coma flotante; verificado contra el compositor normal. (v199)
- [x] Sin límite de 8 MP: por franjas, almacén de 16 bits; 32 MP en ordenador, 16 MP en
      móvil; reducción por áreas en luz lineal. (v199)
- [x] Exportar PNG y TIFF de 16 bits desde el editor (móvil y escritorio). (v199)

## Fase 2 · Color de gama amplia (ICC / Display P3) ✅ (v200)
Las fotos de iPhone y de muchos Android vienen en P3; hasta la v199 todos los lienzos eran sRGB.
- [x] Diagnóstico: el navegador recortaba a sRGB al abrir (rojo P3 puro → 234, 51, 35) y se
      exportaba recortado y sin perfil. Adobe RGB: el navegador lo convierte al decodificar
      y se trabaja en P3, que abarca casi toda su gama (salvo algunos verdes y cianes). (v200)
- [x] Detectar al abrir los colores fuera de sRGB y trabajar en Display P3 si el navegador
      lo permite (`js/core/colorspace.js`); proyecto y pestañas guardan el espacio. (v200)
- [x] Exportar con el perfil incrustado: JPEG, PNG, PNG 16 y TIFF 16 en P3, o sRGB a
      elección; el resto se convierte a sRGB. (v200)
- [x] AVIF con etiqueta P3 (fase 6, v229).
- [x] WebP con perfil P3 y TIFF de 8 bits con perfil. (v249)
- [x] Herramientas WebGL en P3: Cámara y Vintage. (v249)
- [x] Color de pintura en P3: en un documento P3, los colores son los números del lienzo (cuentagotas y pincel coinciden; muestra en P3). (v257)
- [x] «Abrir en Realify» desde el revelador RAW en P3 (Premium, mando Color › Espacio de color). (v249)

## Fase 3 · IA a resolución completa por bloques ✅ (v202)
Ampliar y colorear ya iban por bloques; el resto se calculaba reducido y se ampliaba.
- [x] Motor común de bloques (`js/ai/tiles.js`): solape, fundido con pesos, número de bloques
      según el motor (GPU o no). Ampliar, colorear y restaurar siguen con su troceado. (v202)
- [x] Profundidad por bloques alineados al mapa global; máscaras de cielo y persona por
      bloques en la franja dudosa del borde. (v202)
- [x] Caras (GFPGAN, retoque) a la resolución real del rostro. (v202)
- [x] Cancelar tareas de IA de varias pasadas y progreso uniforme (`aiSession`). (v202)
- [x] Eliminar fondo (U²-Net, MODNet, ISNet): refinado de borde con filtro guiado a resolución completa (`js/ai/matte.js`, v250).
      La pasada por bloques (opcional, apagada) se midió con `tests/matte.mjs` y no mejora el borde (el modelo da bordes igual de blandos con más
      resolución) y tarda el triple.

## Fase 4 · Entrada de alta profundidad ✅ (v203)
- [x] «Abrir en Realify» desde el revelador RAW (Premium) sin bajar a 8 bits: la capa guarda
      los 16 bits del revelado. (v203)
- [x] Conservar los 16 bits de TIFF y PNG, y los 10/12 bits de AVIF, como origen de la capa
      base (`js/core/hisrc.js`, `js/io/hidepth.js`); la exportación en coma flotante los usa
      píxel a píxel donde la capa no se ha tocado. (v203)
- [x] Revelado RAW sin Premium en Display P3 (v250; aproximado: ponderaciones de luminosidad de sRGB).
- [x] Pendiente: guardar el origen de 16 bits en el proyecto `.realify` y conservarlo al
      recortar o girar (hoy se descarta); el documento entero en 16 bits es la fase 14.

## Fase 5 · Profundidad como herramienta ✅ (v228)
Reutiliza Depth Anything V2 (ya estaban Desenfoque por profundidad, Niebla y Foto 3D).
- [x] Seleccionar por profundidad: primer plano, plano medio, fondo o intervalo manual,
      como selección o como máscara editable (`js/features/depthzones.js`). (v228)
- [x] Máscaras por distancia para cualquier ajuste local: Capa › Máscara de capa › Por
      profundidad y botón en las propiedades de la máscara, en capas de imagen y de ajuste. (v228)
- [x] Iluminación dependiente de la profundidad (Luz por profundidad) y separación de planos
      en capas (`js/features/depthlight.js`). (v228)
- [x] Máscara por profundidad «viva» (`js/features/depthlive.js`, v250): se recalcula sola (1,5 s sin tocar nada) si cambia lo que hay debajo; se guarda en el
      proyecto. Límite: pintar sobre la máscara no la desconecta (se sustituye al recalcular; «Dejar fija» la congela).

## Fase 6 · Formatos modernos de alta calidad ✅ (v229)
- [x] Gestor de códecs WASM (cada uno se carga al elegir el formato) con estimación de
      peso y calidad antes de exportar. (v229)
- [x] AVIF de 10/12 bits, con etiqueta de color sRGB / Display P3 (también en el de 8 bits). (v229)
- [x] JPEG XL (exportar y abrir). Sólo 8 bits por límite del códec. (v229)
- [x] OpenEXR (luz lineal, half, ZIP, cromaticidades; escritor propio). (v229)
- Queda: JPEG XL de más de 8 bits; WebP ya lleva el perfil ICC P3 incrustado (v249).

## Fase 7 · Apilado de fotos (OpenCV.js, parte 1) ✅ (v230, con pendientes)
OpenCV.js (Apache-2.0, ~8–10 MB) sólo bajo demanda y como motor Premium; no sustituye lo
que ya funciona.
- [x] Carga bajo demanda de OpenCV.js (4.12; la 5.0.0 empaquetada no arranca en Chromium). (v230)
- [x] Alineación subpíxel (homografía ORB+RANSAC+ECC, flujo óptico opcional), también con
      movimiento. En Apilar fotos. (v230)
- [x] Reducción de ruido con varias tomas (image stacking). (v230)
- [x] Focus stacking. (v230) Mezcla por pesos de nitidez; queda la mezcla por pirámides
      laplacianas para zonas con halos.
- [x] Esta alineación en Fusión HDR y Unir imágenes. (v251)
- [x] Apilar RAW directamente y ordenar las tomas por nitidez para elegir la referencia. (v251)

## Fase 8 · Visión clásica (OpenCV.js, parte 2) ✅ (v231, con pendientes)
- [x] Corrección de perspectiva y detección de horizonte automáticas (botón Automático de
      Perspectiva; el horizonte ya lo hacía Enderezar automáticamente). (v231)
- [x] CLAHE (contraste local adaptativo), normal y Premium. (v231)
- [x] Análisis de nitidez (mapa de enfoque, mejor toma). (v231)
- [x] Detección y enderezado automático de documentos. (v231)
- [x] Usar el análisis de nitidez para elegir la referencia en Apilar fotos. (v251)
- [x] Documentos: mejora opcional del fondo (aclarar el papel, gris, blanco y negro) y varias páginas (PDF). (v251)
- [x] Perspectiva automática con puntos de fuga horizontales (fachadas vistas de lado). (v251)

## Fase 9 · Corrección de lente con perfiles reales ✅ (v233)
- [x] Base de perfiles por objetivo (distorsión, viñeteo y aberración): Lensfun, CC BY-SA 3.0
      (uso comercial permitido; hay que atribuir y compartir igual la base derivada, que va
      aparte del código: `assets/lensdb/`). (v233)
- [x] Aplicación automática según los datos EXIF de cámara y objetivo. (v233)
- [x] Móviles y cámaras sin objetivo en la base: perfiles propios del usuario (crear, importar, exportar; se aplican solos a esa cámara). (v251)
- [x] Modelo «acm» (radial + tangencial de Adobe) y viñeteo ACM; recorte del propio archivo. (v251) No se leen los .lcp.
- [x] Aplicarlo a RAW antes del revelado y en lote (Corrección de lente automática). (v251)

## Fase 10 · Selección por texto ✅ en parte (v234)
- [x] Selección por texto con vocabulario CERRADO: las 150 categorías de ADE20K del DeepLab que ya
      viaja con la web (Apache-2.0), con sinónimos en español, colores y «sin X». (v234)
- [x] Máscara editable resultante, a resolución completa (por bloques, fase 3, y borde guiado). (v234)
- [x] **Vocabulario abierto** («una taza azul», «el logo»): hecho en la fase 20 con CLIPSeg (v246).
- [x] «Pelo» y partes de la cara con BiSeNet (pelo, cara, piel, ojos, cejas, nariz, boca, labios, orejas, cuello, gafas,
      sombrero): el titular amplía la excepción de uso no comercial a esta función (no hace uso comercial). (v244)

## Fase 11 · Ajustes en coma flotante ✅ en parte (v236)
Los ajustes y filtros de 8 bits pierden los bits extra de las fotos de 16 bits.
- [x] Interfaz de cálculo en coma flotante para `runAdjust` (`float`, convive con la actual): sólo actúa si la
      capa trae origen de 16 bits que cubre el lienzo; la capa de filtro conserva sus 16 bits. (v236)
- [x] Migrados los ajustes de color puro: Brillo y contraste, Niveles, Curvas, Balance de blancos, Tono y
      saturación, Exposición, Color por canales, Mezclador de canales y Vibrance. (v236)
- [x] (→ fase 20) Resto de ajustes (Sombras y luces, Tono, Banda tonal, Color selectivo, Equilibrio de color, Mapa de
      degradado, Blanco y negro, los que usan `applyDirect`) y los modos Premium con su propio motor.
- [x] (→ fase 20) Capas con origen de 16 bits recortado o desplazado (hoy sólo cuando cubre todo el lienzo).

## Fase 12 · Filtros en coma flotante ✅ en parte (v237)
- [x] Motor común (`js/editor/floatfilter.js`) y opción `float` en `runFilter` y en el diálogo en vivo de
      photo-tools: «color» (rejilla RGB + interpolación, para lo que sólo mira el color) y «delta» (el cambio de
      un filtro local se suma a los 16 bits del origen). El lienzo de 8 bits es el redondeo tramado de los 16. (v237)
- [x] Con «delta»: Desenfoque gaussiano, Enfocar, Movimiento, Detalle y estructura, Viñeteado, Añadir ruido, Lente,
      Radial, De superficie, Ruido por canal, Nitidez inteligente, Galería de desenfoque, Desenfoques clásicos,
      Restauración, Enfoque avanzado, Textura y grano, Convolución, Reducción de ruido, Enfoque selectivo, Retoque de
      retrato y PurePixel. Con «color» (por `runAdjust`): Estilos (looks) y Tabla de color (LUT). (v237)
- [x] No se migran a propósito los filtros que mueven la imagen (distorsiones, desplazar, pixelar, gran angular,
      deformación) o la sustituyen (paso alto, estilizar, artísticos, interpretar, IA): sus 16 bits no significan nada.
- [x] Realify (simulación de captura), Filtro Vintage y Revelado fotográfico siguen con salida de 8 bits: sus
      motores son shaders de WebGL; hace falta salida RGBA16F/float y su lectura (ver fase 13).
- [x] Cálculo en coma flotante «de verdad» (no por delta) para el desenfoque, el enfoque y el ruido, que hoy
      parten del filtro nativo de 8 bits del lienzo.

## Fase 13 · Compositor de la vista previa en GPU de coma flotante ✅ en parte (v238)
- [x] Fusión de capas, opacidad, 28 modos de fusión, máscaras, recorte, grupos, Fusionar si y capas de ajuste en
      WebGL2 con RGBA32F/RGBA16F (`js/gpu/floatcompositor.js`); contrastado con el motor de exportación en CPU
      (máx. 0,03 niveles en 32 bits, 0,4 en 16 bits). Capas con origen de 16 bits y documentos Display P3 incluidos. (v238)
- [x] Tramado al mostrar en pantalla (el mismo de la exportación). (v238)
- [x] Estilos de capa y «Fusionar si» en el motor de coma flotante de exportación: ya no se parte del aplanado de
      8 bits (`collectStyleShapes` en `layertree.js`, `applyStylesBand` en `precision-stack.js`). (v238)
- [x] Estilos de capa (sombra, resplandor, trazo, degradado) en la vista previa de GPU: hoy, con estilos, el
      documento se compone en 8 bits. Las láminas de 8 bits de `collectStyleShapes` ya valen como entrada.
- [x] Trazo en curso (pincel, borrador) en la GPU: hoy mientras se pinta se compone en 8 bits.
- [x] Caché de texturas por capa (hoy se suben las capas en cada composición); documentos grandes por mosaicos
      (≥ 18 MP en escritorio, ≥ 8 MP en móvil) siguen en 8 bits.

## Fase 14 · Documento en alta precisión ✅ en parte (v239)
Lo más costoso: ×2–×4 de memoria (12 MP: ~48 MB por capa → 96–192 MB).
- [x] Los 16 bits de origen viajan con el lienzo al girar, voltear, recortar y ampliar el lienzo, con deshacer y rehacer
      (`remapHi`, `hiCoversCanvas` en `core/hisrc.js`; `transformAll` en `imageops.js`, `cropDoc`). (v239)
- [x] Proyectos `.realify` y guardado antes de actualizar con los 16 bits (PNG de 16 bits dentro del proyecto). (v239)
- [x] Duplicar capa conserva el origen de 16 bits. (v239)
- [x] Redimensionar con 16 bits: remuestreo en 16 bits/float con el método elegido (hoy se sueltan; el lienzo de 8 bits
      se remuestrea en el worker y el origen no corresponde). Requiere versiones en coma flotante de los núcleos de
      `resample.js` y volver a tramar el lienzo desde el resultado.
- [x] El autoguardado periódico no lleva los 16 bits: recuperarlo tras un cierre brusco deja la foto en 8 bits.
- [x] Capas y máscaras en 16 bits/float PROPIOS (hoy sólo la capa de fondo, o la de un filtro, lleva origen de 16 bits; (hecho en parte; lo que falta sigue en «16 bits, precisión y rendimiento» más arriba)
      pintar, clonar o pegar trabajan sobre 8 bits), por bloques en el móvil.
- [x] Perspectiva, enderezar y otras operaciones que remuestrean capas siguen soltando los 16 bits.
- [x] Procesado «lazy» por bloques inspirado en libvips: la edición como grafo de operaciones y cálculo sólo de los (hecho en parte; lo que falta sigue en «16 bits, precisión y rendimiento» más arriba)
      bloques necesarios para la vista o la exportación.

## Fase 15 · Metadatos y privacidad ✅ en parte (v240)
ExifReader (MPL-2.0, sin modificar).
- [x] Inspector: EXIF, IPTC, XMP, ICC, MPF, Photoshop, MakerNotes y miniatura, con resumen de datos personales. (v240)
- [x] Al exportar JPEG, PNG y WebP: conservar autor/copyright, fecha, cámara, GPS y descripción por separado, o limpiar todo;
      el perfil ICC del documento se incrusta como siempre. (v240)
- [x] «Limpiar metadatos»: opción de quitar sólo ubicación y números de serie, sin recomprimir. (v240)
- [x] Metadatos al exportar en AVIF, JPEG XL, TIFF y PDF. (v253)
- [x] Notas del fabricante (MakerNote) en el mismo desplazamiento, IPTC en PNG (perfil crudo) y WebP (vía XMP), XMP extendido de JPEG. (v253)
- [x] Editar los metadatos (título, descripción, autor, copyright, palabras clave, fecha, ubicación) antes de exportar. (v253)
- [x] Procedencia C2PA en el inspector (manifiesto, acciones, firma, hash de los datos; sin verificar la firma). (v253)
- [x] Lo que queda está en la lista de arriba («Metadatos (fase 15)»).

## Fase 16 · HEIC, PSD y PSB ✅ en parte (v241)
- [x] Exportar HEIC (v245): sin libheif ni x265 (GPL, incompatible con PolyForm Noncommercial, y patentes HEVC): se usa el codificador
      HEVC del dispositivo vía WebCodecs y un empaquetador HEIF propio (`js/io/heic.js`, `js/io/heif.js`). Limitaciones: sólo donde el
      dispositivo codifica HEVC; 8 bits (HEIC de 10 bits y metadatos EXIF/ICC propios, pendientes); sin probar en dispositivo real.
- [x] PSD: grupos, máscaras reales, 27 modos de fusión, efectos de capa (sombra, resplandor, trazo, degradado), ajustes
      Invertir/Niveles/Curvas, 72 ppp y sRGB; importación de modos, máscaras, efectos y ajustes. (v241)
- [x] PSB (documentos grandes): exportar y abrir. (v241)
- [x] PSD/PSB de 16 bits (sólo la imagen final, escritor propio). (v241)
- [x] PSD: objetos inteligentes, texto editable, Exposición/Blanco y negro/Tono/Brillo, «Fusionar si», capas de 16 bits, metadatos y abrir 16 bits sin bajarlos a 8. (v254)

## Fase 17 · PDF profesional ✅ en parte (v242)
pdf-lib (MIT).
- [x] Multipágina, A5/A4/A3/Carta/Legal, márgenes, sangrado, resolución objetivo, portada y numeración; varias imágenes
      por página; metadatos. (v242)
- [x] Imágenes a la resolución objetivo sin recomprimir de más (JPEG que ya cabe → tal cual). (v242)
- [x] Una página por capa, PDF/X con CMYK (sin perfil ICC), marcas de recorte, fuentes propias, fondo de transparencias y reordenar imágenes. (v254)
- [ ] (Antes de la v254) una página por capa/artboard del documento, PDF/X (perfil de salida CMYK e intención), marcas de recorte
      dibujadas, texto de la portada con más estilo y fuentes propias (hoy Helvetica), imágenes con transparencia en
      modo JPEG sobre un color de fondo a elegir, y orden/quitado de las imágenes añadidas.

## Fase 18 · Informe de errores en Ayuda ✅ en parte (v243)
- [x] Diagnóstico: anota qué archivo no se pudo cargar y con qué código (también tras la autorreparación). (v243)
- [x] Entrada «Informar de un error» en Ayuda (móvil y escritorio): qué ha pasado, correo opcional y casilla
      «Adjuntar diagnóstico»; la imagen sólo si se marca. (v243)
- [x] Receptor `/api/informe` (`server/informe/`): destinatario fijo, `limit_req`, tamaño máximo, campo trampa,
      cabeceras limpias, correo sólo en `Reply-To`; sección en la Política de privacidad. (v243)
- [x] «Enviar informe» en el panel de «no ha podido arrancar», siempre preguntando. (v243)
- [x] **Instalado en el VPS** (5 oct 2026): usuario `informe`, `informe.service` (`INFORME_TO=djl@djl.red`), nginx con
      `/api/informe`; prueba pública correcta. SPF/DKIM/DMARC opcionales (el destino es un buzón local del mismo servidor).

## Fase 19 · Extras de infraestructura ✅ evaluada y descartada (5 oct 2026)
No mejoran el resultado; sólo si sobra tiempo. Se midieron en Chromium (3000×2000, equipo de pruebas sin GPU) y **no
compensa adoptar ninguna**:
- [x] **Pica 9.0.1** (MIT) para miniaturas de interfaz. Miniatura de 72×48 frente a una referencia de promedio por área:
      `drawImage` calidad «high» (y «medium») error medio 1,98/255 en 0,06 ms; Pica (box/hamming/lanczos2) 0,18–0,21/255 en
      68–78 ms. Es unas 10 veces más exacta pero una diferencia de 2 niveles sobre 255 no se ve en una miniatura de 48 px,
      cuesta ~1000 veces más y obliga a hacer asíncrono `layerThumb()` (hoy síncrono, usado al pintar el panel de capas).
      Descartada; las miniaturas siguen con `drawImage`. Reconsiderar sólo si aparecen miniaturas grandes con aliasing visible.
- [x] **Photon 0.3.3** (Apache-2.0, 1,9 MB de WASM) como respaldo de CPU. Desenfoque gaussiano r=10: 705 ms frente a
      240 ms del filtro nativo del lienzo (`ctx.filter`, que ya usa Realify), enfoque 452 ms, sólo la conversión
      de entrada 38 ms. Es más lento, y sus algoritmos (8 bits, sin luz lineal ni OKLab) no dan el mismo resultado que los
      motores de Realify, así que no puede ser un respaldo equivalente de las rutas GPU/CPU validadas. Descartada.
- Las dos quedan fuera de `js/vendor` (no se incorporó ninguna).

## Fase 20 · Cabos sueltos de las fases 10 y 11 ✅ en parte (v244)
- [x] **Selección por texto con vocabulario abierto** (CLIPSeg rd64-refined, Apache-2.0, fp16, 273 MB, tokenizador CLIP propio,
      diccionario ES→EN, foto entera + mosaicos 2×2, borde con filtro guiado). (v246) Pendiente de mejora: la máscara es blanda (352 px por
      vista) y los objetos muy pequeños pueden fallar; probar el modelo con WebGPU (hoy sólo CPU); más palabras en el diccionario ES→EN.
- [x] «Pelo» y partes de la cara con BiSeNet; excepción no comercial ampliada. (v244)
- [x] **Ajustes migrados a coma flotante** (v248): Sombras y luces, Tono, Banda tonal, Color selectivo, Equilibrio de color, Mapa de
      degradado, Blanco y negro, `applyDirect` (niveles/contraste automáticos, invertir, mejora automática) y los Premium con motor
      propio (CLAHE, Iluminar foto oscura, Zero-DCE++, ajustes avanzados de color). Prueba `tests/float-ajustes.mjs` (24 ajustes).
      Límite: en 8 de ellos la prueba usó parámetros por defecto que no cambian la imagen («cambia:false»), así que la suavidad
      16 bits sólo está comprobada de forma directa en los demás; repetir con parámetros explícitos.
- [x] **Capas con origen de 16 bits parcial** (v248): `hiRect`, motores (`applyFloatFromBase`, `applyDeltaFromBase`, compositor) y
      guardado de proyecto con rectángulo (`tests/hi-parcial.mjs`). Ninguna operación produce hoy un origen parcial, y las que
      mueven píxeles (girar, recortar) lo descartan. *(pendiente: producirlo al pegar/colocar capas)*
- [x] **CLAHE Premium** (v248): la causa era que, con fotos grandes, la vista previa reducida no se refinaba a resolución completa
      porque el tiempo estimado superaba 3 s; ahora CLAHE admite hasta 14 s (`refineEstMs`) y el cálculo guarda a/b de OKLab (2× menos raíces cúbicas).
- [x] **Límite de memoria** (v248, `tests/codec-memoria.mjs`): AVIF 8/10 bits aguantan 24 MP (pico ≈ 2,4 GB); JPEG XL aborta a 24 MP
      (se agota el WASM de 4 GB) y funciona a 20 MP, así que el límite pasa a 16 MP en ordenador y 6 MP en móvil.

## Fase 21 · Panorámica al nivel de PTGui 🚧 en curso (v287 → v295)

Hoja de ruta acordada el 28 oct 2026. Cada etapa se publica sola, con rama propia, versión, prueba y documentación; no se sube a
`main` hasta que lo pida el titular. La interfaz sigue mínima (vista normal casi sin opciones; lo avanzado, plegado) y todo se
revisa en móvil y escritorio. Banco de medidas: `node tests/panorama-banco.mjs` (`SALIDA=ruta.json`, `FOTOS=<carpeta>`).

- [x] **Etapa 0 · Base** (v287): cosido en el dispositivo (ORB + RANSAC, giro puro, cilindro/esfera, orden automático, costuras `seam`);
      (el respaldo en servidor se retiró en la v296).
- [x] **Etapa 1 · Medir y afinar** (v288): banco `tests/panorama-banco.mjs` con ocho escenas de verdad conocida; ordenar las fotos con
      1500 puntos (en vez de 5000) deja la precisión igual y quita ~70 % del tiempo (10 fotos: 50 s → 15 s; tus 5 fotos: 14 s → 9 s,
      en Chromium sin GPU).
      Medidas de partida (v288, giro entre fotos / focal):

      | Escena | Colocadas | Giro medio | Giro máx. | Focal | Veredicto |
      |---|---|---|---|---|---|
      | base (4) · larga (10) · pulso (6) | todas | 0,05–0,09° | ≤ 0,2° | ≤ 0,5 % | bien |
      | objetos en movimiento · ruido y exposición | todas | ≤ 0,06° | ≤ 0,11° | ≤ 0,1 % | bien |
      | **distorsión de lente** (k1 = −0,08) | todas | **5,0°** | **9,9°** | **8,5 %** | falla → etapa 3 |
      | **paralaje** (cámara desplazada 12 cm/foto) | todas | **2,5°** | **4,8°** | 3,9 % | límite del giro puro → etapas 2, 4 y 6 |
      | **poca textura** (contraste 12 %) | **1 de 4** | — | — | — | falla → etapa 5 |

      Pendiente de la etapa: medir con fotos reales variadas (panorámica de 10+, personas/coches, interior, móvil) y más de 10 fotos
      (hoy sólo se ordenan solas hasta 10); medir memoria real (el heap de JS del banco es poco fiable con WASM).
- [x] **Etapa 2 · Ajuste de haces** (v289): `plugins/panorama/bundle.js` (matemática pura: Levenberg–Marquardt con pérdida de Huber sobre
      log f y un giro por foto) conectado en `solveCamera`; usa las coincidencias consecutivas (completas) y atajos no consecutivos de la
      ordenación (peso 0,3, sólo si encajan con los giros encadenados). Pruebas: `tests/panorama-bundle.mjs` (Node, sin navegador).
      Resultado en el banco (v288 → v289, giro medio/máx. ° · focal %):
      `base` 0,058/0,093 → 0,002/0,003 · `pulso` 0,053/0,109 → 0,010/0,021 (focal 0,45 → 0 %) · `ruido` 0,056/0,106 → 0,035/0,073 ·
      `larga` 0,086/0,196 → 0,076/0,186 · `moviles` 0,035/0,084 → 0,033/0,065 ·
      **`largadificil`** (10 fotos, poco contraste, ruido, giros a pulso) 0,369/0,949 → **0,061/0,152** y focal **4,97 → 0,02 %**.
      Sin cambio donde lo que falla es otra cosa: `distorsion` (etapa 3) y `pocatextura` (etapa 5). Con `paralaje` la focal mejora
      (3,9 → 1,5 %) pero el giro frente a la «verdad» empeora (2,5 → 3,5°): con la cámara desplazada no existe un giro puro correcto,
      y falta una medida de calidad de costura para juzgarlo (etapa 4). Tiempo igual (±0,3 s).
- [x] **Etapa 3 · Lente** (v290): el ajuste de haces estima también la distorsión radial (k1, k2) común a todas las fotos (pérdida de Cauchy,
      que ignora las coincidencias lejanas) y la proyección final la deshace al remuestrear. Sólo se acepta si el residuo baja al menos un
      20 %, si el residuo previo es apreciable y si k1 y k2 son plausibles; con lentes ya corregidas (móviles) no se toca nada.
      Resultado en `distorsion` (k1 real −0,08): giro medio/máx. **4,99°/9,99° → 0,27°/0,54°**, focal **9,0 → 0,5 %**, k1 estimada −0,074.
      Las demás escenas y tus 5 fotos no cambian (lente no aceptada; residuo de tus fotos 15,4 → 1,1 px con sólo giros y focal).
      `tests/panorama-bundle.mjs` recupera k1 y k2 (±0,01) y la focal (0,08 %) con falsas coincidencias.
      Pendiente de esta etapa: centro óptico (se supone el centro de la foto) y leer la focal del EXIF como valor inicial/restricción
      (la focal se sigue estimando sólo con las fotos); probar con una lente real muy distorsionada (ojo de pez, gran angular de réflex).
- [x] **Etapa 4 · Costura y mezcla** (v291): `plugins/panorama/multiband.js` (+ `color.js`). Cada pareja que se solapa tiene su costura por el camino
      de menor diferencia entre las dos fotos (programación dinámica en una rejilla gruesa, con margen alrededor de lo que difiere mucho),
      de modo que rodea a los objetos que se mueven; la mezcla es multibanda (pirámides de Laplace de 5 niveles, escala de raíz de la luz
      lineal, cada foto en su propia caja para no gastar memoria). Fusión `"multiband"` por defecto en `stitchLocal`; con un mosaico mayor
      de 12 MP en ordenador o 6 MP en móvil se vuelve a la mezcla por distancia al borde.
      Medida nueva en el banco: «doble» = % de píxeles de solape que no se parecen a ninguna de las fotos que los cubren (fantasmas).
      Escena con objetos en las costuras: **3,19 % → 0 %** (la imagen ya no tiene objetos a medias); resto de escenas ≈ 0 % antes y después.
      Pruebas: `tests/panorama-mezcla.mjs` (Node: un disco que sólo sale en una foto, 25 % de diferencia de exposición; sin dobles y escalón de
      exposición 0,7 frente a 1,7 niveles con la mezcla antigua, con costura vertical y horizontal).
      Coste: ~3× el tiempo de mezcla (mosaico de 7 MP: ~6 s en Node; tus 5 fotos pasan de ~9 a ~14 s de total en Chromium sin GPU).
      Pendiente: con paralaje (tus arcos cercanos) la costura puede cortar un borde y dejar una cuña; medirlo con una escena de paralaje con
      verdad conocida; optimizar (WebAssembly o menos niveles) si el tiempo molesta en móvil; costura por grafo (graph cut) en vez de un
      camino por pareja si hay solapes múltiples complicados.
- [x] **Etapa 5 · Mejores puntos** (v292): no hizo falta otro detector. Con ORB, la escena de poca textura fallaba porque todas sus diferencias
      quedaban por debajo del umbral de esquinas (FAST): 0 puntos con el umbral por defecto. Ahora, en `createPairMatcher`
      (`js/cv/align.js › grayMat`, con `boost`), las fotos de poco contraste (desviación típica < 22 de 255) se suavizan 3×3 y se estiran entre
      los percentiles 1 y 99; una foto normal no se toca (resultados idénticos, tus 5 fotos incluidas). En un par de la escena plana:
      0 → 525 coincidencias buenas. Banco (v291 → v292):
      `pocatextura` (contraste 12 %): **1 de 4 → 4 de 4 fotos**, giro 0,004°, focal 0,06 % · `muypoca` (5 %): 4 de 4, giro 0,38°, focal 1,1 % ·
      `texturalarga` (8 fotos, 15 %): 8 de 8, giro 0,02° · `largadificil` (contraste 35 % con ruido): giro 0,061° → 0,019°, ahora con atajos
      (17 parejas en vez de 9), a cambio de más tiempo (1,8 → 13,7 s: antes casi no encontraba coincidencias). Resto de escenas idénticas.
      Probado y descartado: elegir otro detector (SIFT/AKAZE no están en el OpenCV.js incluido; compilar uno a medida pesaría más y no era necesario),
      bajar el umbral FAST (4958 puntos pero sólo 308 coincidencias buenas frente a 525 con estiramiento) y la ecualización global (mejor en la escena sintética,
      pero cambia el tono relativo entre fotos con contenido distinto).
      Pendiente: fotos reales de baja textura (cielo, niebla, paredes lisas) para confirmar el umbral; emparejado por zonas si aparecen
      concentraciones de puntos; fachadas repetidas sigue siendo un riesgo (se mantiene el filtro de atajos).
- [x] **Etapa 6 · Opciones avanzadas** (v293), plegadas y con los valores de siempre por defecto: proyección (automática, cilíndrica,
      esférica, plana, estereográfica), mezcla (multibanda / costura / degradado), lente, exposición y orden automático.
      Pendiente de esta etapa: edición manual de puntos de control, máscaras (excluir/forzar zonas) y recorte manual; proyecciones
      de pez-ojo y de Mercator; guardar los ajustes entre sesiones.
- [x] **Etapa 7 · Premium 👑** (v294): Premium sube la calidad del motor (copias de análisis de 1600 px, 9000 puntos por foto, 1200
      coincidencias por pareja en el ajuste, multibanda de 6 niveles y hasta 24 MP/9 MP) además de resolución y Lanczos; apagado, igual
      que en la v293. Aclaración: el ajuste de haces, la lente y la multibanda ya estaban en la versión normal desde las etapas 2–5 y no
      se han quitado. Pendiente: mezcla en luz lineal real (hoy raíz de luz lineal, para evitar halos), centro óptico, medir cuánto
      mejora Premium con fotos reales y en un móvil.
- [x] **Etapa 8 · Editor completo** (v295): interfaz como «Unir fotos» (móvil y escritorio), vista previa con análisis en caché, proyecciones
      Mercator y ojo de pez, horizonte (nivelar, rumbo, inclinación, giro), recorte manual, máscaras (excluir/mantener), puntos de control
      a mano, orden automático hasta 15 fotos con aviso y opciones recordadas.
      Pendiente de esta etapa: puntos de control con detección de errores (residuo por punto), zoom con pellizco en los editores, máscaras
      automáticas (personas), proyecciones de Pannini y cúbica, lo que PTGui llama «optimizador» con elección de parámetros.
- [ ] **Transversal**: más de 15 fotos con orden automático (grafo de coincidencias en vez de todas las parejas); límite de memoria
      en móvil; probar el cosido local en un móvil real; leer la focal del EXIF.

**Seguridad de la copia**: etiqueta `v287-backup` en GitHub (estado antes de esta fase). Falta proteger `main` (Settings › Branches)
y una copia `--mirror` fuera de GitHub.

---

## Descartado y por qué
- **Cuantizar modelos a INT8/Q4**: empeora la calidad.
- **Fabric.js, TOAST UI Image Editor u otro editor completo**: crearían un segundo modelo de
  capas y lienzo; Realify ya supera su alcance.
- **Transformers.js como segundo motor de inferencia**: sólo para experimentar con un modelo
  concreto; lo que se adopte va al motor ONNX común.
- **image-js como sustituto del pipeline** (sí como fuente de algoritmos concretos) y
  **libvips completo en el navegador** (inspira la fase 14, no se integra).
