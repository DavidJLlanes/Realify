# Registro de cambios

Todos los cambios relevantes de [Realify](https://realify.es) se documentan en
este archivo.

El formato se basa en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).
Realify se publica de forma continua en [realify.es](https://realify.es), por lo
que las entradas se agrupan por fecha.

## [Sin publicar]

- **Auditoría de seguridad y errores (tras la 364)**: relevo de fotos (`server/traspaso/traspaso.py`) más robusto: tope global de códigos fallidos (300/h entre todas las IP, contra probar códigos desde muchas direcciones), `Content-Length` no numérico → 400 en vez de excepción, y 60 s de tiempo máximo por conexión. `npm run verify` vuelve a pasar (línea base al día con `errorMotor`, `liberar` y el renombrado a `local-contrast.js`).

### 2.6.0 (compilación 370) · Revelador RAW: exposición y negro correctos, perfil de la cámara, kelvin y ajustes .xmp de Lightroom
Comprobado con cuatro RAW reales (Canon 5D Mark II y 40D, dos Nikon) frente al JPEG de la cámara y a RawTherapee 5.10; esos archivos no están en el repositorio.
- **Fotos negras**: «Negro por canal» valía −1 y LibRaw lo tomaba como un nivel real; en cámaras con negro 0 (las dos Nikon probadas) la foto salía negra. Ahora vacío o negativo es automático (los ajustes antiguos con −1 también), y vaciar el campo ya no da error.
- **Fotos oscuras**: al reconstruir las altas luces, LibRaw divide la foto por la relación entre los multiplicadores del balance (≈ 1,2 pasos). `decoder.js › highlightScale` la calcula y el revelado la devuelve en coma flotante, con hombro en el modo normal: las luces reconstruidas se recuperan bajando la exposición o las altas luces. La fusión HDR conserva su escala.
- **Perfil de tono** (Perfil): «Como la cámara» deduce la curva y la intensidad del color del JPEG incrustado igualando histogramas (`profile.js`); «Estándar» si no hay JPEG; «Neutro», sin curva. Diferencia media con el JPEG de la cámara (ΔE): 2,5–6, frente a 5–13,5 de RawTherapee con su curva automática en las mismas fotos. HDR y apilado siguen con la respuesta lineal.
- **Balance de blancos en kelvin** (`camera.js`): temperatura (2000–12 000 K) y matiz con la matriz de color de la cámara, y preajustes reales (Luz día 5500 K, Nublado 6500, Sombra 7500, Tungsteno 2850, Fluorescente 3800, Flash 5500). «Luz día» antes no hacía nada. El cuentagotas da kelvin. Las fotos que no son RAW siguen con el balance relativo.
- **Detalle de partida según el ISO**: ruido, ruido de color y enfoque.
- **«Motor RAW» pasa al final, como «Avanzado»**.
- **Importar ajustes de Lightroom / Camera Raw** (Perfil › Importar .xmp…, también en Revelado fotográfico; o abriendo a la vez el RAW y su .xmp): balance, exposición, contraste, luces, sombras, blancos, negros, textura, claridad, neblina, intensidad, saturación, enfoque, ruido, grano, viñeta, perfil de lente, curvas (paramétrica, de puntos y por canal), mezclador HSL, blanco y negro y gradación (`xmp.js`, `look.js`: tabla 3D igual en GPU y CPU). También lee el XMP de un DNG, JPEG o TIFF. Es aproximado y avisa de lo que no traslada: máscaras, recorte y giro, geometría, borrados, calibración y perfiles creativos.
- Móvil: el texto del botón «Abrir en Realify» del revelador casi no se leía.
- Pruebas: `npm run test:raw` (`tests/plugins/raw/camara-xmp.mjs`); `rendering.mjs` vuelve a pasar.

### 2.5.1 (compilación 369) · Auto con IA y estilos de Basic revisados con 16 fotos reales
- Revisión con 16 fotos de David (paisaje, arquitectura, animales, retrato, noche, blanco y negro). Las fotos no están en el repositorio.
- **Auto con IA**: el modelo (entrenado con fotos sin revelar) hundía las sombras de los JPEG ya revelados (gris 32 → 0; un 10 % de la foto del gato a negro puro), apagaba los blancos (255 → 215 en la paloma blanca), teñía el blanco y negro (azul o verde) y saturaba de más los colores ya intensos (caballos +33 %, embalse azul +37 %). Ahora la tabla se corrige en sus nodos (suelo de luz en sombras y luces con el tono de entrada; los colores intensos apenas ganan saturación, los apagados hasta un 60 %) y en las fotos en blanco y negro o viradas sólo se toma la luz (`basic/js/engine/autoia.js`). Resultado: negro puro y blancos como el original, el blanco y negro sin color, saturación +5 a +20 % en vez de +33–37 %.
- **Estilos**: en Basic, la saturación de los estilos escala el color alrededor de la luz y se acerca al borde de la gama con un hombro suave (antes, saturación HSL que recortaba): la hierba al sol y la piedra clara conservan la textura. Píxeles recortados de media en los estilos vivos: Technicolor 17 → 10 %, Pop art 25 → 16 %, Neón nocturno 15 → 9 %, Lomo 7 → 2 %. También en las miniaturas. Pro no cambia (`applyLook` admite `saturar`, opcional).
- Pruebas: `tests/basic/auto-lut-comparar.mjs` comprueba blanco, sombras, blanco y negro sin tinte y que la saturación no se salga de la gama.

### 2.5.0 (compilación 368) · Auto con IA, LUT .cube, Comparar y más precisión en Basic; Licuar fino y guardar lo arrastrado en Pro
- **Auto con IA (Basic)**: «Auto» ejecuta una vez por foto una red pequeña (Image-Adaptive-3DLUT, Zeng et al., TPAMI 2020; ≈ 270 000 parámetros, en JavaScript puro, sin ONNX) que da los pesos de una tabla de color 3D hecha para esa foto (retoque de experto de MIT-Adobe FiveK). La regla de Auto ajusta la intensidad y los demás ajustes trabajan encima. Modelo de 0,87 MB incluido en la web (`assets/models/autolut/`, empaquetado sin PyTorch con `tools/models/autolut-empaquetar.py`; diferencia con el original ≤ 1,7 niveles). Licencia: código y pesos Apache-2.0, **datos FiveK de uso no comercial** (`noncommercial: true`, `docs/MODELOS.md`). Sin el modelo (sin conexión la primera vez), el Auto clásico.
- **LUT .cube (Basic)**: en Estilos, «+ LUT» carga tablas de Lightroom, Photoshop, DaVinci o Capture One; se guardan en IndexedDB con su miniatura e intensidad y la × las quita. Interpolación tetraédrica con tramado (`applyCubeLutPreciso`, nuevo en `js/filters/lut/engine.js`; el filtro LUT de Pro no cambia).
- **Comparar (Basic)**: mantener pulsado el botón nuevo (junto a «···») o la tecla C enseña el original.
- **Nitidez al tamaño final y vista previa adaptativa (Basic)**: el radio de la nitidez sale del tamaño final y se escala a la vista previa (antes el radio mínimo la hacía más fuerte en la vista que en la copia); la vista previa usa la resolución de la pantalla con un tope por memoria (1200–2400 px, 1600 en el iPhone).
- **Licuar · congelado al píxel (Pro)**: además de los puntos de la rejilla, lo pintado se guarda en una máscara (hasta 2048 px) y se repone del original tras deformar: un pincel de 24 px protege su zona aunque al lado se empuje 120 px. Superposición roja con la forma exacta.
- **Guardar sobre el archivo arrastrado (Pro)**: soltar una foto en la ventana (Chrome/Edge de ordenador) también da permiso para que Ctrl+S la sobrescriba.
- **`js/analysis/metrics.js` → `plausibility.js`**: el nombre podía coincidir con las listas de los bloqueadores de rastreo (como pasó con `clarity`).
- Pruebas: `tests/basic/auto-lut-comparar.mjs` (en `test:basic`) y `tests/archivo/novedades-photopea.mjs` (congelado fino).

### 2.4.0 (compilación 367) · Motor de revelado de Basic: más precisión, mejor orden y mejor exportación
- **Precisión entre pasos**: color → luces y sombras → contraste → viñeta se calculan en luz lineal y coma flotante y la foto se redondea a 8 bits **una sola vez**, con tramado (`basic/js/engine/lineal.js`). Error máximo frente a un cálculo sin redondeos: de 1,75 a 0,95 niveles; menos bandas en cielos y degradados.
- **Luces recuperables**: lo que la exposición pasa del blanco se conserva hasta «Luces altas», que lo recupera con su color (antes quedaba gris); si al final algo sigue por encima, un hombro suave lo comprime en vez de recortarlo.
- **Orden de revelado**: reducir ruido es lo primero (antes iba después del color y las luces, que ya habían amplificado el ruido); definición y nitidez, lo último.
- **Luces y sombras locales a dos escalas** (entorno amplio y medio, ambos con filtro guiado): la corrección sigue la forma de la escena sin aplanarla.
- **Reducir ruido nuevo** (`js/filters/library/denoise-engine.js`): luminancia y color por separado; el color con un filtro guiado conjunto amplio (sin halos de color) y la luminancia con un umbral que sale del ruido medido en la foto (Immerkær). En la prueba: −42 % de ruido conservando el 99 % del borde.
- **Display P3**: saturación e intensidad en OKLab con las primarias reales de la foto en Basic y en Vibrance Premium de Pro; luminancias con coeficientes de P3.
- **Exportar mejor**: al reducir, último paso Lanczos-3 en luz lineal (`js/core/util/lanczos.js`, en `reduceBySteps`: exportaciones de Pro a otro tamaño y fotos de más de 16 MP en Basic); los JPEG se codifican con **MozJPEG** (`js/vendor/mozjpeg`, ≈ 250 KB bajo demanda): progresivo, Huffman optimizado y color 4:4:4 con calidad ≥ 90. Si no cabe en memoria o falla, el codificador del navegador.
- **Código compartido**: `applyColorMap` (opción `lin`), `applyBCPremium` y `applyShadowsHighlightsPremium` (opciones `lineal` y `p3`) y `vineteaLineal`; sin esas opciones, Pro hace exactamente lo de antes (la prueba de humo de `verify` sale equivalente).
- Prueba nueva: `tests/basic/calidad-motor.mjs` (en `npm run test:basic`).

### 2.3.0 (compilación 366) · Nitidez y color en iPhone
- **Fotos de iPhone a su resolución**: al abrir una foto en un móvil o tableta, el lado largo máximo sube de 2400 a 4096 px, con un tope de 12,6 megapíxeles de área (Safari no dibuja lienzos de más de unos 16,7 MP). Una foto de 12 MP ya no se reduce; una de 48 MP se abre a 4096 × 3072. Apilado, escáner de documentos y el resto de funciones mantienen su límite (`docSizeLimit` con la opción `photo`).
- **Color Display P3 sin umbral alto**: un documento pasa a P3 en cuanto la foto tiene 3 píxeles fuera de sRGB en una miniatura de 384 px (antes hacía falta el 0,2 %, y las fotos de iPhone con pocos colores vivos se recortaban a sRGB).
- **Filtro Cámara, valores por defecto más suaves**: saturación −4 (antes −12), desaturación del viñeteo 15 (34), Bayer 50 (70), submuestreo de croma 35 (55) y micro-deformación 16 (26). Los presets no cambian.
- **Realify Basic en Display P3**: Basic abre las fotos de gama amplia en P3 (lienzos, vista previa y resultado final), las guarda con su perfil ICC y el traspaso a Realify Pro conserva el color completo. En el menú «···» aparece «Guardar en sRGB (más compatible)» cuando la foto es P3. La reducción de fotos de más de 16 MP es por pasos de mitad con suavizado de calidad.
- **Código compartido**: `reduceBySteps` (`js/core/util/canvas.js`) y `canvasToBlob` con perfil (`js/io/export/export-utils.js`) los usan Basic y la exportación de Realify; `setWorkSpaceOverride` (`js/core/colorspace.js`) permite fijar el espacio sin documento. Prueba nueva: `tests/basic/color-p3.mjs`.

### 2.2.0 (compilación 365) · Ideas de las peticiones de Photopea
- **Guardar (Ctrl+S) sobre el mismo archivo** (Chrome/Edge de ordenador): «Abrir imagen» usa el selector del sistema con permiso de escritura y Guardar escribe la edición encima del JPEG, PNG o WebP abierto, con sus metadatos (EXIF/XMP/IPTC del original, leídos antes de la primera escritura). La primera vez pide confirmación. Sin ese permiso (móvil, Safari, Firefox u otros formatos) Ctrl+S guarda el proyecto, como antes. `js/io/save-in-place.js`.
- **Nuevo desde el portapapeles** (Archivo y cajón): la imagen copiada se abre en una pestaña nueva con su tamaño aunque haya otra foto abierta.
- **Licuar · Congelar / Descongelar**: se pintan en rojo las zonas que no deben deformarse (ni con el pincel ni al conservar volumen); «Descongelar todo». La máscara sobrevive a deshacer y a cambiar de capa y volver.
- **Teclado numérico en el móvil**: los campos de números enteros no negativos piden `inputmode="numeric"` (stepper.js); los que admiten negativos o decimales conservan el teclado normal, porque el numérico del iPhone no tiene «−» ni coma.
- Prueba: `tests/archivo/novedades-photopea.mjs` (móvil y escritorio).
- **Arreglo**: en `index.html` el `main.js?v=` se quedó en 364 (sólo se cambió el primer `?v=` del archivo), así que el aviso «Hay una versión nueva» no se iba al pulsar Actualizar. Corregido y añadida `tools/verify/versiones.mjs` (`npm run check:versiones`, primera comprobación de `verify`) para que no vuelva a pasar.

### 2.1.0 (compilación 364) · Basic: la interfaz se corría a un lado en el iPhone
- Al elegir el último ajuste de la fila (p. ej. Viñeta), `scrollIntoView` intentaba centrarlo y, como la fila no podía moverse más, desplazaba también los contenedores de fuera (aunque tengan `overflow: hidden`): toda la pantalla quedaba corrida a la izquierda.
- Las filas de ajustes, estilos y recorte ahora se centran moviendo sólo la propia fila; y si algo desplaza la interfaz, vuelve a su sitio al momento (salvo con el teclado abierto).

### 2.1.0 (compilación 363) · Basic: los ajustes no hacían efecto en el iPhone (bloqueador de rastreo)
- Causa: el iPhone (protección de rastreo de Safari, Relay privado o un bloqueador de contenido) bloqueaba `clarity-engine.js` porque su nombre coincide con el de Microsoft Clarity, un rastreador; el motor de ajustes no cargaba. El diagnóstico de la 362 lo señaló («red: Load failed» aunque el servidor lo sirve con 200).
- Renombrados `clarity-engine.js` → `local-contrast-engine.js` y `clarity.js` → `local-contrast.js` (también afectaba a «Detalle y estructura» de Pro). Sin cambios de código.

### 2.1.0 (compilación 362) · Basic: diagnóstico del módulo que no carga
- Si el motor no carga («Importing a module script failed» en Safari), Basic recorre los imports y añade al pie del menú «···» el archivo que falla (estado HTTP, tipo de contenido o error de red).
- Service worker de Basic: sin red ya no devuelve la página de inicio en lugar de un módulo JS (Safari lo daba por roto y no lo reintentaba); sólo a las navegaciones.

### 2.1.0 (compilación 361) · Basic: pantalla en negro en el iPhone (memoria de lienzos)
- iOS limita la memoria total de los lienzos y la devuelve tarde: al agotarse, los lienzos nuevos no tienen contexto y la vista previa sale negra. Basic creaba un lienzo nuevo en cada cambio de recorte, de foto o al guardar y no los soltaba.
- Ahora los lienzos que ya no se usan se dejan a 0×0 al momento (vista previa reutilizada, intermedios del recorte, foto anterior, resultado tras guardar o enviar).
- Si aun así falta memoria, se ve la foto sin ajustar (no negro), el pie del menú «···» dice «sin memoria para un lienzo…» y se reintenta en el siguiente cambio.

### 2.1.0 (compilación 360) · Basic: nunca pantalla en negro si falla el motor
- Si el motor de la vista previa falla (p. ej. un módulo que no carga en ese navegador), la vista ya no queda en negro: se muestra la foto sin ajustar, se vuelve a intentar en el siguiente cambio y el error aparece en el pie del menú «···» («ERROR: …»).
- Causa del negro: la vista se recreaba en blanco antes de calcular y, si el cálculo lanzaba una excepción, se quedaba así.

- **Pruebas** (tras la 359): `tests/ia/cuerpo/editor.mjs` ya no da FALLO sin foto real de persona: avisa y sólo comprueba panel, perfiles y errores de página; con `REALIFY_FOTO` hace la prueba completa (mover articulaciones, aplicar, capa transparente).

### 2.1.0 (compilación 359) · Vibrance Premium 👑 con el color de Basic
- **Vibrance (Pro)**: nuevo interruptor Premium 👑: saturación y vibrance en OKLab, luz lineal, protección de la piel, mapeo de gama y tramado (en móvil, en la barra de Aplicar). Apagado, queda exactamente igual que antes.
- **Motor compartido** `js/editor/adjust/vibrance-engine.js`; el paso de color de Basic lo usa en vez de repetir el cálculo (resultado idéntico, diferencia 0).
- **Exposición (Pro)** no cambia: ya trabajaba en luz lineal, igual que Basic, así que no hay nada que añadir.

### 2.1.0 (compilación 358) · Enfoque Premium 👑 de Pro con la receta de dos escalas de Basic
- **Enfocar (Pro), con Premium encendido**: ahora usa la receta de dos escalas de Basic (detalle fino + acutancia media, con protección de bordes y de halos y umbral). Apagado, queda exactamente igual que antes.
- **Receta compartida** en `js/filters/library/sharpen-engine.js` (`sharpenDosEscalas`, modo `"dual"`); `pasoNitidez` de Basic la llama en vez de repetirla. Resultado de Basic idéntico (diferencia 0).

### 2.1.0 (compilación 357) · Claridad y Definición con un solo motor
- **Motor compartido** `js/filters/library/basic/clarity-engine.js` (sin DOM): filtro guiado, dos franjas y peso de medios tonos. «Detalle y estructura» (Pro) y «Definición» (Basic) lo usan; se elimina la copia del bucle en Basic. `guidedBase` sigue exportándose desde `clarity.js`.
- Resultados idénticos a los anteriores en Pro y en Basic (diferencia 0). No se añade interruptor Premium: el algoritmo de Pro ya era el mismo que el de Basic, así que no habría nada que mejorar.

### 2.1.0 (compilación 356) · Viñeteado Premium 👑 con el motor de Basic (sin código duplicado)
- **Viñeteado (Pro)**: nuevo interruptor Premium 👑 que usa el motor de píxeles de Basic: caída suave, luz lineal y tramado (sin anillo ni bandas en cielos y degradados). Apagado, queda exactamente igual que antes.
- **Motor compartido** `js/filters/library/basic/vignette-engine.js` (sin DOM); `basic/js/engine/vineta.js` ya sólo traduce el mando de Basic a sus parámetros. Resultado de Basic idéntico (diferencia 0 frente al anterior).
- Pruebas: `tests/calidad-herramienta.mjs` admite `CHROME_EXE` y `PREMIUM=1` (comprueba el modo Premium).

### 2.1.0 (compilación 355) · Auditoría de errores
- **Basic, gestos**: un toque con un pequeño temblor (< 8 px) ya no desplaza la foto (zona muerta; el movimiento acumulado se aplica al superarla). Prueba nueva en `tests/basic/interfaz.mjs`.
- **Basic, viñeta 3,6 veces más rápida** en la foto final (12 MP: 2,5 s → 0,7 s): la ganancia se tabula en lugar de elevar a una potencia en cada píxel y se evita `Math.hypot`. Resultado idéntico (diferencia máxima de 1 nivel).
- **Prueba `relevo.mjs` más robusta**: espera a que llegue la foto en lugar de una pausa fija (falló una vez en una ejecución completa con la máquina cargada).
- **Auditoría**: sin errores de consola ni de página en Realify y Basic (móvil y escritorio); análisis estático sin variables sin definir (PDFLib es una librería global cargada bajo demanda); humo 55/55 diálogos, 0 errores; aislamiento del vídeo OK; 13/13 pruebas de vídeo; pruebas de IA OK salvo `cuerpo/editor` (ya fallaba en la compilación 344 en este entorno sin GPU: el hombro no sigue al dedo y el editor no se cierra al aplicar; pendiente de probar con una foto real y GPU).

### 2.1.0 (compilación 354) · Basic: mandos pegados a la barra de pestañas (más foto a la vista)
- **La regla y la fila de ajustes bajan hasta apoyarse justo encima de la barra Ajustar · Estilos · Recortar** (hueco de 4 px; antes ~40 px perdidos). `ui/tabbar.js` mide la barra y deja su alto en `--pie`; el panel se coloca con `bottom: calc(var(--pie) + 4px)`. Vale para las tres pestañas y para móvil y escritorio, y se adapta solo a cualquier móvil (con o sin zona segura inferior). Se gana ~40 px de foto visible.

### 2.1.0 (compilación 353) · Basic: mover la foto libremente · nitidez más marcada
- **Mover la foto a voluntad en Basic**: con un dedo o el ratón se arrastra la foto con cualquier zoom (antes, si no estaba acercada, siempre volvía al centro). Sólo se impide perderla: queda a la vista al menos un tercio. El doble toque la vuelve a ajustar y centrar (y, si ya lo está, acerca ×2,5). Prueba en `tests/basic/interfaz.mjs`.
- **Nitidez de Basic más visible**: dos escalas sobre la luminancia (detalle fino, radio ≈ lado/3000, y contornos, radio ×3) con más cantidad y más control de halos y umbral. Con la foto del perro, la medida de detalle sube un 59 % con 50 y un 111 % con 100 (antes, un 34 % con 100).

### 2.1.0 (compilación 352) · Basic: barra de estado negra (la web llega al borde de abajo en iOS 26)
- **Causa real de la franja negra / herramientas tapadas en el iPhone**: fallo de iOS 26 (WebKit 301108). Con `apple-mobile-web-app-status-bar-style` = `black-translucent` y `viewport-fit=cover`, iOS sólo pinta la web hasta «pantalla − barra de estado» (894 de 956 px en el iPhone de David) y lo de debajo queda tapado por una franja que ningún CSS puede pintar (la captura con la 351 lo confirma: la página medía 956 px y se cortaba a 894). Basic pasa a la barra **negra opaca** como Realify Pro: la web empieza bajo la barra y llega hasta el borde inferior. **Hay que borrar el icono de Basic y volver a añadirlo** (iOS lee el estilo sólo al instalar) y emparejar otra vez con Realify Pro.
- `basic/js/app/alto.js`: con una instalación antigua (translúcida) usa lo visible (`innerHeight`) para que nada quede tapado y el pie del menú dice «translúcida: reinstalar»; ya no usa `screen.height`.

### 2.1.0 (compilación 351) · Basic: pantalla entera en el iPhone sin fiarse de innerHeight · diagnóstico en el menú
- **Basic en el iPhone instalado usa la pantalla entera (`screen.height`)** cuando la página se dibuja bajo la barra de estado (lo normal, en vertical). La captura con la 350 mostraba la barra de abajo terminando a ~894 px de 956: iOS 26 da un `innerHeight` al que le resta la barra de estado (62 px), y la 350 lo daba por bueno. En horizontal o sin barra translúcida sigue la medida con cura de la 350.
- **Diagnóstico al pie del menú «···»**: compilación cargada, pantalla, alto usado y cómo se decidió (`pantalla`, `medido`, `guardado`) e `innerHeight`. Así una captura dice si el móvil ya tiene la última versión y qué mide.

### 2.1.0 (compilación 350) · Basic: pantalla completa siempre en el iPhone · zoom inverso
- **Basic ocupa toda la pantalla en el iPhone instalado, también después de usar el teclado**: iOS encoge la página la primera vez que sale el teclado (p. ej. al escribir el código de emparejar) y no la devuelve hasta cerrar la app: quedaba una franja negra abajo (con `innerHeight`, 349) o las herramientas cortadas (con `100vh`, antes). Nuevo `basic/js/app/alto.js`: detecta la página encogida, obliga a iOS a medir de nuevo (ocultar y mostrar el cuerpo en el mismo fotograma) y, si sigue encogida, usa el último alto bueno guardado o la pantalla entera. Vuelve a mirar al girar, al volver a la app y al cerrar el teclado. Fuera del iPhone instalado no cambia nada. Prueba nueva `tests/basic/alto.mjs`.
- **Zoom inverso en Basic**: con el pellizco o la rueda se puede alejar la foto hasta un cuarto del tamaño ajustado (queda centrada); el doble toque la vuelve a ajustar. Comprobado en `tests/basic/interfaz.mjs` (móvil y escritorio) y con el recorte.

### 2.1.0 (compilación 349) · Basic: viñeta más intensa, recorte que desliza, «Realify Pro»
- **Viñeta de Basic más intensa**: el efecto empieza antes (25 % del radio, antes 40 %), con 100 las esquinas quedan casi negras (antes sólo a ~42 % de brillo) y la fuerza crece más deprisa que el mando (con 50 ya se nota claro). Viñeta negativa (aclarar) algo más fuerte. Mismo tramado sin bandas.
- **Recorte de Basic**: el cuadro pegado a un borde de la foto ahora se desliza en diagonal (antes, si una de las direcciones chocaba, no se movía nada). Prueba nueva en `tests/basic/recortar.mjs`.
- **Basic se llama «Realify Pro» en sus menús y avisos** (Abrir en Realify Pro, Cambiar a Realify Pro, Emparejar con Realify Pro); pruebas y guía al día.
- **Basic en el iPhone instalado**: la altura se mide de `innerHeight` (`--alto`) para que las herramientas de abajo no queden cortadas.

### 2.1.0 (compilación 348) · HDR: alineación precisa con tomas claras · pruebas antiguas al día
- **Fusión HDR, alineación precisa 👑**: antes de buscar puntos (ORB) y afinar (ECC) se iguala el histograma de las dos tomas que se comparan (`createAligner(…, { igualar: true })`, sólo desde HDR). La toma más expuesta de un horquillado, medio quemada, ya se alinea: con fotos claras pasa de 1 de 2 a 2 de 2 tomas alineadas; con la de tormenta la fusión sale algo más nítida (387,2 frente a 386,5). Apilar y el resto de usos del alineador no cambian (`tests/apilar.mjs` OK).
- **Diagnóstico de las pruebas que no se pasaban**: `float-ajustes` (24 ajustes), `matte`, `restaurar-caras` y `depth-viva` OK. Estaban desfasadas y se corrigen: `perspectiva-16` (`perspApply()` es asíncrona), las cuatro de PSD (`psd`, `psd-extras`, `psd16-capas`, `psd16-abrir`: ag-psd se carga bajo demanda y no lo cargaban), `depth-viva` (pedía el modelo grande a Hugging Face; ahora el incluido en la web) y `hdr-preciso` (con una foto clara no puede mejorar la nitidez; por defecto usa la tormenta de `assets/skies`). Quedan sin poder probarse aquí: `textoparte` (necesita una foto real de una persona; con el retrato dibujado de las pruebas el modelo de partes no ve ojos ni labios) y `clipseg` (necesita su modelo de 273 MB de Hugging Face).

### 2.1.0 (compilación 347) · Emparejar a mano y limpieza
- **Emparejar a mano** (iPhone con las apps instaladas): Basic, menú ··· → «Emparejar con Realify»; Realify, Archivo → «Emparejar con Realify Basic…» (también en el cajón del móvil, sólo activo en el iPhone instalado). Una app enseña un código y la otra lo escribe; sirve aunque las dos apps no salgan por la misma red o si una perdió la clave.
- **Panel de capas**: `renderLayers` (380 líneas dentro de `js/ui/panels.js`, que tenía 861) se divide en `layer-row.js` (estado y HTML de cada fila, deslizadores de filtro), `layer-row-click.js` (clics) y `layer-controls.js` (opacidad y modo de fusión); `panels.js` queda en 389. El HTML de la lista es idéntico al anterior (comprobado con capas de todos los tipos) y pasan `tests/combinar-filtro.mjs` y `tests/ia/capas/reordenar.mjs`.
- `package.json`: la versión de `acorn` llevaba pegada por error una lista de pruebas (podía romper `npm install`); esas pruebas vuelven a `test:ia`. `VERSION` al día.
- Basic: guardar a resolución completa por franjas en varios trabajadores **se descarta**: el contraste automático usa la luminosidad media de toda la foto y los radios de definición, luces y nitidez dependen del tamaño total, así que por franjas el resultado cambiaría.

### 2.1.0 (compilación 346) · Paso automático de fotos entre las dos apps del iPhone
- **Sin pegar**: en el iPhone con las apps instaladas, «Abrir en Realify» / «Abrir en Realify Basic» envía la foto **cifrada** (AES-GCM, en el móvil) a un buzón de paso en realify.es y la otra app la **recoge sola** al abrirse o volver a primer plano. Se retira el sistema de copiar y pegar de la 345 (botón y entrada «Pegar foto» de Basic).
- **Emparejar una vez**: la primera vez, la app que envía enseña un código de 6 cifras y la otra lo pide al abrirse; desde entonces el paso es automático en los dos sentidos.
- **Servidor** `server/traspaso/` (Python, sólo biblioteca estándar, como el de informes): todo en memoria, la foto se borra al entregarla o a los 15 min; topes de tamaño (40 MB), memoria y peticiones por IP; sin registros. Por el servidor viaja en PNG si cabe en 15 MB y, si no, en JPEG al 95 %.
- Los service workers de las dos apps no guardan nunca respuestas de `/api/`.
- Prueba nueva `tests/basic/relevo.mjs` (dos contextos de navegador aislados, como el iPhone, con el servicio real). Escritorio y Android no cambian.

### 2.1.0 (compilación 345) · La foto llega de verdad entre las dos apps del iPhone
- **Causa**: en el iPhone las dos apps instaladas no comparten almacenamiento, así que la foto guardada por una no la veía la otra.
- **Ahora**: con las apps instaladas, «Abrir en Realify» / «Abrir en Realify Basic» copia la foto (PNG) al portapapeles dentro del propio toque y además la deja en el almacén compartido (por si el sistema sí lo comparte). Al abrir la otra app desde su icono, la foto aparece sola si hubo almacén compartido; si no, se pulsa **Pegar foto** (Basic: inicio y menú ···) o **Pegar imagen** (Realify).
- Basic: nuevo botón y entrada de menú «Pegar foto». Escritorio y Android no cambian (ventana reservada + almacén + canal).
- `tests/basic/traspaso.mjs` comprueba que en el iPhone simulado se pide copiar un PNG al portapapeles.

### 2.1.0 (compilación 344) · Cambio suave y cada icono abre su app
- **Cada icono abre su versión**: en el iPhone con las apps instaladas, Realify ya no navega su propia ventana hacia Basic (iOS reanuda la última página, así que el icono de Realify acababa abriendo Basic). Ahora, en ese caso, la foto se deja guardada, se avisa «Abre Realify Basic desde su icono de inicio» y la otra app la toma sola al abrirse o volver a primer plano (también al revés). La foto lleva destinatario (`para`), así que una app nunca se lleva la que es para la otra.
- **Cambio suave** (escritorio y Android): la ventana reservada nace ya del color de fondo de la app de destino (nunca blanca), la app que llega aparece con un fundido y, si hay que navegar en la misma ventana, la actual se desvanece antes (respeta «reducir movimiento»).
- `tests/basic/traspaso.mjs` simula el iPhone instalado: no se abre ni navega ninguna ventana y Basic recoge la foto al abrirse.

### 2.1.0 (compilación 343) · Arreglo del botón de Realify Basic
- **Botón «Realify Basic» de la pantalla inicial**: no respondía al toque (esa pantalla deja pasar los toques al lienzo salvo en sus botones y el nuevo no lo tenía). Arreglado.
- **iOS y ventanas nuevas**: «Cambiar a …» y «Abrir en …» (en Realify y en Basic) reservan la ventana en el propio toque, antes de calcular la foto, porque iOS bloquea las ventanas que se abren después de un cálculo; si no se puede abrir una ventana, se navega en la misma. `tests/basic/traspaso.mjs` ahora también pulsa el botón de la pantalla inicial.

### 2.1.0 (compilación 342) · Acceso a Realify Basic
- **Pantalla «Sin documento abierto»**: nuevo botón destacado «Realify Basic» (cristal translúcido sobre degradado cálido, como la app) que abre la app sencilla de fotos; distinto del resto de botones.

### 2.1.0 (compilación 341) · Realify Basic
- **Doble toque o doble clic en un ajuste lo pone a cero**: en Ajustar (cada ajuste) y en Recortar (Enderezar, Vertical y Horizontal). El primer toque sigue eligiéndolo.

### 2.1.0 (compilación 340) · Realify Basic
- **La página no se mueve ni se acerca nunca**: al desplazar o hacer zoom en la foto, la interfaz (barras, reglas y filas) se quedaba arrastrada o se agrandaba con el pellizco. Ahora la página está fija (`position: fixed`, `touch-action: none`), se cortan los gestos de pellizco de iOS y el arrastre fuera de las filas deslizantes; sólo se mueven la foto y las filas.

### 2.1.0 (compilación 339) · Realify Basic, fase 6 (cierre)
- **Guía**: nuevo tema «Realify Basic (la app sencilla)» (qué es, las tres pestañas, cómo pasar la foto de una app a otra y atajos).
- README de Basic al día (estructura, estado y pruebas). Realify Basic queda completo: Ajustar, Estilos, Recortar, traspaso con Realify, instalable, móvil y escritorio, siempre Premium.

### 2.1.0 (compilación 338) · Realify Basic
- **Punto negro** (Ajustar): al subirlo mucho ya no aparecen motas azules en las zonas oscuras. Antes se restaba canal a canal y en un fondo oscuro de tono azulado sólo sobrevivía el canal azul; ahora se resta a la luminancia y los tres canales se escalan juntos (el tono no cambia). Prueba de regresión en `tests/basic/ajustar.mjs`.

### 2.1.0 (compilación 337) · Realify Basic
- **Móvil (app instalada en iOS)**: el escenario usa el alto real de la pantalla (`100vh` en modo instalado) para que no quede un hueco negro bajo las barras ni se corten las herramientas; menos margen bajo la barra de pestañas.
- **Guardar y enviar a Realify**: el cálculo a resolución completa se hace en un trabajador (`basic/js/engine/worker.js`), así que la página ya no se congela; el resultado es idéntico al del hilo principal (comprobado píxel a píxel) y, si no hay trabajador, se calcula como antes.

### 2.1.0 (compilación 336) · Realify Basic
- **Recortar**: nuevas proporciones «Post Instagram» (4:5) y «Historia Instagram» (9:16).

### 2.1.0 (compilación 335) · Realify Basic, fase 5
- **Traspaso entre Realify y Realify Basic**, en las dos apps. «Abrir en Realify» / «Abrir en Realify Basic» lleva la foto **con la edición aplicada** (PNG sin pérdida, resolución completa) a la otra app, y «Cambiar a Realify» / «Cambiar a Realify Basic» sólo abre la otra app. En Basic: menú «···». En Realify: menú Archivo y cajón «Herramientas» del móvil (con icono).
- Funciona sin servidor: la foto se deja en un almacén de IndexedDB compartido (mismo origen) y la otra app la toma. Si ya estaba abierta, se la entrega por BroadcastChannel y confirma; si no, se abre una pestaña nueva (`?recibir=1`). La foto caduca a los 10 minutos. Si la foto no llega (p. ej. dos apps instaladas en iOS con almacenamiento separado), la app lo avisa y queda «Guardar copia».
- Nuevo `js/core/handoff.js` (mecánica común), `js/io/handoff-in.js` (Realify) y `basic/js/app/{traspaso,acciones}.js` (Basic).
- Prueba nueva `tests/basic/traspaso.mjs` (Basic→Realify, Realify→Basic, app cerrada y entradas de menú).

### 2.1.0 (compilación 334) · Realify Basic, fase 4
- **Realify Basic · Estilos**: una sola fila deslizante con «Original» y los más de 150 estilos prediseñados de Realify («Filtros → Estilos»), sin categorías, cada uno con su miniatura (hecha con tu propia foto) y su nombre. Al elegir uno aparece la regla de **intensidad** (0–100 %, 100 por defecto). Sin «Mis estilos», estilo por referencia ni packs de cámara.
- El estilo es la primera etapa de la cadena: los ajustes de Ajustar trabajan encima de él. Va en la receta (`estilo`), con deshacer/rehacer, y la copia guardada lo aplica a resolución completa.
- Refactor sin cambios de comportamiento: el catálogo de estilos y `applyLook` salen de `filters/looks/looks.js` a `catalog.js` y `catalog-ampliado.js` (sin DOM), y la conversión RGB↔HSL a `core/util/color.js`, para poder usarlos sin cargar la interfaz.
- Prueba nueva `tests/basic/estilos.mjs` (motor, miniaturas, intensidad, historial y resultado final; móvil y escritorio).

### 2.1.0 (compilación 333) · Realify Basic, fase 3
- **Realify Basic · Recortar**: marco con asas en las esquinas y los lados y cuadrícula de tercios (se mueve y se redimensiona arrastrando, sigue el zoom y nunca sale de la foto). Fila con Girar 90°, Voltear, Proporción (libre, original, 1:1, 4:3, 3:2, 16:9, 3:4, 2:3, 9:16) y reglas de Enderezar (±45°, con recorte automático sin huecos), Vertical y Horizontal (perspectiva).
- La receta incorpora el recorte (`recorte`); deshacer y rehacer lo recuerdan, y la copia guardada aplica la geometría en una sola pasada desde el original a resolución completa.
- El visor reserva sitio para que el marco no quede bajo las barras de cristal en la pestaña Recortar.
- Prueba nueva `tests/basic/recortar.mjs` (geometría, píxeles, interfaz y resultado final; móvil y escritorio).

### 2.1.0 (compilación 332) · Realify Basic, fase 2
- **Realify Basic · Ajustar**: Auto y 15 ajustes con regla tipo Fotos (Exposición, Brillantez, Luces altas, Sombras, Contraste, Brillo, Punto negro, Saturación, Intensidad, Temperatura, Tinte, Nitidez, Definición, Reducir ruido y Viñeta). Cada ajuste muestra un anillo con su valor; doble toque en la regla lo pone a 0.
- Siempre Premium, sin interruptor: color en luz lineal y OKLab con mapeo de gama y tramado, luces/sombras y contraste con el motor Premium de Realify, nitidez con protección de bordes y halos, viñeta con tramado. «Auto» usa el diagnóstico de la Mejora automática Premium y lo reparte en los deslizadores.
- Edición **no destructiva**: la foto original no se toca; deshacer y rehacer guardan sólo los valores (hasta 200 pasos) y la copia guardada se calcula siempre desde el original a resolución completa.
- Vista previa por etapas con caché (al mover un deslizador sólo se recalcula esa etapa y las siguientes).
- Prueba nueva `tests/basic/ajustar.mjs` (dirección de cada ajuste, equivalencia vista previa/final, regla, historial, Auto; móvil y escritorio).
- `guidedBase` (filtro guiado de Detalle y estructura) pasa a exportarse para reutilizarlo.

### 2.1.0 (compilación 331) · Realify Basic, fase 1
- **Realify Basic**: interfaz base. Foto a pantalla completa y sin marcos, con barras de cristal translúcido encima: Cancelar y OK arriba, deshacer/rehacer y menú «···» (abrir otra foto, guardar copia, volver al original), y las pestañas Ajustar · Estilos · Recortar abajo (todavía sin contenido). Un toque en la foto oculta las barras; zoom con pellizco, rueda o doble toque y desplazamiento con el dedo o el ratón.
- Abre cualquier formato que Realify ya sabe abrir (HEIC, TIFF, RAW, PSD, JXL…) con el selector, arrastrando o pegando; guarda una copia con la hoja de compartir del móvil o descargándola. Historial de hasta 12 pasos con el original siempre disponible.
- Escritorio: las mismas barras, estrechas y centradas. Atajos Ctrl/⌘+Z, Mayús+Z, O y S.
- Prueba nueva `tests/basic/interfaz.mjs` (móvil y escritorio, incluido pellizco real con dos dedos).

### 2.1.0 (compilación 330) · Realify Basic, fase 0
- **Realify Basic** (`realify.es/basic/`): esqueleto instalable y vacío de la nueva app de edición básica de fotos (manifiesto propio con `id` y alcance `/basic/`, service worker propio, página y estilos base). Plan por fases en `docs/PLAN_BASIC.md`. Aún no edita nada: las pestañas llegan en las fases siguientes.
- El service worker de Realify sólo borra sus propias cachés (`realify-v*`), para no tocar las de Basic (y al revés).
- `tools/verify/layers.mjs` y `lint-refs.mjs` conocen `basic/` (capa superior); prueba nueva `tests/basic/esqueleto.mjs` (`npm run test:basic`).

### 2.1.0 (compilación 329) · Orden del código
- Sin cambios de comportamiento. Divididos los archivos que pasaban del tope de 400 líneas: `js/editor/tools/paint.js` (509 → 158; nuevos `retoque.js` y `reparar.js`), `js/editor/tools/defs/paint.js` (574 → 199; nuevos `defs/retoque.js` y `defs/dab.js`) y `js/ui/panels.js` (1044 → 864; nuevos `panels-historial.js` y `layer-row-events.js`). Sin ciclos de importación; `escapeHtml` pasa a `js/core/util/html.js`.
- Pendiente: `renderLayers` sigue siendo una función de unas 400 líneas dentro de `panels.js`.

### 2.1.0 (compilación 328) · Auditoría de errores
- **Moiré y bandas**: la búsqueda de picos del espectro reservaba memoria por cada frecuencia de cada bloque; ahora usa un vector fijo (≈3 veces más rápido a resolución real: 6 Mpx pasan de 170 s a 55 s en el equipo de pruebas). Límite de trabajo en móvil: 2400 px.
- Auditoría: 58 de 60 pruebas de `tests/ia` pasan; las dos restantes (`cuerpo/editor`, `reales/funciones`) agotan el tiempo en este entorno porque necesitan modelos fp16/remotos con WebGPU. Instantáneas de menú y cajón (`tests/ia/baseline`) actualizadas con Pincel inteligente y Borrado ligero.

### 2.1.0 (compilación 327) · Arreglos de la lista de errores del 8 nov
- **Capas**: se pueden reordenar. Botones ↑ / ↓ en el panel Capas (también en la barra del móvil a pantalla completa) y un asa «⠿» en cada fila para arrastrar con ratón o dedo; un arrastre es un solo paso de historial (`js/ui/layers-reorder.js`, `moveLayerOrGroup(id, pasos)`).
- **Motor de IA**: un fallo fatal de WebAssembly («unreachable») ya no deja inservibles todos los modelos hasta recargar (Ojeras, Restaurar caras, Ropa…): se reinicia el motor y el modelo pasa a CPU. Un vigilante reinicia el motor si lleva 6 minutos sin decir nada (Borrado ligero «trabajando» durante horas) y la barra de progreso superior ya no se queda a medias.
- **Esponja** (nueva herramienta en la barra lateral, junto a Exponer): desaturar o saturar pintando, sin tocar la luz; sustituye a los modos «S+/S−» escondidos y flojos de Exponer.
- **Buscador global «Buscar herramienta»**: campo en la barra de menús de escritorio, tras Ayuda (también Ctrl+K), que busca en todos los menús y herramientas con su ruta. En el cajón del móvil el buscador ya no se limita a la pestaña activa: busca en todas y en todos los menús (`js/ui/search-all.js`).
- **Packs de cámara**: editor a pantalla completa (móvil y escritorio) con vista previa en vivo (`plugins/camera-packs/`).
- **Quitar artefactos JPEG / Reducción de ruido con IA**: vista previa en el centro de la foto mientras el diálogo está abierto.
- **Separar planos**: cada capa es ahora el recorte de su plano (máscara por plano sobre lo no cubierto por las de encima); sin tocarlas, la foto recompuesta es idéntica.
- **Zonas lisas**: el grano se mide en valores de pantalla y se pasa a luz lineal (antes reventaba las sombras) y se aplica a la resolución real, no a la reducida.
- **Moiré y bandas**: se procesa a la resolución real (hasta 6000 px en escritorio, 3200 en móvil) en vez de a la reducida.
- **Piel del cuerpo**: suavizado, uniformado y bronceado entre 2 y 3 veces más fuertes.
- **Iluminar con IA**: las curvas de los tres canales se mezclan con su media para no teñir la foto (cielos nocturnos morados).
- **Colorear con IA**: si el modelo elegido falla (los «fp16» necesitan WebGPU con f16) prueba los demás en vez de no aplicar nada.
- **Viñeteado del revelado**: hasta 2,8 EV en la esquina (antes 0,8 EV); **Motor RAW** se oculta cuando se revela una foto que no es RAW, donde no tenía nada que decodificar.
- **Unmark**: el preset «Equilibrado» comprime y remuestrea mucho menos (la foto no sale borrosa); nuevo método de relleno «IA» (LaMa en ordenador, MI-GAN en móvil) y, si falla, vuelve al híbrido.
- Pruebas nuevas: `tests/ia/capas/reordenar.mjs`, `tests/ia/buscador.mjs`; actualizadas `tests/ia/estilo/editor.mjs`.

### 2.1.0 (compilación 326) · Aviso de «sólo en ordenador»
- Lo que un móvil no puede ejecutar ya no falla en silencio con un aviso rojo que desaparece: el Asistente con el motor «IA · Qwen» y el Texto alternativo con «Florence-2» enseñan un diálogo («sólo funciona en un ordenador…», `js/features/ai-kit/aviso-host.js`) y siguen con las reglas o las plantillas. Las opciones llevan «sólo ordenador» en su nombre. Prueba: `tests/ia/asistente/aviso-ordenador.mjs`.

### 2.1.0 (compilación 325) · Siete modelos de IA nuevos conectados
- **Voz con Whisper tiny (F14.4)**: botón 🎤 en el Asistente. Graba del micrófono (sólo mientras se pide), calcula el espectrograma log-mel en el equipo (`js/ai/engine/mel.js`, comprobado contra el extractor oficial: error máximo 9·10⁻⁵) y transcribe en el worker (`js/ai/tasks/whisper.js`). El audio no sale del equipo ni se guarda. Codificador incluido en la web (10 MB), decodificador remoto (110 MB, con aviso). **Requiere `microphone=(self)` en la cabecera Permissions-Policy de nginx.**
- **Qwen2.5 1,5B con WebGPU (F14.1)**: nuevo motor «IA · Qwen» del Asistente (`js/ai/tasks/llm.js`, `js/features/assistant/engine/prompt.js`). Recibe la lista de herramientas con sus rangos y contesta un plan JSON que pasa por `validarPlan()` igual que el de las reglas; si el equipo no tiene WebGPU o memoria, o el modelo no contesta un plan válido, se usan las reglas. 1,2 GB, descarga única con aviso. Pendiente medirlo en un móvil de gama media.
- **Buscar fotos con CLIP**: cada foto indexada guarda un vector de 512 números (512 B) de CLIP ViT-B/32 (`js/ai/clip.js`); la frase (en español, traducida palabra a palabra) se compara con ellos y se mezcla con la puntuación de palabras anterior. Si se rechaza la descarga (153 MB), se indexa como antes.
- **Texto alternativo con Florence-2**: motor opcional «Florence-2 · IA (275 MB)» (`js/ai/tasks/florence.js`, tokenizador BPE propio `js/ai/engine/bytebpe.js`, mismos ids que el oficial). Describe la foto en inglés; el texto copiado sigue siendo el español de las plantillas. Decodificación voraz (sin 3 haces).
- **Profundidad Base**: `js/ai/depth.js` usa Depth Anything V2 Base (195 MB) en escritorio y Small (50 MB, incluido) en móvil o con poca memoria (se puede forzar con `localStorage["realify.depth"] = "small"` o `"base"`).
- **MI-GAN** (28 MB, incluido en la web): `js/ai/relleno.js` elige el relleno: LaMa en escritorio, MI-GAN en móvil o con poca memoria; lo usan «Borrar con IA» y el relleno del fondo de las deformaciones.
- **NAFNet** (33 MB, incluido): «Quitar desenfoque» tiene un método más en su selector: «IA · NAFNet» (junto a «Movimiento» y «Fuera de foco», que se miden) (desenfoque de movimiento real; +35 % de energía de bordes en la prueba). La tarea `restore` acepta `multiple` (16) del modelo.
- **Arreglo · el color del pelo se cortaba en línea recta**: el recorte de la cara tenía un margen fijo y el pelo largo caía fuera. Ahora se amplía hasta donde acaba el pelo según el modelo de partes (`cropFor` con la caja del pelo, tope de 4 anchos de cara a los lados y 6 hacia abajo).
- Pruebas nuevas: `tests/ia/restaurar/{nafnet,migan}.mjs`, `tests/ia/escena/depth-base.mjs`, `tests/ia/biblioteca/{clip,florence}.mjs`, `tests/ia/asistente/{voz,llm-prompt}.mjs`, `tests/ia/retrato/recorte-pelo.mjs`; los modelos remotos se simulan con un servidor HTTPS local (`tests/ia/lib/remotos.mjs`) y tus archivos.

### 2.0.0 (compilación 324) · Icono en Firefox y comprobación de actualizaciones
- **Icono de la app al instalar desde Firefox**: el manifiesto sólo declaraba iconos WebP y Firefox no los usa para el acceso directo. Ahora lleva primero iconos **PNG** (192 y 512, normales y «maskable»: `assets/android-*.png`) y conserva los WebP.
- **`version.json` estaba vacío desde la compilación 321**, por lo que la app no detectaba actualizaciones y no salía el botón «Actualizar». Restaurado (`version`, `build`, `release`).

### 2.0.0 (compilación 323) · EXIF de más marcas y móviles
- **EXIF con 63 cuerpos y 83 objetivos de 7 marcas** (`js/exif/db-marcas.js`): además de Canon, Nikon (réflex F/DX y sin espejo Z), Sony (E y FE), Fujifilm (X) y móviles Apple (iPhone 12, 13, 14 Pro, 15 Pro), Samsung (S21, S23) y Google (Pixel 7). El escritor usa la marca de cada cuerpo; en los móviles el objetivo es fijo (diafragma y focal reales, y la equivalente a 35 mm sale de la focal × el recorte) y Samsung y Google no escriben modelo de objetivo, como en la realidad. Monturas comprobadas por marca (p. ej. un objetivo Sony E en una A7 recorta, uno Z no monta en una réflex Nikon).
- Las listas de cuerpo y objetivo del panel EXIF se agrupan por marca, y los archivos se nombran como cada marca (DSC_0001, DSC00001, DSCF0001, IMG_0001, fecha y hora en Samsung, PXL_… en Google).
- Los tamaños que da cada cámara siguen su sensor (3:2 en cámaras, 4:3 en móviles) y el aviso de tamaño lo tiene en cuenta.
- Valores de referencia aproximados (resolución del JPEG, ISO máximo, año). Limitación conocida: el EXIF se escribe en little endian para todas las marcas (Nikon usa big endian) y sin nota del fabricante salvo la copia de Canon que ya había.

### 2.0.0 (compilación 322) · EXIF coherente con la simulación
- **El EXIF sigue a lo que simulas** (F11.8; `js/filters/camera/exifshot.js`): al aceptar el filtro Realify, además de elegir cuerpo y objetivo, el sorteo de disparo usa pistas de la cadena: el **ISO** sigue al ruido de sensor (hasta el tope del cuerpo), la **focal** a la distorsión y el viñeteo (angular si hay mucha), la **apertura** al desenfoque de fondo (abierta) o a la pérdida de nitidez (cerrada) y la **velocidad** al arrastre de movimiento (más lenta, con el ISO bajando lo mismo para que el triángulo de exposición cierre).
- **Tamaño:** el panel EXIF avisa si la imagen no tiene un tamaño que escribiría ese cuerpo (completo, M o S, siempre 3:2) o no es 3:2.
- **Base de datos ampliada:** de 20 a 34 cuerpos Canon (1100D a 2000D, 60D a 80D, 77D, 5D Mark II, 5DS, R7, R8, M6 y M6 Mark II) y 6 objetivos más. Sigue siendo sólo Canon porque el escritor de EXIF (`js/exif/writer.js`) escribe el formato de Canon; otras marcas y móviles requerirían ampliarlo.
- **Sin fecha ni lugar inventados:** no se ha ampliado la fecha, la hora ni el GPS (decisión de diseño: no fabricar cuándo y dónde se tomó una foto); el sorteo de fecha y el GPS manual que ya existían no cambian.
- Prueba: `npm run test:exif`.

### 2.0.0 (compilación 321) · Presentación nueva aprobada
- Nuevos textos públicos (aprobados por el titular): título, descripción, Open Graph, Twitter, JSON-LD, manifiesto y «Acerca de» presentan Realify como editor completo de fotos y vídeo con IA local, con la simulación de cámara como sello.

### 2.0.0 (compilación 320) · Editor de vídeo: Color en WebGL y proyecto guardado
- **El proyecto de vídeo se guarda solo** (1,2 s tras cada cambio) en este dispositivo, con copia de los vídeos importados (`plugins/video/project/guardado.js`, IndexedDB). Al volver a abrir el editor sigue donde lo dejaste; el botón **Nuevo** lo borra todo (con confirmación). Prueba: `tests/video/guardado.mjs`.
- **Color en WebGL** (`effects/color/gl.js`): misma matemática que la de CPU y diferencia máxima de 2 niveles (`tests/video/color-gl.mjs`); sin WebGL vuelve a la CPU. En el navegador de pruebas (sin tarjeta gráfica) la CPU es más rápida; la ventaja es para el móvil con GPU, aún por medir en dispositivo real.
- **Arreglo:** Temperatura y Tinte del efecto Color daban negro en la versión de CPU (índice decimal en la tabla de tono).
- **Límites del vídeo según la medida de un iPhone:** la duración máxima en móvil sube de 3 a 5 minutos (codifica 1080p a 6-13 ms por fotograma y decodifica 4K en 6 ms); la salida sigue en 1080p como máximo. Detalle en `docs/VIDEO_ESTUDIO.md`.
- Unmark: se probó penalizar las zonas con mucha textura alrededor y no mejoró las regiones falsas de las escenas sintéticas muy cargadas (≈2,9 por foto con puntuación ≥ 0,45), así que no se incluyó; el panel permite descartarlas una a una.

### 2.0.0 (compilación 318) · Unmark mejorado y vídeo desde Archivo
- **Unmark detecta más marcas** (F11.7): logotipos sólidos de esquina, sellos de fecha naranjas (también sobre fondos del mismo tono) y marcas repetidas en mosaico por toda la foto (`js/filters/unmark/mosaic.js`: correlación del mapa de trazos; sólo se rellenan los píxeles que se repiten). En «Editar en lote» la misma marca se aplica a fotos de otro tamaño en proporción, y las zonas de mosaico se guardan en la capa.
- **Banco de medida** (`npm run test:unmark`, `tests/unmark/`): 20 escenas sintéticas × 4 tipos de marca, con PSNR y SSIM dentro de la marca frente a la foto limpia. Antes → después: texto 80 → 100 % recuperado, PSNR 28,3 → 31,0 dB; esquina 56 → 94 %, 17,0 → 27,9 dB; sello de fecha 66 → 76 %, 25,7 → 28,7 dB; mosaico 66 → 99 %, 22,4 → 27,7 dB. En fotos sin marca no inventa ningún mosaico (0/20).
- **Archivo › Abrir vídeo…** y arrastrar un vídeo a la ventana abren el editor de vídeo.
- Esta compilación sube el contador para que los usuarios vean el botón «Actualizar» (la detección compara la compilación de `version.json`).

### Abrir vídeo desde el inicio (compilación 317)
- La pantalla de inicio (sin documento) tiene el botón **Abrir vídeo**, junto a Abrir imagen, Hacer foto, etc., en móvil y escritorio. «Importar vídeo…» del menú Vídeo abre ahora el selector en el mismo toque (en iPhone el navegador lo bloqueaba al cargar antes el editor). Prueba: `tests/video/inicio.mjs`.

### 2.0.0 (compilación 317) · Realify, editor completo con IA local
- Cierre del plan «editor completo con IA local»: fotos (más de 70 funciones de IA en 13 submenús), asistente, biblioteca y lotes, y editor de vídeo.
- README, `docs/FUNCIONALIDADES.md`, nuevo `docs/FUNCIONES_IA.md` (generado desde los manifiestos con `tools/docs/funciones-ia.mjs`), atribuciones y `docs/MODELOS.md` al día; lista de modelos no comerciales con su sustituto previsto.
- Guía: temas de IA por familias y novedades.
- Sin conexión: prueba `tests/ia/sin-conexion.mjs` (PWA arranca offline; Diagnóstico muestra y borra los modelos nuevos). Los modelos grandes de personas (pose, partes del cuerpo) viven sólo en IndexedDB y no se duplican en la caché del service worker.
- Arranque medido con `tools/verify/perf.mjs`: sin cambios (250 peticiones, 2086 KB de JS).
- Textos públicos nuevos (index, manifiesto, «Acerca de») propuestos en `docs/PRESENTACION_PROPUESTA.md`, pendientes de aprobación.

### 1.13.0 (compilación 316) · Editor de vídeo 👑
- **Menú «Vídeo»** (barra de escritorio, ☰ y última pestaña del cajón, mismo contenido y orden): **Editor de vídeo…** e **Importar vídeo…**. No necesita foto abierta. Comandos `video.*` en `js/app/commands/video.js`.
- **Editor a pantalla completa** (móvil y escritorio): vista previa, línea de tiempo (mover con imán, dividir, borrar, zoom), deshacer y rehacer, velocidad y volumen por clip, formato 9:16·16:9·1:1 y exportación a MP4 o WebM. Todo en el dispositivo; el proyecto guarda sólo la huella de cada vídeo, nunca el vídeo.
- **Efectos (todos Premium 👑):** Sensor de Realify, Color, Estilo de cámara, Fondo con IA (MODNet; descarga el modelo la primera vez y avisa) y Estabilizar (por traslación, sin OpenCV).
- **Sonido:** suena en la vista previa y se exporta (MP4 con AAC u Opus, WebM con Opus o Vorbis, según el dispositivo). **Presets de salida:** Instagram Reel, Historia, TikTok, YouTube 1080p, WhatsApp y Web ligera.
- Límites provisionales (3 min en móvil, 10 en escritorio; salida ≤ 1920 px) hasta medir en móviles reales (`plugins/video/estudio/medir.html`).
- Código aislado en `plugins/video/` (puerta única `index.js`, salida única `bridge/`, comprobado con `tools/verify/aislamiento.mjs`); mediabunny 1.65.2 (MPL-2.0) bajo demanda. Pruebas en `tests/video/` (`npm run test:video`).
- Detalle por tareas (F15.2–F15.7):
  - F15.7: sonido. El audio de cada clip suena en la vista previa y se exporta (MP4 con AAC u Opus, WebM con Opus o Vorbis, según lo que sepa el dispositivo), con volumen por clip (0–200 %) y opción «Con sonido». Seis presets de salida (Instagram Reel, Historia, TikTok, YouTube 1080p, WhatsApp, Web ligera WebM) que fijan formato, fotogramas, contenedor y tasas. Prueba `tests/video/audio.mjs`.
  - F15.6: efectos «Fondo con IA» (recorta a la persona con MODNet y desenfoca, oscurece, pasa a gris o pone un color al fondo, con borde estable entre fotogramas) y «Estabilizar» (calma el temblor por traslación y recorta los bordes). Prueba `tests/video/ia-estabilizacion.mjs`.
  - F15.5: primeros efectos del registro: Sensor de Realify (ruido y óptica con semilla por fotograma, WebGL), Color (exposición, contraste, saturación, temperatura, tinte) y Estilo de cámara (catálogo de cámaras). Panel «Efectos» del clip con mandos generados desde los manifiestos. Prueba `tests/video/efectos.mjs`.
  - F15.4: motor de fotogramas con caché, reproductor que salta fotogramas si no llega, exportación a MP4/WebM y editor a pantalla completa (vista previa, línea de tiempo con arrastrar/dividir/zoom, deshacer, formato 9:16·16:9·1:1, velocidad). Límites de duración provisionales (3 min móvil, 10 min escritorio). Prueba en navegador `tests/video/editor.mjs`.
  - F15.3: importar, decodificar y codificar vídeo (MP4 y WebM) con registro de códecs y respaldo, todo en un worker; usa Mediabunny (MPL-2.0, carga bajo demanda, `js/vendor/mediabunny/`). Pruebas en navegador con vídeo generado (`tests/video/medios.mjs`).
  - F15.2: modelo del proyecto con versión y migraciones, operaciones de la línea de tiempo (dividir, recortar, mover, duplicar, velocidad, efectos), deshacer/rehacer y zoom, con pruebas en Node (`npm run test:video`).

### 1.12.0 (compilación 315) · Asistente de edición 👑
- **Asistente de edición** (Inteligencia Artificial › Asistente): escribes lo que quieres («hazla más cálida y con grano de película», «quita la neblina y mejora el cielo», «en blanco y negro»), ves el plan y lo aplicas. Los ajustes van en capas de ajuste reeditables, el grano en una capa nueva y las funciones de IA se ejecutan con sus mandos ya rellenos.
- Seguro por diseño: el asistente nunca ejecuta código; sólo puede usar una lista cerrada de herramientas (21, generadas desde los manifiestos), cada valor se recorta a su rango y lo que no existe se rechaza con el motivo.
- Por ahora entiende las órdenes con reglas en español (calidez, luz, contraste, saturación, blanco y negro, grano, neblina, cielo, luces quemadas). El modelo de lenguaje local (Qwen) y la voz quedan para cuando se puedan descargar; devolverán el mismo plan y pasarán por la misma validación.
- Motores puros en `js/features/assistant/engine/` (esquema, intérprete, validación); `ai-kit/plan-host.js` muestra el plan y rellena los diálogos de las funciones
- Pruebas en `tests/ia/asistente/` (motor en Node y navegador, móvil y escritorio)

### 1.11.0 (compilación 314) · Lote, biblioteca y entrega 👑
- Cuatro funciones nuevas en **Lote y biblioteca**, todas Premium: **Selección rápida** (carga varias fotos y puntúa nitidez, ojos cerrados y composición, agrupa duplicados, compara hasta 4 y marca las descartables), **Buscar fotos** (índice local en IndexedDB con el tipo de foto, los objetos y los colores de cada una; se busca con una frase en español; nunca se guarda la foto), **Etiquetas y nombre** (etiquetas en español y nombre de archivo con plantilla: `{fecha}`, `{etiqueta}`, `{color}`, `{n}`…) y **Texto alternativo** (descripción corta o larga para lectores de pantalla, copiada al portapapeles).
- «Aplicar esta edición a otras fotos» en ZIP admite **plantilla de nombre** y **formato para redes** (Instagram cuadrado y vertical, historia, X, Facebook, web, miniatura): recorta al centro, sin ampliar.
- Motores puros en `js/features/library/` (colores, consulta, etiquetas, plantillas, formatos) y `plugins/culling/engine.js`; el análisis de una foto se comparte en `library/shared/indexar.js`; `es2en.js` gana `toSpanish`.
- Búsqueda sin CLIP (no hay modelo accesible): entiende objetos, escenas y colores, no relaciones
- Pruebas en `tests/ia/biblioteca/` (motor en Node y navegador, móvil y escritorio)

### 1.10.0 (compilación 313) · Estilos y color por referencia 👑
- Tres funciones nuevas en **Color y estilos**, todas Premium: **Estilo desde una foto de referencia** (lleva el color y el tono de tu foto hacia los de otra, por zonas —cielo, personas, resto— y en OKLab; también puede **sugerir ajustes**: exposición, contraste, calidez, tinte y saturación), **Packs de cámara** (Película, Móvil, Réflex y óptica: las cámaras de Cámaras en un selector; el resultado es una capa de filtro reeditable, así que «Aplicar esta edición a otras fotos» la copia a un lote) y **Mis estilos** (guardar una referencia como estilo, aplicarlo a una foto o a todas las abiertas, y exportarlo/importarlo como archivo `.realify-estilo.json`)
- Motor puro `js/features/style/engine/transferir.js` (cuantiles para el tono, media y desviación para el color, razón limitada a ×0,5-×2); «Igualar color…» no cambia
- El flujo común de escena admite funciones que sólo informan (`fin`)
- Pruebas en `tests/ia/estilo/` (motor en Node y navegador, móvil y escritorio)

### 1.9.0 (compilación 312) · Realismo y autenticidad 👑
- Tres funciones nuevas en **Realismo y autenticidad**, todas Premium: **Zonas demasiado lisas** (detecta cielos, pieles y fondos sin textura de sensor y añade grano sólo ahí; también las puede mostrar en rojo), **Manos y dientes sospechosos** (avisa de dedos largos o desiguales, nudillos irregulares, articulaciones imposibles y filas de dientes con demasiadas separaciones; sólo avisa, no corrige) e **Informe de realismo** (nitidez, ruido, rango dinámico, recortes, zonas lisas, metadatos y puntuación; se guarda en PDF o JSON)
- **Plausibilidad** permite marcar una medición como «antes» y, tras un cambio, muestra «antes → ahora» en la puntuación y en cada barra
- Motor puro en `js/features/realism/engine/` (zonas, grano, avisos, informe); el ruido de banda limitada de la textura de piel pasa a `portrait/shared/ruido.js` y se comparte; nuevo host de informes `ai-kit/report-host.js`
- Arreglo: Unmark ya no da un error en consola si se cierra el panel mientras se calcula la vista previa
- Pruebas en `tests/ia/realismo/` (motor en Node y navegador, móvil y escritorio)

### 1.8.0 (compilación 311) · Objetos y composición 👑
- Tres funciones nuevas, todas Premium: **Pincel inteligente** (Seleccionar: pintas sobre un objeto y la selección se pega a sus bordes con MobileSAM; el trazo se reparte en hasta 6 puntos), **Borrado ligero** (Borrar y rellenar: pintas lo que sobra y se rellena en una capa nueva; usa el relleno actual, MI-GAN queda pendiente) y **Texto en zona libre** (Encuadre y composición: busca el rectángulo con menos sujeto, caras y textura, y escribe ahí tu texto, claro u oscuro según el fondo, en una capa nueva)
- **Recorte inteligente** ofrece ahora hasta 3 propuestas de encuadre distintas (selector «Propuesta»); el comando no cambia
- Motor puro `js/features/compose/engine/zona-texto.js`; el panel simple admite mandos de tipo `text`
- Pruebas en `tests/ia/composicion/` (motor en Node y navegador, móvil y escritorio)

### 1.7.0 (compilación 310) · Restaurar y limpiar 👑
- Tres funciones nuevas en **Mejorar y restaurar** (pestañas Mejorar y Corregir): **Quitar desenfoque** (movimiento y fuera de foco), **Polvo y motas del sensor** y **Moiré y bandas**, todas Premium 👑 con diálogo simple y resultado en capa nueva.
- Motor en `js/features/restore/engine/` (sin DOM, luz lineal, sin modelos): deconvolución de Wiener por bloques solapados con núcleo medido en la propia foto (ángulo por energía direccional, largo por autocorrelación, radio por el ancho de los bordes) y límite de halos; motas por contraste con el entorno, tamaño, redondez y contorno liso, rellenadas por convolución normalizada; moiré por picos del espectro de cada bloque (FFT 2D de `js/analysis/fft.js`) con muesca gaussiana y color más fuerte que luz; ruido adaptativo con filtro guiado.
- **F9.4**: «Reducción de ruido» gana la casilla **Limpiar para Realify (adaptativo)**: quita el ruido medido antes de añadir el grano propio.
- Nota: no se añadió NAFNet (sin acceso a Hugging Face desde aquí); el desenfoque usa el algoritmo clásico. Queda abierto para cuando se pueda descargar y medir el modelo.
- Pruebas: `tests/ia/restaurar/motor.mjs` (Node) y `tests/ia/restaurar/editor.mjs` (navegador, móvil y escritorio).
### 1.6.0 (compilación 309) · Escena, cielo y color 👑
- Ocho funciones nuevas, todas Premium 👑 con diálogo simple y resultado en capa nueva: en **Escena y cielo** (y pestañas Mejorar/Color del cajón) **Mejorar cielo**, **Quitar neblina con IA**, **Realzar por tipo**, **Balance de blancos por zonas**, **Recuperar luces** y **Unificar iluminación**; en **Profundidad** (pestaña Efectos) **Aberración por distancia** y **Luz direccional con relieve**.
- Motor en `js/features/scene/engine/` (sin DOM, luz lineal): relleno de cielo con degradado que conserva las nubes, neblina por canal oscuro + distancia con filtro guiado, recetas por tipo sobre las clases de ADE20K, iluminante por zonas (shades of gray) interpolado sin costuras, reconstrucción de canales quemados con color de los vecinos sanos y hombro suave, armonía de color en OKLab, aberración radial según la distancia y luz de Lambert con normales sacadas de la profundidad.
- Flujo común en `js/features/scene/shared/ejecutar.js` (imagen visible → panel → datos de IA → motor → capa nueva), para no copiar el flujo en cada función.
- «Reemplazar cielo» y «Adaptive Photo Lens» ya estaban en «Escena y cielo» (F8.8).
- Pruebas: `tests/ia/escena/motor.mjs` (Node, escenas con respuesta conocida) y `tests/ia/escena/editor.mjs` (navegador, móvil y escritorio).
### 1.5.0 (compilación 308) · Ropa y tejidos 👑
- Submenú nuevo **Inteligencia Artificial › Ropa y tejidos** (Premium 👑, pestaña Retoque del cajón): **Planchar arrugas de ropa**, **Arrugas de telas y fondos**, **Cambiar color de prendas** y **Textura de tejido**. Las cuatro abren el mismo editor a pantalla completa (`plugins/clothing-editor/`, sobre `ai-editor/`) con zoom en la prenda, un objetivo por persona y otro «Telas y fondos», y grupos Planchar, Color, Textura y Telas y fondos.
- Motor (`js/features/clothing/`, sin DOM, en luz lineal): *planchar* separa forma general, sombreado de pliegues y trama; aplana los pliegues (filtro por clases de color, de modo que una raya o un estampado no se confunde con una arruga) y aplica el cambio como factor sobre R, G y B para no mover el color. *Color* en OKLab con la luminosidad intacta, tinte para prendas neutras y reducción de saturación por píxel si se sale de la gama. *Textura* realza o apaga la trama y rellena las zonas lisas con la trama de otro punto de la misma prenda.
- Máscara de la prenda a partir de las partes de la Fase 2 (camiseta, vestido, falda, pantalón…) ajustada con un filtro guiado; las telas se eligen con un toque (Segment Anything si se puede; si no, crecimiento por color sin saltos bruscos de luz).
- **F6.3**: en el editor de cuerpo, el interruptor «Ver y mover las articulaciones» dibuja los puntos de la pose sobre la foto y se arrastran (ratón y dedo); la vista previa se recalcula y el punto movido pasa a tener confianza 1. Sirve para corregir un punto mal detectado.
- Pruebas: `tests/ia/ropa/motor.mjs` (Node) y `tests/ia/ropa/editor.mjs` (navegador, móvil y escritorio); `tests/ia/cuerpo/editor.mjs` comprueba el arrastre del hombro.
### 1.4.0 (compilación 307) · Cuerpo y forma de la cara 👑
- Submenú nuevo **Inteligencia Artificial › Cuerpo** (Premium 👑, pestaña Retoque del cajón): **Editor de cuerpo**, **Silueta y proporciones**, **Postura**, **Definición y tono** y **Piel del cuerpo**. Un editor a pantalla completa (`plugins/body-editor/`) con zoom en la persona, selector de persona y de **perfil** (hombre, mujer, niño, niña), ajustes rápidos por perfil y vista previa en vivo. Cada persona va a su propia capa (transparente donde no cambia, con «mezcla»).
- Motor (`js/features/body/engine/`): de los mandos al campo de deformación de la Fase 5. Silueta, hombros, pecho, cintura, abdomen, caderas y glúteos, brazos, piernas, cuello, muñecas, rodillas y tobillos por cortes del cuerpo sobre la máscara de la persona; altura, proporción piernas/torso, largo de brazos y piernas, cabeza, manos y pies, y postura moviendo articulaciones. Sin plegados (se reduce la amplitud y se avisa) y con el fondo lejano protegido.
- Definición y piel (`js/features/body/definition/`): relieve de luz y sombra, musculatura, suavizar, uniformar y bronceado en luz lineal y OKLab, sólo sobre la piel del cuerpo (sin cara ni pelo). No genera piel ni músculos.
- Seguridad: el perfil infantil no tiene mandos de pecho, caderas, glúteos, cintura, abdomen, espalda ni definición, ni en la interfaz ni en los valores (prueba `tests/ia/cuerpo/motor.mjs`); usa rangos reducidos y parte de él si las proporciones sugieren un menor.
- **Forma de la cara** (Retrato): mandíbula, mentón, anchura, nariz, tamaño de los ojos y grosor de los labios con la malla de 478 puntos como anclas. Grupo «Forma» del editor de cara, que gana un selector de perfil (rango reducido para el infantil). Con esto queda hecho el tamaño de los ojos pendiente de la Fase 4.
- Un retrato que acaba en el pecho se admite: las caderas se estiman y valen los mandos de la parte alta.
- Nuevos comunes: `warp/render-planos.js` (deformar planos Float32), `warp/acum.js`, `ai-kit/crop-compose.js` (pegar recortes, antes dentro del editor de cara) y selector de perfil en `ai-editor`.
- Pruebas nuevas: `tests/ia/cuerpo/motor.mjs`, `tests/ia/cuerpo/editor.mjs`, `tests/ia/retrato/forma-motor.mjs`; `piel-editor.mjs` cubre ya trece funciones y espera bien el final de «Aplicar».
- Pendiente de la fase: puntos arrastrables sobre las articulaciones, probar con fotos de cuerpo entero reales, y la definición con normales (ahora realza la luz que hay).

### 1.3.0 (compilación 306) · Líneas rectas del fondo en la compensación del fondo (sin cambios visibles)
- F5.4: al rellenar el hueco que deja un cuerpo al estrecharse, las rectas del fondo que lo cruzan (marcos, horizontes, juntas) se detectan con una transformada de Hough guiada por el gradiente y se vuelven a trazar dentro del hueco continuando su perfil desde fuera (`js/features/warp/lineas.js`). Antes el modelo de relleno las rompía.
- Prueba nueva en `tests/ia/warp/campo.mjs`: una recta inclinada que cruza el hueco vuelve a verse tras un relleno que la borra.
- Pendiente: MI-GAN como relleno ligero para móvil (no está en el catálogo); de momento se usa LaMa, como «Borrar con IA».

### 1.3.0 (compilación 305) · Motor de deformación (sin cambios visibles)
- Fase 5 del plan: `js/features/warp/`, el motor que usarán el editor de cuerpo y la forma de la cara. Campo de deformación por mínimos cuadrados móviles (similitud, rígida o afín) con puntos fijos, zonas protegidas que no se mueven ni un píxel y rectas que siguen rectas.
- Control de plegados: si el determinante del jacobiano baja de 0,15 se reduce la amplitud y se avisa.
- Render bicúbico en luz lineal con alfa premultiplicado: WebGL2 con respaldo en CPU dentro de un worker (GPU y CPU coinciden, diferencia media 0,01 sobre 255).
- Compensación del fondo: calcula lo que deja libre un cuerpo al estrecharse y lo rellena con LaMa.
- Corrige `index.html`, que en la compilación 304 se quedó apuntando a `?v=303`.
- Pruebas `tests/ia/warp/campo.mjs` (Node) y `render.mjs` (navegador).
- Pendiente de la fase: líneas rectas del fondo junto al contorno y MI-GAN para móvil.

### 1.3.0 (compilación 304) · Retrato II: luz, ojos, boca, pelo y gafas 👑
- Siete funciones nuevas en **Inteligencia Artificial › Retrato** (Premium 👑, pestaña Retoque del cajón): **Luz en la cara**, **Ojos**, **Labios y cejas**, **Dientes**, **Cabello**, **Pelos sueltos** y **Reflejos en gafas**. Se abren en el mismo editor de cara, que ahora tiene doce grupos y un único resultado en la capa «Cara · retoque».
- Luz: `js/features/relight/` calcula normales mezclando la profundidad (Depth Anything V2 Small, se descarga sólo al usarla) con un elipsoide de la cara, y mezcla una luz Lambert en luz lineal (dirección, altura, intensidad, suavidad). Si falla la profundidad, usa sólo la forma de la cara.
- Ojos (luz del iris, color, blanco), labios y cejas (color, definición, huecos), dientes (blanqueado con compuertas de tono y croma para no tocar encías), cabello (tono/saturación en OKLab, luz, brillo, volumen) y gafas (atenúa brillos especulares dentro de la máscara de gafas).
- Pelos sueltos: detecta hebras finas con el filtro de crestas y las refuerza sobre la máscara de pelo; no usa LaMa ni MI-GAN.
- Comunes nuevos: `ai-kit/oklab.js`, `portrait/shared/partes.js` (máscaras de partes refinadas con filtro guiado) y `zones-rasgos.js` (ojos, iris, labios, cejas). El recorte de la cara es mayor para incluir pelo y fondo.
- Prueba nueva `tests/ia/retrato/rasgos-motor.mjs`; `piel-editor.mjs` cubre los doce comandos en móvil y escritorio.
- Pendiente de la fase: tamaño de ojos (necesita la deformación de la Fase 5), mirada y ojos cerrados (F4.9, sin investigar), medir en un móvil de gama media.

### 1.2.0 (compilación 303) · Retrato I: piel y arrugas 👑
- Cinco funciones nuevas en **Inteligencia Artificial › Retrato** (Premium 👑, también en la pestaña Retoque del cajón): **Arrugas**, **Ojeras y bolsas**, **Brillos de la piel**, **Textura de piel** e **Imperfecciones y tono**. Todas abren el nuevo **editor de cara** (`plugins/face-editor/`) a pantalla completa con zoom en la cara elegida, un selector si hay varias, vista previa en vivo y el resultado en capa nueva con «mezcla».
- Motor de piel en luz lineal y coma flotante (`js/features/portrait/`): zonas de la cara a partir de los 478 puntos (frente, entrecejo, patas de gallo, ojeras, surcos, comisuras, cuello), máscara de piel del modelo de partes sin ojos, cejas ni labios, y una cadena de cinco etapas. Las arrugas se detectan con un filtro de crestas y se atenúan conservando la textura fina; las ojeras se igualan a la mejilla; los brillos se apagan devolviendo el color de la piel; la textura (poros y grano) sólo se añade donde la piel es demasiado lisa; los granos se rellenan y las rojeces se igualan sin tocar la luz.
- Pruebas nuevas `tests/ia/retrato/piel-motor.mjs` (Node) y `piel-editor.mjs` (navegador, móvil y escritorio, con `REALIFY_FOTO`).
- Pendiente de la fase: arrugas de las manos, y medir el tiempo en un móvil de gama media.

### 1.1.0 (compilación 302) · Seleccionar partes y análisis de personas con modelos 👑
- Nueva herramienta **Inteligencia Artificial › Seleccionar › Seleccionar partes** (Premium 👑): pelo, cara, piel, ropa, brazos, piernas, zapatos, gafas, sombrero… de una o varias personas, como selección o máscara de la capa. Primera vez: descarga de unos 82 MB (RTMPose y SegFormer).
- Fase 2: modelos de puntos de cara, manos, pose y partes del cuerpo en `assets/models/people/` (≈103 MB, ONNX; los dos grandes con pesos en fp16), tareas del worker, `analyze()` con los proveedores reales y `ai-kit/simple-host.js`. Registro en `docs/MODELOS.md`.
- El modelo de partes se marca como no comercial hasta revisar los datos de entrenamiento.

### 1.0.0 (compilación 301) · Base del análisis de personas (sin cambios visibles)
- Fase 2 del plan, parte sin modelos: `js/ai/people/` con los perfiles hombre/mujer/niño/niña (el infantil no tiene mandos de pecho, caderas, glúteos ni definición y usa rangos reducidos), proporciones, ensamblado de personas, caché por revisión del documento y `analyze()` con proveedores enchufables y cancelación. Prueba `tests/ia/personas.mjs`.
- Pendiente de la fase: modelos de puntos de cara, manos, pose y partes del cuerpo.

### 1.0.0 (compilación 300) · Menú IA con submenús y cajón con chips (sin cambios de comportamiento)
- Fase 1 del plan. El menú **Inteligencia Artificial** pasa a submenús (Seleccionar, Borrar y rellenar, Retrato, Escena y cielo, Profundidad, Mejorar y restaurar, Encuadre y composición, Realismo y autenticidad; los demás aparecen cuando tengan herramientas). Cada herramienta conserva su comando, nombre y ayuda; solo cambian de sitio **Reemplazar cielo** y **Adaptive Photo Lens** (ahora en «Escena y cielo»).
- Móvil: la pestaña IA del cajón tiene una fila de chips con los mismos submenús (se recuerda el elegido); ☰ muestra un título por submenú. **Básicos y Automáticos no cambian.**
- El árbol sale de `js/ui/menu/ia/` (un archivo por submenú + `manifests.js`); las funciones nuevas se añaden solo con su manifiesto: menú, cajón, ☰ y comando salen solos (`js/app/commands/ai/manifests.js`).
- Hueco para el menú **Vídeo** (barra, ☰ y última pestaña del cajón), oculto hasta que el módulo lo rellene.
- Prueba nueva `tests/ia/menu-ia.mjs`; regenerada la huella de menús del smoke.

### 1.0.0 (compilación 299) · Cimientos del plan «editor completo con IA local» (sin cambios visibles)
- Fase 0 de [`docs/PLAN_EDITOR_IA_LOCAL.md`](PLAN_EDITOR_IA_LOCAL.md). La app se comporta igual; cambia cómo está organizado el código de IA.
- `js/ai/worker.js` queda como despachador: la infraestructura pasa a `js/ai/engine/` y cada tarea a `js/ai/tasks/`. El catálogo `js/ai/models.js` se reparte por familia en `js/ai/models/` con la misma API.
- Nuevo `js/features/ai-kit/` (imagen visible, capa nueva, luz lineal, vista previa, panel simple) que usan `facetools.js` y `depthtools.js` en lugar de copias propias.
- Nuevo `js/ui/kit/params-panel.js` (esquema de parámetros) y `js/ui/kit/ai-editor/` (armazón de los editores a pantalla completa sobre `fsshell`); `fsshell` gana `focusBox` (zoom a una caja de la imagen).
- Herramientas: `tools/verify/aislamiento.mjs`, `tools/verify/file-size.mjs`, `tools/models/` y el generador `tools/scaffold/nueva-funcion-ia.mjs`. Nuevo registro de modelos `docs/MODELOS.md`.
- Pruebas en `tests/ia/` (línea base del menú IA y del cajón, Básicos y Automáticos, interfaces, ai-kit, ai-editor, worker); `npm run test:ia`.

### 1.0.0 (compilación 298) · Numeración de versiones normal
- Desde ahora la versión pública es **1.0.0** (semver: 1.0.1 para arreglos, 1.1.0 para funciones, 2.0.0 para cambios grandes). Las entradas anteriores (v287–v297) eran el contador de compilación.
- El contador entero sigue existiendo por dentro (ahora 298) porque la app lo compara con `version.json` para avisar de actualizaciones; si se reiniciara, las apps instaladas no avisarían. `version.json` lleva además `release`, y «Ayuda › Buscar actualización» muestra esa versión.
- La validación del despliegue comprueba que `release`, `package.json` y `package-lock.json` coinciden.
- **Ayuda › Acerca de…** rediseñado (`js/ui/help/about.js`): logotipo, versión pública y compilación, tres puntos clave (privacidad, fotografía, sin conexión), accesos a Buscar actualización, Guía, Aviso legal y Privacidad, y datos de contacto. Igual en móvil y escritorio.
- Corregido: `js/boot-guard.js?v=` de `index.html` se había quedado en 295 y la validación del despliegue lo rechazaría; ahora va con el contador (298).

### v297 · Menú Filtro: «Filtros» y «Creativo»
- Los submenús de Filtro «Filtros (como en el móvil)» y «Creativo (como en el móvil)» pasan a llamarse **Filtros** y **Creativo**. Mismas opciones y orden; guía y pruebas actualizadas.

### v296 · Panorámica: se elimina el servidor de respaldo en Python
- Se borran `server/panorama/` (FastAPI + OpenCV Stitcher, servicio systemd y configuración de nginx) y `plugins/panorama/server.js`. Si la unión en el dispositivo falla, la ventana muestra el motivo y ya no ofrece enviar las fotos a ningún servidor.
- Ninguna foto sale del navegador. README, `docs/DEPLOY.md` (pasos para retirarlo del VPS), `docs/SECURITY.md`, `docs/FUNCIONALIDADES.md` y la cabecera CSP del `.htaccess` actualizados.

### v295 · Panorámica: editor completo (vista previa, horizonte, máscaras, puntos de control)
- **Interfaz nueva**, como «Unir fotos» y en móvil y escritorio: fotos a la izquierda (← →), vista previa en el centro y ajustes a la derecha; en el móvil, vista previa a pantalla completa, tira de fotos y un solo control cada vez. Los desplegables nacen cerrados.
- **Vista previa**: «Calcular vista previa» analiza las fotos una vez (lo lento) y después proyección, horizonte, mezcla y recorte se repiten en segundos a tamaño pequeño. «Crear panorámica» reutiliza el análisis.
- **Proyecciones**: cilíndrica, esférica, Mercator, plana, estereográfica y ojo de pez (nuevo `plugins/panorama/projections.js`).
- **Horizonte y vertical**: nivelar solo (el «arriba» medio de las cámaras pasa a la vertical), rumbo, inclinación y giro.
- **Recorte manual** por los cuatro lados, además del automático.
- **Puntos de control a mano**: se marca el mismo detalle en dos fotos (con lupa al arrastrar). Colocan fotos que no se emparejan solas y pesan más que los automáticos en el ajuste de haces.
- **Máscaras**: pintar de rojo lo que no debe usarse (gente, coches) y de verde lo que debe salir de una sola foto.
- **Orden automático hasta 15 fotos** (antes 10); con más, se respeta el orden de la lista y se avisa.
- Las opciones (proyección, mezcla, lente, exposición, orden, recorte automático) se recuerdan entre sesiones.
- Con todo en sus valores por defecto el resultado es el de la v294. `stitchLocal` sigue existiendo; ahora son `analyzePhotos` + `renderPanorama`.

### v294 · Panorámica: reparto del modo Premium 👑
- Con Premium encendido la panorámica usa un motor de más calidad: análisis con copias de 1600 px (antes 1100), 9000 puntos de unión por foto (antes 5000), 1200 coincidencias por pareja en el ajuste de haces (antes 400), mezcla multibanda de 6 niveles (antes 5) y para mosaicos mayores (24 MP en escritorio, 9 MP en móvil; antes 12 y 6), además de la mayor resolución y el remuestreo Lanczos que ya tenía.
- Con Premium apagado todo queda exactamente igual que en la v293. Cuesta más tiempo y memoria: en la prueba sintética de 4 fotos, ~11 s.
- `solveCamera` admite `features` y `baPoints`; `compose` admite `levels`.

### v293 · Panorámica: opciones avanzadas
- Nuevo bloque plegado «Opciones avanzadas» en el editor de Panorámica (móvil y escritorio; cerrado por defecto, con los desplegables cerrados): **proyección** (automática, cilíndrica, esférica, plana, estereográfica), **mezcla** (calidad multibanda, rápida por costura, degradado), corregir la **distorsión de la lente**, igualar la **exposición** y ordenar las fotos **solas**.
- Los valores por defecto son los de siempre: sin tocar nada, el resultado es idéntico al de la v292.
- `warpPanorama` admite las proyecciones `rect` y `stereo`; `solveCamera` y `stitchLocal` aceptan `lens`, `autoOrder`, `projection`, `blend` y `exposure`. `tests/panorama-local.mjs` comprueba cada proyección.

### v292 · Panorámica: fotos de poco contraste
- Las fotos de poco contraste (desviación típica < 22 de 255: cielos, niebla, paredes lisas) se suavizan y se estiran de rango antes de buscar los puntos de unión. Antes ORB no encontraba ni una esquina; en el banco, la escena de poca textura pasa de colocar 1 a colocar las 4 fotos (giro 0,004°), y otra todavía más plana también coloca las 4.
- Una foto normal no se toca: el resto del banco y tus 5 fotos dan exactamente lo mismo. Sólo afecta a `createPairMatcher` (Panorámica).
- Escenas nuevas en el banco: `muypoca` y `texturalarga`.

### v291 · Panorámica: costuras inteligentes y mezcla multibanda
- **Costura por donde menos difieren las fotos** (`plugins/panorama/multiband.js`): para cada pareja que se solapa, el camino de menor diferencia (programación dinámica) rodea a los objetos que se mueven en vez de cruzarlos, así que cada uno sale entero y una sola vez, sin «medio transparentes».
- **Mezcla multibanda** (pirámides de Laplace): las diferencias suaves de exposición y color se reparten en transiciones largas y el detalle fino en una costura estrecha, sin halos (se mezcla en raíz de la luz lineal).
- En el banco, la escena con objetos en las costuras pasa de 3,2 % a 0 % de píxeles «dobles»; el escalón de exposición de la prueba sintética baja de 1,7 a 0,7 niveles. Cuesta unos 4 s más con tus 5 fotos (Chromium sin GPU).
- Con un mosaico mayor de 12 MP (6 MP en móvil) se sigue usando la mezcla anterior por distancia al borde, para no gastar memoria.
- Nuevos: `plugins/panorama/color.js` (tablas sRGB↔luz lineal compartidas), `tests/panorama-mezcla.mjs`, la medida «doble» y el volcado de mosaicos en `tests/panorama-banco.mjs`. `warpPanorama` devuelve también el origen del mosaico.

### v290 · Panorámica: distorsión de lente
- El ajuste de haces estima también la **distorsión radial (k1, k2)** común a todas las fotos, y la proyección final la corrige al remuestrear. Sólo se aplica si baja el residuo al menos un 20 % y los valores son plausibles; con lentes ya corregidas (móviles) no cambia nada.
- En el banco, la escena con distorsión (k1 = −0,08) pasa de 5° de error de giro medio y 9 % de focal a 0,27° y 0,5 %. Las demás escenas no cambian.
- `bundle.js`: parámetros `distortion` y `loss` (`"cauchy"` ignora casi del todo las coincidencias lejanas; las falsas coincidencias tiraban de la distorsión con la pérdida de Huber). `tests/panorama-bundle.mjs` incluye ahora el caso con lente.

### v289 · Panorámica: ajuste de haces
- **Ajuste de haces** (`plugins/panorama/bundle.js`): tras encadenar las parejas, la focal y el giro de cada foto se refinan a la vez con todas las coincidencias (Levenberg–Marquardt, pérdida de Huber). Entran también como atajos, con menos peso, las fotos no consecutivas que se solapan, sólo si encajan con los giros ya calculados.
- En el banco: error de giro en la escena base 0,06° → 0,002°, a pulso 0,05° → 0,01°, y en la difícil (10 fotos, poco contraste y ruido) la focal pasa de un 5 % de error a 0,02 % y el giro de 0,37° a 0,06°. El tiempo no cambia.
- `tests/panorama-bundle.mjs` (matemática en Node: de 1,2° y 15 % de focal mal a 0,02° y 0,006 %, con un 10 % de falsas coincidencias) y `tests/panorama-local.mjs` exige ahora ajuste aplicado y focal < 1 %.
- `createPairMatcher` puede devolver las coincidencias buenas (`withPoints`); sin pedirlo, nada cambia para HDR ni Apilar.

### v288 · Panorámica: banco de medidas y ordenación más rápida
- **Más rápida**: las fotos se ordenan con 1500 puntos por foto (antes 5000), sin perder precisión. Con 10 fotos pasa de ~50 s a ~15 s y con las 5 fotos de prueba de ~14 s a ~9 s (Chromium sin GPU). El alineado final sigue usando 5000.
- `createPairMatcher` (`js/cv/align.js`) admite `features` (por defecto 5000: HDR y Apilar no cambian).
- **Banco de medidas** `tests/panorama-banco.mjs`: ocho escenas sintéticas de verdad conocida (base, larga, a pulso, poca textura, distorsión de lente, paralaje, objetos en movimiento, ruido y exposición) que miden error de giro y de focal, tiempos y tamaño del mosaico, y guardan JSON para comparar etapas.
- **Hoja de ruta** de la panorámica en `docs/PENDIENTE.md` (fase 21): medidas de partida y etapas siguientes (ajuste de haces, lente, costura y mezcla, mejores puntos, opciones avanzadas, Premium).

### v287 · Panorámica en tu dispositivo
- **«Panorámica» ya no usa el servidor por defecto**: las fotos se unen en el navegador (OpenCV.js, descarga única de 11 MB al usarla), así que el VPS no gasta recursos y las fotos no salen del dispositivo.
- **Nuevo motor** (`plugins/panorama/`): puntos ORB + RANSAC entre parejas, distancia focal y giro de cada foto con modelo de cámara de giro puro, proyección cilíndrica o esférica (según el campo vertical), orden de las fotos automático (hasta 10) aunque se añadan desordenadas, igualado de exposición en luz lineal y mezcla por costuras (`seam`) sin fantasmas en los solapes, todo fuera del hilo de la interfaz salvo OpenCV. Premium 👑: más resolución y remuestreo Lanczos.
- Con las 5 fotos de prueba (campo muy ancho, a pulso) se colocan las 5; el cosido del servidor (OpenCV Stitcher) sólo colocaba 3.
- **Respaldo opcional**: si el cosido local falla, se ofrece —con confirmación expresa— enviarlas al servidor (`plugins/panorama/server.js`, sin cambios en `server/panorama/`).
- Se retiran `plugins/merge/engine.js`, `worker.js` y `precise.js` (código sin uso tras la refactorización) y `tests/unir-preciso.mjs`; el motor de mezcla común queda en `plugins/panorama/engine.js` (`placed`, `compose`). El motor anterior por traslaciones está en v285.
- Prueba nueva: `tests/panorama-local.mjs` (vistas sintéticas de giro puro con focal conocida: error de focal 0,1 %, orden recuperado).
- Documentación: README, SECURITY.md, guía y FUNCIONALIDADES actualizados (ya no se suben fotos salvo en el respaldo).

### v286 · Revisión de errores
- **Privacidad**: «Panorámica» envía las fotos al servidor de Realify para unirlas (no se guardan). Ahora lo avisa en su pantalla y la política de privacidad, el README y SECURITY.md lo recogen; antes decían que nunca se subía ninguna imagen.
- **Servicio de panorámicas** (`server/panorama/server.py`): límites de fotos, tamaño y megapíxeles, un solo cosido a la vez, CORS sólo para realify.es, el cosido ya no bloquea el servidor, errores con códigos HTTP reales (413/422/503) y recorte de bordes acotado. nginx: `limit_req` (4/min por IP).
- **Unmark**: se retira el apoyo por servidor propio (relleno LaMa y regeneración por difusión), que estaba a medio quitar: «Aplicar» con el método «Servidor» lanzaba un error por imports que faltaban, y su panel de configuración ya no existía. Se eliminan la opción «Servidor», la etapa «Regeneración por difusión», el preset «Regeneración en el servidor», `js/filters/unmark/server.js` y `server/unmark/`. El filtro sigue igual en local.
- **Modelos de IA**: `models.js` admite una revisión fija del repositorio de pesos (`HF_REV`) y `sha256` por modelo, que `worker.js` comprueba al descargar.
- **Fusión HDR con RAW**: si fallaba la carga del revelador, el proceso se quedaba colgado; ahora muestra el error y se cancela.
- **Service worker**: sólo guarda en caché respuestas 200 y ya no lanza promesas rechazadas sin tratar.
- **Despliegue**: `deploy.yml` ejecuta `check:layers`, `check:refs`, `check:static` y `check:docs` antes de publicar, exige que `package.json` y `package-lock.json` coincidan con `VERSION`, y usa el secreto opcional `VPS_KNOWN_HOSTS` para verificar la huella SSH.
- **Cabeceras**: añadidas `Strict-Transport-Security` y `Permissions-Policy` (nginx y `.htaccess`).

### v285 · Collage: formas, miniaturas y zonas seguras
- En «Libre», cada foto conserva su propia forma; las fotos nuevas empiezan como rectángulos y tocar una miniatura usada selecciona su pieza sin duplicarla.
- En móvil, miniaturas más grandes con asa para reordenarlas junto con las fotos colocadas.
- Las zonas seguras de historias y TikTok son orientativas y sus márgenes se pueden ajustar en el editor.

### v284 · Limpieza fiable de la barra de progreso
- «Redimensionar» ahora oculta la barra aunque falle el remuestreo de una capa.
- El apilado limpia la barra también cuando OpenCV no llega a cargarse o la operación termina antes de empezar a procesar.

### v283 · Guías del recorte
- Al cambiar «Guía» entre «Ninguna», «Tercios» y «Áurea», la superposición del recorte se redibuja de inmediato.

### v282 · Recorte con proporciones personalizadas
- Los campos «Personalizada…» admiten proporciones grandes como **12382:473264**, hasta el límite de enteros seguros de JavaScript.
- Corregido el redimensionado de las guías para conservar la proporción al arrastrar esquinas o lados y al limitar el marco a los bordes del lienzo.
- Añadida la proporción **1320:2868** de la pantalla del iPhone 17 Pro Max.

### v281 · Efectos LUT: galería a pantalla completa con 226 efectos de color
- **Filtro › Especiales › Efectos LUT…** (y en Filtro › «Filtros (como en el móvil)» y en la pestaña Filtros del cajón del móvil, tras Cámaras): galería a pantalla completa, con el armazón de Cámaras y Estilos, de **226 tablas de color `.cube` en siete familias** —negativo en color, diapositiva, instantánea, blanco y negro, copia de cine, digital clásico y looks creativos—, con **miniatura en vivo de tu foto** para cada una, buscador, desplegable de familia e intensidad. Cada tabla se descarga sólo cuando su miniatura entra en pantalla.
- Nombres: cada archivo se renombró con un **nombre descriptivo de dos palabras como máximo, sin marcas** (p. ej. «Ámbar vivo», «Duro profundo»), deducido de un análisis de la propia tabla; los looks creativos conservan su nombre en español. Se descartaron 7 tablas idénticas a otra. Los archivos están en `lut/files/<familia>/`.
- Motor WebGL2 propio con textura 3D (`lut/`), con **Premium 👑** (RGBA32F, interpolación tetraédrica y tramado de salida). Capa de filtro reeditable (`luts` en el registro). Comprobado contra el cálculo en CPU de «Tabla de color (LUT)» (error medio < 0,5 sobre 255). Pruebas: `tests/lut-ui.mjs` y `tests/calidad-herramienta.mjs filter.luts`.

### v280 · Cámaras: arreglada la vista previa con fotos grandes
- **Cámaras** deformaba la imagen en la vista previa con fotos grandes (las del móvil): la parte derecha e inferior salía como rayas estiradas. La foto reducida de la vista previa se subía a la GPU declarando el tamaño reducido en vez del de la foto completa, así que las coordenadas se salían de la textura. El resultado final y las miniaturas no estaban afectados. Con fotos pequeñas no pasaba, por eso no se vio antes.
- `tests/camaras-ui.mjs` usa ahora una foto de 3000 × 2000 y compara la vista previa con los píxeles reales de la capa en siete puntos.

### v279 · Cámaras: el catálogo completo, 150 cámaras en 19 familias
- **Cámaras** pasa de 43 a **150 cámaras** y de 11 a **19 familias**. Familias nuevas: cine y fotogramas (Super 8, 16 mm, cine mudo, cine negro, western, ciencia ficción, terror…), científica y técnica (rayos X, cámara térmica, microscopio, telescopio, endoscopio…), espía y acción, prensa e impresión (offset, cuatricromía, fotocopia, fax, serigrafía, cómic), pantallas y capturas (monitor, LCD, panel de LED, televisión de tubo, consola de los 80), digitalización de época, lentes y accesorios y luz y clima. Más cámaras también en las 11 familias que ya existían.
- Motor: **14 modificadores nuevos** (negativo, rayos X, grano grueso, parpadeo de proyector, reflejo de brillo, registro de color desplazado, pocos colores, blanco y negro puro con tramado ordenado, muaré, rejilla de píxeles, campo circular, filtro de estrellas, lente sucia y gotas en la lente); 61 en total.
- Ajustadas a la baja las compactas CCD con flash y a pleno sol, que quemaban demasiado; reforzadas varias películas en color que eran muy sutiles.

### v278 · Cámaras: galería a pantalla completa de cámaras de todas las épocas
- **Filtro › Especiales › Cámaras…** (y en Filtro › «Filtros (como en el móvil)» y en la pestaña Filtros del cajón del móvil): galería a pantalla completa, con el armazón del collage, de **43 cámaras en 11 familias** —procesos del siglo XIX, cajón y fuelle, película en color y en blanco y negro, instantáneas, juguete, compactas analógicas, compactas digitales CCD, móviles y webcams, vídeo y vigilancia, ópticas especiales—, con **miniatura en vivo de tu foto** para cada una, buscador, desplegable de familia, intensidad y variación (⚄). Las 19 familias previstas (150 cámaras) se completarán por tandas.
- Motor WebGL2 propio (`camaras/`): 46 modificadores en un solo shader, con **Premium 👑** (luz lineal, hombro suave en las luces, tramado de salida). Capa de filtro reeditable (`camaras` en el registro). Pruebas: `tests/camaras-ui.mjs` y `tests/calidad-herramienta.mjs filter.cameras`.

### v277 · Secciones Filtros y Creativo del móvil, también en el menú Filtro
- **Menú Filtro (escritorio) › «Filtros (como en el móvil)» y «Creativo (como en el móvil)»**: las mismas opciones, en el mismo orden, que las pestañas Filtros y Creativo del cajón «Herramientas». Las opciones siguen también en sus menús de siempre.

### v275 · Pestaña Creativo en el cajón del móvil
- **Cajón móvil › Creativo** (entre Pintar y Capas): Collage / Post, Cortar en partes, Crear meme, Crear panorámica, Foto 3D 👑, Fusión HDR, GIF animado, Hoja de contactos, Marcos, Recortar en forma, Revelado RAW, Stickers y Unir fotos, por orden alfabético; siguen también en sus pestañas de siempre.
- **Crear panorámica** tiene por fin entrada en el cajón (sólo estaba en el menú Imagen). «Revelado fotográfico» pasa a llamarse «Revelado RAW» y «Unir imágenes», «Unir fotos», como en el menú.

### v274 · Pestaña Filtros en el cajón del móvil
- **Cajón móvil › Filtros** (entre Estilo y Efectos): Artísticos, Blanco y negro, Estilizar, Estilos, Filtro fotográfico, Filtro Vintage, Realify, Tabla de color y Texturas, por orden alfabético. Siguen también en sus pestañas de siempre.

### v273 · Buscador del menú del móvil sobre el teclado
- **Menú del móvil (botón Menú de la barra inferior)**: al escribir en el buscador, el menú se coloca encima del teclado y ocupa el alto visible que queda (se mide con `visualViewport`, sirve en iPhone y Android y se vuelve a ajustar si el teclado cambia de tamaño); la tecla «Buscar» cierra el teclado; el campo pasa a 16 px para que iPhone no amplíe la página al tocarlo.

### v272 · Correcciones del móvil, Capas en el cajón, stickers y viñeteado
- **Pincel con zoom (móvil)**: con la imagen ampliada, un dedo seguía desplazando la vista aunque estuviera activo el Pincel. Ahora Pincel, Borrador, Clonar, Quitamanchas, Dodge & Burn, Licuar, Lazo, Varita, Degradado, Formas, Pluma, Bote y Cuentagotas siguen trazando con un dedo; la vista se mueve con dos dedos.
- **Cajón móvil › Capas**: pestaña nueva con todas las opciones del menú Capa (nueva, duplicar, transformar, objeto inteligente, texto, ajuste, rellenos, grupos, alinear y distribuir, combinar, máscaras, stickers y marca de agua), por secciones y con iconos. El aviso de cobertura del cajón ahora también vigila el menú Capa.
- **Transformar capa (deslizadores)**: ahora se ve el resultado en directo al mover los deslizadores (antes sólo se veía al pulsar Aplicar) y Cancelar devuelve la capa y su máscara a como estaban.
- **Transformación libre**: tirador redondo de girar sobre el borde superior (se agarra con el dedo; imán a 0°, 45°, 90°…), botones **↺ 90° / ↻ 90°** y el campo Ángulo pasa al principio de la barra, donde se ve en el móvil.
- **Stickers**: los stickers colocados se conservan al cerrar sin aplicar (memoria, por documento); botón 🗑 para quitar todos; el SVG (color, plano, alto contraste) se rasteriza al tamaño necesario en vez de estirarse desde 32 px (borroso en Safari); alto contraste sobre fondo blanco en el catálogo y con borde de pegatina al añadirlo; selector de tono desactivado con «Sin tonos» y una línea de explicación cuando no actúa; «Amarillo» pasa a «Por defecto».
- **Viñeteado**: rehecho. La caída es una curva suave sin anillo visible, «Pluma» ahora suaviza de verdad (antes más pluma = menos efecto), «Zona clara» sustituye a «Tamaño», las esquinas siempre reciben la cantidad completa, ya no pinta sobre las zonas transparentes y los valores por defecto se notan.

### v271 · Ajuste del alineado automático y retirada de la entrada de IA local
- **Panorámica desde fotos**: acotada la búsqueda de desplazamiento y relajado el rechazo de correlación para no descartar solapes reales con diferencias de exposición o paralaje.
- Retirada «IA avanzada local» del menú Inteligencia Artificial, del cajón móvil y del registro de comandos.

### v270 · Evitar falsas uniones en panorámicas
- **Panorámica desde fotos**: el alineado ORB/RANSAC sólo compara tomas consecutivas en el orden elegido. Así evita enlazar fachadas repetidas de fotos lejanas y crear edificios duplicados.
- Si el alineado preciso no encuentra una pareja fiable, informa del problema en vez de sustituirlo silenciosamente por una composición automática incorrecta.

### v269 · Orden natural para panorámicas
- **Panorámica desde fotos**: al importar la primera tanda, ordena las tomas por nombre con orden numérico natural (por ejemplo, `00`, `01`…`10`). Esto evita que una selección en orden arbitrario empiece por fotos que no se solapan; las flechas permiten ajustar después el recorrido manualmente.

### v268 · Alineado panorámico por grafo de coincidencias
- **Panorámica desde fotos**: el modo preciso precalcula los descriptores ORB una sola vez y compara pares cercanos de toda la secuencia, no sólo la pareja consecutiva. Construye un árbol de coincidencias priorizando las homografías con más inliers y mejor proporción, para que una pareja difícil no desconecte el resto de la panorámica.
- La compensación de exposición usa todas las parejas solapadas y limita las mediciones inconsistentes, evitando que el brillo derive a lo largo de panorámicas largas.
- Añadidas validaciones para rechazar transformaciones inestables y mosaicos desproporcionados con mensajes de error más útiles.

### v267 · Respaldo automático para panorámicas
- **Panorámica desde fotos**: si el alineado ORB/RANSAC no encuentra suficientes puntos en una pareja, prueba automáticamente el alineado por correlación antes de declarar que no hay solape. Ajustado el umbral equilibrado para escenas con cielos o texturas suaves; detectada la dirección de avance, mantiene el mismo sentido entre fotos para evitar saltos hacia atrás.

### v266 · Editor panorámico independiente
- **Imagen → Panorámica desde fotos**: editor a pantalla completa, separado de «Unir fotos», con alineado automático por traslación (solape configurable) o preciso por puntos ORB/RANSAC, proyecciones plana/cilíndrica/esférica, tres modos de fusión, compensación de exposición, recorte automático y ajuste manual de posición por foto.
- **Unir fotos** queda como herramienta de composiciones en fila, columna y cuadrícula, sin el flujo panorámico.

### v265 · Sombras sin dominantes de color
- **Sombras / Iluminaciones (modo normal)**: al levantar sombras, limita el factor de luz antes de aplicarlo por igual a los canales. Evita que el recorte independiente de canales cambie el matiz y genere dominantes rojas o azules, también en móvil y en documentos Display P3.

### v264 · Sombras correctas en Display P3
- **Sombras / Iluminaciones**: cálculo tonal ajustado al espacio de color del documento y protección del matiz al levantar sombras saturadas en los modos normal y Premium.

### v263 · Corrección de arranque
- **Enfocar Premium**: corregido un error de sintaxis que impedía cargar `js/filters/basic.js` y arrancar la aplicación.

### v262 · Mejoras fotográficas y Ampliar con IA Premium
- **Enfocar**: modo de alta calidad en worker, control de estructura y entrada en «Filtro → Fotografía y detalle».
- **Perspectiva, sombras e iluminaciones, viñeteado y unión de imágenes**: mejoras de respuesta, color, forma y composición.
- **Ampliar con IA** (`js/features/aitools.js`): con el interruptor Premium 👑 se elige entre **Real-ESRGAN ×4** y **UltraSharp V2 Lite** (máximo detalle, por defecto). El modo básico ofrece SPAN ×2 y Real-ESRGAN anime ×4.
- **Licencias** (README, sección 23): se documenta la licencia real de cada modelo y su fuente. UltraSharp (CC BY-NC-SA 4.0) y Zero-DCE++ (CC BY-NC 4.0) son de uso no comercial; BiSeNet tiene código y pesos MIT, con datos CelebAMask-HQ de uso no comercial. El usuario responde de su uso. SPAN, SpongeColor y Colorizer quedan sin comprobar.
- **README** actualizado con las novedades de v254–v261 y la nueva sección de IA local.

### v261 · Destellos de luz y Bokeh con las imágenes originales
- **50 texturas originales a máxima resolución** (`assets/estilos/tex/`, 4000 px, las de los zips «Light Leaks» y «Bokeh»): los 45 Destellos y los 5 Bokeh. Se mezclan en modo **Trama** y se añaden como capa nueva editable (botón fx), con intensidad regulable.
- Las acciones los construían con degradados sobre negro y las imágenes son su resultado exacto. Mi conversión por degradados de la v260 se desviaba del original entre 4 y 78 niveles de 255, así que los 37 Destellos y 3 Bokeh que ya existían **conservan nombre e id pero usan ya la imagen original**; los que faltaban (Destello 01, 09, 10, 14, 15, 17, 23, 24, 32, 35, 42 y Bokeh 04 y 05) se añaden al final.
- **Motor** (`js/filters/styleengine.js`): capa `tex` que gira la textura si el formato es el contrario, la estira si las proporciones difieren menos de 1,5× (los destellos de borde no se pierden) y si no la recorta centrada; para reducir usa una pirámide sin dentado.
- **Descarga bajo demanda**: la cuadrícula usa miniaturas de 320 px (unos 10 KB); la textura de 4000 px sólo se baja al elegir el estilo y queda en la caché sin conexión.
- Pruebas: `tests/estilos-texturas.mjs` (escritorio y móvil) y las nuevas del motor en `tests/estilos-motor.mjs`.

### v260 · Estilos a pantalla completa y 138 estilos nuevos de acciones de Photoshop
- **Estilos** (`js/filters/looksfs.js`) pasa a **pantalla completa** en móvil y escritorio, como Collage: cuadrícula con buscador y categorías, intensidad, Antes/Después, deshacer/rehacer, vista previa en tiempo real y resultado en **capa nueva editable (botón fx)**; en coma flotante, sin empeorar la imagen final.
- **Motor de recetas** (`js/filters/styleengine.js`): evalúa por píxel pilas de capas de ajuste, rellenos, degradados, grupos e instantáneas con los modos de fusión de Photoshop; tabla 3D para las recetas puras en la vista previa y cálculo exacto al aplicar.
- **Conversor ATN** (`tools/atn/`): lee los `.atn` y genera `assets/estilos/atn-*.json` (Matte 44 · Retro y destellos 94).
- **No convertido** (se anota en `tools/atn/omitidos-*.json`): 36 acciones retro que usan filtros de deformación/píxel o marcos y texturas (medios tonos, remolino, onda, Quick Render…), y los **Painting FX Canvas 1000–5000**, que son cadenas de filtros de píxeles (Diffuse, High Pass, Reduce Noise, Emboss, Ripple, Smart Sharpen). Fórmulas de curvas, color selectivo, balance de color y filtro fotográfico aproximadas (sin Photoshop no se pueden contrastar).
- **Licencia**: los packs proceden de PhotoshopActs.com y «SS -» (comerciales); quitar `assets/estilos/atn-*.json` los elimina sin afectar al resto.
- Pruebas: `tests/estilos-motor.mjs`, `tests/estilos-ui.mjs`.

### v259 · Color por rangos: círculos de color, Difusión y Premium
- **Selector de colores** (`js/editor/advanced-color.js`): **cuentagotas + ocho círculos de color** (el elegido lleva aro; un punto marca los que ya tienen cambios), igual en móvil y escritorio. El cuentagotas toca un color de la propia foto: elige su rango y lo centra en ese tono.
- **Mandos** como en un mezclador profesional: **Matiz, Saturación, Luminancia, Difusión e Intervalo** (la anchura del rango). **Difusión** es nueva: cuánto del intervalo cae suavemente (100 % = como hasta ahora, así que las capas hechas antes se ven igual; 0 % = borde duro). Se quitan el desplegable de rango, el centro manual y «＋ Ampliar / − Estrechar», que Intervalo y el cuentagotas sustituyen.
- **Modo Premium 👑** (`js/editor/rangehsl.js`): los mismos rangos y pesos, con el cambio calculado en **OKLCh sobre luz lineal** (girar el tono conserva la luminosidad percibida, la saturación actúa sobre el croma, la luminosidad apaga el croma hacia el blanco y el negro), mapeo de gama y tramado; vista previa por tabla interpolada y resultado final exacto. Interruptor con corona en la barra de Aplicar (móvil) o encima de los mandos (escritorio); apagado, queda como antes.
- Pruebas: `tests/rango-hsl.mjs` (motor básico y Premium, Difusión, interfaz móvil y escritorio, cuentagotas, interruptor) y `node tests/calidad-herramienta.mjs adj.rangeHsl` (APTO en móvil y escritorio).

### v258 · Arreglos: Restaurar caras y combinar capas
- **Restaurar caras**: ya no tapa la foto con un cuadrado. Antes se pegaba la plantilla entera de 512×512 (con fondo, pelo y cuello inventados por el modelo) con un borde de 64 px; ahora sólo se pega el **óvalo de la cara** (frente, mejillas y barbilla) con un borde suave, y fondo, pelo y orejas quedan tal cual la foto. Comprobado con el modelo real (`tests/restaurar-caras.mjs`, con una foto grande y con una cara pequeña y degradada).
- **Combinar capas** (hacia abajo y «Combinar capas seleccionadas»): una capa de resultado de un filtro o de la IA («Retoque de cara», etc.) ya no se rechaza con «tiene recorte, estilos, filtros o Fusionar si»: sus píxeles ya están aplicados, así que se combina; la capa que recibe pierde la anotación de filtro (si no, un recálculo posterior borraría lo combinado) y deshacer la devuelve. Siguen bloqueados el recorte, los estilos y «Fusionar si». `tests/combinar-filtro.mjs`.

### v257 · P3, selección por texto y HEIC de 10 bits
- **Colores de pintura en Display P3** (`js/core/colorspace.js`): en un documento P3, «#rrggbb» y `rgb()`/`rgba()` sobre los lienzos son los números del propio lienzo (también en degradados y sombras): el cuentagotas, que lee números P3, y el pincel, relleno, texto y formas dan el mismo color, y se alcanza toda la gama P3 (antes todo pasaba por sRGB y el rojo P3 puro del cuentagotas salía más apagado). Las muestras de color (frontal/fondo, barra de opciones) se pintan en P3 (`color(display-p3 …)`). Los documentos sRGB y los lienzos de conversión no cambian. `tests/p3-color.mjs`.
- **Seleccionar por texto · objetos pequeños**: si con la foto entera y los mosaicos de 0,6 no se ve claro (probabilidad < 0,7), se buscan con **nueve mosaicos de 0,4** (sólo cuentan los que ven algo con ≥ 0,5, con fundido en los bordes): un semáforo o una señal de stop que valían 0,1 en la foto entera salen con 0,7–0,85. Medido en Python con el modelo real (y con falsos positivos de objetos ausentes ≤ 0,2). **Diccionario ES→EN** ampliado (animales, comida, objetos, lugares, partes del cuerpo, vehículos). **WebGPU**: no hay GPU en el entorno de pruebas, así que sigue en CPU; quien quiera probarlo activa `localStorage["realify.clipsegGpu"] = "1"` y recarga. `tests/clipseg.mjs` ampliado.
- **HEIC de 10 bits** (`js/io/heic.js`): «HEIC de 10 bits» en Exportar (sólo si el dispositivo trae HEVC Main 10): parte de los 16 bits del motor de precisión, conversión a I010 (BT.709, rango limitado de 10 bits), `hvc1.2.4`, `pixi` de 10 bits y etiqueta de color sRGB o Display P3. **HEIC con metadatos** (EXIF y XMP, como en AVIF) y firma C2PA. Comprobado con libheif (pillow-heif) y un codificador simulado: `tests/heic10.mjs`. Sin dispositivo real con codificador HEVC no se ha podido probar el codificador en sí.
- **OpenEXR con metadatos**: los atributos estándar `owner` (autor y copyright), `comments`, `capDate`, `latitude` y `longitude` (`tests/exr-meta.mjs`; comprobado con la biblioteca OpenEXR).
- **Filtros avanzados en coma flotante «de verdad»** (`js/editor/floatspatial.js`): Desenfoque de superficie, Reducción de ruido por canal, Nitidez inteligente y Desenfoque de lente se calculan sobre los 16 bits con las mismas fórmulas que la versión de 8 bits (gaussiano de tres cajas, umbrales × 257). Ampliado `tests/float-nativo-filtros.mjs`.

### v256 · PSD y PDF a fondo
- **«Fusionar si» por canal** (`js/editor/blendif.js`, `core/precision-stack.js`, `gpu/floatcompositor.js`): pestañas Gris · Rojo · Verde · Azul en el editor (móvil y escritorio), con esta capa / subyacente por canal; los tres motores (8 bits, coma flotante y GPU) coinciden (`tests/blendif-canal.mjs`). Un «sin efecto» ya no se ve afectado por redondeos por encima de 255 en coma flotante. En PSD se escribe y se lee por canal.
- **PSD · objetos inteligentes con giro, escala y sesgo**: las esquinas de la transformación libre (la misma cuenta que la herramienta) van en `placedLayer` y, al abrir, se recupera la transformación (giro·escala·sesgo y volteo vertical) con el original enlazado. Con malla (Deformar) siguen rasterizados.
- **PSD · texto**: de punto o de párrafo (marco), con giro, **fuente por su nombre PostScript** (tabla de fuentes del sistema y regla para las libres: `js/io/psdfonts.js`), tracking, interlineado y contorno; se lee de vuelta (fuente, negrita, cursiva, marco, ángulo). El texto en círculo, sobre trazado o con caja de fondo sigue rasterizado.
- **PSD · Balance de blancos** como curvas por canal (aproximado) que Realify reconoce al reabrirlo.
- **PDF/X con perfil ICC de la imprenta** (`js/io/icccmyk.js`): lee la tabla B2A (lut8, lut16 o v4 `mBA`) de un perfil CMYK de salida, convierte las imágenes con él (rejilla 33³, interpolación tetraédrica) y lo incrusta como intención de salida (`DestOutputProfile`). Comprobado contra littlecms (diferencia media 0,97/255; los colores muy oscuros y saturados pueden desviarse algo más con perfiles muy empinados).
- Pruebas: `tests/blendif-canal.mjs`, `tests/blendif-ui.mjs`, `tests/icc_cmyk_check.py` (+ `make_cmyk_icc.py`), ampliaciones de `psd-extras` y `pdf-pro`.

### v255 · Metadatos y credenciales de contenido
- **C2PA: verificación de la firma** (`js/exif/c2pa.js`, WebCrypto): la firma COSE del manifiesto contra la clave del certificado (ES256/384/512, PS256/384/512, Ed25519) y la **cadena de certificados** (cada uno firmado por el siguiente, acabando en una raíz autofirmada), más las fechas de validez; el inspector lo enseña con su aviso: **no** se comprueba la lista de confianza de C2PA ni la revocación. También **miniaturas firmadas** y el **hash BMFF** de AVIF/HEIC (SHA-2 de desplazamiento + caja de cada caja de primer nivel no excluida; probado contra archivos firmados por c2pa-rs).
- **C2PA: firmar al exportar** (`js/exif/c2pasign.js`, `js/io/c2paui.js`): «Firmar…» en Exportar (JPEG, PNG, AVIF y HEIC; móvil y escritorio) carga una cadena de certificados PEM y una clave PKCS#8 (sólo en memoria), elige la fuente digital (creación, fotografía editada o IA) y escribe un manifiesto nuevo (c2pa.created, hash de datos o BMFF y, si se quiere, autor y copyright), con JUMBF en APP11 (varios segmentos si hace falta), `caBX` o caja `uuid`. Se comprueba antes de entregar. Validado con **c2pa-python (el verificador de referencia)**. Las credenciales previas del original no se conservan.
- **IPTC de PNG y de TIFF/RAW** al leer el original (perfil «Raw profile type iptc»/«8bim», etiqueta 33723 y recurso 34377). **Nota del fabricante** en AVIF y JPEG XL (mismo desplazamiento, sin el límite de 40 KB: el JPEG usa una versión sin ella si el EXIF pasa de 64 KB) y en TIFF para Canon (se reubica y se corrigen sus desplazamientos internos) y Nikon.
- **Quitar un campo del original**: vaciar en «Editar metadatos» un campo que venía relleno lo quita del EXIF, el IPTC y el XMP exportados.
- **Metadatos en el lote y las Acciones en lote** (ZIP, `js/io/batchmeta.js`): cada foto conserva los suyos (sin ubicación ni números de serie) y se pueden repartir los campos editados (título, descripción, autor, copyright, palabras clave). «Exportar PDF…» puede llevar el XMP del original.
- Pruebas: `tests/c2pa-firma.mjs` + `tests/c2pa_firma_check.py`, `tests/c2pa-firma-ui.mjs`, `tests/metadatos-lote.mjs` y ampliaciones de `metadatos-formatos`, `c2pa`, `c2pa-inspector` y `pdf-pro`.

### v254 · PSD/PSB y PDF
- **PSD/PSB**: **texto editable** (texto simple; los píxeles van aparte), **objetos inteligentes** (original recortado en un PNG enlazado y transformación en `placedLayer`; sólo sin giro, sesgo ni malla), **«Fusionar si»** de gris compuesto (`blendingRanges`), y las capas de ajuste **Exposición** y **Blanco y negro** (mezclador monocromo Rec. 709) exactas; **Tono y saturación** y **Brillo y contraste** se escriben aproximados (la copia «Vista final · referencia» se conserva). Al abrir, todo vuelve a ser texto, objeto inteligente, ajuste y «Fusionar si» de Realify.
- **PSD/PSB de 16 bits con capas** (`js/io/psdlayers16.js`): ag-psd escribe la estructura y se reescriben los píxeles a 16 bits en el bloque `Lr16` (píxeles reales del origen de 16 bits, máscaras de 16 bits), con **metadatos** XMP y EXIF; los PSD/PSB de 16 bits se **abren conservando los 16 bits** (origen parcial por capa).
- **PDF** (`js/io/pdfpro.js`, `pdfexport.js`, `pdflayers.js`): una página por capa, reordenar/quitar imágenes, color de fondo para transparencias, marcas de recorte, fuente propia (@pdf-lib/fontkit, MIT) y **PDF/X-3** (intención de salida FOGRA39/SWOP/FOGRA29, imágenes DeviceCMYK, TrimBox/BleedBox). Límite: CMYK matemático sin perfil ICC, no validado con preflight; PDF/X exige fuente propia para el texto.
- Pruebas: `tests/psd-extras.mjs`, `tests/psd16-capas.mjs` + `psd16_check.py`, `tests/psd16-abrir.mjs`, `tests/pdf-pro.mjs` + `pdf_check.py`, `tests/pdf-dialogo.mjs` + `pdf_dialogo_check.py` (psd-tools y pypdf).

### v253 · Metadatos
- **Metadatos al exportar en AVIF, JPEG XL, TIFF y PDF** (además de JPEG, PNG y WebP; `js/io/metacontainers.js`): sin recodificar, se añaden cajas o etiquetas. **AVIF**: elementos «Exif» y «mime»
  (XMP) en `iinf`, `iloc` y `iref` (referencia `cdsc`) y los datos en una `mdat` nueva (el `iloc` se reescribe y los desplazamientos de lo anterior se corrigen). **JPEG XL**: el flujo
  desnudo se envuelve en el contenedor ISO con cajas «Exif» y «xml ». **TIFF**: Artist, Copyright, descripción, fecha, IFD Exif y GPS, XMP (700) e IPTC (33723) en un IFD nuevo al final del archivo.
  **PDF**: diccionario Info (título, autor, asunto, palabras clave, fecha) y flujo XMP en el catálogo. Verificado con PIL, pillow-heif y tifffile (`tests/metadatos_check.py`).
- **Notas del fabricante (MakerNote)**: casilla propia (y dentro de «Todos los del original»): se copia el bloque **en el mismo desplazamiento** que tenía —casi todas llevan desplazamientos
  absolutos dentro—, escribiendo los IFD nuevos detrás; sólo en originales little endian y si cabe en un segmento EXIF. Lleva números de serie y contadores: por eso va aparte.
- **IPTC en PNG** (perfil «Raw profile type iptc», la convención de ImageMagick y ExifTool) **y en WebP/AVIF/JPEG XL/TIFF/PDF vía XMP** (los campos IPTC se traducen a `dc:` y `photoshop:`).
- **XMP extendido de JPEG**: se lee (varios segmentos recompuestos por desplazamiento) y se escribe cuando el paquete no cabe en 64 KB (paquete principal con `HasExtendedXMP` + segmentos con el GUID, MD5 del paquete).
- **Editar metadatos al exportar** (Análisis › «Editar metadatos al exportar…», cajón «Herramientas» y botón «Editar…» del diálogo Exportar): título, descripción, autor, copyright, palabras clave, fecha y
  ubicación; abre con lo que ya trae el original; se escribe en EXIF, IPTC y XMP a la vez, manda sobre el original y se guarda en el proyecto (`doc.metaEdit`). También sirve en documentos sin archivo de origen.
- **Credenciales de contenido (C2PA) en el inspector** (`js/exif/c2pa.js`): lee el manifiesto JUMBF de JPEG (APP11), PNG (`caBX`), WebP, JPEG XL y AVIF y enseña generador, título, acciones (con programa y
  tipo de fuente digital: avisa si declara contenido hecho por una IA), autor, componentes, afirmaciones, firma (algoritmo, titular y emisor del certificado, validez) y el historial. Comprueba el **hash de
  los datos** (SHA-2): si no coincide, el archivo se modificó después de firmarse. **No verifica la firma ni la cadena de certificados** y lo dice. Probado con archivos firmados de verdad (c2pa-python).
- Pruebas nuevas: `tests/metadatos-formatos.mjs` + `tests/metadatos_check.py`, `tests/metadatos-ui.mjs` (diálogo Exportar real en siete formatos), `tests/c2pa.mjs` (+ `tests/c2pa_gen.py`) y `tests/c2pa-inspector.mjs`.

### v252 · 16 bits, precisión y rendimiento
- **El autoguardado lleva los 16 bits** (hasta 12 MP por capa): lo ya codificado se reutiliza entre guardados (caché por los datos de la capa), así que sólo la primera vez
  cuesta (854 ms → 26 ms en una foto de 1,2 MP) y la recuperación tras un cierre brusco ya no deja la foto en 8 bits.
- **Redimensionar, Perspectiva y Enderezar conservan los 16 bits**: el origen de la capa se remuestrea con la misma transformación en coma flotante (Lanczos/Mitchell/
  Catmull-Rom/bilineal en el worker; inversa de la proyectiva con interpolación bilineal en 16 bits y borde suavizado) y el lienzo de 8 bits es su redondeo tramado; deshacer y
  rehacer devuelven cada versión. Antes los soltaban.
- **Realify 👑 con salida de 16 bits**: la cadena entera se rehace en coma flotante de 32 bits sobre los 16 bits de la capa (textura RGBA32F por bandas) y el resultado se lee sin
  pasar por el tramado de 8 bits; la capa de filtro nueva lleva sus 16 bits. Sólo con Premium y sin etapas de CPU (limpieza espectral, JPEG), que trabajan en 8 bits.
- **Filtro Vintage con salida de 16 bits**: cada tesela se calcula otra vez en coma flotante de 32 bits desde los 16 bits de la capa y se lee sin cuantizar; el lienzo es su
  redondeo (diferencia con el cálculo de 8 bits: 0,2 niveles de media). **Revelado fotográfico 👑**: parte de los 16 bits de la capa (ráster de 16 bits en el motor Premium) y
  devuelve 16 bits.
- **Desenfoque gaussiano, Enfocar y Añadir ruido en coma flotante «de verdad»** (`js/editor/floatspatial.js`): se calculan directamente sobre los 16 bits (gaussiano de tres cajas,
  error < 1 % del exacto; máscara de enfoque con la misma fórmula; ruido con la misma secuencia y semilla) en vez de sumar el cambio de 8 bits. Un degradado de 16 bits no cambia
  con el desenfoque (error 0 niveles); hasta 16 MP y capas opacas, y si no cabe, el «delta» de antes.
- **Compositor GPU de coma flotante**: **caché de texturas por capa** (un contador de revisión por lienzo, `js/core/canvasrev.js`, evita volver a subir las capas que no cambian),
  **estilos de capa** (sombra, resplandor, trazo y degradado, con las láminas de `collectStyleShapes`) y **trazo en curso** (pincel, borrador) en la vista previa de GPU, y
  **composición por teselas** (los acumuladores sólo miden una tesela: documentos de hasta 40 MP en el escritorio, con presupuesto de texturas; antes se rechazaba por encima de 4–8 MP).
  Igual que el oráculo de CPU (`core/precision-stack.js`) con teselas de 64 px, con capa de ajuste, máscara y recorte.
- Pruebas nuevas: `tests/autoguardado-16.mjs`, `redimensionar-16.mjs`, `perspectiva-16.mjs`, `enderezar-16.mjs`, `realify-16.mjs`, `vintage-16.mjs`, `revelado-16.mjs`,
  `float-espacial.mjs`, `float-nativo-filtros.mjs`, `gpu-estilos.mjs` y `gpu-teselas-grande.mjs`.
- **No hecho en esta versión** (queda en `PENDIENTE.md` con el motivo): WebGPU, capas y máscaras con almacenamiento propio de 16 bits/float, y el procesado «lazy» de bloques en la
  vista de documentos muy grandes.

### v251 · Fotos, apilado y lente
- **Apilar fotos**: admite **RAW directamente** (se revelan con el motor Premium con el balance de la cámara) y elige la **referencia por nitidez**: mide cada toma
  (`focusScore`, el análisis de «Analizar nitidez»; un RAW a media resolución), las ordena de más a menos nítida y alinea todas a la mejor (opción «Referencia:
  la primera» para lo de antes). Probado con tres DNG: elige la nítida.
- **Alineación subpíxel en Unir y en HDR**:
  - *Unir imágenes › Panorámica › Proyección «Precisa · OpenCV»*: una homografía por pareja (ORB + RANSAC, `pairHomography`), encadenadas hasta la primera foto y un
    solo remuestreo Lanczos; la exposición y la mezcla siguen siendo las de siempre (`unir/precise.js`, `placed` en el motor). En tres fotos con giro y escala
    distintos, el desajuste medio en los solapes baja de 18,8 a 2,2 niveles.
  - *Fusión HDR › «Alineación precisa 👑 (OpenCV)»*: homografías ORB + ECC entre exposiciones contiguas (ECC no depende de la exposición), aplicadas en el worker con un
    solo remuestreo (también a los datos lineales de los RAW); una foto que no se deja alinear conserva su desplazamiento de siempre.
- **Escanear documento**: **acabado** (aclarar el papel, escala de grises limpia, blanco y negro de texto: estimación del papel por bloques y división, `js/cv/docclean.js`) y
  **varias páginas** (más fotos, cada documento detectado y enderezado solo; el resultado, un PDF con una página por foto).
- **Perspectiva automática**: la fachada vista de lado (horizontales y diagonales de hasta 40° que **convergen en un punto de fuga**) se detecta y se corrige; la foto
  frontal sigue con sus horizontales casi rectas (`pickHorizontals`).
- **Lente**: perfiles **propios** para móviles y cámaras que no están en Lensfun (modelo «acm» radial + tangencial de Adobe, viñeteo y aberración; crear, importar y exportar
  JSON; se aplican solos a esa cámara); **recorte del propio archivo** (qué parte del ancho original conserva); **Corrección de lente automática** sin diálogo (también para
  «Acciones» y lote) y **lente por perfil en el revelador RAW**, sobre los datos lineales antes del revelado. Los archivos .lcp de Adobe no se leen (unidades sin contrastar).
- Pruebas nuevas: `tests/apilar.mjs`, `tests/unir-preciso.mjs`, `tests/hdr-preciso.mjs`, `tests/docclean.mjs`, `tests/docscan.mjs`, `tests/perspectiva-fuga.mjs`,
  `tests/lente-acm.mjs`, `tests/lente-auto.mjs` y `tests/raw-lente.mjs`.

### v250 · IA y RAW: eliminar fondo refinado, máscara por profundidad viva y RAW normal en P3
- **Eliminar fondo con el borde a resolución completa** (`js/ai/matte.js`): tras la pasada global del modelo (U²-Net, MODNet, ISNet) el borde se refina con
  un filtro guiado por la luminosidad de la foto en una franja alrededor del contorno; lo de lejos del borde no se toca (sin halos). Medido con U²-Net
  real (`tests/matte.mjs`, fotos de 2000 px): el sujeto no cambia (IoU 0,99) y el contorno sigue mucho mejor los bordes de la foto (correlación del
  gradiente 0,18 → 0,34, 0,07 → 0,15, 0,33 → 0,53). **Por bloques** se probó (bloques del tamaño del modelo a mayor resolución, sólo en la franja dudosa):
  no mejora —el modelo da bordes igual de blandos con más resolución— y tarda el triple, así que queda como opción apagada.
- **Máscara por profundidad «viva»** (`js/features/depthlive.js`): la capa recuerda cómo se hizo (zona, intervalo, suavidad, invertir) y, si cambia lo que
  hay debajo (una capa de ajuste se evalúa sin ella; una de imagen, con su máscara apagada), se recalcula sola tras 1,5 s sin tocar nada, sin entradas de
  historial. Las zonas «primer plano / medio / fondo» se vuelven a repartir con la foto nueva. En las propiedades de la máscara: «mantener al día»,
  «Actualizar ahora» y «Dejar fija». Se guarda en el proyecto. Poner otra máscara por otro camino la suelta.
- **Revelado RAW sin Premium en Display P3**: el mando **Color › Espacio de color** ya vale también sin Premium: LibRaw entrega Rec.2020 (sin recortar a
  sRGB) y el revelado de siempre lo pasa a P3 en la vista previa (GPU y CPU) y en el resultado; el documento se abre en P3. Aproximado (las ponderaciones de
  luminosidad siguen siendo las de sRGB) y sin los 16 bits de Premium.
- Pruebas nuevas: `tests/matte.mjs`, `tests/depth-viva.mjs` (con Depth Anything real: sin cambios no recalcula; con cambios sí; proyecto; suelta) y
  `tests/raw-p3.mjs` ampliada a los cuatro casos (Premium/normal × sRGB/P3, con comprobación de colores).

### v249 · Display P3 de punta a punta (color y exportación)
- **WebP y TIFF de 8 bits con perfil Display P3**: en un documento P3 ya no se convierten a sRGB al exportar; llevan su perfil ICC incrustado
  (WebP: contenedor VP8X + fragmento ICCP, `webpWithIcc` en `js/io/icc-embed.js`, que completa el perfil si el navegador no lo pone;
  TIFF: escritor propio de 8 bits que comparte código con el de 16, etiqueta 34675). También en «Exportar como». Quien pide sRGB lo sigue teniendo.
- **Filtros WebGL en P3**: el filtro **Cámara** y el **Filtro Vintage** subían la foto a la GPU y la devolvían recortada a sRGB (un rojo P3 puro
  salía 255,0,0 en vez de 255,40,20). Ahora el contexto de la GPU sube y devuelve en el espacio del documento. Antes y después comprobado con
  `tests/p3-webgl.mjs` (el centro de la imagen sale idéntico; sin el arreglo, diferencia de 40 niveles).
- **«Abrir en Realify» desde el revelador RAW en P3**: nuevo mando **Color › Espacio de color 👑 (sRGB / Display P3)** en el revelado RAW con Premium.
  En P3 el revelado cambia sólo lo necesario: la matriz Rec.2020 → pantalla y el mapeo de gama de OKLab apuntan a la gama P3 (la curva es la de sRGB),
  en la vista previa de la GPU, en la de la CPU y en el resultado final; el documento nace en Display P3 con los 16 bits conservados (el lienzo es
  su redondeo) y el TIFF de 16 bits del revelador lleva el perfil. Sólo en RAW (el revelado fotográfico de una capa sigue en el espacio del
  documento) y sólo si el navegador admite lienzos P3. Por defecto sigue siendo sRGB.
- Pruebas nuevas: `tests/p3-formatos.mjs`, `tests/p3-webgl.mjs`, `raw/tests/premium-p3.mjs` (GPU ≡ CPU en P3, verde de Rec.2020 con más croma que
  en sRGB y mismo tono, colores dentro de sRGB iguales) y `tests/raw-p3.mjs` (de punta a punta con un DNG sintético: documento y lienzo P3, 16 bits, invariante).

### v248 · Fase 20: cabos sueltos
- **Coma flotante en el resto de ajustes**: Sombras y luces, Tono, Banda tonal, Color selectivo, Equilibrio de color, Mapa de degradado,
  Blanco y negro, Niveles/Contraste automáticos, Invertir, Mejora automática, CLAHE, Iluminar foto oscura (clásico e IA) y los ajustes avanzados
  de color (gradación, viraje, filtro fotográfico, curvas Lab, rangos HSL, reemplazar color, desaturar, quitar neblina, HDR, ecualizar…) conservan
  los 16 bits. `runAdjust` y `applyDirect` aceptan `float` (`true` = color puro, función, o `"delta"` = el cambio del resultado de 8 bits se suma a los 16 bits).
- **Origen de 16 bits parcial**: una capa cuyo origen cubre sólo un rectángulo (recortado o desplazado) se calcula en 16 bits dentro y en 8 fuera, y el
  guardado de proyecto lo conserva. Girar o recortar aún lo descartan.
- **CLAHE Premium**: la vista previa ya se refina a resolución completa en fotos grandes (antes quedaba la copia reducida ampliada) y es más rápido.
- **Límite de memoria medido** con 12, 16, 20 y 24 MP: AVIF aguanta 24 MP; **JPEG XL se aborta a 24 MP**, así que su límite baja a 16 MP (6 en móvil).
- Pruebas nuevas: `tests/float-ajustes.mjs`, `tests/hi-parcial.mjs`, `tests/codec-memoria.mjs`.

### v247 · «Informar de un error» también en el cajón del móvil
- **Informar de un error** (con icono de bicho) tiene ahora su entrada en el cajón «Herramientas» del móvil (pestañas «Todos» y «Analizar»,
  y encuentra al buscar «informar» o «error»), además de Ayuda › Informar de un error… (menú de móvil y de escritorio, con el mismo icono).
  Se había quedado sólo en el menú. Comprobado en móvil con la prueba nueva `tests/cajon-movil.mjs`: Exportar PDF, Inspector de metadatos,
  Seleccionar por texto, Limpiar metadatos e Informar de un error están en el cajón con icono y en el menú.

### v246 · Selección por descripción libre con CLIPSeg (fase 20)
- **Seleccionar por texto** (y Capa › Máscara de capa › «Por texto») ya no se limita a las 150 categorías: lo que no esté en el vocabulario
  («una taza azul con un dibujo», «el logo», «la bufanda roja») se busca con **CLIPSeg** (IA de descripción libre, Apache-2.0). Se mezcla con lo
  de siempre en la misma frase: «coche y una taza azul», «persona sin taza». El modelo (**float16, 273 MB**; la versión cuantizada se descarta
  por calidad) se descarga de Hugging Face **sólo la primera vez que se usa**, avisando antes, y se guarda en el navegador; la foto no sale del equipo.
- Cómo se calcula: texto → inglés con un diccionario de unas 580 palabras y expresiones corrientes (CLIP casi sólo entiende inglés; lo que no está pasa tal cual)
  → tokenizador de CLIP propio (`js/ai/cliptokenizer.js`, idéntico a la referencia de Hugging Face) → modelo en la CPU (WebAssembly) sobre la foto entera
  y, si es grande, sobre 2×2 mosaicos con solape; se promedian con ventana suave y la máscara, a resolución completa, pasa por el mismo ajuste de borde
  con filtro guiado. Si el modelo no ve lo descrito, avisa en vez de seleccionar algo al azar.
- Límites: la máscara de CLIPSeg es blanda (352 px por vista), así que los objetos muy pequeños o muy parecidos entre sí pueden fallar; con el
  inglés va mejor que con el español. Una descripción es siempre positiva: «sin X» funciona porque se calcula X aparte y se resta.
- Pruebas nuevas: `tests/cliptokenizer.mjs` (15 frases idénticas a la referencia) y `tests/clipseg.mjs` (**con el modelo real** sobre fotos: «a red bus» y
  «autobús rojo» (traducido) dan el mismo autobús, a la derecha y a media altura (3,8 % de la foto); «el cielo», arriba (27 %); «un pez», en el centro; y
  «a banana», que no está, no da nada). En la CPU del entorno de pruebas (sin GPU) tarda unos 20–30 s por foto grande (carga del modelo + 5 vistas) y 8 s
  en una foto pequeña; es lo que cuesta correr 273 MB de modelo en WebAssembly. La prueba sirve el modelo desde un servidor local: Playwright no aguanta
  entregar 273 MB con `route.fulfill` (el navegador muere), problema del arnés y no de la web.

### v245 · Exportar HEIC (fase 16)
- **HEIC** en Exportar… y Exportar como…, **sólo donde el dispositivo trae un codificador HEVC** (Safari en iPhone, iPad y Mac; Chrome o
  Edge con codificador por hardware): la opción aparece sola tras comprobarlo; si no, no sale y queda AVIF. No hay ningún codificador
  en la web (x265 es GPL, incompatible con la licencia de Realify, y HEVC tiene patentes): el HEVC lo pone el sistema del usuario
  mediante WebCodecs (`VideoEncoder`, `hvc1`) y Realify sólo lo empaqueta (`js/io/heic.js`, `js/io/heif.js`).
- Empaquetador HEIF propio: `ftyp`/`meta`/`mdat` con `hvcC`, `ispe`, `clap` (tamaños impares), `colr` (sRGB o Display P3) y `pixi`;
  acepta la salida en formato HEVC y también Annex B (construye el `hvcC` desde VPS/SPS/PPS). La conversión RGB→YUV (4:2:0,
  BT.709 de rango limitado) es nuestra, para que la etiqueta de color sea exacta. 8 bits y sin metadatos (privacidad); calidad
  0–100 → tasa de bits por píxel; niveles HEVC 3.1 a 6.2 según el tamaño (hasta ~140 MP).
- Prueba nueva `tests/heic.mjs`: con un HEIC real de libheif (sólo para la prueba) se reempaqueta su flujo recto, recortado con `clap`,
  vía Annex B y con ICC, y se comprueba que libheif lo decodifica con los **mismos píxeles**; ida y vuelta de color RGB↔YUV; y el
  flujo completo en el navegador con un `VideoEncoder` simulado (configuración, fotograma, tamaño impar). **No se ha podido probar la
  codificación real**: el Chromium del entorno de desarrollo no trae codificador HEVC; hay que probarla en un iPhone, Mac o Windows.

### v244 · Pelo y partes de la cara en «Seleccionar por texto» (fase 20)
- **Seleccionar por texto** (y Capa › Máscara de capa › «Por texto») entiende ahora **pelo, cara, piel, ojos, cejas, nariz, boca,
  labios, orejas, cuello, gafas y sombrero** («pelo», «ojos y labios», «cuello sin orejas»…). Usa BiSeNet (zonas de la
  cara) con YuNet para encontrar las caras: los rasgos pequeños se calculan con la cara ampliada y el pelo, orejas, cuello y
  sombrero con margen alrededor; sirve con varias caras, y el borde se ajusta a los contornos de la foto con el mismo filtro
  guiado de siempre. Se descarga el modelo una sola vez (53 MB), avisando antes.
- **Excepción de licencia ampliada** (decisión del titular, que no hace uso comercial): BiSeNet (entrenado con CelebAMask-HQ, uso
  no comercial) ya no sólo sirve al Retoque de cara, también a esta función. Si algún día se cobra Premium hay que quitarlo o
  sustituirlo de las dos (anotado en `CLAUDE.md`, `models.js` y `ATTRIBUTIONS.md`).
- Prueba nueva `tests/textoparte.mjs <foto-con-cara>`: pelo sobre la frente, ojos pequeños dentro de la cara, labios en el tercio
  inferior, orejas y cuello bajo los labios.
- El vocabulario abierto (CLIPSeg) sigue pendiente: el entorno de desarrollo no puede descargar de Hugging Face.

### v243 · Informe de errores en Ayuda (fase 18)
- **Ayuda › Informar de un error…** (`js/ui/bugreport.js`; en móvil, en el mismo menú Ayuda): qué ha pasado, correo
  opcional (sólo para responderte), **«Adjuntar diagnóstico»** (marcada, con vista previa del texto exacto, sin el nombre del
  archivo) y **«Adjuntar una copia reducida de la imagen»** (desmarcada; nunca el original). Nada se envía sin pulsar
  «Enviar informe»; si no hay conexión o hay demasiados envíos, avisa y ofrece «Copiar informe».
- **Panel «Realify no ha podido arrancar»**: nuevo botón «Enviar informe» que pregunta antes y manda sólo el diagnóstico.
- **Diagnóstico**: el vigilante de arranque anota ahora qué archivo falla y con qué código (`Archivo /js/x.js: HTTP 404`,
  tipo MIME erróneo o sin respuesta) y conserva esos errores tras la autorreparación («Errores antes de la autorreparación»).
- **Servidor** (`server/informe/`, para el VPS; ver su README): receptor `/api/informe` de sólo biblioteca estándar que
  reenvía con el `sendmail` de Postfix; destinatario y asunto fijos, correo del usuario sólo en `Reply-To`, tamaño
  máximo, campo trampa, 5 informes/hora por IP + `limit_req` de nginx, imagen sólo si es un JPEG real; con servicio
  systemd, bloque de nginx y guía de SPF, DKIM y DMARC de realify.es. **Hay que instalarlo en el VPS** para que el envío
  funcione; hasta entonces el diálogo avisa de que no se pudo enviar y deja copiar el informe.
- El servicio ya trae `INFORME_TO=djl@djl.red` como destinatario de los informes.
- **Política de privacidad**: nueva sección «Informes de error (sólo si tú los envías)».
- Pruebas nuevas: `tests/informe.mjs` (diálogo en móvil y escritorio, panel de arranque, 429) y
  `tests/informe_servidor.py` (receptor con sendmail falso: inyección de cabeceras, trampa, límites, imagen falsa).

### v242 · PDF profesional (fase 17)
- **Archivo › Exportar PDF…** (`js/io/pdfexport.js`, motor en `js/io/pdfpro.js`; también en el cajón «Herramientas» del móvil)
  con **pdf-lib** (MIT, `js/vendor/pdf-lib`, sin modificar, se carga sólo al usarlo): el documento y las imágenes que se
  añadan, en **varias páginas**, A5/A4/A3/Carta/Legal o el tamaño de la imagen, vertical/horizontal/automática,
  **márgenes** y **sangrado** (MediaBox, BleedBox y TrimBox), **1, 2, 4, 6 o 9 imágenes por página** con el nombre
  bajo cada una, **portada** (título y fecha), **numeración**, **metadatos** (título, autor, asunto, palabras clave) y
  **resolución objetivo** (96–600 ppp). Calidad JPEG o PNG sin pérdidas.
- **Sin recomprimir de más**: una foto JPEG que ya cabe en la resolución objetivo se incrusta tal cual (si no lleva giro EXIF
  ni un perfil distinto de sRGB); si hay que reducirla se remuestrea una sola vez y se codifica una sola vez.
- Prueba nueva `tests/pdf.mjs` + `tests/pdf_check.py` (PyMuPDF): páginas, tamaños, sangrado, metadatos, numeración,
  reducción a ppp y JPEG original intacto. El «PDF» de Exportar y de Exportar como sigue siendo el rápido de una página.

### v241 · HEIC, PSD y PSB (fase 16)
- **PSD de capas completo** (Exportar como… › PSD): las capas ya no llevan la máscara y los estilos «horneados». Ahora
  se guardan **máscaras de capa reales** (también las vinculadas y las desactivadas), los **efectos de capa** de Realify
  como efectos de Photoshop (sombra, resplandor exterior, trazo y degradado), los **27 modos de fusión** (antes 12),
  el recorte, los grupos con su propia máscara y efectos, y las **capas de ajuste Invertir, Niveles y Curvas** como
  capas de ajuste nativas. Resolución de 72 ppp y perfil sRGB incrustado. Lo que no tiene equivalente fiel (texto,
  objetos inteligentes, «Fusionar si», el resto de ajustes) va rasterizado y una copia oculta «Vista final · referencia»
  enseña el aspecto de Realify.
- **PSB** (PSD para documentos enormes, hasta 300 000 px por lado): exportar (PSD llega a 30 000 px) y **abrir `.psb`**.
- **PSD y PSB de 16 bits** (`js/io/psd16.js`, escritor propio): la imagen final del motor de precisión sin pasar por los
  8 bits del lienzo, sin comprimir, con perfil sRGB o Display P3 y canal alfa si hay transparencia (sin capas).
- **Abrir PSD/PSB**: los 27 modos de fusión (el mapa anterior usaba nombres que ag-psd no emite y varios modos caían a
  «normal»), las máscaras se leen bien (antes se perdían: Photoshop las guarda en gris y Realify en el alfa), máscara
  desactivada, efectos de capa → estilos de Realify y capas de ajuste Invertir/Niveles/Curvas → capas de ajuste.
- Parche en el escritor de Niveles de ag-psd (`levl`): 29 registros en el orden de la especificación; antes escribía 63 y
  con verde/azul cambiados, y psd-tools no lo leía.
- **HEIC**: la exportación sigue bloqueada (no hay codificador HEVC en WASM con licencia compatible: libheif-js sólo
  decodifica, x265 es GPL y con patentes). Se mantiene AVIF, que da la misma calidad con menos peso.
- Prueba nueva `tests/psd.mjs` + `tests/psd_check.py` (psd-tools): PSD, PSB, ×2 y 16 bits, relectura con ag-psd y reapertura.

### v240 · Metadatos y privacidad (fase 15)
- **Inspector de metadatos** (Análisis › Inspector de metadatos…, `js/exif/inspector.js`; también en el cajón «Herramientas»
  del móvil): todo lo que lleva el archivo original de la foto abierta, o de otro que se elija —EXIF, ubicación GPS, IPTC,
  XMP, perfil ICC, MPF, Photoshop, notas del fabricante y miniatura— con un resumen de lo que revela (ubicación, fecha,
  cámara, autor, números de serie, miniatura incrustada) y los datos personales marcados. Copiar todo como texto.
  La lectura la hace **ExifReader 4.46.0 (MPL-2.0, sin modificar**, `js/vendor/exifreader`), cargado sólo al usarlo.
- **Metadatos al exportar** (diálogo Exportar, JPEG, PNG y WebP; `js/io/metadata.js`): por defecto, ninguno (como siempre).
  Se pueden volver a escribir, desde el original y filtrados, autor y copyright, fecha, cámara y objetivo, ubicación GPS y
  descripción/palabras clave, por separado o con atajos («Sólo autor y copyright», «Los del original, sin ubicación»,
  «Todos»). Lista blanca: el EXIF se reescribe etiqueta a etiqueta (original big o little endian), IPTC y XMP se construyen
  de nuevo con los campos permitidos. **Nunca** se copian la miniatura incrustada (enseña el original sin recortar), las notas
  del fabricante ni la orientación; los números de serie, sólo con «Todos». Las medidas EXIF son las del archivo exportado.
  Con el panel EXIF activo mandan sus datos; «Limpio para web» no lleva ninguno. El perfil de color del documento se
  incrusta como siempre (no se copia el del original: los píxeles ya están convertidos).
- **Limpiar metadatos de un archivo**: nueva opción «Sólo ubicación y números de serie» (sin recomprimir; los datos de imagen
  quedan idénticos): conserva fecha, cámara, autor, descripción y orientación.
- Comprobado con un JPEG de prueba con EXIF (big endian), GPS, miniatura, notas del fabricante, IPTC y XMP: los archivos
  exportados en JPEG, PNG y WebP abren en Pillow/piexif y ExifReader con exactamente lo que permite cada atajo (sin GPS, sin
  miniatura, sin MakerNote, sin orientación, medidas del archivo); EXIF little endian también.

### v239 · Los 16 bits sobreviven al documento (fase 14)
- **Girar, voltear, recortar y ampliar el lienzo conservan los 16 bits** de la foto (RAW revelado, PNG/TIFF de 16 bits,
  AVIF de 10/12): el origen de 16 bits se mueve con el lienzo (`remapHi` en `core/hisrc.js`) y se vuelve a tramar en su
  sitio nuevo en los píxeles sin tocar; lo pintado a mano se respeta. Antes cualquier recorte o giro los tiraba y la
  exportación en 16 bits salía de un lienzo de 8.
- **Deshacer y rehacer los recolocan** sin guardar copias de 6 bytes por píxel en el historial (giros y volteos se
  deshacen con la permutación inversa); recortar guarda el origen entero. **Redimensionar** y reducir el lienzo
  siguen soltándolos (cambian los píxeles), pero deshacer los devuelve.
- **Proyectos `.realify` y «guardar antes de actualizar» guardan los 16 bits** de las capas (PNG de 16 bits dentro
  del proyecto, hasta 24 MP) y los recuperan al abrir. El autoguardado periódico no los lleva (pesan mucho para repetirlo
  cada pocos segundos). Los proyectos antiguos se abren igual; los nuevos se abren en versiones anteriores sin los 16 bits.
- **Duplicar capa** conserva el origen de 16 bits.
- Comprobado con una foto de 16 bits: tras girar a la derecha y recortar, el PNG de 16 bits exportado coincide
  **bit a bit** con el original (150 000 valores, diferencia 0); lienzo, origen y deshacer/rehacer coherentes en todos los
  casos, con y sin tramado.

### v238 · Vista previa en coma flotante en GPU (fase 13)
- **Compositor de coma flotante en GPU** (`js/gpu/floatcompositor.js`): el árbol de capas se recompone en WebGL2
  con texturas RGBA32F (RGBA16F si el equipo no puede dibujar en 32) y sólo se pasa a 8 bits al mostrarlo, con
  el mismo tramado que la exportación. Cubre opacidad, los 28 modos de fusión, máscaras, recorte, grupos,
  «Fusionar si» y capas de ajuste (curvas de 4096 puntos para Niveles, Curvas, Exposición y Balance de blancos;
  rejilla RGB de 86³ para el resto). Las capas con origen de 16 bits muestran esos bits (la regla de
  `core/hisrc.js` se comprueba en la GPU). Documentos Display P3 incluidos, tras una comprobación única de que el
  navegador conserva el P3 por la GPU.
- **Cuándo se usa**: sólo si compensa (capas de ajuste, origen de 16 bits, «Fusionar si» o modos de fusión «a
  mano») y todo está soportado; con estilos de capa, un trazo en curso, documentos muy grandes (mosaicos) o sin
  WebGL2 de coma flotante, sigue el compositor de 8 bits, sin cambios. Ayuda › Diagnóstico dice si está activo.
- **Contrastado con la exportación en CPU** (`core/precision-stack.js`): 29 modos de fusión, 8 tipos de ajuste,
  máscara, recorte, grupo y Fusionar si dan una diferencia máxima de 0,03 niveles en 32 bits y de 0,4 en 16 bits.
- **Exportación en coma flotante con estilos de capa y «Fusionar si»**: ya no se parte del aplanado de 8 bits.
  Sombra, resplandor y trazo se dibujan aparte a tamaño completo y la capa va encima en coma flotante; el
  degradado y «Fusionar si» se evalúan sin redondear (diferencia con el aplanado de 8 bits: media 0,3–0,5 niveles).
- **Aviso de versión nueva más a prueba de fallos** (`js/pwa.js`, `js/pwa-updates.js`):
  - El aviso **Actualizar / Luego sale siempre primero**; la actualización automática va detrás y, si guardar lo abierto
    se atasca (IndexedDB bloqueado por otra pestaña, documento enorme) o falla, el aviso ya está a la vista (antes la
    espera podía quedarse sin aviso ni recarga). Tope de 12 s; el botón vuelve a «Actualizar».
  - Un **service worker nuevo encontrado** cuenta como señal de versión nueva: consulta `version.json` y, si no responde,
    avisa igualmente.
  - Ya no se fía de `navigator.onLine` (en algunos equipos dice «sin conexión» con red y bloqueaba la consulta).
  - **Registro de lo ocurrido** (comprobaciones, avisos, actualizaciones automáticas) en Ayuda › Diagnóstico y en el
    informe copiable, también en `localStorage`: si un aviso no llega, se ve por qué.
  - Carga del servidor: una consulta de ~50 bytes cada 2 min por pestaña visible (antes 1 min) y las del arranque,
    juntas, se reducen a una.
- **Disolver** usa ahora aritmética entera exacta (`Math.imul`) en el compositor de 8 bits, en el de exportación y
  en WebGPU, igual que la GPU nueva: el patrón es el mismo en la vista, en la exportación y en la GPU.

### v237 · Filtros en coma flotante (fase 12)
- **Motor común para filtros** (`js/editor/floatfilter.js`) y opción `float` en `runFilter` y en el diálogo en
  vivo de photo-tools, que convive con el camino de 8 bits: sólo actúa si la capa trae origen de 16 bits que
  cubre el lienzo, y la capa de filtro nueva conserva sus 16 bits (aviso «· 16 bits conservados»).
  - **«delta»** para filtros locales: el cambio que produce el filtro (en niveles de 8 bits) se suma a los 16 bits
    del origen; donde no toca un píxel se conservan sus 16 bits exactos.
  - **«color»** para lo que sólo mira el color de cada píxel: se evalúa en una rejilla RGB y se interpola.
- **Con «delta»**: Desenfoque gaussiano, Enfocar, Desenfoque de movimiento, Detalle y estructura, Viñeteado, Añadir
  ruido, Desenfoque de lente, radial y de superficie, Reducción de ruido por canal, Nitidez inteligente, Galería de
  desenfoque, Desenfoques clásicos, Restauración de escaneados, Enfoque avanzado, Textura y grano, Convolución
  personalizada, Reducción de ruido, Enfoque selectivo, Retoque de retrato y PurePixel.
- **Con «color»**: Estilos (looks) y Tabla de color (LUT), que ya pasaban por `runAdjust`.
- **Añadir ruido** usa ahora una semilla guardada en los parámetros: el mismo ruido al reeditar y al recalcular el
  porcentaje de aplicación (antes salía distinto cada vez y la prueba de calidad lo daba por FALLO).
- No se migran los filtros que mueven la imagen o la sustituyen (distorsiones, pixelar, paso alto, artísticos, IA…).
- Medido con un degradado de 16 bits muy suave: 1 000–1 200 valores distintos por fila tras el filtro
  (la misma capa sin origen de 16 bits: 13); el lienzo de 8 bits coincide con el redondeo de los 16 bits (≤ 0,5 niveles).
  Estilos y LUT: diferencia media con el camino de 8 bits ≤ 0,3 niveles.

### v236 · Ajustes en coma flotante (fase 11)
- **Interfaz de coma flotante en `runAdjust`** (`float`, `js/editor/floatadjust.js`) que convive con la de
  8 bits: un ajuste de color puro, aplicado a una capa con origen de 16 bits (RAW revelado, PNG/TIFF
  de 16 bits, AVIF de 10/12 bits), calcula en coma flotante desde esos 16 bits y la capa de filtro nueva
  los conserva; el lienzo de 8 bits es su redondeo con el mismo tramado que el origen. Si no cuadra
  (otro tamaño, memoria, función no numérica) se usa el camino de 8 bits de siempre.
- **Migrados**: Brillo y contraste, Niveles, Curvas, Balance de blancos, Tono y saturación, Exposición,
  Color por canales, Mezclador de canales y Vibrance (los modos Premium de estos tienen su propio
  motor). Medido con un degradado de 16 bits muy suave y Exposición +2 EV: 1 200 valores distintos
  por fila al exportar en PNG de 16 bits (antes, 13: bandas).
- Prueba de calidad en escritorio y móvil: APTO en Exposición, Niveles y Vibrance (fotos de 8 bits, camino
  de siempre sin cambios).

### v235 · Avisos de versión más robustos
- **Segundo camino de aviso, sin `version.json`**: el service worker nuevo avisa a las páginas abiertas
  al activarse y la app se actualiza (o enseña el banner) aunque la consulta de `version.json` falle.
- **Ayuda › Buscar actualización…**: consulta en el momento y dice la versión de esta copia y la última
  publicada («al día», «hay una nueva: Actualizar ahora» o por qué no se pudo consultar).
- **Estado a la vista**: Ayuda › Diagnóstico incluye ahora la versión cargada, la última conocida, cuándo
  se comprobó, el error si lo hubo y si el service worker controla la página.
- La consulta se reintenta una vez si falla (red lenta al despertar la app) y una petición congelada
  al suspender la app en iOS ya no bloquea las siguientes.
- Comprobado con service worker real y cabeceras como las de nginx: un cliente v227 abierto ve el banner
  al volver al primer plano y, al pulsar Actualizar, carga la versión actual; con `version.json` caído, la
  versión nueva se detecta igualmente por el service worker.

### v234 · Seleccionar por texto (fase 10)
- **Seleccionar por texto Premium 👑** (Selección, y Capa › Máscara de capa › «Por texto»): se escribe
  qué seleccionar —«persona», «cielo», «coche rojo», «césped sin personas», «árboles y montañas»— y
  sale una selección o la máscara de la capa. Reconoce las 150 categorías de ADE20K del modelo
  DeepLab que ya viaja con la web (nombres y sinónimos en español, plurales, grupos como
  «vehículos» o «muebles»), colores (rojo, naranja, amarillo, verde, azul, morado, rosa, marrón,
  blanco, negro, gris) y «sin X» para restar. Por bloques como «Seleccionar cielo» y con el borde ajustado
  a la foto por filtro guiado. Todo en el equipo, sin descargar nada.
- Medido con el modelo real: en una foto de fútbol, «persona» 14 % y «césped» 19 % de la imagen, y
  «césped sin persona» deja fuera al jugador; «césped azul» no encuentra nada.
- **Límite**: vocabulario cerrado (esas 150 categorías); no entiende descripciones libres. Un modelo de
  vocabulario abierto exigiría descargarlo de Hugging Face (ver PENDIENTE).

### v233 · Corrección de lente con perfiles reales (fase 9)
- **Corrección de lente por perfil Premium 👑** (Filtro): lee la cámara, el objetivo, la focal y el
  diafragma de los datos EXIF (JPEG, TIFF/DNG, HEIC, PNG, WebP), identifica el objetivo en la base de
  Lensfun (1 478 objetivos, 1 022 cámaras) y aplica sus calibraciones: **distorsión** (poly3, poly5,
  ptlens), **aberración cromática** (lineal, poly3) y **viñeteo** (en luz lineal, con tramado), a
  resolución completa y con un solo remuestreo bicúbico (Catmull-Rom). Zoom automático opcional
  para no dejar bordes vacíos. Si no reconoce el objetivo, se escribe a mano con sugerencias.
  Resultado en una capa nueva.
- **Comprobado contra Lensfun**: geometría y aberración cromática a 0,25 px (focales calibradas) y
  menos de 1 px entre calibraciones, viñeteo a ±1 nivel; una foto con distorsión sintética recupera
  la posición de sus 297 líneas de cuadrícula.
- **Licencia de los datos**: la base de Lensfun es CC BY-SA 3.0 (uso comercial permitido, con atribución
  y compartiendo igual las adaptaciones): `assets/lensdb/lensfun.json` se distribuye con esa
  licencia y su aviso (`assets/lensdb/LICENSE.md`, `js/vendor/ATTRIBUTIONS.md`). El código de
  Realify no queda afectado.

### v232 · Actualización automática al abrir o volver a la app
- **Se actualiza sola de nuevo**: al abrir la web o la app, o al volver a ponerla en primer plano,
  si `version.json` anuncia una versión más nueva que la cargada, Realify guarda lo abierto, se
  recarga y lo recupera («Realify actualizado · tu documento se ha recuperado»). Antes (desde
  la v227) sólo salía un aviso con Luego / Actualizar.
- Sigue saliendo el aviso, sin recargar solo, si hay un diálogo o una herramienta a pantalla
  completa abiertos, si lo abierto no se puede guardar, o si ya se intentó para esa versión hace
  menos de 3 minutos (para no entrar en bucle si el servidor sirviese una copia vieja).
- Prueba `tests/pwa-actualizaciones.mjs` adaptada: actualización automática, sin bucle, registro
  tardío, mismo worker y reconexión.

### v231 · Visión clásica con OpenCV (fase 8)
- **Perspectiva automática 👑**: botón «Automático» en el modo Guías de Perspectiva. Hough
  probabilista + RANSAC de punto de fuga eligen hasta 3 guías por familia. Con una fachada
  sintética con verticales a 9°, 2,3° y −5° quedan a 0,00°. Las horizontales sólo cuentan si ya
  están casi rectas (en una fachada vista de lado convergen de verdad).
- **Contraste local (CLAHE)** (Ajustes › Tono avanzado), normal y Premium 👑: ecualización adaptativa con
  límite de contraste e interpolación entre mosaicos. Premium: luminosidad OKLab en coma
  flotante (1024 niveles), el croma acompaña a la luz con mapeo de gama, tramado. Resultado en
  capa nueva, a tamaño completo.
- **Análisis de nitidez** (Imagen): mapa de enfoque a resolución completa en una capa nueva y
  ranking de tomas con nota 0-100 para abrir la mejor (en una prueba, 77 y 69 las nítidas frente a
  36 y 35 las desenfocadas).
- **Escanear documento 👑** (Imagen): detecta el papel con OpenCV, esquinas arrastrables, proporción
  real deducida de la perspectiva (con una cámara sintética recupera 0,707 de un A4) o A4 / Carta, y
  lo endereza a resolución completa. Foto nueva.

### v230 · Apilado de fotos con OpenCV (fase 7)
- **Apilar fotos Premium 👑** (Imagen › Apilar fotos…): de 2 a 16 tomas de la misma escena
  hechas a pulso, alineadas con **precisión subpíxel** y combinadas. **Reducir ruido**: media
  en luz lineal con rechazo de lo que se mueve (cada toma se compara con la mediana de las
  demás, con el ruido medido en la propia pila); el ruido baja en √N. **Ampliar el enfoque**:
  en cada punto gana la toma más nítida, con transiciones suaves. Foto nueva a la resolución
  completa que admite el editor, por franjas.
- **Alineación** (`js/cv/align.js`): puntos ORB + homografía robusta (RANSAC) + afinado ECC; con
  fotos sintéticas giradas ±1,5°, con escala, perspectiva y ruido, el error medio es de 0,15–0,4 px.
  Opción «Corregir movimiento fino» con flujo óptico (Farnebäck). La foto se resamplea una sola
  vez (Lanczos); con trípode (casi sin movimiento) no se toca ni un píxel.
- **OpenCV.js 4.12** (Apache-2.0, 11 MB) en `js/vendor/opencv/`, sólo se descarga al usarlo, avisando
  antes (`js/cv/opencv.js`).
- Medido con 6 tomas con ruido σ = 10: PSNR 28,0 → 36,0 dB y el objeto móvil desaparece; con 4
  tomas con bandas desenfocadas distintas, 28–33 dB → 43–46 dB.

### v229 · Formatos modernos de alta calidad (fase 6)
- **AVIF de 10 y 12 bits** al exportar: salen de los 16 bits del motor de alta precisión
  (sin redondear antes a 8 bits), con tramado de ±½ nivel y calidad 100 = sin pérdidas
  (4:4:4). Etiqueta de color `colr/nclx` correcta (sRGB o **Display P3**); el AVIF normal de
  8 bits también la lleva ahora (antes no decía en qué espacio estaba).
- **JPEG XL** (`.jxl`): exportar con pérdidas o sin ellas (calidad 100) y **abrir** archivos
  `.jxl` (el del navegador si lo tiene; si no, un decodificador propio). Códec jSquash/libjxl
  (Apache-2.0) en `js/vendor/jxl/`, cargado sólo al usarlo. En 8 bits (límite del códec);
  el decodificador WASM puede diferir ±1 nivel en archivos sin pérdidas.
- **OpenEXR** (`.exr`): escritor propio sin dependencias, en luz **lineal**, HALF (16 bits en
  coma flotante), compresión ZIP, alfa asociado y atributo `chromaticities` (sRGB o
  Display P3). Se escribe por bloques de 16 líneas: nunca está la foto entera en coma
  flotante en memoria. Verificado leyéndolo con OpenEXR.
- **Gestor de códecs** (`js/io/codecs.js`): cada códec WASM se carga al elegir el formato y
  en el diálogo Exportar aparece el **peso aproximado y la calidad estimada** (PSNR en
  palabras: excelente, muy buena, buena…) para AVIF, JPEG XL, JPEG y WebP. Se estima codificando
  recortes representativos de la foto (elegidos por nivel de detalle) y extrapolando; desvío
  medio de ~10 %.
- Límite por memoria: AVIF profundo y JPEG XL admiten hasta 24 MP en ordenador y 8 MP en móvil
  o equipos con poca memoria, con un aviso claro si se supera.

### v228 · Profundidad como herramienta (fase 5)
- **Seleccionar por profundidad 👑** (Inteligencia Artificial › Seleccionar): primer plano,
  plano medio, fondo (tercios por cantidad de píxeles, siempre dan algo útil) o intervalo
  manual; tocar la imagen elige la distancia de ese punto; suavidad e invertir. Ver sobre la
  foto o el mapa de profundidad. Resultado como **selección** o como **máscara de capa**.
  Se calcula a tamaño real: la distancia, guiada por los bordes de la foto, se interpola por
  píxel antes de aplicar la zona (el contorno no sale a escalones).
- **Máscaras por distancia para cualquier ajuste local**: Capa › Máscara de capa › «Por
  profundidad…» y el botón «Por profundidad 👑» de las propiedades de la máscara, en capas de
  imagen y de ajuste, en un solo paso de historial (`setMaskFromArray` en `js/editor/masks.js`).
- **Luz por profundidad 👑**: luz distinta para lo cercano y lo lejano en pasos EV, con
  punto de giro (se toca en la imagen) y transición suave; luz lineal con hombro suave (no
  recorta las luces y conserva el tono) y tramado. Capa nueva.
- **Separar planos 👑**: 2, 3 o 4 planos en capas con máscaras acumulativas y transiciones que
  suman 1; recompuestas dan la foto original (diferencia máxima de 2 niveles de 255).
- Matemática sin DOM en `js/ai/depthmath.js`.

### v227 · Aviso de actualización en la app instalada
- La detección compara la versión de `main.js` cargada con `version.json`, también cuando la app reanuda una sesión con el mismo service worker o éste falla.
- Comprueba al arrancar, volver a primer plano, recuperar conexión y cada minuto mientras está visible. El registro funciona aunque el módulo se inicie después de `load`.
- Conserva el botón «Actualizar», el guardado y la recuperación de documentos; no recarga automáticamente una sesión abierta y respeta «Luego».
- El service worker consulta el manifiesto en la red y no almacena sus consultas ni devuelve versiones obsoletas sin conexión.
- Regresión de navegador y app instalada: suspensión/reanudación, registro tardío, reconexión, manifiesto inválido, primera instalación y botón Actualizar. Comprobado también con un service worker real.
- VERSION, version.json, caché y URLs de carga sincronizados en v227, pendiente de publicación.

### v226 · Zoom en Marcos
- Zoom con rueda del ratón o pellizco de dos dedos, centrado en el punto del gesto; admite desplazamiento al arrastrar la imagen ampliada.
- «Encajar» devuelve la imagen completa al área de vista previa; doble clic también restablece el zoom.
- La vista previa aumenta su resolución al ampliar, hasta la resolución de la foto con un límite de 8 MP / 4096 px para contener la memoria.
- El zoom afecta únicamente a la vista; Aplicar conserva los píxeles, dimensiones y anchura de marco elegida.
- Regresión de rueda, punto bajo el cursor, pellizco, arrastre y encajar en escritorio, móvil y tableta. Versionado sincronizado en v226, pendiente de publicación.

### v225 · Colores y controles de Marcos
- Todos los marcos utilizan los colores elegidos; se eliminan las paletas fijas que ignoraban los mandos, incluido Color · Electric.
- Los modelos minimalistas de un solo color ocultan el mando secundario sin efecto.
- El editor sigue el área visible del navegador al cambiar sus barras o selectores nativos; al elegir una opción se retira el foco del selector.
- Pruebas de los 138 modelos: cada color visible cambia los píxeles; Electric respeta ambos colores en móvil y escritorio. Se comprueban los mandos dentro de un área visible reducida y la conservación de la foto.
- VERSION, version.json, caché y URLs de carga sincronizados en v225, pendiente de publicación.

### v224 · Marcos
- **138 modelos en 12 categorías**: marco Liso de color único, Heart geométrico y 16 diseños de autor (kintsugi, vitral, origami, constelación, holográfico y otros).
- **Diamond y corazones corregidos**: motivos vectoriales simétricos distribuidos en los cuatro lados, sin depender de caracteres de una fuente.
- **Ajustes en móvil y escritorio**: anchura y colores sincronizados al cambiar de modo; Liso muestra un único color.
- **Vista previa completa**: encaja el marco entero en el espacio disponible sin deformarlo ni cortar el borde inferior.
- **Comprobaciones específicas**: 828 renders, recorte exterior, reproducibilidad, color uniforme, conservación exacta de la fotografía y deshacer/rehacer en ambos modos.
- **Versión v224** sincronizada en `VERSION`, `version.json`, caché y URLs de carga.

### Marcos
- **Marcos exteriores reales**: aplicar un marco amplía el lienzo y mantiene toda la fotografía intacta en el centro; el dibujo del marco queda recortado a la corona exterior y no puede superponerse sobre la imagen.
- **120 presets revisados**: las variantes se diferencian ahora por geometría, material, patrón, textura y acabado, no sólo por color o grosor.
- **Previsualización fiel**: las miniaturas y la vista previa muestran el espacio exterior que añadirá el marco antes de aplicarlo.
- **Deshacer/rehacer completo**: al quitar o recuperar un marco también se restaura el tamaño del documento, las guías y la selección.

### Capas, gestos y rendimiento
- **Capas**: doble clic en el nombre o clic derecho en la fila para renombrarla (con deshacer/rehacer). En escritorio siguen funcionando Ctrl/Cmd+clic y Mayús+clic; el botón de selección múltiple añade un modo táctil para marcar capas con toques y agruparlas desde la cabecera.
- **Combinar con la de abajo** ahora respeta la máscara de la capa superior y la composición alfa de los modos personalizados. Se evita combinar sobre capas inferiores cuyo estado (visibilidad, opacidad, fusión, máscara o efectos) haría que el resultado cambiase de aspecto.
- **Pinceles y herramientas de retoque**: Alt + botón derecho y arrastrar horizontal cambia el tamaño; arrastrar vertical ajusta dureza, al estilo Photoshop.
- **Ventanas**: el arrastre de la cabecera funciona también al salir de ella y sigue el modo de escritorio/móvil de la interfaz, no el tipo físico del dispositivo. Reemplazar cielo usa el mismo diálogo movible que el resto.
- **Iluminar con IA Premium**: se sustituyó la ordenación de millones de muestras para estimar el punto negro por un histograma de precisión fina. Reduce el trabajo y la memoria en imágenes grandes; el cálculo final sigue siendo a resolución completa.

### Máscaras de capa: pintar en negro ya oculta
- **El Pincel no ocultaba nada al pintar la máscara**: pintaba gris opaco y la máscara guarda
  la visibilidad en su canal alfa, así que el negro seguía «viéndose». Ahora el trazo se
  pinta aparte (punta, dureza, opacidad y dinámica de siempre) y su cobertura lleva la
  máscara hacia el gris elegido: negro oculta, blanco muestra, gris a medias; repasar dentro
  del mismo trazo no pasa de la opacidad elegida. Mismo arreglo para «Suprimir» con la
  máscara elegida.
- **Alt+clic en la miniatura de la máscara** enseña sólo la máscara y ahora también pinta
  sobre ella (antes sólo cambiaba la vista y se pintaba la imagen). Cambiar de capa o tocar
  la miniatura de la imagen vuelve a la vista normal.
- **Móvil**: un segundo toque sobre la máscara ya elegida abre su menú (ver y pintar sólo la
  máscara, volver a pintar la imagen, activar, aplicar, eliminar); en el ordenador el mismo
  menú sale con clic derecho, y Propiedades de la máscara trae el botón «Ver máscara».
- Propiedades de la máscara ya no deshace lo pintado con el panel abierto al mover Densidad
  o Desvanecer.

### Entrada de alta profundidad: los bits de la foto llegan a la exportación
- **La capa de fondo guarda los bits reales de la foto** cuando trae más de 8 por canal
  (`js/core/hisrc.js`); el lienzo sigue siendo de 8 bits y la exportación en coma flotante
  decide píxel a píxel: donde el lienzo sigue igual que el original usa sus 16 bits; donde
  se ha pintado, clonado o filtrado, lo que hay en la capa (deshacer lo devuelve al original).
- **Abrir en Realify desde el revelador RAW** (Premium): el revelado llega con sus 16 bits por
  canal, con el mismo tramado de siempre en el lienzo.
- **PNG y TIFF de 16 bits** (RGB, RGBA y gris; TIFF sin comprimir, LZW, Deflate, intel y
  motorola) con un lector propio (`js/io/hidepth.js`), y **AVIF de 10 y 12 bits** con el
  decodificador libavif + dav1d de jSquash (Apache-2.0 y BSD, 1,2 MB, sólo se carga para esos
  archivos). Los bits se aceptan sólo si coinciden con lo que decodifica el navegador, que
  aplica el perfil de color del archivo.
- Resultado medido con una foto oscura de 16 bits y +2,5 EV de exposición en una capa de
  ajuste: error medio de 0,001 niveles frente al cálculo ideal (0,69 partiendo de 8 bits, que
  es lo que se ve como bandas); en las sombras, 7 827 niveles distintos frente a 31.
- **Exportar** marca de entrada «Alta precisión» y «Tramado a 8 bits» cuando la foto trae
  más de 8 bits, y lo explica.
- Tope de memoria: hasta 12 MP en móviles y 32 MP en ordenador (6 bytes por píxel).

### IA a resolución completa por bloques
- **Motor común de bloques** (`js/ai/tiles.js`): bloques que se solapan, fundido con pesos
  suaves (nunca en el borde de la foto), número de bloques según el motor (más con GPU).
- **Profundidad** (Desenfoque por profundidad, Niebla por distancia, Foto 3D): además de la
  pasada global a 518 px, la foto a más resolución se parte en bloques; cada bloque se ajusta
  por mínimos cuadrados a la escala del mapa global y se funden sin costuras. Las formas
  grandes salen del mapa global y el detalle de los bloques: ahora aparecen los hilos de una
  red, las cruces de un puente o las farolas, que a 518 px se perdían.
- **Máscaras de cielo y de persona** (Seleccionar cielo, Reemplazar cielo, Seleccionar
  sujeto): la pasada global decide dónde hay cielo o persona y los bloques, con hasta 4 veces
  más detalle, afinan sólo la franja dudosa del borde (un bloque sin contexto no puede
  confundir una pared azul con cielo).
- **Caras a su resolución real**: en Restaurar caras, si la cara es mayor que los 512 px de
  GFPGAN, se le devuelve el detalle de la foto por encima de esa resolución (antes quedaba más
  blanda que el original). En Retoque de cara, las zonas (piel, ojos, labios) se ajustan con
  un filtro guiado a los bordes reales a la resolución de la foto.
- **Progreso y cancelar uniformes**: las operaciones de varias pasadas muestran un solo aviso
  con «bloque i de n» y un Cancelar que para la operación entera (antes el aviso parpadeaba
  en cada pasada y cancelar sólo paraba la pasada en curso).
- **Detección real de la GPU**: con WebGPU en el navegador pero sin una GPU utilizable, el
  motor pasaba a la CPU sin avisar y se elegían tamaños de bloque de GPU; ahora se comprueba
  que hay adaptador antes de usarla.

### Enfoque avanzado / estabilizador: sin pixelar y con deconvolución real
- **La vista previa ya no se queda pixelada**: se calculaba sobre una copia de 0,4 MP
  ampliada y así seguía hasta pulsar Aplicar. Ahora la copia reducida sólo se ve mientras se
  mueve un mando; al soltarlo se calcula a resolución completa, en el diálogo y en el panel
  de Propiedades, en móvil y escritorio.
- **Todo el cálculo va en workers**, repartido por franjas entre los núcleos del equipo
  (resultado idéntico al de una sola pasada): la interfaz no se congela con fotos grandes.
- **Motor nuevo en coma flotante sobre la luminancia** (`js/filters/sharpen-engine.js`): el
  detalle se suma por igual a R, G y B, así que el enfoque ya no tiñe los bordes ni realza el
  ruido de color.
  - **Deconvolución de foco**: antes era la máscara de enfoque multiplicada por 1,45; ahora es
    deconvolución de verdad (Van Cittert con PSF gaussiana).
  - **Estabilizador de movimiento**: antes la foto movida quedaba peor (−2 dB); ahora es una
    deconvolución Landweber con PSF en línea (+2,3 dB con el ángulo correcto).
  - **Reducir halos** limita de verdad lo que el resultado se pasa de sus vecinos (antes
    apenas actuaba).
  - **Umbral** con transición suave, **Proteger bordes** calculado sobre la luminancia y la
    franja de 1 px del borde de la imagen ahora también se enfoca.
- La prueba `tests/calidad-herramienta.mjs` mueve el deslizador del diálogo abierto (antes
  podía mover el de opacidad del panel Capas).

### Color de gama amplia: fotos Display P3 sin perder saturación
- **Diagnóstico**: las fotos de iPhone y de muchos Android vienen en Display P3. Todos los
  lienzos eran sRGB, así que al abrirlas el navegador recortaba los colores fuera de sRGB
  (un rojo P3 puro quedaba en 234, 51, 35 en lugar de 255, 0, 0) y al exportar se guardaban
  ya recortados y sin perfil.
- **Al abrir**, se compara la foto decodificada en P3 y en sRGB: si una parte apreciable no
  cabe en sRGB y el navegador sabe trabajar en P3, el documento entero pasa a **Display P3**
  (`js/core/colorspace.js`): capas, vista, herramientas y ajustes trabajan con los números P3.
  Se avisa al abrir. Las fotos sRGB no cambian en absoluto.
- **Al exportar**, nueva opción **Color** en documentos P3 (móvil y escritorio):
  **Display P3** con el perfil incrustado en JPEG (APP2), PNG (iCCP), PNG 16 bits (iCCP) y
  TIFF 16 bits (etiqueta 34675), o **sRGB** para la máxima compatibilidad (también en el
  motor de alta precisión, con la conversión en luz lineal). WebP, AVIF, TIFF de 8 bits, GIF,
  PDF, PSD y «Limpio para web» se guardan en sRGB, convertidos correctamente.
- Perfil ICC «Display P3» propio (`js/core/icc.js`), verificado con LittleCMS.
- El proyecto `.realify` y las pestañas recuerdan el espacio de color de cada documento.
- Límites conocidos: las herramientas que usan la GPU (WebGL) recortan a la gama sRGB; el
  color de pintura sigue siendo sRGB (el cuentagotas convierte bien, pero recorta los colores
  fuera de sRGB); «Abrir en Realify» desde el revelador RAW
  sigue en sRGB (fase 4).

### Exportación sin bandas: capas y ajustes en coma flotante, PNG y TIFF de 16 bits
- **Alta precisión al exportar** recalcula ahora todo el documento en coma flotante
  (`js/core/precision-stack.js`): capas, capas de ajuste (las diez), los 27 modos de fusión,
  opacidad, máscaras, recortes y grupos, sin redondear a 8 bits entre capa y capa. Antes cada
  capa de ajuste partía del resultado ya redondeado de la anterior: con una pila que comprime y
  vuelve a estirar los tonos, un degradado quedaba en 40 niveles con saltos de 9 (bandas); ahora
  conserva sus 197 niveles con saltos de 1. Verificado contra el compositor de siempre: misma
  imagen salvo ese redondeo (diferencia media de 0,05 a 0,6 niveles).
- Curvas, Niveles, Balance de blancos y Exposición exponen su fórmula continua
  (`curveFunction`, `levelFunction`, `wbGains`, `exposureFunction`); las tablas de 8 bits de
  siempre salen de esas mismas funciones (2100 tablas comparadas: idénticas).
- **Sin el límite de 8 MP**: se trabaja por franjas y se guarda en 16 bits por canal; hasta
  32 MP en ordenador y 16 MP en móvil. Al reducir, cada píxel promedia en luz lineal la zona
  que cubre; al ampliar, bilineal. La interfaz sigue respondiendo mientras se exporta.
- **Nuevos formatos: PNG 16 bits y TIFF 16 bits (máxima calidad)** en Exportar (móvil y
  escritorio), siempre con alta precisión; PNG con etiqueta sRGB y transparencia; TIFF RGB o
  RGBA.
- Con estilos de capa o «Fusionar si» (aún no reproducidos en coma flotante) se parte del
  compuesto normal y sólo el remuestreo y la salida son de alta precisión; el motivo se indica.

### Documentos legales: cambios sin previo aviso
- Aviso legal, Política de privacidad y Política de cookies indican que el titular puede
  modificarlos (y la aplicación) en cualquier momento y sin previo aviso, que los cambios se
  reflejan siempre en esos documentos y se aplican desde su publicación. Cada uno muestra la
  fecha de su última actualización.

### Licencia: uso libre de la web
- El código pasa a la licencia PolyForm Noncommercial 1.0.0. El Aviso legal de la app y el
  README aclaran que esa limitación es para el código: usar la aplicación en realify.es está
  permitido para cualquier fin, también profesional o comercial.

### Móvil: el zoom con dos dedos falla con Capas abiertas
- Con Capas abiertas (y con la herramienta Mano), tocar la imagen sólo desplaza y amplía, y el
  doble toque alterna entre ajustar y 100 %. Los dos dedos de un pellizco se apoyan casi a la vez,
  así que el segundo contaba como doble toque: la imagen saltaba a 100 % y el pellizco no llegaba
  a empezar. Ahora un toque con otro dedo apoyado nunca es doble toque.
- El doble toque para «ajustar» con Capas abiertas encaja la imagen en el hueco libre (antes
  usaba toda la pantalla y dejaba parte de la foto bajo los mandos).

### Ajustes y filtros: la imagen ya no queda pixelada
- En fotos grandes, **58 herramientas** dejaban la capa pixelada al aplicarlas (revisión
  automática de los 90 ajustes y filtros, en móvil y escritorio): casi todos los Ajustes
  (Tono / Color automático, Tono y saturación, Vibrance, Curvas, Niveles, Exposición…) y muchos
  filtros (Enfocar, Enfoque inteligente, Paso alto, desenfoques, Distorsionar, Estilizar…). El
  cálculo al aplicar sí era a resolución completa, pero el panel de Propiedades, al montar los
  mandos de la capa nueva, la repintaba con la vista previa reducida (~630 px ampliados), y así
  se veía y se exportaba hasta cambiar de capa. Ahora la capa conserva el resultado completo.
- Al dejar de mover un mando, la imagen se recalcula a resolución completa si el cálculo es
  rápido: en los ajustes, en el diálogo y en el panel de Propiedades; en los filtros pesados,
  sólo en el panel (en el diálogo ya lo hace Aplicar). Mientras se mueve se ve la copia rápida.
- Restauración de escaneados (Mediana, Polvo y rascaduras): la mediana se calcula con un
  histograma deslizante, con idéntico resultado; con una foto de 6 MP pasa de más de medio
  minuto con la app congelada a unos 3 segundos.

### Política de privacidad: registros del servidor web
- Nueva sección «Registros del servidor web»: qué se anota (IP, fecha y hora, archivo pedido,
  resultado, página de origen y navegador), para qué (sólo seguridad y diagnóstico de fallos;
  nada de analítica ni perfiles), base jurídica (interés legítimo, art. 6.1.f y considerando 49
  del RGPD), conservación (14 días, borrado automático), quién lo ve (sólo el responsable; el
  proveedor del servidor como encargado) y el registro de errores.
- Corregidos el resumen y «Tus derechos», que decían que no se guardaba ningún dato personal en
  servidores propios: ahora explican cómo ejercer los derechos sobre esos registros.

### La app no arrancaba con algunos bloqueadores de avisos de cookies (Firefox)
- Los filtros de «avisos de cookies» de algunos bloqueadores (uBlock Origin con EasyList
  Cookie o Annoyances, «I don't care about cookies»…) bloqueaban el archivo `cookiebar.js` por
  el nombre. Como se importaba al arrancar, sin él no arrancaba nada («No se pudo cargar
  main.js»). Confirmado con los registros del servidor: fue el único archivo que no se pidió.
- El archivo se llama ahora `prefsnote.js` y se carga aparte y sin bloquear: si un bloqueador lo
  quita, la app funciona igual, sólo que sin la barra informativa (la política sigue en Ayuda ›
  Cookies). Revisados los demás archivos de arranque: ninguno tiene nombres de ese tipo.

### Desenfoque por profundidad y Niebla por distancia: ya no se cierran al aplicar
- Al aplicar con una foto grande del móvil (12 MP o más) la pestaña se quedaba sin memoria
  (unos 2 GB en matrices a tamaño completo) y el navegador cerraba la foto sin aplicar nada.
- Ahora la profundidad, el desenfoque y la niebla se calculan a una resolución de trabajo
  (1600 px de lado largo en móvil, 2400 en ordenador) y se componen con la foto ORIGINAL a su
  tamaño real, por franjas y en luz lineal: lo enfocado queda exactamente como el original y
  el grano se añade a tamaño real. Las capas de desenfoque se suman una a una en vez de
  guardarse las seis a la vez. Más rápido (unos 3 s con 12 MP) y el resultado coincide mejor
  con la vista previa.

### Restaurar caras en iPhone (memoria)
- GFPGAN va ahora partido en dos mitades (codificador y generador, fp16; resultado idéntico al
  modelo entero): en móviles se carga una, se ejecuta, se suelta y luego la otra. El pico de
  memoria baja de ~1 GB a ~600 MB. Mismos 170 MB de descarga; el modelo entero antiguo se borra
  del navegador.
- La descarga de modelos ya no tiene el archivo tres veces en memoria a la vez (trozos, Blob y
  copia): cada trozo se copia a un único búfer.

### Foto 3D: guardar bien en cada sistema
- iPhone/iPad: en dos pasos («Crear GIF» y, cuando está listo, «Guardar»), porque Safari sólo
  abre la hoja del sistema justo tras un toque; allí «Guardar imagen» la deja en Fotos.
- Android: se descarga (Descargas, se ve en la galería). Ordenador: se descarga.

### Porcentaje de aplicación en las capas de IA
- Las herramientas de IA que dejan una capa del mismo tamaño que la foto tienen ahora el
  deslizador de **porcentaje de aplicación** de la capa («mezcla»), como los filtros: Difuminar
  caras, Retoque de cara, Restaurar caras, Ojos rojos, Borrador mágico, Desenfoque por
  profundidad, Niebla por distancia, Colorear con IA, Reemplazar cielo, Reducción de ruido con
  IA y Quitar artefactos JPEG con IA. 100 % = el resultado de la IA, 0 % = el original; no se
  vuelve a ejecutar la IA (instantáneo). En los parches con transparencia (caras, ojos…) se
  escala su intensidad, así se funde bien con lo que haya debajo aunque se apilen varias capas.
- Las que cambian el tamaño de la imagen (Ampliar, Expandir) no lo llevan.

### Cajón del móvil: pestañas a la primera
- A veces había que tocar dos veces una pestaña del cajón (Básicos → Estilo…): si la fila de
  pestañas aún se deslizaba por la inercia de un gesto anterior, el navegador usaba el toque
  para frenarla y no pulsaba. Ahora la pestaña se activa al levantar el dedo si apenas se ha
  movido, aunque la fila estuviera en movimiento; sin el «click» posterior, que al cambiar el
  cajón de alto podía caer en el velo y cerrarlo.
- La pestaña activa se centra desplazando sólo la fila (antes `scrollIntoView`, que en iPhone
  podía mover la página unos píxeles y desviar el siguiente toque).

### Caché y versiones (la app no arrancaba en algunos Firefox)
- Causa: los módulos ES se importan sin «?v=» y `.htaccess` daba 30 días de caché a JS y CSS;
  un navegador podía mezclar un `main.js` nuevo con módulos viejos («does not provide an export
  named…») y la app no arrancaba.
- `.htaccess`: HTML, JS, CSS, JSON y manifiesto con `Cache-Control: no-cache` (revalidar
  siempre, un 304 si no cambió); `sw.js` nunca desde caché. Imágenes, fuentes y modelos siguen
  con caché larga. (El ejemplo de nginx ya lo hacía con `expires -1`; anotado.)
- **Autorreparación** en el vigilante de arranque: si la app no arranca por un error de módulos
  (o no arranca sin más), una vez por sesión borra el service worker y la caché de la app,
  vuelve a pedir todos los módulos y hojas de estilo saltándose la caché y recarga. Si ni así,
  el panel con «Copiar diagnóstico».
- El service worker precachea `main.js?v=N`, la misma URL que carga `index.html`.

### Compatibilidad (Firefox y otros)
- **Aviso automático** al arrancar (móvil y escritorio) si el navegador bloquea o altera la
  lectura del lienzo (protección contra huellas de Firefox en modo estricto,
  resistFingerprinting, LibreWolf, Mullvad…), si no hay WebGL2 o si no deja guardar datos:
  una barra explica qué pasa y cómo arreglarlo, con pasos propios para Firefox.
- **Vigilante de arranque** (`js/boot-guard.js`, script clásico que se carga antes que la app):
  recoge los errores desde el primer momento y, si la app no arranca, muestra un panel con el
  error y «Copiar diagnóstico». El mismo botón está en Ayuda › Diagnóstico.
- El registro del service worker ya no puede lanzar un error en ventanas privadas o con el
  service worker desactivado.

### Iluminar con IA, automático
- **Iluminar con IA Premium 👑** mide la exposición antes de aclarar: busca sobre la foto
  reducida cuánto de la curva de Zero-DCE++ hace falta para llevar la mediana de la luz a un
  nivel natural (≈ 45 %). Una foto ya bien expuesta no cambia (antes subía su luz media de 117
  a 142); una algo oscura se aclara un poco y una muy oscura recibe la curva entera.
  «Intensidad» sigue graduándolo (100 % = automático).

### Realify Premium 👑
- El filtro **Realify** tiene modo Premium con los mismos mandos: interruptor con la corona
  en su barra (móvil: junto a ✕; escritorio: junto a Aplicar) y entrada «Realify Premium 👑»
  en el menú Inteligencia Artificial y en el cajón. Bueno: toda la cadena en coma flotante de
  32 bits (antes 16) y luces con hombro suave que conserva la proporción entre canales. Mejor:
  tinte y saturación en OKLab con mapeo de gama por croma (sin virar ni recortar colores) y
  tramado triangular al pasar a 8 bits. Se guarda en la capa de filtro, entra en
  deshacer/rehacer y se usa también al recalcular sin ventana. Apagado, idéntico a antes.

### Corrección de carga
- La guía de exportación vuelve a inicializarse sin interrumpir el arranque
  de la aplicación.

### Exportación profesional
- Exportar y Exportar como incorporan TIFF RGBA sin pérdidas de 8 bits.
  Exportar como añade PSD con grupos y capas rasterizadas; el compuesto mantiene
  la imagen final y una capa de referencia oculta si hay ajustes. El proyecto
  `.realify` conserva todos los parámetros reeditables.

### Realify en escritorio
- Cada una de las 31 etapas muestra un pequeño chevrón para abrir o cerrar sus
  mandos, con su estado accesible por teclado. El botón «S» de aislamiento
  muestra un icono de ojo; el selector móvil conserva su disposición.

### Recorte
- El selector de proporciones incorpora formatos numéricos para redes sociales,
  pantallas de móviles y monitores de PC, agrupados por uso. Se pueden girar los
  formatos fijos con ⇄; «A medida» conserva los campos de ancho y alto.

### Previsualización de cielos
- Las miniaturas de Poly Haven y las anteriores mantienen el mismo tamaño en
  Reemplazar cielo. En móviles, la fila adapta el ancho de las tarjetas al
  espacio disponible sin que los textos largos ensanchen las nuevas.

### Biblioteca ampliada
- Reemplazar cielo ofrece ahora 101 opciones: 82 fotografías CC0 de Poly Haven,
  16 cielos procedurales anteriores y 3 nuevos generados para Realify. Incluye
  búsqueda y filtros por momento del día y condiciones del cielo, con procedencia
  visible en cada miniatura. Las imágenes están alojadas en la propia web.
- Los diálogos se pueden arrastrar en un escritorio con la ventana estrecha;
  el gesto de cerrar la hoja en el diseño móvil conserva su comportamiento.

### Añadido
- **Biblioteca de cielos** en Reemplazar cielo (móvil y escritorio): 16 cielos CC0 generados
  para Realify (`assets/skies/`, con su generador): despejado, azul intenso, cúmulos, nubes
  dispersas, cirros, nublado, tormenta, dramático, atardeceres dorado y rosa, puesta con nubes,
  amanecer, hora azul, crepúsculo, noche estrellada y noche con luna. Miniaturas en rejilla
  (escritorio) o en una fila deslizable (móvil). El horizonte del cielo se coloca sobre el
  detectado y «Posición» lo ajusta.

### Cambiado
- **Sin TensorFlow.js**: BodyPix (Seleccionar sujeto), DeepLab ADE20K (Seleccionar y Reemplazar
  cielo) y MobileNet (Adaptive Photo Lens) se han convertido a ONNX con tf2onnx (mismos pesos)
  y corren en el worker de IA común con ONNX Runtime (WebGPU o WebAssembly). Fuera
  `tf.min.js`, BodyPix y DeepLab (≈ 2 MB de JavaScript) y sus dos workers.
- Cielo: DeepLab da ahora la probabilidad (no sólo la clase) y el borde de la máscara se ajusta
  a la foto con un filtro guiado: sin escalones ni halo del cielo antiguo al reemplazarlo.

- **Iluminar con IA Premium 👑** (Inteligencia Artificial › Mejorar y restaurar y cajón), con
  Zero-DCE++ (42 KB, se ejecuta en JavaScript, sin descarga aparte). La red estima a 320 px una
  curva de luz por punto y canal; los mapas se amplían con filtro guiado (sin halos) y las curvas
  se aplican en coma flotante; después, punto negro, limpieza del ruido de luz y de color de las
  sombras según lo aclarado, y tramado. Intensidad de 0 a 150 %. Capa de filtro que se reabre.
  Licencia CC BY-NC 4.0 (uso no comercial), aceptada mientras Premium sea gratuito.
- **Restaurar caras Premium 👑** (Inteligencia Artificial › Caras y cajón), con GFPGAN v1.4
  (Apache 2.0, convertido a fp16: 170 MB en dos trozos servidos por la web, descargados al
  usarlo con aviso y guardados unidos en IndexedDB). Cada cara (YuNet) se alinea a la plantilla
  FFHQ con sus cinco puntos, se restaura a 512 px y se pega en luz lineal con borde suave;
  si es pequeña, se filtra antes de reducirla; conserva el color de piel y el grano de la foto.
  Todas las caras en una sola pasada del modelo; toca una para excluirla; intensidad. Capa nueva.
- El worker de IA admite modelos partidos en trozos (`parts`), para alojar en GitHub archivos
  de más de 100 MB.

- **Profundidad Premium 👑** (Inteligencia Artificial › Profundidad y cajón), con Depth Anything
  V2 Small (Apache 2.0, convertido a fp16: 50 MB servidos por la web, descargados al usarlo con
  aviso y guardados en IndexedDB). El mapa se amplía y se ajusta a los bordes de la foto con un
  filtro guiado:
  - **Desenfoque por profundidad**: toca dónde enfocar (por defecto, el sujeto que sobresale del
    fondo); 6 capas de desenfoque en luz lineal con convolución normalizada (sin halos),
    bokeh en las luces intensas y el grano original devuelto. Capa nueva.
  - **Niebla por distancia**: densidad, inicio y color (automático, blanca, cálida, fría), en
    luz lineal y tramada. Capa nueva.
  - **Foto 3D**: paralaje en círculo, lateral o acercándose, con los huecos rellenos con el
    fondo; se guarda como GIF (30 fotogramas, 720 px).
- **Iluminar foto oscura** (Ajustes › Automáticos y cajón), con versión Premium 👑: mapa de
  iluminación tipo LIME/Retinex con cantidad automática; Premium en luz lineal conservando la
  proporción de canales, mapa con filtro guiado, punto negro recuperado, ruido de color de las
  sombras limpiado y tramado. Capa de filtro que se reabre.
- **Enderezar automáticamente** (menú Imagen y cajón › Corregir): mide todas las líneas casi
  horizontales y casi verticales (nitidez de la proyección a 1024 px, cada 0,1°, afinado con
  parábola), exige que las dos familias coincidan o que una domine con claridad y que haya
  tramos rectos continuos (no texturas); si no está claro, no propone nada. Vista previa con
  cuadrícula y deslizador para afinar antes de aplicar; sin esquinas vacías.
- **Recorte inteligente para redes Premium 👑** (Inteligencia Artificial › Encuadre): 7 formatos
  (Instagram 1:1 y 4:5, historias 9:16, YouTube/X 16:9, Facebook/LinkedIn 1,91:1, Pinterest 2:3,
  retrato 3:4); mapa de importancia con U²-Net y YuNet; gana el recorte que conserva más, no
  corta caras ni el sujeto, deja el sujeto en los tercios y es el mayor posible. Se arrastra
  para afinar.

### Cambiado
- Inteligencia Artificial: nueva sección **Encuadre** (Recorte inteligente y Recorte de retrato).

### Añadido
- **Caras Premium 👑** (Inteligencia Artificial › Caras y su pestaña del cajón), con YuNet
  (OpenCV Zoo, MIT, 232 KB, incluido en la web). Las caras se buscan en la imagen visible; en
  Premium, a dos escalas (640 px y teselas a 1280 px) para encontrar también las pequeñas:
  - **Difuminar caras**: óvalo ajustado a cada cara (toca una para excluirla), desenfoque,
    pixelado o relleno con intensidad; el desenfoque, en luz lineal sobre un pixelado previo y
    con ruido, no se puede revertir. Capa nueva.
  - **Retoque de cara**: BiSeNet (face parsing) separa piel, ojos, dientes y labios con bordes
    suaves; zona + intensidad: piel suavizada respetando bordes y con textura (luz lineal),
    ojos con más luz y detalle, dientes sin amarillo, labios con más o menos color (OKLab).
    Capa nueva. Modelo de 53 MB servido por la web y guardado en IndexedDB; entrenado con
    datos de uso no comercial (anotado para retirarlo si Premium pasa a ser de pago).
  - **Ojos rojos**: sólo el rojo conectado con la pupila, corregido en luz lineal sin tocar el
    reflejo. Capa nueva.
  - **Recorte de retrato**: abre Recortar con el marco encuadrado en la cara (ojos en el
    tercio superior, cabeza y hombros; 4:5 si el formato era libre).

### Añadido
- **Selección con un toque Premium 👑** (menú Inteligencia Artificial › Seleccionar y su
  pestaña del cajón): toca un objeto y la IA (Segment Anything: MobileSAM + decodificador de
  SAM) lo selecciona entero; más toques añaden partes y «Quitar» (o Alt / Mayús + clic)
  las excluye; deshacer y rehacer por puntos. Procesado Premium al aplicar: máscara de la IA
  ampliada con suavidad a la resolución de la foto, sin manchas sueltas ni agujeros pequeños
  y con el borde ajustado a los contornos reales (filtro guiado).
- **Borrador mágico Premium 👑** (Inteligencia Artificial › Borrar y rellenar): toca lo que
  quieras quitar y LaMa rellena el hueco en una capa nueva; la zona se agranda para llevarse
  el halo, la costura se funde en luz lineal y se devuelve el grano de la foto al relleno.
- **Base para modelos de IA**: los modelos grandes servidos por la propia web (SAM, 45 MB)
  también avisan del tamaño antes de bajarse y se guardan en IndexedDB; los que trabajan
  juntos se piden con un solo aviso y conviven en memoria. **Ayuda › Diagnóstico** muestra si
  hay WebGPU y los modelos descargados, con lo que ocupan y un botón para borrarlos.

### Cambiado
- **Menú y pestaña «Inteligencia Artificial» ordenados por finalidad**: Seleccionar, Borrar y
  rellenar, Mejorar y restaurar, y Para imágenes de IA. El cajón toma del menú el orden y los
  títulos, así que coinciden siempre en móvil y escritorio.

### Cambiado
- **Menú «Inteligencia Artificial»** (escritorio, tras Filtro; también en el menú del móvil) y
  **pestaña «Inteligencia Artificial»** en el cajón del móvil (la tercera, tras Básicos y
  Automáticos). Reúnen todas las herramientas de IA, en dos secciones:
  - **Herramientas con IA:** Eliminar fondo, Ampliar, Colorear y Expandir con IA, Reemplazar
    cielo, Seleccionar sujeto y cielo, Reducción de ruido con IA, Quitar artefactos JPEG con IA
    y Adaptive Photo Lens.
  - **Para imágenes de IA:** Realify, PurePixel, Unmark, Plausibilidad, Segunda opinión y
    Limpiar metadatos.

  Salen de Imagen, Selección, Filtro (Especiales y Ruido) y Análisis, y de las demás pestañas
  del cajón (siguen en «Todos» y en el buscador).
- La barra de menús de escritorio se aprieta un poco por debajo de 1100 px de ancho para que
  los once menús quepan.

### Mejorado
- **Los ajustes automáticos diagnostican la foto antes de corregirla** (nuevo
  `js/editor/autoanalysis.js`, común a Contraste, Niveles, Tono / Color y Mejora automática,
  normales y Premium 👑):
  - Dominante de color estimada con los bordes (gray-edge) y con grises iterativos, mezclados
    según la confianza. Verde/magenta y azul frío se corrigen casi del todo, el cálido sólo en
    parte, y mucho menos si la escena está dominada por un color intenso.
  - Negro y blanco sin estirar lo ya quemado, sin tomar brillos aislados como «blanco» y con
    la ganancia limitada (ruido); un fondo blanco teñido sí se neutraliza.
  - Exposición corregida sólo si está claramente mal (mediana fuera de L* 38-62); las escenas
    claras u oscuras a propósito se respetan.
  - Colores extremos («buscar colores oscuros y claros») y medios neutros por canal, sólo
    cuando esos extremos son casi grises (medido tras quitar la dominante general).
  - **Mejora automática Premium**: además fija negro y blanco, abre sombras de contraluz y
    recupera luces con detalle (Sombras / Iluminaciones Premium), no oscurece fondos blancos y
    protege la piel al subir el color.
  - En pruebas con 13 fotos degradadas (dominantes, subexpuestas, niebla…), el resultado desde
    la foto estropeada se parece mucho más al de la foto buena. Mejora automática Premium en
    subexpuestas: ΔE 10,4 → 1,6; con niebla: 5,8 → 3,7. Tono / Color en subexpuestas
    con dominante fría: 4,97 → 2,76. Y las fotos buenas se tocan menos: Niveles 5,8 → 4,7; Mejora automática
    5,9 → 5,3.

- **«Tono y color auto. Premium 👑»** en el cajón del móvil (pestañas Automáticos, Mejorar y
  Color, con corona) y **«Tono / Color automático Premium 👑…»** en Ajustes › Automáticos
  (escritorio y móvil): abre Tono / Color automático con el interruptor Premium ya encendido.
- **Submenú Ajustes › Automáticos** (primero de Ajustes, igual en escritorio y móvil, con iconos):
  reúne los siete ajustes automáticos, que antes estaban repartidos entre «Tono avanzado» y el
  final de Ajustes: Mejora automática (y Premium 👑), Tono / Color automático, Contraste
  automático (y Premium 👑) y Niveles automáticos (y Premium 👑).
- **Contraste automático Premium 👑** (menú Ajustes › Automáticos y cajón
  del móvil, en «Automáticos» y «Mejorar», con corona): el mismo recorte del 0,2 % de la
  luminancia, pero aplicado como Niveles maestros Premium: estira la intensidad de cada color en
  coma flotante, sin sobresaturar ni cambiar el tono, con gama y tramado. Queda como capa de
  Niveles reeditable.
- **Tono / Color automático Premium 👑** (interruptor en el propio ajuste, mismos mandos): en
  modo Tono el estiramiento y los medios van a la intensidad de cada color (un naranja ya no se
  quema a 248/89/0); en modo Color cada canal se sigue estirando por separado. «Ajustar colores
  neutros» mide los grises ya ajustados en luz lineal y corrige con una ganancia por canal
  (balance de blancos, 75 %, con topes) en vez de sumar un desplazamiento que teñía los negros.
- Curvas (escritorio): «Automático» va en su propia fila y «Restablecer canal» y «Restablecer
  todo» ya no salen cortados.

- **Pestaña «Automáticos» en el cajón de herramientas** (móvil), la segunda tras «Básicos»: reúne
  todos los ajustes automáticos (Automático, Auto Premium 👑, Tono y color auto., Contraste auto.,
  Niveles auto. y Niveles auto. Premium 👑), que siguen también en «Mejorar».
- **Curvas y Niveles Premium 👑** (`js/editor/tonepremium.js`): coma flotante sin los redondeos
  intermedios de las tablas de 8 bits; la curva o los niveles MAESTROS (RGB) se aplican a la
  intensidad de cada color y no canal a canal, así que una curva en S ya no cambia el tono (de
  2-4° en el modo normal a 0-0,2°) ni sobresatura; curva de Luminosidad en luz lineal; mapeo de
  gama y tramado. Los de cada canal siguen siendo canal a canal. Vista previa con tabla de 33³
  colores; el resultado final, exacto.
- **Automáticos**: el botón «Automático» de Niveles en Premium mide los colores más oscuros y
  más claros de la foto (el 0,1 % de cada extremo) y ajusta los tres canales y los medios de una
  vez (neutraliza dominantes; una foto azulada pasa de 98/110/143 a 110/113/118 de media). Nuevo
  **«Niveles automáticos Premium 👑»** (menú Ajustes, junto a «Niveles automáticos», y cajón del móvil, con
  corona): lo mismo de un toque, como capa de Niveles reeditable. **Curvas** gana un botón
  **«Automático»** («Auto» en el móvil): negro, blanco y medios; en Premium también neutraliza
  las dominantes por canal.
- En Curvas el interruptor Premium va arriba a la izquierda, junto a ✕; en Niveles, a la
  izquierda de Cancelar/Aplicar.

### Añadido
- **Sombras / Iluminaciones Premium 👑** (con Radio y Tono): el entorno de cada píxel se mide
  con un filtro guiado sobre L* que no cruza los bordes, así que una silueta oscura contra un
  cielo claro ya no queda con una banda oscura arriba y una neblina abajo, como en el modo
  normal; radio relativo al tamaño de la imagen (la vista previa reducida y el resultado final
  coinciden); la corrección va a la base y la textura se conserva y refuerza hasta un 35 % donde
  se abren sombras o se recuperan luces; transiciones en S; color en luz lineal con mapeo de
  gama y tramado. En el móvil, el interruptor a la izquierda de Cancelar/Aplicar.

### Cambiado
- **Brillo y contraste Premium, rehecho**: el anterior se distinguía poco del normal y, cuando
  se notaba, parecía artificial (textura realzada, aspecto «HDR»). Ahora la curva se aplica a la
  intensidad de cada color (media de potencias de R, G y B) en vez de a la luminancia, y los tres
  canales se escalan por igual: los colores intensos no se desaturan al aclararse y el cielo
  sigue azul donde el modo normal lo lleva casi a blanco. La textura sólo se recupera en parte
  (la mitad de lo que la curva aplanaría, nunca más que la original, base de filtro guiado ancho)
  y nada al bajar el contraste; los bordes duros quedan limpios (±2 niveles).

### Añadido
- **Auto Premium 👑** en el cajón de herramientas del móvil (y en Ajustes › Tono avanzado ›
  «Mejora automática Premium»): mejora de un toque con los motores Premium. Balance de blancos
  en luz lineal estimado con los píxeles casi neutros (o «shades of gray»), corregido al 75 % y
  con topes para no borrar una luz cálida buscada; color con más croma cuanto más apagado (sin
  tocar los colores ya intensos), en OKLab con mapeo de gama y tramado; y luz con Brillo y
  contraste Premium a partir de los percentiles de L*. Los valores medidos se guardan en su capa
  de filtro («auto-premium»), así que volver a calcularla da el mismo resultado.

### Cambiado
- **Cajón de herramientas (móvil)**: se quita el botón grande «Automático» de la cabecera. En su
  lugar, «Automático» y el nuevo «Auto Premium» (dorado y con la corona) van primero en la
  rejilla y resaltados: fondo y borde de color e icono dentro de un círculo. «Mejora automática»
  también en Ajustes › Tono avanzado, para que el menú sea el mismo en móvil y escritorio.

### Añadido
- **Brillo y contraste Premium 👑**: la curva se aplica a la base de la imagen (filtro guiado
  rápido, que suaviza sin cruzar bordes) y la textura se conserva con al menos su amplitud
  original. Con contraste +80 la textura de las luces quedaba al 59 % en el modo normal; en
  Premium se conserva entera (con brillo +60, del 57 % al 100 %). Sin halos apreciables (2-4
  niveles en el píxel pegado a un borde duro) y −100 sigue dejando la imagen plana. El resto,
  como el motor normal: tono conservado, mapeo de gama en OKLab y tramado.
- **Equilibrio de color Premium 👑**: zonas por luminosidad percibida (OKLab), cada mando empuja
  hacia su primario en el plano de color de OKLab (calibrado para empujar lo mismo que el modo
  normal), «Conservar la luminosidad» exacta (±0,002 en L), negros sin manchar, mapeo de gama y
  tramado.
- Motor de color Premium común para los ajustes que transforman cada color por separado
  (`js/editor/premiumcolor.js`, lo usan Tono y saturación y Equilibrio de color). En ambos
  ajustes el interruptor va, en el móvil, a la izquierda de Cancelar/Aplicar.

### Cambiado
- **Interruptor Premium 👑 en el móvil**: ya no ocupa una fila propia. Va en la barra del botón
  de aplicar, alineado a la izquierda, siempre con la palabra «Premium» junto a la corona e
  idéntico (mismo tamaño y estilo) en todos los plugins: en Tono y saturación, a la izquierda de
  Cancelar/Aplicar; en la Fusión HDR y el revelador RAW, arriba a la izquierda junto a ✕. Las
  hojas de ajuste compactas del móvil ocupan menos alto (Tono y saturación: de 227 a 195 px),
  para que la imagen tenga más sitio. En escritorio no cambia nada (`dockPremium` en
  `js/ui/premium.js`).

### Añadido
- **Tono y saturación Premium 👑**: interruptor con corona en el ajuste. Mismos mandos, motor
  en OKLCh, luz lineal y coma flotante: al girar el tono se conserva la luminosidad percibida
  (en el modo normal un amarillo girado a azul pasaba de 0,58 a 0,11 de luminancia; en Premium
  se queda en 0,57), la saturación trabaja sobre el croma, Luminosidad apaga el color al
  acercarse al blanco o al negro, Colorear conserva la luminosidad de cada píxel, mapeo de
  gama sin recortar canales y tramado al volver a 8 bits. Vista previa en vivo con una tabla de
  33³ colores interpolada en luz lineal; el resultado final se calcula color a color
  (`js/editor/hslpremium.js`). Apagado, el ajuste es idéntico al de siempre.

### Corregido
- **Los desplegables ya no aparecen abiertos al abrir un ajuste en el iPhone**: el diálogo
  daba el foco a su primer mando y, en iOS, enfocar un desplegable lo despliega (pasaba en Tono
  y saturación y en cualquier ajuste con desplegable). En pantallas táctiles el foco va ahora a
  la propia ventana; los desplegables aparecen siempre cerrados.

### Corregido
- **Balance de blancos sin miniatura**: se quita la vista previa que abría la herramienta (y su
  capa de ajuste). Actúa sobre la imagen abierta en tiempo real con la misma interfaz mínima
  que los demás ajustes (en el móvil, un desplegable Temperatura/Tinte y su deslizador), y el
  **Cuentagotas** se usa tocando directamente la imagen abierta.
- **Más sitios donde el teclado del móvil tapaba lo que escribías**: revisados todos los campos
  de texto. Estaban tapados el texto de **Memes**, los textos de **Collage / History / Post**,
  las semillas de **Cámara** (Realify), los campos del grupo Motor del **revelador RAW** y el
  cuadro de la herramienta **Texto** cuando está en la parte de abajo de la foto. Ahora los
  editores a pantalla completa terminan donde empieza el teclado (su pie queda a la vista) y,
  con la herramienta Texto, la imagen sube lo justo para ver el cuadro y vuelve al cerrar el
  teclado (`js/ui/keyboard.js › installKeyboardFit`).

### Añadido
- **Diálogos usables con el teclado del móvil**: al escribir en un diálogo (las medidas de
  «Documento nuevo», un nombre, un número…), la hoja sube y se apoya encima del teclado en vez
  de quedar tapada, y el campo activo se mantiene a la vista; al cerrar el teclado vuelve a su
  sitio. Mismo arreglo que el buscador del cajón de herramientas, ahora compartido
  (`js/ui/keyboard.js`).
- **Cuentagotas de punto blanco** en todo lo que tiene balance de blancos: tocas algo que deba
  ser blanco o gris y la temperatura y el tinte se calculan para dejarlo exactamente neutro.
  - **Revelador RAW / Revelado fotográfico** (normal y Premium 👑): botón sobre la vista
    previa; lee la foto en luz lineal antes de revelar, en el espacio donde se aplica el
    balance (Rec.2020 en Premium) y, si la dominante no cabe en los mandos, elige también el
    preajuste de balance más cercano.
  - **Balance de blancos** (plugin) y su **capa de ajuste**: botón «Cuentagotas» visible (antes
    había que saber que se podía tocar la miniatura), media de 5×5 píxeles en vez de uno, marca
    en el punto elegido y cálculo exacto (antes quedaba casi, pero no del todo, gris). La capa
    lee lo que hay debajo de ella.
  - **Fusión HDR** (normal y Premium): Color › «Cuentagotas de balance de blancos»; se lee la
    imagen mapeada antes del acabado.
- **Buscador del cajón de herramientas usable con el teclado del móvil**: al escribir, el cajón
  sube y se apoya encima del teclado (antes el teclado tapaba los resultados); la tecla
  «Buscar» cierra el teclado y deja los resultados a pantalla completa; al cerrar el teclado o
  elegir una herramienta, el cajón vuelve a su tamaño normal. Android e iPhone.
- **Barra de grabación de acciones flotante**: se arrastra por el asa ⠿ o por el texto a
  cualquier sitio de la pantalla (ratón o dedo) para dejar libre la barra superior; recuerda la
  posición y no se sale de la pantalla al girar el móvil o cambiar el tamaño de la ventana.

### Corregido
- **Actualizaciones que no llegaban**: tras publicar, el móvil podía seguir usando durante horas
  archivos antiguos (p. ej. los del Filtro Vintage) guardados en la caché del navegador. El
  service worker ahora pregunta siempre al servidor si hay versión nueva antes de usar la copia
  guardada (sin conexión sigue funcionando igual).
- **Filtro Vintage · hoja de marcos**: todas las miniaturas del mismo tamaño y alineadas en su
  rejilla (antes algunas se salían de la tarjeta en el móvil), nombres de dos líneas como
  máximo, miniaturas más nítidas en pantallas de alta densidad y el selector de categoría
  sigue al desplazamiento.

### Añadido
- **Filtro Vintage: 119 marcos y 113 estilos nuevos**. Nuevo desplegable **Marco** (escritorio y
  móvil) que abre una hoja con la miniatura de cada marco sobre la propia foto, en 10 categorías:
  instantáneas, película (35 mm, 120, súper 8, diapositivas, limados), papel antiguo (barbado,
  festoneado, albúmina, gabinete, paspartús), marcos de cuadro (dorados, plata, maderas, laca,
  art déco), postales y sellos, viñetas y formas (óvalos, camafeo, cerradura, corazón…),
  pantallas y visores (televisor, VHS, videocámara, telémetro…), desgaste (quemado, agua,
  grunge, moho), decorativos (encaje, greca, neón, azulejo…) y álbum (esquinas, washi, clip).
  «Anchura del marco» en el grupo Bordes. 215 estilos en 19 categorías; 11 categorías nuevas
  (laboratorio, cine clásico, viajes y postales, retratos antiguos, instantáneas, álbum de
  familia, noir, pop y psicodelia, tecnología retro, galería y museo, papel y archivo) y 87
  estilos que ya traen su marco (`vintagefilter/frames.js`).
- **Aviso de móvil en horizontal**: en un teléfono (Android o iPhone) girado, un aviso explica
  que Realify está optimizado para el móvil en vertical y que la versión de escritorio es para
  ordenador. Desaparece al volver a vertical; «Seguir en horizontal» lo oculta hasta cerrar la
  pestaña. No sale en tabletas ni ordenadores (`js/ui/landscape.js`).
- **Borrar guías más fácil**: doble clic o doble toque sobre una guía la borra (antes sólo
  arrastrándola hasta la estrecha franja de la regla, incómodo con el dedo). «Borrar guías»
  también en el cajón de Herramientas del móvil, con su icono. Tocar una guía sin moverla ya
  no deja un paso vacío en el historial.
- **Fusión HDR Premium 👑**: interruptor con corona en la ventana del HDR, mismos mandos y
  estilos. Curva de respuesta de la cámara estimada del horquillado (Robertson + polinomio
  suave, o sRGB si no mejora), RAW fusionados en luz lineal Rec.2020 con su nivel de recorte,
  fusión de máxima verosimilitud (menos ruido y sin el sesgo de las sombras profundas),
  alineación con fracción de píxel (Lucas–Kanade), antifantasmas por zonas que también ve el
  color, tono y color en OKLab con tramado, y exportación a **TIFF 16 bits** y radiancia
  **.hdr**. Apagado, el HDR sale idéntico al de antes. Pruebas en `hdr/tests/premium.mjs`.
- **Revelado RAW Premium 👑**: interruptor con corona en el revelador (también en Revelado
  fotográfico). Mismo revelador y mismos mandos, motor de alta calidad: Rec.2020 sin recortar
  colores, demosaico DHT, luz lineal real en coma flotante, sombras/altas luces/claridad con
  filtros guiados sin halos, curva fílmica que lleva las luces al blanco sin quemarlas, ruido de
  color guiado, color en OKLab con ajuste de gama que conserva el tono, tramado, reducción en
  luz lineal con enfoque de salida y **TIFF de 16 bits**. Vista previa en GPU con la misma
  matemática que el resultado (ΔE < 0,4). Apagado, el revelador queda exactamente como antes.
  Componentes reutilizables de corona e interruptor Premium (`js/ui/premium.js`); aún sin pago.
- **Capas a pantalla completa en el móvil** (cualquier orientación): la imagen lo más grande
  posible, barra superior con cerrar, nueva, duplicar, eliminar, deshacer y rehacer, y una
  lista que deja ver dos capas y se desplaza. Tocar la imagen sólo la mueve o amplía. El botón
  fx/adj abre su editor encima sin cerrar Capas. Ya no se vuelve transparente la hoja al
  mover un deslizador. En escritorio no cambia nada.
- **Android: «Abrir» va directo a la galería** (el selector pide sólo imágenes; con
  extensiones añadidas, Android mostraba «Cámara / Archivos»). Nuevo **Archivo › Abrir RAW,
  PSD, TIFF o SVG…** (y enlace en la pantalla de inicio) para esos formatos, que no salen en
  la galería. En la Fusión HDR, el «+» ofrece Galería o Archivos.
- **Transparencia al guardar, en toda la web**: casilla «Conservar la transparencia» y color
  de fondo en Exportar, Exportar como, Editar en lote, Acciones y Cortar en partes
  (`js/io/alpha.js`). Se guarda el acoplado de las capas visibles; PNG, WebP, AVIF y GIF
  conservan la transparencia y JPEG/PDF rellenan con el color elegido. Con transparencia,
  Exportar propone PNG.
- **Recortar en forma** recorta sólo la capa activa, oculta las demás capas y avisa de cómo
  guardar con transparencia (con botón para exportar).
- **Fusión HDR, máximo de 11 fotos con aviso**: si se eligen más, un diálogo deja escoger
  cuáles (contador «9 de 11», no deja pasar del límite) antes de abrir ninguna; con 11 el
  botón de añadir lo indica y explica cómo liberar sitio. Las fotos con otra proporción
  u orientación se descartan de una en una, con aviso, sin rechazar las demás.
- **Fusión HDR con RAW**: revelar la primera y aplicar los mismos ajustes a todas,
  revelar una a una en el revelador RAW o usar su JPEG incrustado; la exposición sale
  de los metadatos del RAW.
- **Fusión HDR con las fotos abiertas**: elige, con miniaturas, las pestañas abiertas
  y entran tal como las estás editando.
- **Fusión HDR**: ordenar las fotos arrastrándolas (ratón, o mantener pulsado con el
  dedo); la exposición sigue al orden. EV contados desde la foto normal (−2 / 0 / +2).
- **Fusión HDR**: «Foto elegida» es el primer grupo (escritorio y móvil), con la
  exposición en tercios de paso, botones − / + y **Pasos entre fotos** para todo el
  horquillado de golpe; grupos ordenados según el flujo de trabajo y tira de fotos
  más cómoda en el móvil.
- **Guía actualizada** con todo lo nuevo: tiradores, cerrar todas las fotos, editar
  en lote, antes y después, hoja de contactos, GIF, AVIF y PDF, acciones, paleta,
  cuentagotas de pantalla y zoom con el efecto abierto.
- **Tiradores más fáciles de agarrar**, sobre todo con el dedo (`js/editor/grab.js`):
  zona de agarre mayor en táctil y lápiz, tiradores más grandes, gana el más cercano
  cuando se solapan y no saltan bajo el dedo al cogerlos. En Recortar, Transformar,
  Deformar, Perspectiva, formas, marco y trazado del texto, pluma, guías, Formas,
  Cortar y Galería de desenfoque.
- **Cerrar todas las fotos**: en Archivo, en Herramientas y en la barra de pestañas;
  una sola confirmación.
- **Fusión HDR** (`hdr/`): hasta 11 fotos, horquillado detectado solo, alineación,
  antifantasmas, fusión de exposición y mapeo tonal con 17 estilos.
- **Unir imágenes** (`unir/`): panorámica automática y unión en fila, columna o
  cuadrícula.
- **Cortar en partes** (`cortar/`) y **Recortar en forma** (`formas/`, ~60 formas)
  a pantalla completa, sustituyen a «Dividir en trozos» y al diálogo anterior.
- **Antes y después** (`comparar/`) y **Hoja de contactos** (`hojacontactos/`).
- Exportar en **AVIF** y **PDF**; **GIF animado** a partir de las capas.
- **Paleta de colores** y **cuentagotas de pantalla**.
- **Acciones**: grabar y repetir secuencias de comandos, también en lote.
- **Editar en lote / Aplicar esta edición a otras fotos** (`lote/`): edita una
  foto y copia su edición (ajustes, filtros, textos, marcas de agua) a otras
  pestañas o fotos de la galería, con vista previa, **igualado de exposición**
  y resultado en sus pestañas (capas reeditables) o en un ZIP.
- Capa de ajuste **Exposición** (en pasos EV).
- IA: **ampliar** ×2/×4, **colorear** y **expandir** el lienzo.
- Zoom y desplazamiento de la imagen mientras se aplica cualquier efecto.
- Aviso visible con botón Cancelar mientras trabaja la IA; si un modelo pesado
  agota la memoria y la página se recarga, la imagen se recupera.

### Cambiado
- **Brillo y contraste de precisión** (filtro y capa de ajuste): cálculo en coma flotante
  sobre la luminosidad percibida (L*) en lugar de una tabla de 8 bits canal a canal. El
  contraste es una curva en S alrededor del gris medio que fija el negro y el blanco (antes
  una recta que, a +50, ya recortaba las luces por encima de 215 y las sombras por debajo
  de 40); el brillo mueve los medios tonos sin recortar. El color se escala en luz lineal y,
  si no cabe, se reduce el croma en OKLab: el tono se desvía 0,2° de media (antes 5–9°, y
  hasta 70°). Los ajustes guardados siguen valiendo (mismos −100..100).
  Además: **tramado** fino y fijo al volver a 8 bits (disuelve las bandas en cielos y
  degradados), **pivote automático** sobre la luminosidad media de la foto (el contraste
  ya no oscurece las fotos oscuras ni aclara las claras; opción «Gris medio»), mando de
  **Protección de luces y sombras** y casilla **Usar heredado** con el cálculo antiguo.
- **Eliminar fondo** crea una capa nueva con el recorte y oculta la original.

### Eliminado
- «Procesar carpeta» (y el botón «Abrir lote» del inicio): sólo aplicaba el
  filtro Realify con variaciones; lo sustituye «Editar en lote».

### Corregido
- Escritorio: en los menús de herramientas agrupadas de la barra izquierda (mantener pulsado o
  clic derecho) los iconos y nombres salían centrados; ahora van alineados a la izquierda.
- **Revelador RAW, luz lineal real**: el motor (LibRaw-Wasm) entrega los datos con la curva
  BT.709 aunque se le pida lineal, y el revelado los trataba como lineales: todo salía más
  claro y los ajustes de exposición, balance y tono trabajaban sobre valores equivocados.
  Ahora se deshace esa curva exactamente, en la vista previa, el resultado y el balance
  automático (con +0,3 EV de exposición base, como las cámaras): el gris medio queda en
  ~130/255, igual que en Premium. Los RAW revelados antes se verán algo más oscuros.
- Aviso de versión nueva: con el service worker bloqueado (navegación privada, políticas de
  empresa) lanzaba un error a los 5 s y cada 30 minutos. Era lo que hacía fallar la prueba
  `raw/tests/editor-transition.mjs`, que ahora pasa.
- Revelador RAW: en el menú del motor, «Rec.2020» y «DCI-P3» estaban intercambiados; la
  cabecera mostraba «[object Object]» en lugar del objetivo.
- «Editar en lote» (pantalla de inicio) necesitaba dos pulsaciones en el móvil: el selector
  de fotos se abría después de descargar el código del lote y el navegador ya no lo
  permitía. Ahora se abre en el mismo toque; igual en Cortar y Recortar en forma sin
  documento, en Acciones en lote e importar acciones, y al añadir fotos en el HDR.
- Exportar en JPEG una imagen con zonas transparentes las volvía negras; ahora se rellenan
  con el color de fondo elegido (blanco por defecto).
- Fusión HDR con horquillados largos (hasta 11 fotos, ±5 EV): la alineación fallaba en
  las tomas extremas (hasta 43 px de error, y el resultado salía muy recortado). Ahora
  combina tres métodos y dos criterios: error máximo de 2 px en las pruebas. Menos
  memoria al cargar muchas fotos, progreso «Alineando · k de n» y, en el móvil, copia
  de seguridad de las fotos abiertas por si la página se cierra.
- Los diálogos y avisos quedaban detrás de los editores a pantalla completa (HDR,
  Unir, Cortar, Formas…).
- Fusión HDR: el resultado se abre siempre como una foto nueva (pestaña propia,
  historial vacío). Si la imagen abierta era del horquillado, antes se añadía como capa
  encima y Comparar enseñaba la foto original en vez del HDR.
- Comparar: tras crear un HDR (o cualquier resultado que se abre en una pestaña
  nueva) el «antes» salía vacío, y al cambiar de pestaña se perdía y pasaba a ser la
  propia edición. Ahora cada pestaña guarda su «antes». Al cerrar la foto con Comparar
  activo, la comparación se quedaba pintada sobre la pantalla de inicio.
- Fusión HDR: con − / + la foto elegida saltaba de sitio en la lista; el EXIF sin
  diafragma ya no obliga a estimar la exposición por el brillo.
- Fusión HDR: la exposición de una foto no se veía hasta soltar el deslizador; ahora
  cambia en tiempo real. Se lee el EXIF de HEIC, PNG y WebP, y la estimación sin EXIF
  iguala los pasos del horquillado.
- Transformar: al estirar una esquina rápido, la esquina opuesta se movía y el
  tirador se quedaba atrás; con la capa ya movida, escalar la hacía saltar.
- ISNet recibía la imagen sin normalizar y devolvía máscaras casi uniformes.
- Rasterizar un texto mientras se editaba dejaba un error al cerrar la edición.
- El despliegue reintenta la conexión SSH si el servidor la corta.

### Añadido
- **Aviso de versión nueva**: al volver a la app (y cada 30 minutos) se
  comprueba si hay una versión publicada; si la hay, una barra ofrece
  «Actualizar», que guarda todas las pestañas abiertas, recarga y las reabre.

### Cambiado
- **Tipografías sin Google**: todo el catálogo de Google Fonts (1908 familias)
  se sirve desde el propio sitio, en `/fonts/`. El navegador ya no se conecta
  con Google, desaparece el aviso de permiso y las fuentes funcionan sin
  conexión. La herramienta Texto tiene un buscador con vista previa
  («Más fuentes (buscar entre 1900)…»).

### Añadido
- Documentación del repositorio: guía de contribución, código de conducta,
  política de seguridad, plantillas de issues y pull requests, y este registro
  de cambios.

## 2026-09-27

### Añadido
- **Collage / History / Post**: collages, publicaciones e historias para redes
  sociales, con 40 diseños, formatos de más de 29 redes, proporciones y
  pantallas de móviles, zonas seguras, diseño «Libre» y 28 formas para las
  fotos.
- **Creador de memes**: 26 diseños, segunda foto, efectos de imagen y textos
  con 29 tipografías y 26 estilos rápidos.
- **Stickers**: 1.595 emojis de Fluent Emoji en cuatro estilos, con tonos de
  piel y búsqueda en español e inglés.
- **Filtro Vintage avanzado**: 41 parámetros en 7 grupos y 102 estilos.
- **Estilos**: 160 looks en 16 categorías, con buscador y miniaturas.
- **Curvas** con canal de luminosidad, vista R · G · B y 25 estilos.
- **Tonos del histograma** e **histograma interactivo** en el panel lateral.
- **Cuadrícula inteligente** con detección de sujeto, horizonte y rostros, y
  propuesta de recorte.
- **Pinceles especiales**: simétrico, con textura y de degradado.
- **Dividir en trozos** (carrusel e Instagram) y **recortar en forma**.
- Remuestreo Lanczos 3, Mitchell y Catmull-Rom.
- Tramado opcional a 8 bits al exportar.
- README con todas las funcionalidades de la web.

### Cambiado
- **Revelado RAW**: flujo lineal de 16 bits, nuevo modelo tonal y controles
  mejorados.
- Filtros con alternativa en CPU cuando falla la GPU.

### Corregido
- Correcciones en varios filtros.
