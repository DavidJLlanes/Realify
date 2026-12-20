# Realify Basic

App instalable aparte, sólo para fotos, con edición básica y una interfaz limpia y transparente (la foto a pantalla
completa y los mandos de cristal encima). Vive en `realify.es/basic/` y comparte origen, iconos, almacenamiento y motor de
píxeles con Realify. Plan y decisiones: [`docs/PLAN_BASIC.md`](../docs/PLAN_BASIC.md).

## Estado
Completo (F0–F6): esqueleto instalable, interfaz de cristal, Ajustar (15 ajustes + Auto), Recortar (giro, voltear, enderezar, perspectiva, proporciones), Estilos (≈ 170 `LOOKS` con intensidad) y traspaso con Realify. Edición no destructiva con motor Premium; el resultado final se calcula en un trabajador. Guía: tema «Realify Basic».

## Estructura
```
basic/
├─ index.html · manifest.webmanifest · sw.js
├─ css/   tokens.css · shell.css (colocación) · controls.css (aspecto de los mandos)
└─ js/
   ├─ main.js                         arranque: sólo conecta piezas
   ├─ app/     alto (alto visible en el iPhone instalado) · store · session (original + receta + historial) · render (vista previa y final) · transformar (geometría) · color (Display P3 y guardado con perfil) · files · acciones (menú) · traspaso (a Realify; mecánica en js/core/handoff.js y, en el iPhone instalado, relevo por el servidor en js/core/relevo.js + server/traspaso/) · device · pwa
   ├─ engine/  pipeline (etapas y caché) · color · tono · lineal (vuelta a 8 bits) · detalle · vineta · estilo · geometria · auto · neutra · worker      (sin DOM)
   ├─ ui/      viewport · gestos · topbar · tabbar · panel · ruler · strip · menu · bienvenida · aviso · codigo (emparejar en el iPhone) · atajos · icons · dom
   └─ tabs/    index.js (tabla de pestañas) · adjust/{params,panel}.js · crop/{params,panel,overlay}.js · looks/{panel,thumbs}.js
```

## Motor de revelado (desde la 367)
- Orden: **ruido** (sobre la foto tal cual) → **estilo** → **color → luces y sombras → contraste → viñeta** en luz lineal y coma flotante
  (`Float32Array`, sin redondear entre ellos) → **vuelta a 8 bits una sola vez** (`engine/lineal.js`: hombro suave para lo que pase del
  blanco, mapeo de gama al gris y tramado) → **definición** → **nitidez** (lo último).
- Lo que la exposición sube por encima del blanco no se pierde: «Luces altas» lo recupera con su color.
- Luces y sombras locales a dos escalas (entorno amplio y medio). Reducir ruido separa luminancia y color y mide el ruido de la foto
  (`js/filters/library/denoise-engine.js`). Saturación e intensidad en OKLab con las primarias reales (sRGB o P3).
- Prueba: `tests/basic/calidad-motor.mjs` (identidad, precisión, luces, ruido, Lanczos y JPEG).
- **Auto con IA** (desde la 368): `engine/autoia.js` + `app/autoia.js` sobre `js/ai/autolut.js` (LUT 3D adaptativa de Zeng et al., 0,87 MB
  en `assets/models/autolut/`, uso NO comercial por los datos FiveK). La red corre una vez por foto; la receta guarda sus 3 pesos (`ia.w`)
  y `ajustes.auto` es la intensidad. Va antes del estilo. Sin el modelo, el Auto clásico (`engine/auto.js`).
- **LUT .cube del usuario**: `app/luts.js` (IndexedDB `realify-basic`), `estilo.lut` en la receta, interpolación tetraédrica
  (`applyCubeLutPreciso`, `js/filters/lut/engine.js`); el trabajador recibe las tablas en el mensaje.
- **Comparar**: `store.comparar` mientras se mantiene el botón (o la tecla C); el visor enseña el original.
- **Vista previa**: lado según pantalla y memoria (1200–2400 px); la nitidez usa el radio del tamaño final (`escala`).
- Prueba: `tests/basic/auto-lut-comparar.mjs`.

## Color (Display P3)
- `app/color.js` reutiliza `js/core/colorspace.js`: al abrir cada foto (`app/files.js`) mira si tiene colores fuera de sRGB y, si es así, fija el espacio
  P3 (`setWorkSpaceOverride`). Desde ese momento todos los lienzos y `ImageData` de Basic nacen en P3 (parche global), así que el motor y la interfaz no
  cambian. El resultado del trabajador de cálculo vuelve etiquetado con `conEspacio`.
- Al guardar, `codificar` conserva P3 con su perfil ICC (`canvasToBlob`), salvo que se elija «Guardar en sRGB» en el menú «···» (se recuerda). El traspaso a
  Realify Pro conserva siempre el color completo.
- Las fotos de más de 16 MP se reducen con `reduceBySteps` (`js/core/util/canvas.js`): pasos de mitad y, si cabe en memoria, un último paso
  Lanczos-3 en luz lineal (`js/core/util/lanczos.js`). Los JPEG se codifican con MozJPEG (`js/vendor/mozjpeg`), con el del navegador como respaldo.

## iPhone instalado
- **Barra de estado negra** (`apple-mobile-web-app-status-bar-style = black`): con la translúcida, iOS 26 sólo pinta la web hasta «pantalla − barra de estado» y deja abajo una franja que ningún CSS puede pintar (WebKit 301108). iOS lee el estilo sólo al añadir la app a la pantalla de inicio: tras cambiarlo hay que borrar el icono y volver a añadirlo.
- `app/alto.js` mide el alto visible, lo corrige si iOS lo encoge tras usar el teclado y deja un diagnóstico al pie del menú «···» (compilación, pantalla, alto).
- El panel de mandos se apoya sobre la barra de pestañas con `--pie` (`ui/tabbar.js`); la foto se mueve libremente con cualquier zoom (`ui/gestos.js`).

## Normas
- **Capas**: `basic/` está por encima de todo `js/` y `plugins/`; puede importarlos, pero nada de `js/` ni de `plugins/`
  importa de `basic/` (`node tools/verify/layers.mjs`).
- **Versión**: el contador de compilación es el de Realify. Al subirlo hay que cambiar también `VERSION` en `basic/sw.js` y
  el `?v=` de `basic/index.html`.
- **Service worker**: el de Basic (alcance `/basic/`) sólo borra cachés `realify-basic-*`, y el de Realify sólo `realify-v*`.
- Siempre calidad Premium, sin interruptor. Archivos ≤ 250 líneas, banner `═` en español, sin código duplicado.

## Pruebas
`npm run test:basic` (esqueleto, alto, interfaz, ajustar, recortar, estilos, traspaso, relevo, color-p3; móvil y escritorio) y `npm run verify`.
