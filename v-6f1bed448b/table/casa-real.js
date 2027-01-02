// Real surfaces for Casa Suwerte, made from photographs (Poly Haven, CC0; see /real/LICENSE.txt). Fetched only when the casino opens.
//   surface(name, { size, color, rough, bump }) -> a material that can be welded. size: how many metres of table one picture covers. The grain runs along the long side.
import * as T from '../vendor/three.module.js';
import { once, std } from './kit.js';
const loader = new T.TextureLoader(), pic = (name, k) => once(`casaPic${name}${k}`, () => { const t = loader.load(`/v-6f1bed448b/real/casa-${name}-${k}.webp`); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (k === 'c') t.colorSpace = T.SRGBColorSpace; return t; });
export const surface = (name, { size = 1, color = '#ffffff', rough = .5, bump = .6 } = {}) => once(`casaReal${name}${size}${color}${rough}`, () => { const own = k => { const t = pic(name, k).clone(); t.repeat.setScalar(1 / size); return t; }, m = std(color, rough, { map: own('c'), normalMap: own('n'), vertexColors: true }); m.normalScale.setScalar(bump); return m; });
