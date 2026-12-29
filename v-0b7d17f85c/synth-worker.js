// Draws sounds on a second thread, so the 3D picture never has to wait for one. See bank.js.
import { JOBS } from './bank.js';
globalThis.onmessage = e => { const { id, key } = e.data, made = JOBS[key[0]](...key.slice(1)); postMessage({ id, made }, [made].flat().map(d => d.buffer)); };
