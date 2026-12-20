# MozJPEG

`mozjpeg_enc.js` / `mozjpeg_enc.wasm` (≈ 250 KB) del paquete [`@jsquash/jpeg`](https://github.com/jamsinclair/jSquash) 1.6.0,
que empaqueta [MozJPEG](https://github.com/mozilla/mozjpeg) (libjpeg-turbo: licencias IJG, BSD-3-Clause y zlib; ver
`LICENSE-codec.md`) con el envoltorio de Squoosh (Apache-2.0, © Google Inc. y colaboradores; `LICENSE-jsquash-Apache-2.0.txt`).

Se carga sólo al guardar un JPEG (js/io/export/export-utils.js → js/io/formats/codecs.js). Da más calidad que el codificador del
navegador para el mismo peso (tablas de cuantización mejores, Huffman optimizado, progresivo) y, en calidad alta, guarda el color a
resolución completa (4:4:4), que se nota en bordes rojos y textos de color. Si no carga o la imagen es demasiado grande para la
memoria del dispositivo, se usa el codificador del navegador de siempre.
