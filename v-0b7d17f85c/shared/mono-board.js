// Used by both the server (rules) and the browser (drawing). Rename squares freely.
const st = (name, group, price, rent) => ({ kind: 'street', name, group, price, rent });
const rail = name => ({ kind: 'rail', name, price: 200, icon: '🚆' });
const util = (name, icon) => ({ kind: 'util', name, price: 150, icon });
const card = deck => ({ kind: 'card', deck, name: deck === 'chance' ? 'Chance' : 'Chest', icon: deck === 'chance' ? '❓' : '🎁' });
export const BOARD = [
  { kind: 'go', name: 'Go', icon: '🏁' },
  st('Manila', 'brown', 60, [2, 10, 30, 90, 160, 250]), card('chest'),
  st('Hanoi', 'brown', 60, [4, 20, 60, 180, 320, 450]), { kind: 'tax', name: 'Income Tax', amount: 200, icon: '💸' },
  rail('Night Train'),
  st('Lisbon', 'sky', 100, [6, 30, 90, 270, 400, 550]), card('chance'),
  st('Porto', 'sky', 100, [6, 30, 90, 270, 400, 550]),
  st('Athens', 'sky', 120, [8, 40, 100, 300, 450, 600]),
  { kind: 'jail', name: 'Jail', icon: '🚔' },
  st('Havana', 'pink', 140, [10, 50, 150, 450, 625, 750]), util('Electric Co.', '💡'),
  st('Mexico City', 'pink', 140, [10, 50, 150, 450, 625, 750]),
  st('Rio', 'pink', 160, [12, 60, 180, 500, 700, 900]),
  rail('Coast Line'),
  st('Cairo', 'orange', 180, [14, 70, 200, 550, 750, 950]), card('chest'),
  st('Marrakesh', 'orange', 180, [14, 70, 200, 550, 750, 950]),
  st('Istanbul', 'orange', 200, [16, 80, 220, 600, 800, 1000]),
  { kind: 'parking', name: 'Free Parking', icon: '🅿️' },
  st('Madrid', 'red', 220, [18, 90, 250, 700, 875, 1050]), card('chance'),
  st('Rome', 'red', 220, [18, 90, 250, 700, 875, 1050]),
  st('Berlin', 'red', 240, [20, 100, 300, 750, 925, 1100]),
  rail('Alpine Express'),
  st('Seoul', 'yellow', 260, [22, 110, 330, 800, 975, 1150]),
  st('Bangkok', 'yellow', 260, [22, 110, 330, 800, 975, 1150]), util('Water Works', '🚰'),
  st('Singapore', 'yellow', 280, [24, 120, 360, 850, 1025, 1200]),
  { kind: 'gotojail', name: 'Go to Jail', icon: '👮' },
  st('Sydney', 'green', 300, [26, 130, 390, 900, 1100, 1275]),
  st('Toronto', 'green', 300, [26, 130, 390, 900, 1100, 1275]), card('chest'),
  st('London', 'green', 320, [28, 150, 450, 1000, 1200, 1400]),
  rail('Bullet Train'), card('chance'),
  st('Paris', 'blue', 350, [35, 175, 500, 1100, 1300, 1500]), { kind: 'tax', name: 'Luxury Tax', amount: 100, icon: '💎' },
  st('Tokyo', 'blue', 400, [50, 200, 600, 1400, 1700, 2000]),
];
BOARD.forEach((q, i) => { q.i = i; });
export const HOUSE_COST = { brown: 50, sky: 50, pink: 100, orange: 100, red: 150, yellow: 150, green: 200, blue: 200 };
export const GROUP_COLOR = { brown: '#8a5a3b', sky: '#8fd0ee', pink: '#d9489a', orange: '#f08a24', red: '#df3b30', yellow: '#f6d02f', green: '#2a9d5c', blue: '#2b55c0' };
export const groupOf = i => BOARD.filter(q => (BOARD[i].kind === 'street' ? q.group === BOARD[i].group : q.kind === BOARD[i].kind));
