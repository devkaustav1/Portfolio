/**
 * The letters of the headline, cut and stuffed beforehand, because that takes a phone more than half a second. letters.bin holds
 * places in steps of 1/5000 and triangles, both as differences to the one before, packed with gzip. It is written by
 * _kit/letters.mjs from the letters that scene.js cuts by itself. Settles with nothing where it cannot be read.
 */
export async function readyCut(THREE) {
  try {
    const file = await fetch('letters.bin'); if (!file.ok) return null;
    const all = new Uint8Array(await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), size = all[0] | all[1] << 8;
    const { step, letters } = JSON.parse(new TextDecoder().decode(all.subarray(2, 2 + size))), low = all.subarray(2 + size), half = low.length / 2; let at = 0;
    const read = (n) => { const out = new Int16Array(n); for (let i = 0; i < n; i++, at++) out[i] = low[at] | low[half + at] << 8; return out; };
    return Object.fromEntries(letters.map(({ c, n, corners, w, h, left }) => { const places = read(n * 3), order = read(corners); return [c, () => {
      const p = new Float32Array(n * 3), uv = new Float32Array(n * 2), index = new Uint16Array(corners), g = new THREE.BufferGeometry();
      for (let a = 0; a < 3; a++) for (let i = 0, v = 0; i < n; i++) { v += places[a * n + i]; p[i * 3 + a] = v / step; }
      for (let i = 0; i < n; i++) { uv[i * 2] = p[i * 3] * 2.4; uv[i * 2 + 1] = p[i * 3 + 1] * 2.4; }
      for (let i = 0, next = 0; i < corners; i++) { index[i] = next - order[i]; if (!order[i]) next++; }
      g.setIndex(new THREE.BufferAttribute(index, 1)); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return { g, w, h, left };
    }]; }));
  } catch { return null; }
}
