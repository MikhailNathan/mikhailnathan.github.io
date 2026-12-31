// Keeps the 3D from ever getting in the way of a tap: everything is made ready in the background, and a slow device gets a lighter picture quickly.
const RATIO = [2, 1.5, 1.25, 1, .75], KEY = 'pace'; // sharpness per level. What goes first is what costs most: from 1 no floor reflections, from 2 a plain finish and simple shadows, from 3 no beams or dust and shadows move less often
const saved = () => { try { return +(sessionStorage.getItem(KEY) ?? NaN); } catch { return NaN; } };

// changed(level) is called when the picture must be set up again. Fires "slow3d" on window when even the lightest picture is too much.
export function createPace(gl, finish, changed) {
  gl.debug.checkShaderErrors = false; // asking for errors makes the browser wait for every shader
  let level = saved(), times = [], since = 0, bad = 0, n = 0, over = false; const parts = []; if (!(level >= 0 && level < RATIO.length)) level = matchMedia('(pointer: coarse)').matches ? 1 : 0;
  const apply = () => { finish.on = level < 2; finish.smooth(level < 3); gl.shadowMap.autoUpdate = level < 3; for (const p of parts) p.level(level); }; apply();
  const giveUp = why => { if (!over) { over = true; dispatchEvent(new CustomEvent('slow3d', { detail: why })); } };
  gl.domElement.addEventListener('webglcontextlost', () => { if (gl.domElement.isConnected) giveUp('lost'); });
  return {
    get level() { return level; }, get ratio() { return Math.min(devicePixelRatio, RATIO[level]); },
    // Parts from look.js: each is told the level now and whenever it changes. Gives the first one back.
    with(...list) { for (const p of list) { parts.push(p); p.level(level); } return list[0]; },
    // once per picture, with the time since the last one
    beat(ms) {
      if (level >= 3 && n++ % 3 === 0) gl.shadowMap.needsUpdate = true; if (document.hidden) { times = []; since = 0; return; }
      times.push(ms); since += ms; if (since < 1000 || times.length < 4) return; const mid = times.sort((a, b) => a - b)[times.length >> 1]; times = []; since = 0; // the middle one: a single hiccup says nothing
      if (level < RATIO.length - 1) { if (mid > (level ? 36 : 23)) { /* the reflections are the first to go, before anybody feels it */ level = Math.min(RATIO.length - 1, level + (mid > 200 ? 4 : mid > 70 ? 2 : 1)); try { sessionStorage.setItem(KEY, level); } catch {} apply(); changed(level); } }
      else if (mid > 160) { if (++bad > 1) giveUp(); } else bad = 0;
    },
    skip() { times = []; since = 0; },
    // Prepares shaders and pictures without holding up the page. Resolves when the object can be drawn, or after a while in any case.
    async warm(obj, cam, scene = obj) {
      const maps = new Set(); obj.traverse(o => { for (const m of [o.material].flat()) if (m) for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'bumpMap', 'alphaMap']) if (m[k]?.image) maps.add(m[k]); });
      const shaders = finish.compile(obj, cam, scene).catch(() => {}); await Promise.race([shaders, new Promise(r => setTimeout(r, 12000))]);
      let t = performance.now(); for (const m of maps) { gl.initTexture(m); if (performance.now() - t > 10) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); } }
    },
    // Hides a new object until it can be drawn. When everything it needs is known already, it shows at once.
    soon(obj, cam, scene) { obj.visible = false; const p = finish.compile(obj, cam, scene).catch(() => {}); return Promise.race([p, new Promise(r => setTimeout(r, 6000))]).then(() => { obj.visible = true; }); },
  };
}
