#!/usr/bin/env python3
# ═══════════════════════════════════════════════════════════════
# HERRAMIENTA · EMPAQUETAR EL MODELO DE «AUTO CON IA» (Image-Adaptive-3DLUT)
# Lee los pesos originales (pretrained_models/sRGB/LUTs.pth y classifier.pth del repositorio HuiZeng/Image-Adaptive-3DLUT,
# formato antiguo de PyTorch 0.4) SIN instalar PyTorch y escribe el archivo que usa js/ai/autolut.js:
#   «RLUT» · u32 longitud de la cabecera JSON · cabecera · datos alineados a 4 bytes
#   tablas 3D (3 × 33³) en uint8 con mínimo y escala (la primera, relativa a la identidad) · capas de la red en float16.
# Uso: python3 tools/models/autolut-empaquetar.py <carpeta con los .pth> assets/models/autolut/autolut-fivek.bin
# Después: sha256 en js/ai/models/enhance.js y docs/MODELOS.md.
# ═══════════════════════════════════════════════════════════════
import os, json
import pickle, struct, sys
import numpy as np
class Stor:
    def __init__(s, dtype, key): s.dtype, s.key = dtype, key
class Tensor:
    def __init__(s, st, off, size, stride): s.st, s.off, s.size, s.stride = st, off, size, stride
DT = {'FloatStorage': np.float32, 'LongStorage': np.int64, 'IntStorage': np.int32, 'HalfStorage': np.float16, 'DoubleStorage': np.float64}
def rebuild(storage, offset, size, stride, *a): return Tensor(storage, offset, tuple(size), tuple(stride))
class U(pickle.Unpickler):
    def find_class(s, mod, name):
        if name.endswith('Storage'): return name
        if name in ('_rebuild_tensor_v2', '_rebuild_tensor'): return rebuild
        if name == 'OrderedDict':
            import collections; return collections.OrderedDict
        if name == '_rebuild_parameter': return lambda d, rg, hooks: d
        return super().find_class(mod, name)
    def persistent_load(s, pid):
        typ, name, key, loc, n, view = pid
        return Stor(DT[name if isinstance(name, str) else name.__name__], key)
def load(f):
    fh = open(f, 'rb')
    pickle.load(fh); pickle.load(fh); pickle.load(fh)
    res = U(fh).load()
    keys = pickle.load(fh)
    buf = {}
    for k in keys:
        n = struct.unpack('<q', fh.read(8))[0]
        # dtype known from any tensor referencing it; read raw, decode later
        buf[k] = (n, fh.tell()); 
        # need element size: assume float32 (all weights)
        fh.seek(n * 4, 1)
    data = open(f, 'rb').read()
    def conv(t):
        if isinstance(t, dict): return {k: conv(v) for k, v in t.items()}
        n, pos = buf[t.st.key]
        arr = np.frombuffer(data, dtype=np.float32, count=n, offset=pos)
        a = np.lib.stride_tricks.as_strided(arr[t.off:], shape=t.size, strides=[x*4 for x in t.stride]) if t.size else arr[t.off:t.off+1]
        return np.array(a, dtype=np.float32)
    return conv(res)

L = load(os.path.join(sys.argv[1], 'LUTs.pth')); C = load(os.path.join(sys.argv[1], 'classifier.pth')); d = 33
g = np.linspace(0, 1, d)
idn = np.stack([np.broadcast_to(g[None, None, :], (d, d, d)), np.broadcast_to(g[None, :, None], (d, d, d)), np.broadcast_to(g[:, None, None], (d, d, d))])
partes, hdr, off = [], {"dim": d, "luts": [], "capas": []}, 0
def add(b):
    global off
    pad = (-off) % 4
    if pad: partes.append(b'\0' * pad); off += pad
    o = off; partes.append(b); off += len(b); return o
for k in '012':
    D = L[k]['LUT'] - (idn if k == '0' else 0)
    lo, hi = float(D.min()), float(D.max()); sc = (hi - lo) / 255
    q = np.round((D - lo) / sc).astype(np.uint8)
    hdr["luts"].append({"offset": add(q.tobytes()), "min": lo, "escala": sc, "identidad": k == '0'})
for name, v in C.items():
    hdr["capas"].append({"nombre": name, "forma": list(v.shape), "offset": add(v.astype(np.float16).tobytes())})
h = json.dumps(hdr).encode()
with open(sys.argv[2], 'wb') as f:
    f.write(b'RLUT'); f.write(struct.pack('<I', len(h))); f.write(h)
    f.write(b'\0' * ((-(8 + len(h))) % 4))
    for p in partes: f.write(p)
print('bytes', sum(len(p) for p in partes) + 8 + len(h))
