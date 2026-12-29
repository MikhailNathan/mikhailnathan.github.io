// The karinderya's menu. Shared by the rules and the screen. Prices are in pesos. `stars` is how many stars open the dish in Kwento.
// The ingredients of a pot are what a Filipino cook would name first, three for every dish, so that no dish is ever the start of another.
export const DISHES = {
  rice: { name: 'Kanin', en: 'Rice', price: 15, stars: 0 },
  adobo: { name: 'Adobo', en: 'Pork in soy sauce and vinegar', price: 65, stars: 0, pot: ['pork', 'soy', 'vinegar'] },
  sinigang: { name: 'Sinigang', en: 'Sour shrimp soup', price: 75, stars: 2, pot: ['shrimp', 'tamarind', 'greens'] },
  pancit: { name: 'Pancit', en: 'Stir-fried rice noodles', price: 50, stars: 9, pot: ['noodles', 'chicken', 'greens'] },
  ginataan: { name: 'Ginataan', en: 'Squash and shrimp in coconut milk', price: 55, stars: 15, pot: ['squash', 'coconut', 'shrimp'] },
  liempo: { name: 'Liempo', en: 'Grilled pork belly', price: 90, stars: 4, grill: true },
  bangus: { name: 'Bangus', en: 'Grilled milkfish', price: 85, stars: 12, grill: true },
  pusit: { name: 'Pusit', en: 'Grilled squid', price: 80, stars: 23, grill: true },
  bbq: { name: 'Barbecue', en: 'Pork skewers', price: 40, stars: 0, grill: true },
  gulaman: { name: 'Gulaman', en: 'Sago and jelly drink', price: 25, stars: 0, drink: true },
  buko: { name: 'Buko', en: 'Coconut juice', price: 35, stars: 6, drink: true },
  tinola: { name: 'Tinola', en: 'Chicken soup with ginger', price: 70, stars: 19, pot: ['chicken', 'papaya', 'ginger'] },
  bicol: { name: 'Bicol Express', en: 'Spicy pork in coconut milk', price: 80, stars: 27, pot: ['pork', 'coconut', 'chili'] },
  inasal: { name: 'Inasal', en: 'Grilled chicken, Bacolod style', price: 95, stars: 31, grill: true },
  nilaga: { name: 'Nilaga', en: 'Beef soup with cabbage', price: 95, stars: 36, pot: ['beef', 'cabbage', 'potato'] },
  halohalo: { name: 'Halo-halo', en: 'Shaved ice with sweet beans and milk', price: 60, stars: 41, drink: true },
  karekare: { name: 'Kare-kare', en: 'Beef and vegetables in peanut sauce', price: 110, stars: 46, pot: ['beef', 'peanut', 'greens'] },
};
export const RAW = { pork: 'Baboy', chicken: 'Manok', shrimp: 'Hipon', beef: 'Baka', noodles: 'Bihon', squash: 'Kalabasa', greens: 'Gulay', papaya: 'Papaya', cabbage: 'Repolyo', potato: 'Patatas', soy: 'Toyo', vinegar: 'Suka', tamarind: 'Sampalok', coconut: 'Gata', ginger: 'Luya', chili: 'Sili', peanut: 'Mani' };
export const RAW_EN = { pork: 'pork', chicken: 'chicken', shrimp: 'shrimp', beef: 'beef', noodles: 'rice noodles', squash: 'squash', greens: 'mixed vegetables', papaya: 'green papaya', cabbage: 'cabbage', potato: 'potatoes', soy: 'soy sauce', vinegar: 'vinegar', tamarind: 'tamarind', coconut: 'coconut milk', ginger: 'ginger', chili: 'chili', peanut: 'peanuts' };
export const POTS = Object.keys(DISHES).filter(d => DISHES[d].pot), GRILLS = Object.keys(DISHES).filter(d => DISHES[d].grill), DRINKS = Object.keys(DISHES).filter(d => DISHES[d].drink);
/* Today's menu. The stall has room for so much; when more is open, the menu changes from day to day. A game saved before there were unlocks has no menu of its own and cooks the first eleven dishes. */
export const ROOM = { pot: 4, grill: 4, drink: 2, raw: 10 }, FIRST = ['rice', 'adobo', 'sinigang', 'pancit', 'ginataan', 'liempo', 'bangus', 'pusit', 'bbq', 'gulaman', 'buko'];
export const menuOf = s => s.menu || FIRST, potsOf = s => menuOf(s).filter(d => DISHES[d].pot), grillsOf = s => menuOf(s).filter(d => DISHES[d].grill), drinksOf = s => menuOf(s).filter(d => DISHES[d].drink);
export const rawsOf = s => { const l = potsOf(s).flatMap(d => DISHES[d].pot); return Object.keys(RAW).filter(r => l.includes(r)); }; // the baskets at the pots, in a fixed order
/* The ladder of Kwento */
export const LADDER = Object.keys(DISHES).filter(d => DISHES[d].stars).sort((a, b) => DISHES[a].stars - DISHES[b].stars), openAt = stars => Object.keys(DISHES).filter(d => DISHES[d].stars <= stars), nextDish = stars => LADDER.find(d => DISHES[d].stars > stars) || null;
/* What the money buys, once and for good. cost: one price for each step. */
export const KIT = {
  pot: { name: 'Third pot', text: ['One more pot on the stove.'], cost: [900] },
  grill: { name: 'Wider grill', text: ['Room for three on the grill.', 'Room for four on the grill.'], cost: [700, 2800] },
  ladle: { name: 'Bigger pots', text: ['One more serving from every pot.', 'Two more servings from every pot.'], cost: [1600, 5200] },
  thick: { name: 'Thick kaldero', text: ['Food burns later.', 'Food burns much later.'], cost: [1200, 3600] },
  fan: { name: 'Electric fan', text: ['Customers wait a little longer.', 'Customers wait longer.', 'Customers wait a lot longer.'], cost: [1400, 3400, 7000] },
  jar: { name: 'Tip jar', text: ['Tips are a quarter bigger.', 'Tips are half as big again.'], cost: [2000, 6000] },
};
export const STATIONS = ['pots', 'grill', 'plating', 'counter'];
export const TIME = { pot: 14e3, stir: 5e3, potBurn: 18e3, side: 6e3, grillBurn: 11e3, shift: 300e3 };
export const CASH = [5, 10, 20, 50, 100, 200];
// What state is this pot or this piece of grilling food in? Worked out from the clock, so nothing has to be sent every second. A thick kaldero writes its own later burn time on the food.
export const burnOf = x => x.burn ?? (x.items ? TIME.potBurn : TIME.grillBurn);
export function potPhase(p, now, calm) { if (!p.dish) return p.items.length ? 'filling' : 'empty'; const t = now - p.t0; return t < TIME.pot ? (t > TIME.stir && !p.stirred ? 'stir' : 'cooking') : calm || t < TIME.pot + burnOf(p) ? 'ready' : 'burnt'; }
export function grillPhase(g, now, calm) { if (!g) return 'empty'; const t = now - g.t0; return t < TIME.side ? 'cooking' : !calm && t >= TIME.side + burnOf(g) ? 'burnt' : g.side ? 'ready' : 'flip'; }
