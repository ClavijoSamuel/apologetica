// Uso: npm i --no-save meshoptimizer && node scripts/modelos/cabeza-lod.mjs public/modelos/cabeza.json 3000
// Añade a cabeza.json un índice simplificado (idxLod) que reutiliza los mismos vértices.
import { MeshoptSimplifier as S } from 'meshoptimizer';
import fs from 'fs';
const [,, ruta, objetivo = '3000'] = process.argv;
const d = JSON.parse(fs.readFileSync(ruta, 'utf8'));
const buf = (b64, T) => { const b = Buffer.from(b64, 'base64'); return new T(b.buffer, b.byteOffset, b.byteLength / T.BYTES_PER_ELEMENT); };
const q = buf(d.pos, Uint16Array), pos = new Float32Array(q.length);
for (let i = 0; i < q.length; i++) { const c = i % 3; pos[i] = d.posMin[c] + q[i] / 65535 * (d.posMax[c] - d.posMin[c]); }
const idx = new Uint32Array(buf(d.idx, Uint16Array));
await S.ready;
const [lod, err] = S.simplify(idx, pos, 3, +objetivo * 3, 0.02, ['LockBorder']);
d.idxLod = Buffer.from(new Uint16Array(lod).buffer).toString('base64');
fs.writeFileSync(ruta, JSON.stringify(d));
console.log('triángulos', idx.length / 3, '->', lod.length / 3, 'error', err);
