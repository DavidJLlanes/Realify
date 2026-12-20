# Auto con IA (LUT 3D adaptativa)

`autolut-fivek.bin` (0,87 MB): los pesos `pretrained_models/sRGB` (LUTs.pth + classifier.pth) de
[Image-Adaptive-3DLUT](https://github.com/HuiZeng/Image-Adaptive-3DLUT) (Zeng et al., «Learning Image-adaptive 3D Lookup Tables for
High Performance Photo Enhancement in Real-time», IEEE TPAMI 2020), reempaquetados con `tools/models/autolut-empaquetar.py`:
las 3 tablas 33³ en uint8 (mínimo y escala; la primera, relativa a la identidad) y la red en float16. Diferencia con los pesos
originales al aplicarlo: ≤ 1,7 niveles de 255.

- Código y pesos: Apache-2.0 (`LICENSE.txt`).
- Datos de entrenamiento: MIT-Adobe FiveK, **licencia de investigación (uso NO comercial)**. Por eso el catálogo lo marca
  `noncommercial: true` (`js/ai/models/enhance.js`, `docs/MODELOS.md`): si algún día se cobra Premium, hay que sustituirlo.
- Los autores tienen una solicitud de patente (PCT) sobre el método.
- sha256: `ec1299e8e6e6f5f2ecafc106d79360e603f1af74ddff621064d60eab9c556874`.

Lo ejecuta `js/ai/autolut.js` en JavaScript puro (5 convoluciones sobre la foto reducida a 256 × 256 y una mezcla de tablas).
