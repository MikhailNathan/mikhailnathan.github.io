// The karinderya's menu. Shared by the rules and the screen. Prices are in pesos.
export const DISHES = {
  rice: { name: 'Kanin', en: 'Rice', price: 15 },
  adobo: { name: 'Adobo', en: 'Pork in soy and vinegar', price: 65, pot: ['pork', 'soy'] },
  sinigang: { name: 'Sinigang', en: 'Sour shrimp soup', price: 75, pot: ['shrimp', 'tamarind', 'greens'] },
  pancit: { name: 'Pancit', en: 'Stir-fried noodles', price: 50, pot: ['noodles', 'soy', 'greens'] },
  ginataan: { name: 'Ginataan', en: 'Squash and shrimp in coconut milk', price: 55, pot: ['squash', 'coconut', 'shrimp'] },
  liempo: { name: 'Liempo', en: 'Grilled pork belly', price: 90, grill: true },
  bangus: { name: 'Bangus', en: 'Grilled milkfish', price: 85, grill: true },
  pusit: { name: 'Pusit', en: 'Grilled squid', price: 80, grill: true },
  bbq: { name: 'Barbecue', en: 'Pork skewers', price: 40, grill: true },
  gulaman: { name: 'Gulaman', en: 'Sago and jelly drink', price: 25, drink: true },
  buko: { name: 'Buko', en: 'Coconut juice', price: 35, drink: true },
};
export const RAW = { pork: 'Pork', shrimp: 'Shrimp', noodles: 'Noodles', squash: 'Squash', soy: 'Toyo', tamarind: 'Sampalok', coconut: 'Gata', greens: 'Kangkong' };
export const POTS = Object.keys(DISHES).filter(d => DISHES[d].pot), GRILLS = Object.keys(DISHES).filter(d => DISHES[d].grill), DRINKS = Object.keys(DISHES).filter(d => DISHES[d].drink);
export const STATIONS = ['pots', 'grill', 'plating', 'counter'];
export const TIME = { pot: 14e3, stir: 5e3, potBurn: 18e3, side: 6e3, grillBurn: 11e3, shift: 300e3 };
export const CASH = [5, 10, 20, 50, 100, 200];
// What state is this pot or this piece of grilling food in? Worked out from the clock, so nothing has to be sent every second.
export function potPhase(p, now, calm) { if (!p.dish) return p.items.length ? 'filling' : 'empty'; const t = now - p.t0; return t < TIME.pot ? (t > TIME.stir && !p.stirred ? 'stir' : 'cooking') : calm || t < TIME.pot + TIME.potBurn ? 'ready' : 'burnt'; }
export function grillPhase(g, now, calm) { if (!g) return 'empty'; const t = now - g.t0; return t < TIME.side ? 'cooking' : !calm && t >= TIME.side + TIME.grillBurn ? 'burnt' : g.side ? 'ready' : 'flip'; }
