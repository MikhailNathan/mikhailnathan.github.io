// Kuyog: every number the server and the screens both need. Distances are in metres, times in seconds.
export const TAGS = {
  bakal: { name: 'Bakal', color: '#c4413a', two: 'Run 10% faster', four: 'One more of everything' },
  apoy: { name: 'Apoy', color: '#e8781e', two: '12% more damage', four: '30% more damage' },
  banal: { name: 'Banal', color: '#d9b23c', two: 'Heal slowly', four: 'Heal faster, reach 25% further' },
  kidlat: { name: 'Kidlat', color: '#4f8df0', two: 'Attack 10% faster', four: 'Attack 25% faster' },
};
// with: the upgrade that turns a full weapon into its big version. n, area, speed and so on are for level 1; every level adds damage, and `more` comes at 3 and 5.
export const WEAPONS = {
  itak: { name: 'Itak', tag: 'bakal', with: 'bilang', text: 'A spinning blade that flies out and comes back.', more: 'one more blade', big: 'Sayaw ng Itak', bigText: 'Blades in every direction', dmg: 14, cd: 1.35, n: 1, speed: 9, size: .42, life: 1.25 },
  riple: { name: 'Riple', tag: 'bakal', with: 'bilis', text: 'Burning bullets that go straight through monsters.', more: 'goes through two more', big: 'Armalite', bigText: 'Fires without a break', dmg: 14, cd: .74, n: 1, speed: 17, size: .34, life: 1.3, jumps: 2 },
  lagari: { name: 'Lagari', tag: 'bakal', with: 'laki', text: 'A chainsaw that rips through what is in front of you.', more: 'a wider cut', big: 'Berdugo', bigText: 'Cuts all the way round', dmg: 20, cd: 1.5, area: 2.4, turn: 1.3 },
  molotov: { name: 'Molotov', tag: 'apoy', with: 'swerte', text: 'Bottles of fire that burst after a moment.', more: 'one more bottle', big: 'Impiyerno', bigText: 'It rains fire', dmg: 32, cd: 2.7, n: 1, area: 1.75 },
  gasolina: { name: 'Gasolina', tag: 'apoy', with: 'takbo', text: 'Leaves a burning trail where you walk.', more: 'a wider trail', big: 'Ilog ng Apoy', bigText: 'A river of fire behind you', dmg: 8, cd: .4, area: .75, life: 2.6 },
  buga: { name: 'Bugang Apoy', tag: 'apoy', with: 'tagal', text: 'A flamethrower that drives them back.', more: 'a longer flame', big: 'Hininga ng Dragon', bigText: 'Fire in every direction', dmg: 13, cd: 1.9, area: 3.3, turn: .65 },
  kandila: { name: 'Kandila', tag: 'banal', with: 'kalasag', text: 'Holy candles that circle around you.', more: 'one more candle', big: 'Prusisyon', bigText: 'A whole procession of candles', dmg: 10, cd: .25, n: 2, area: 1.75, size: .5 },
  asin: { name: 'Asin', tag: 'banal', with: 'puso', text: 'A circle of blessed salt that burns what steps in it.', more: 'a bigger circle', big: 'Bendisyon', bigText: 'Slows them down and heals you', dmg: 6, cd: .5, area: 1.75 },
  santelmo: { name: 'Santelmo', tag: 'banal', with: 'tagal', text: 'Balls of ghost fire that hunt by themselves.', more: 'one more flame', big: 'Santelmo Mayor', bigText: 'A storm of ghost fire', dmg: 9, cd: 2.3, n: 2, speed: 6, size: .3, life: 3.2 },
  kidlat: { name: 'Kidlat', tag: 'kidlat', with: 'magnet', text: 'Lightning that jumps from one to the next.', more: 'two more jumps', big: 'Unos', bigText: 'One bolt for the whole crowd', dmg: 17, cd: 1.7, area: 5, jumps: 3 },
  laser: { name: 'Laser', tag: 'kidlat', with: 'lakas', text: 'A beam that burns through everything in a line.', more: 'one more beam', big: 'Sinag ng Araw', bigText: 'Thick beams all around you', dmg: 22, cd: 2.3, n: 1, area: 9, size: .32 },
  trumpo: { name: 'Trumpo', tag: 'bakal', with: 'takbo', text: 'A heavy top that bounces from monster to monster.', more: 'one more top', big: 'Trumpong Kampeon', bigText: 'Tops bouncing everywhere', dmg: 9, cd: 3.4, n: 1, speed: 7.5, size: .4, life: 3.4 },
  kwitis: { name: 'Kwitis', tag: 'apoy', with: 'swerte', text: 'Rockets that come down on the strongest monsters.', more: 'one more rocket', big: 'Bagong Taon', bigText: 'Fireworks over the whole crowd', dmg: 30, cd: 3, n: 1, area: 1.35 },
  gangsa: { name: 'Gangsa', tag: 'banal', with: 'kalasag', text: 'A brass gong whose sound throws them all back.', more: 'a wider sound', big: 'Dagundong', bigText: 'Stuns them and breaks their shots', dmg: 15, cd: 3, area: 2.7 },
  lambat: { name: 'Lambat', tag: 'kidlat', with: 'magnet', text: 'A live net that holds a crowd still and shocks it.', more: 'a wider net', big: 'Lambat ng Kuryente', bigText: 'Two nets at once', dmg: 7, cd: 4.2, area: 1.6, life: 2.2 },
  tesla: { name: 'Tesla', tag: 'kidlat', with: 'bilis', text: 'Puts down a coil that shocks what comes near.', more: 'a longer reach', big: 'Planta', bigText: 'Shocks three at a time', dmg: 12, cd: 5, area: 3, life: 6 },
};
export const PASSIVES = {
  bilang: { name: 'Bilang', tag: 'bakal', text: 'One more of everything' }, bilis: { name: 'Bilis', tag: 'kidlat', text: 'Attack 12% faster' },
  laki: { name: 'Laki', tag: 'banal', text: 'Every weapon reaches 14% further, circles too' }, tagal: { name: 'Tagal', tag: 'apoy', text: 'Everything lasts 20% longer' },
  lakas: { name: 'Lakas', tag: 'apoy', text: '15% more damage' }, takbo: { name: 'Takbo', tag: 'bakal', text: 'Run 9% faster' },
  magnet: { name: 'Magnet', tag: 'kidlat', text: 'Pick things up from 40% further away' }, puso: { name: 'Puso', tag: 'banal', text: '20 more health, and heal slowly' },
  swerte: { name: 'Swerte', tag: 'bakal', text: '10% more chance of a double hit' }, kalasag: { name: 'Kalasag', tag: 'apoy', text: 'Get hurt 12% less' },
};
/* The final form of a weapon: one level above its big version, and only when the upgrade it goes with is full too. It may well be too strong: that is what it is for. */
export const FINALS = 2; // how many final forms one person can have
export const MAXW = 5, TOPW = MAXW + 2, MAXP = 3, SLOTS = 4, PICK_TIME = 15, RUN = 3.7, REACH = 1.5, BODY = .34, HELP = 1.7, HELP_TIME = 2.6;

/* ---------- what somebody's things add up to ---------- */
export function setsOf(gear) { const n = {}; for (const k in gear.w) n[WEAPONS[k].tag] = (n[WEAPONS[k].tag] || 0) + 1; for (const k in gear.p) n[PASSIVES[k].tag] = (n[PASSIVES[k].tag] || 0) + 1; return n; }
export function statsOf(gear, up = {}) {
  const p = k => gear.p[k] || 0, u = k => up[k] || 0, set = setsOf(gear), two = t => set[t] >= 2, four = t => set[t] >= 4;
  return { n: p('bilang') + four('bakal'), fast: 1 + .12 * p('bilis') + (four('kidlat') ? .25 : two('kidlat') ? .1 : 0), area: 1 + .14 * p('laki') + .25 * four('banal'), last: 1 + .2 * p('tagal'),
    dmg: 1 + .15 * p('lakas') + .05 * u('lakas') + (four('apoy') ? .3 : two('apoy') ? .12 : 0), run: RUN * (1 + .09 * p('takbo') + .03 * u('takbo') + .1 * two('bakal')), reach: REACH * (1 + .4 * p('magnet') + .15 * u('magnet')),
    hp: 100 + 20 * p('puso') + 10 * u('puso'), heal: .4 * p('puso') + (four('banal') ? 1.2 : two('banal') ? .5 : 0), crit: .05 + .1 * p('swerte'), armor: 1 - .12 * p('kalasag') };
}
const HUGE = { itak: { dmg: 1.4, n: 5 }, riple: { dmg: 1.4, cd: .42, jumps: 4 }, molotov: { dmg: 1.7, n: 2, area: 1.5 }, laser: { dmg: 1.7, n: 3, size: 1.7 }, gasolina: { dmg: 2, area: 1.6 }, kandila: { dmg: 1.8, n: 3, area: 1.2 }, lagari: { dmg: 1.8, area: 1.25 }, asin: { dmg: 1.9, area: 1.45 }, santelmo: { dmg: 1.5, n: 5 }, kidlat: { dmg: 1.7, jumps: 9 }, buga: { dmg: 2, area: 1.3 }, tesla: { dmg: 1.4, area: 1.35, n: 3 }, trumpo: { dmg: 1.5, n: 2, size: 1.2 }, kwitis: { dmg: 1.6, n: 3, area: 1.35 }, gangsa: { dmg: 1.9, area: 1.35, cd: .85 }, lambat: { dmg: 1.7, area: 1.25, n: 2 } };
const FINAL = { itak: { n: 6, size: 1.5 }, riple: { cd: .5, jumps: 8, n: 2 }, lagari: { area: 1.45, cd: .6 }, molotov: { n: 4, area: 1.3, cd: .7 }, gasolina: { area: 1.6, life: 1.7 }, buga: { area: 1.5, cd: .6 }, kandila: { n: 6, area: 1.3, size: 1.4 }, asin: { area: 1.55 }, santelmo: { n: 8, cd: .7 }, kidlat: { jumps: 14, area: 1.4, cd: .6 }, laser: { n: 4, size: 1.5, cd: .7 }, tesla: { n: 5, area: 1.5, cd: .7 }, trumpo: { n: 4, size: 1.3, cd: .8 }, kwitis: { n: 4, area: 1.25, cd: .75 }, gangsa: { area: 1.45, cd: .65 }, lambat: { n: 2, area: 1.35, cd: .75 } }, STRONG = 2.5;
export const nameOf = (k, l) => (l >= TOPW ? `Sukdulang ${WEAPONS[k].big}` : l > MAXW ? WEAPONS[k].big : WEAPONS[k].name);
export const finalsOf = gear => Object.values(gear.w).filter(l => l >= TOPW).length, more = gear => finalsOf(gear) < FINALS; // more: is there room for another final form?
export const ready = (k, gear) => (gear.w[k] === MAXW && gear.p[WEAPONS[k].with] ? MAXW + 1 : gear.w[k] === MAXW + 1 && gear.p[WEAPONS[k].with] >= MAXP && more(gear) ? TOPW : 0); // which of the two big steps this weapon can take now
export function weaponOf(k, gear, st) {
  const w = WEAPONS[k], l = Math.min(MAXW, gear.w[k]), big = gear.w[k] > MAXW, top = gear.w[k] >= TOPW, H = big ? HUGE[k] : {}, Z = top ? FINAL[k] : {}, x = { dmg: (H.dmg || 1) * (top ? STRONG : 1), cd: (H.cd || 1) * (Z.cd || 1), area: (H.area || 1) * (Z.area || 1), size: (H.size || 1) * (Z.size || 1), n: (H.n || 0) + (Z.n || 0), jumps: (H.jumps || 0) + (Z.jumps || 0) }, more = (l >= 3) + (l >= 5), few = ['itak', 'molotov', 'laser', 'kandila', 'santelmo', 'trumpo', 'kwitis'].includes(k);
  return { k, big, top, star: top ? 2 : big ? 1 : 0, dmg: w.dmg * (1 + .24 * (l - 1)) * (x.dmg || 1) * st.dmg, cd: w.cd * (['kandila', 'asin', 'gasolina'].includes(k) ? 1 : (1 - .04 * (l - 1)) * (x.cd || 1) / st.fast), n: (w.n || 1) + (few ? more + (x.n || 0) + st.n : k === 'riple' ? st.n + x.n : (x.n || 1) - 1),
    area: (w.area || 0) * (1 + (few ? .04 * (l - 1) : .16 * more)) * (x.area || 1) * st.area, size: (w.size || 0) * (x.size || 1) * (1 + (st.area - 1) * .6), speed: w.speed, life: (w.life || 0) * st.last * (Z.life || 1), jumps: (w.jumps || 0) + more * 2 + (x.jumps || 0), turn: big ? Math.PI : (w.turn || 0) * (1 + .12 * more) };
}
export const levelText = (k, l) => { const w = WEAPONS[k]; return l === 1 ? w.text : l >= TOPW ? `The final form: ${w.bigText[0].toLowerCase()}${w.bigText.slice(1)}, and far stronger.` : l > MAXW ? w.bigText + '.' : l === 3 || l === 5 ? `${w.more[0].toUpperCase()}${w.more.slice(1)}, and 24% more damage.` : '24% more damage, and a little faster.'; };

/* ---------- monsters: what they are worth, how they move. All of them come out of stories people here tell at night. ---------- */
export const FOES = {
  bangkay: { name: 'Bangkay', r: .34, hp: 11, speed: 1.6, dmg: 6, xp: 1 }, gutom: { name: 'Gutom', r: .3, hp: 8, speed: 3.1, dmg: 5, xp: 1 }, ligaw: { name: 'Ligaw', r: .32, hp: 13, speed: 2.3, dmg: 7, xp: 1, fly: true, ghost: true },
  bundat: { name: 'Bundat', r: .55, hp: 40, speed: 1.15, dmg: 10, xp: 2 }, tiyanak: { name: 'Tiyanak', r: .34, hp: 44, speed: 1.7, dmg: 13, xp: 3 }, kulam: { name: 'Mangkukulam', r: .4, hp: 55, speed: 1.4, dmg: 9, xp: 4 },
  kapre: { name: 'Kapre', r: .8, hp: 130, speed: 1.15, dmg: 17, xp: 6 }, tikbalang: { name: 'Tikbalang', r: .5, hp: 90, speed: 1.9, dmg: 14, xp: 5 }, nuno: { name: 'Nuno sa Punso', r: .55, hp: 80, speed: 0, dmg: 8, xp: 5 }, ginang: { name: 'Puting Ginang', r: .4, hp: 210, speed: 4.3, dmg: 26, xp: 25 },
  // From the stories people tell in Baguio, and a few that travelled there. Manika stands still while somebody's face is turned to her. Madre comes up where you stand. Sigbin circles and jumps. Bungisngis throws stones. Pasatsat rolls at you, and what was in the mat comes out.
  manika: { name: 'Manika', r: .32, hp: 26, speed: 3, dmg: 9, xp: 2 }, madre: { name: 'Madre', r: .38, hp: 48, speed: 1.5, dmg: 12, xp: 4, fly: true, ghost: true }, sigbin: { name: 'Sigbin', r: .36, hp: 34, speed: 2.9, dmg: 10, xp: 3 },
  bungisngis: { name: 'Bungisngis', r: .78, hp: 140, speed: 1.1, dmg: 16, xp: 6 }, pasatsat: { name: 'Pasatsat', r: .4, hp: 60, speed: 1.5, dmg: 12, xp: 4 },
  // Late in the night: they keep their distance, stop, aim where you stand at that moment, and shoot. One step aside is enough.
  nars: { name: 'Nars', r: .36, hp: 70, speed: 1.9, dmg: 10, xp: 5, late: true, shot: 'a needle' }, tiktik: { name: 'Tiktik', r: .42, hp: 55, speed: 2.5, dmg: 9, xp: 5, fly: true, late: true, shot: 'a feather' }, pugot: { name: 'Pugot', r: .48, hp: 110, speed: 1.1, dmg: 10, xp: 6, late: true, shot: 'the curse' }, salamin: { name: 'Salamin', r: .44, hp: 85, speed: 1.3, dmg: 10, xp: 6, late: true, shot: 'a shard' },
  sepulturero: { name: 'Ang Sepulturero', r: 1.4, hp: 2600, speed: 1.5, dmg: 20, boss: ['waves', 'dash', 'chase', 'call', 'cross'], calls: 'bangkay' }, siruhano: { name: 'Ang Siruhano', r: 1.4, hp: 3300, speed: 1.6, dmg: 24, boss: ['cross', 'dash', 'volley', 'call', 'chase'], calls: 'gutom' },
  manananggal: { name: 'Manananggal', r: 1.35, hp: 3900, speed: 2, dmg: 21, fly: true, boss: ['chase', 'dash', 'volley', 'call', 'waves'], calls: 'ligaw' }, donya: { name: 'Donya Itim', r: 1.4, hp: 5000, speed: 1.4, dmg: 26, boss: ['waves', 'volley', 'cross', 'call', 'chase', 'dash'], calls: 'tiyanak' },
  maestra: { name: 'Ang Maestra', r: 1.35, hp: 3500, speed: 1.6, dmg: 22, boss: ['rows', 'volley', 'call', 'chase', 'cross'], calls: 'gutom' }, reyna: { name: 'Reyna ng mga Manika', r: 1.4, hp: 4400, speed: 1.8, dmg: 24, boss: ['dash', 'rows', 'call', 'volley', 'waves'], calls: 'manika' },
  payaso: { name: 'Ang Payaso', r: 1.35, hp: 3400, speed: 1.7, dmg: 21, boss: ['volley', 'dash', 'call', 'chase', 'rows'], calls: 'gutom' }, kapatas: { name: 'Ang Kapatas', r: 1.45, hp: 5000, speed: 1.5, dmg: 26, boss: ['waves', 'dash', 'rows', 'call', 'cross'], calls: 'bangkay' }, kapitan: { name: 'Kapitan Lunod', r: 1.45, hp: 6000, speed: 1.6, dmg: 27, boss: ['waves', 'cross', 'volley', 'call', 'dash', 'rows', 'chase'], calls: 'ligaw' },
  paring: { name: 'Paring Pugot', r: 1.4, hp: 5600, speed: 1.5, dmg: 26, boss: ['cross', 'volley', 'rows', 'call', 'dash', 'waves', 'chase'], calls: 'ligaw' },
};
// What got somebody, in words, after "You are down," or "Totoy fell last,". by: { how, k, big } from hit() in games/kuyog.js. A run saved by an older version may not know the monster.
export function caught({ how, k, big } = {}, short) { // short: only the thing itself, for the list at the end
  const F = FOES[k], it = !F ? 'a monster' : F.boss ? `${F.name}, the boss` : `a ${big ? 'big ' : ''}${F.name}`; if (short) return { shot: `${F?.shot || 'a shot'} from ${it}`, circle: `the red circle of ${it}`, puddle: `the puddle of a ${FOES.bundat.name}` }[how] || it; return { touch: `caught by ${it}`, shot: `hit by ${F?.shot || 'a shot'} from ${it}`, circle: `hit in the red circle of ${it}`, puddle: `burned by the puddle a ${FOES.bundat.name} left` }[how] || `caught by ${it}`;
}
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
// Why a run ended, in whole sentences: what got the last one, how far it was to the boss, or how much health the boss had left. nm(id): how to call somebody.
export function whyEnded(v, nm) {
  const boss = FOES[ARENAS[v.arena].boss].name, t = Math.floor(v.t), you = v.order.some(p => nm(p) === 'You') ? 'you' : 'they', You = you === 'you' ? 'You' : 'They'; if (v.won) return [`${You} beat ${boss}, the boss, ${v.fight >= 1 ? `${clock(v.fight)} after it came` : 'as soon as it came'}, and that ended the night.`];
  const out = [], n = v.last && nm(v.last.p); if (v.quit) out.push('The last one still standing left the game, and everybody else was down.'); else if (v.last) out.push(`${n === 'Left player' ? 'A player who left' : n} fell${v.order.length > 1 ? ' last' : ''}: ${caught(v.last)}.`);
  out.push(v.boss ? `The boss came at ${clock(v.T)} and ${you} held out ${clock(v.fight)} against it${v.health ? `. It had ${v.health}% of its health left` : ''}.` : `${You} lasted ${clock(t)} of ${clock(v.T)}, so the boss was still ${clock(v.T - t)} away.`); return out;
}
export const STAR = 64; // on the wire a weapon's kind is its number, plus STAR for its big version and twice STAR for its final form
export const BEAM = { far: 7.5, wide: .46, wake: 3 }; // the flashlight: how far it reaches, half its angle; and how near you can come to the Puting Ginang
// What a record in a frame is. The place in this list is the number that travels.
export const KINDS = [...Object.keys(FOES), 'hex', 'bolt', 'itak', 'riple', 'santelmo', 'molotov', 'gasolina', 'tesla', 'puddle', 'warn', 'xp', 'xp5', 'xp25', 'coin', 'food', 'chest', 'vacuum', 'fill', 'shield', 'tusok', 'trumpo', 'kwitis', 'lambat'];
export const SCALE = 700, HEAD = 2, REC = 8; // steps per metre: two bytes then reach 46 m, more than anyone can see from any edge. A frame is: length of the text, the text, then 8 bytes for each thing

/* ---------- places. rocks: [x, y, radius] of what stands in the way. use: what the thing in the middle of it all does. ---------- */
export const ARENAS = {
  sementeryo: { name: 'Sementeryo', w: 20, h: 20, boss: 'sepulturero', foes: [['bangkay', 0], ['gutom', .1], ['bundat', .3], ['ligaw', .4], ['nuno', .62], ['tiyanak', .55], ['pugot', .5], ['tiktik', .66], ['pasatsat', .72]], use: { kind: 'blast', x: 0, y: -6, name: 'Church bell', text: 'Stand by the bell to ring it: it throws every monster back' },
    rocks: [[0, -7.6, 1.2], [-9, 6, 1.1], [10, 7, 1.3], [-12, -8, 1.2], [11, -9, 1], [3, 12, .9], [-4, 3.5, .8]] },
  ospital: { name: 'Lumang Ospital', dark: true, w: 23, h: 18, boss: 'siruhano', foes: [['bangkay', 0], ['gutom', 0], ['tiyanak', .15], ['ligaw', .3], ['bundat', .4], ['kulam', .65], ['nars', .5], ['pugot', .68], ['madre', .74]], use: { kind: 'shock', x: 0, y: 0, name: 'Generator', text: 'Stand by the generator: the lights come on and shock every monster' },
    rocks: [[0, 1.6, 1.1], [-8, -6, 1.5], [-8, -3.4, 1.5], [8, -6, 1.5], [8, -3.4, 1.5], [-8, 6.4, 1.5], [-8, 9, 1.5], [8, 6.4, 1.5], [8, 9, 1.5], [16, 0, 1], [-16, 1, 1]] },
  balete: { name: 'Gubat ng Balete', dark: true, w: 26, h: 15, boss: 'manananggal', foes: [['ligaw', 0], ['bangkay', 0], ['tiyanak', .15], ['nuno', .2], ['kulam', .28], ['tikbalang', .36], ['gutom', .4], ['kapre', .55], ['tiktik', .5], ['pugot', .68], ['sigbin', .45]], use: { kind: 'heal', x: 0, y: 5, name: 'Old shrine', text: 'Stand by the shrine to heal everyone' },
    rocks: [[0, 6.6, .7], [-12, -4, 1.5], [-9.6, -4, 1.5], [12, 4, 1.4], [6, -9, 1], [-17, 8, 1.1], [18, -6, 1.2], [-4, 11, .9]] },
  mansyon: { name: 'Mansyon ng Donya', dark: true, w: 21, h: 21, boss: 'donya', foes: [['gutom', 0], ['bangkay', 0], ['kulam', .14], ['ligaw', .25], ['tiyanak', .35], ['tikbalang', .5], ['kapre', .55], ['pugot', .5], ['nars', .6], ['tiktik', .7], ['manika', .42], ['salamin', .74]], use: { kind: 'freeze', x: 0, y: 0, name: 'Old clock', text: 'Stand by the clock to stop time for every monster' },
    rocks: [[0, -1.5, .8], [-7, -7, 1.3], [7, -7, 1.3], [-7, 7, 1.3], [7, 7, 1.3], [-14, 0, 1.1], [14, 0, 1.1], [0, 14, 1.2], [0, -14, 1.2]] },
  // Baguio. start: where the team stands at first, in front of the building. after: what opens it, if not the place before it. worth: how much winning pays, as a place in the list.
  kampo: { name: "Teacher's Camp", w: 25, h: 18, start: [0, -13.6], after: null, worth: 1, boss: 'maestra', foes: [['bangkay', 0], ['gutom', .08], ['sigbin', .15], ['ligaw', .25], ['nuno', .35], ['pasatsat', .4], ['bungisngis', .52], ['pugot', .55], ['tiktik', .64], ['kapre', .7]], use: { kind: 'blast', x: 0, y: -4, name: 'School bell', text: 'Stand by the bell to ring it: it throws every monster back' },
    rocks: [[0, -5.6, 1], [-10, -9, .7], [9, -11, .7], [-6, 2, 1.2], [6, -4, .9], [0, 6, .9], [14, 3, .7], [-15, 5, 1.5], [12, 11, 1.5], [-9, 12, 1.2]] },
  puti: { name: 'White House', dark: true, w: 22, h: 16, start: [-1.2, -11.7], after: 'kampo', worth: 2.5, boss: 'reyna', foes: [['bangkay', 0], ['manika', .05], ['ligaw', .2], ['gutom', .25], ['madre', .35], ['kulam', .42], ['sigbin', .5], ['salamin', .52], ['nars', .62], ['tikbalang', .7]], use: { kind: 'shock', x: 0, y: 1.6, name: 'Fuse box', text: 'Stand by the fuse box: every lamp comes on and shocks every monster' },
    rocks: [[0, 0, .8], [-11, -5, 1.2], [10, -6, 1], [-8, 5, 1.3], [8, 5, 1.3], [-6, -11, .5], [3.8, -11, .5], [-14, 8, 1.1], [14, 2, .9], [0, 10, 1.3], [-14, 0, .5], [12.5, 8.5, .5]] },
  diplomat: { name: 'Diplomat Hotel', dark: true, w: 24, h: 17, start: [0, -12.7], after: 'puti', worth: 4, boss: 'paring', foes: [['bangkay', 0], ['ligaw', 0], ['madre', .1], ['gutom', .2], ['pasatsat', .28], ['tiyanak', .35], ['manika', .45], ['bungisngis', .55], ['salamin', .5], ['pugot', .58], ['tiktik', .68]], use: { kind: 'heal', x: 0, y: 8.8, name: 'Stone cross', text: 'Stand by the cross to heal everyone', done: 'The candles heal everyone' },
    rocks: [[0, 7, 1], [0, -3, 1.9], [-9, -8, .9], [9, -8, .9], [-9, 3, .9], [9, 3, .9], [-5, 11, 1.2], [5.5, 11.5, 1.2], [-16, -3, 1.3], [6.4, -13, .9], [17, 8, 1.3]] },
  // A carnival, a gold mine and a pier. Their looks: public/table/kuyog-dayo.js
  karnabal: { name: 'Lumang Karnabal', w: 24, h: 18, start: [0, -13.4], after: null, worth: 1.5, boss: 'payaso', foes: [['bangkay', 0], ['gutom', .08], ['manika', .18], ['bundat', .3], ['ligaw', .36], ['tiyanak', .46], ['salamin', .5], ['bungisngis', .52], ['pasatsat', .6], ['tiktik', .68]], use: { kind: 'freeze', x: 0, y: 2.6, name: 'Carousel', text: 'Stand by the carousel: its old music stops every monster' },
    rocks: [[0, -.6, 2.3], [-10, -8, 1.2], [9, -7, 1], [-9, 4, 1.4], [-5, 9, 1.4], [10, 5, 1.5], [-5, -12, .5], [5.6, -12, .5], [15, -1, 1.2], [4, 11, 1.4], [-16, 0, .5], [14, 12, 1.2]] },
  minahan: { name: 'Lumang Minahan', dark: true, w: 22, h: 17, start: [0, -12.6], after: 'karnabal', worth: 3, boss: 'kapatas', foes: [['bangkay', 0], ['nuno', .08], ['gutom', .15], ['bungisngis', .25], ['sigbin', .35], ['ligaw', .42], ['pugot', .5], ['kapre', .55], ['pasatsat', .6], ['tiktik', .64], ['tikbalang', .7]], use: { kind: 'blast', x: 0, y: 1.8, name: 'Dynamite', text: 'Stand by the dynamite: the blast throws every monster back' },
    rocks: [[0, 0, .9], [-8, -7, 1.3], [-5, -12, 1.1], [7, -10, 1.1], [13, -4, 1.5], [8, 1, 1.4], [-14, 1, 1.3], [-9, 6, 1.5], [5, 8, 1.3], [-2, 11, 1.1], [13, 9, 1.1], [-16, 11, 1.2]] },
  pantalan: { name: 'Pantalan', dark: true, w: 25, h: 15, start: [0, -10.8], after: 'minahan', worth: 4.5, boss: 'kapitan', foes: [['ligaw', 0], ['bangkay', 0], ['tiyanak', .12], ['gutom', .2], ['kulam', .3], ['madre', .36], ['bundat', .42], ['tiktik', .5], ['pugot', .54], ['salamin', .56], ['bungisngis', .6], ['nars', .68]], use: { kind: 'shock', x: 0, y: 2.1, name: 'Signal lamp', text: 'Stand by the signal lamp: its light burns every monster', done: 'The light burns every monster' },
    rocks: [[0, 0, 1], [-9, -7, 1.4], [8, -6, 1], [-4.6, -10.4, .6], [5, -10.4, .6], [-10, 3, 1.7], [11, 3, 1.1], [4, 8, 1.3], [-17, -4, 1.4], [-15, 9, .6], [16, -6, .6], [17, 9, 1]] },
};
export const LEVELS = { madali: { name: 'Madali', hp: 1, dmg: .74, speed: 1, more: 1, coins: 1 }, mahirap: { name: 'Mahirap', hp: 1.8, dmg: 1.45, speed: 1.1, more: 1.15, coins: 1.7 }, matindi: { name: 'Matindi', hp: 3, dmg: 1.95, speed: 1.2, more: 1.3, coins: 2.6 } };
export const CHARGE = 2.2, REST = 45; // how long to stand by the thing in the arena, and how long it then rests
// Keeps something inside the arena and out of the furniture. Moves o.
export function settle(A, o, r) {
  let deep = false; for (let n = 0; n < 3; n++) { deep = false; for (const [x, y, q] of A.rocks) { const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || .01, k = q + r; if (d < k - 1e-6) { deep = true; o.x = x + dx / d * k; o.y = y + dy / d * k; } } if (!deep) break; }
  if (deep) { // caught between two that touch, each pushing back into the other: out at the nearest free place round them
    let best = null, far = 1e9; for (const [x, y, q] of A.rocks) if (Math.hypot(o.x - x, o.y - y) < q + r + .5) for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24, X = x + Math.cos(a) * (q + r + .001), Y = y + Math.sin(a) * (q + r + .001), d = Math.hypot(X - o.x, Y - o.y); if (d < far && Math.abs(X) < A.w - r && Math.abs(Y) < A.h - r && A.rocks.every(([u, v, p]) => Math.hypot(X - u, Y - v) >= p + r)) { far = d; best = [X, Y]; } }
    if (best && far > .15) [o.x, o.y] = best;
  }
  o.x = Math.max(r - A.w, Math.min(A.w - r, o.x)); o.y = Math.max(r - A.h, Math.min(A.h - r, o.y)); return o;
}

/* ---------- each animal has one thing only it can do ---------- */
export const MOVES = {
  pounce: { name: 'Pounce', text: 'Leap forward through everything', rest: 9 }, roar: { name: 'Roar', text: 'Throw back and stun what is near', rest: 18 }, sniff: { name: 'Sniff', text: 'Pull in everything on the floor', rest: 24 },
  cuddle: { name: 'Cuddle', text: 'Heal everyone a third', rest: 32 }, fly: { name: 'Fly', text: 'Nothing can touch you for 3 seconds', rest: 20 },
};
export const MOVE_OF = { siamese: 'pounce', cat: 'pounce', goat: 'pounce', bear: 'roar', croc: 'roar', raccoon: 'sniff', dachshund: 'sniff', shihtzu: 'cuddle', pigeon: 'fly' };
export const LEAP = 4.2, LEAP_TIME = .28;

/* ---------- what stays between runs ---------- */
export const UPGRADES = {
  lakas: { name: 'Stronger', text: '5% more damage', max: 5, cost: 80 }, puso: { name: 'Tougher', text: '10 more health', max: 5, cost: 60 }, takbo: { name: 'Quicker', text: 'Run 3% faster', max: 4, cost: 70 }, magnet: { name: 'Long arms', text: 'Pick up from 15% further', max: 3, cost: 60 },
  aral: { name: 'Fast learner', text: '5% more experience for the team', max: 3, cost: 120 }, barya: { name: 'Coin purse', text: 'Find 12% more coins', max: 3, cost: 90 }, ulit: { name: 'Second thoughts', text: 'One more new set of cards per run', max: 3, cost: 100 }, buhay: { name: 'Second chance', text: 'Get back up once per run', max: 1, cost: 400 },
};
/* Barya that can buy nothing any more becomes tansan (play money, wallet.js), at the end of a night and only from that night.
 * All of it once somebody has every upgrade for good; and CARD tansan for each card of that kind, offered when there is nothing left to pick in the run itself. Never more than MOST a night. */
export const SPARE = { rate: 25, card: 2, most: 30 };
export const allBought = up => Object.entries(UPGRADES).every(([k, u]) => (up?.[k] || 0) >= u.max);
export const haulOf = (coins, bonus, up) => Math.round((coins + (bonus || 0)) * (1 + .12 * (up?.barya || 0))); // what one night brings one person
export function spareOf(haul, up, cards = 0) { const a = Math.min(SPARE.most, cards * SPARE.card), b = allBought(up) ? Math.min(SPARE.most - a, Math.floor(haul / SPARE.rate)) : 0; return { caps: a + b, used: b * SPARE.rate }; }
export const costOf = (k, have) => UPGRADES[k].cost * (have + 1);
export const freshSave = () => ({ coins: 0, up: {}, won: {} });
const names = Object.keys(ARENAS), steps = Object.keys(LEVELS);
// What has to be beaten first: the place before it, unless the place itself says something else (null: nothing).
export const after = a => (ARENAS[a].after !== undefined ? ARENAS[a].after : names.indexOf(a) > 1 ? names[names.indexOf(a) - 1] : null);
// Which arenas and difficulties are still closed. The first two, the camp in Baguio and the carnival are open from the start. saves: everyone in the room; one person who has been there opens it for all.
export function closedFor(saves) {
  const best = a => Math.max(0, ...saves.map(s => s.won[a] || 0));
  return { arena: names.filter(a => after(a) && !best(after(a))), level: a => steps.filter((l, i) => i > best(a)) };
}

/* What a boss does, always in the same order, and always shown before it hurts. At two thirds and one third of its health it is safe behind a shield for a moment and attacks straight away. */
export const ATTACKS = {
  waves: { name: 'Yanig', text: 'Get away, then step back in' }, cross: { name: 'Krus', text: 'Stand between the arms, then swap' }, chase: { name: 'Habol', text: 'Keep running, it follows you' },
  dash: { name: 'Sugod', text: 'Three charges. Step aside' }, volley: { name: 'Ulan', text: 'Find the gap in every ring' }, call: { name: 'Tawag', text: 'More monsters are coming' }, rows: { name: 'Hanay', text: 'Stand between the rows, then swap' },
};
export const GATES = [2 / 3, 1 / 3], SHIELD = 3.5;
