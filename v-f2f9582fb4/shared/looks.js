// What a character can wear. Used by the server (to check) and the browser (to choose).
export const ANIMALS = {
  raccoon: { name: 'Raccoon', furs: ['#857b70', '#6d655f', '#9a8a74', '#a8664a'] },
  siamese: { name: 'Siamese cat', furs: ['#e6d8c0', '#ded9d4', '#e9cfae', '#cfc6c4'] },
  dachshund: { name: 'Dachshund', furs: ['#9a4f26', '#2e2523', '#5c3520', '#c08a4e'] },
  shihtzu: { name: 'Shih tzu', furs: ['#c08a4a', '#6b5547', '#3a3434', '#e6d5b8'] },
  cat: { name: 'Tabby cat', furs: ['#d08a45', '#8f8a86', '#3b3638', '#e8dcc8'] },
  bear: { name: 'Bear', furs: ['#6b4226', '#2f2826', '#a87a4a', '#e9e4da'] },
  goat: { name: 'Goat', furs: ['#d8cbb6', '#7d5a3e', '#4a4442', '#b98d5c'] },
  croc: { name: 'Crocodile', furs: ['#5f7f3a', '#3f6b52', '#7a7440', '#5a6f86'] },
  pigeon: { name: 'Pigeon', furs: ['#8b95a5', '#d9d6d2', '#6a5a52', '#5b6472'] },
};
export const HATS = { none: 'No hat', fedora: 'Fedora', beret: 'Beret', cap: 'Cap', beanie: 'Beanie', salakot: 'Salakot', chef: 'Chef hat', party: 'Party hat', straw: 'Straw hat', tophat: 'Top hat', crown: 'Crown', halo: 'Halo', pepper: 'Ghost pepper', headband: 'Woven headband', putong: 'Putong', buri: 'Buri hat', cowboy: 'Cowboy hat', earflap: 'Knitted bonnet', gumamela: 'Gumamela flower' };
export const GLASSES = { none: 'None', round: 'Round', shades: 'Shades', aviator: 'Aviators', heart: 'Hearts' };
export const OUTFITS = { suit: 'Suit', barong: 'Barong Tagalog', kamisa: 'Camisa de chino', bahag: 'Bahag', vest: 'Woven vest', malong: 'Malong', terno: 'Terno', saya: "Baro't saya", sando: 'Sando', sweater: 'Baguio sweater', jersey: 'Liga jersey', aloha: 'Aloha shirt' };
export const TRADITION = ['barong', 'kamisa', 'bahag', 'vest', 'malong', 'terno', 'saya'];
export const NECKS = { tie: 'Tie', bow: 'Bow tie', none: 'Nothing', panyo: 'Panyo', beads: 'Bead necklace', sampaguita: 'Sampaguita garland', towel: 'Good morning towel', scarf: 'Knitted scarf' };
// What goes with an outfit: a tie needs a suit, and some outfits bring their own
export const necksFor = outfit => (['aloha', 'saya'].includes(outfit) ? [] : Object.keys(NECKS).filter(n => outfit === 'suit' || !['tie', 'bow'].includes(n)));
export const COLORS = ['#5b3f2c', '#2f5f9e', '#8e2f2f', '#2f6b4a', '#6b4a8e', '#b0772a', '#2b2b33', '#b8a88a', '#c2607e', '#d9772b', '#e0b83c', '#2a8a8a', '#e6ded0', '#7d2036'];
export const LOCKED = ['tophat', 'crown', 'halo', 'pepper']; // hats that achievements unlock
export const HINTS = { tophat: 'Win 5 games', crown: 'Win 25 games', halo: 'A secret', pepper: 'A secret' };
// Anything unknown or still locked falls back to something plain. jacket '' means "my seat colour".
export function cleanLook(l, unlocked = []) {
  l = l && typeof l === 'object' ? l : {}; const own = (o, k, d) => (typeof k === 'string' && Object.hasOwn(o, k) ? k : d), animal = own(ANIMALS, l.animal, 'raccoon');
  let hat = own(HATS, l.hat, 'fedora'); if (LOCKED.includes(hat) && !unlocked.includes(hat)) hat = 'none';
  return { animal, fur: ANIMALS[animal].furs.includes(l.fur) ? l.fur : ANIMALS[animal].furs[0], jacket: COLORS.includes(l.jacket) ? l.jacket : '', hat, hatColor: COLORS.includes(l.hatColor) ? l.hatColor : '#5b3f2c', glasses: own(GLASSES, l.glasses, 'none'), neck: own(NECKS, l.neck, 'tie'), outfit: own(OUTFITS, l.outfit, 'suit') };
}
