/** Extensiones que se envían al decodificador RAW local. */
export const RAW_EXTENSIONS = new Set([
  "3fr", "ari", "arw", "bay", "cap", "cr2", "cr3", "crw", "dcr", "dcs", "dng",
  "drf", "eip", "erf", "fff", "gpr", "iiq", "k25", "kdc", "mdc", "mef", "mos",
  "mrw", "nef", "nrw", "obm", "orf", "pef", "ptx", "pxn", "r3d", "raf", "raw",
  "rwl", "rw2", "rwz", "sr2", "srf", "srw", "x3f"
]);

/* Ajustes de Lightroom que se abren junto al RAW (foto.nef + foto.xmp): `keepSidecars` los aparta de la lista de archivos que se están
   abriendo y el revelador recoge el suyo con `takeSidecar`. */
const sidecars = new Map();
const stem = name => { const n = (name || "").toLowerCase().replace(/\.xmp$/, ""), k = n.lastIndexOf("."); return k > 0 && RAW_EXTENSIONS.has(n.slice(k + 1)) ? n.slice(0, k) : n; };
export const keepSidecars = files => { for(const f of files) if(/\.xmp$/i.test(f?.name || "")) sidecars.set(stem(f.name), f); };
export const takeSidecar = file => { const k = stem(file?.name), f = sidecars.get(k) || null; sidecars.delete(k); return f; };

export const isRawFile = file => RAW_EXTENSIONS.has((file?.name || "").split(".").pop().toLowerCase());
