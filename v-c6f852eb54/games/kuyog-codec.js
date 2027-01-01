// Reads one picture from the server: see frames() in games/kuyog.js.
import { KINDS, SCALE, HEAD, REC, STAR } from '../shared/kuyog.js';
const text = new TextDecoder();
export function decode(buf) {
  const v = new DataView(buf), n = v.getUint16(0, true), f = JSON.parse(text.decode(new Uint8Array(buf, HEAD, n))); f.things = new Map();
  for (let at = HEAD + n; at + REC <= buf.byteLength; at += REC) f.things.set(v.getUint16(at, true), { id: v.getUint16(at, true), k: KINDS[v.getUint8(at + 2) % STAR], star: Math.floor(v.getUint8(at + 2) / STAR), flag: v.getUint8(at + 3), x: v.getInt16(at + 4, true) / SCALE, y: v.getInt16(at + 6, true) / SCALE }); return f;
}
