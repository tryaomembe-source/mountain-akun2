// World generation: one seeded pass, 3x3 = nine named regions on a 72x27 map.
import { makeRng, ri, pick } from './rng.js';

export const W = 72, H = 27, RW = 24, RH = 9;
export const REGIONS = [
  '1 Trailhead Pines', '2 Signpost Hollow', '3 Wolf Flats',
  '4 Thorn Switchbacks', '5 Frozen Lake', '6 Chasm Bridge',
  '7 Archer Roosts', '8 Lantern Cave', '9 Summit Shrine',
];
export const QUESTS = [
  { id: 'relic', name: 'Recover the Sun Relic', target: 'R', verb: 'take the Sun Relic from the shrine',
    clue: 'The signpost reads: "The Sun Relic sleeps in Region 9. Ice guards it — bring crampons [ from the Frozen Lake shore."' },
  { id: 'curse', name: 'Break the Frost Curse', target: 'C', verb: 'shatter the Frost Curse crystal',
    clue: 'The signpost reads: "The Frost Curse crystal pulses in Region 9. Its cave is pitch dark — bring a lantern o from Region 4."' },
  { id: 'beast', name: 'Drive Out the Pass Beast', target: 'Y', verb: 'drive out the Pass Beast',
    clue: 'The signpost reads: "The Pass Beast lairs in Region 9. Thorn chokes the short way — a machete / from Region 3 cuts it."' },
];
// Gear: where it lies, and the danger it gates.
export const GEAR = [
  { ch: '[', name: 'Crampons', region: 4, opens: 'ice walls I + no sliding on ice ~' },
  { ch: '(', name: 'Rope', region: 2, opens: 'the chasm = in Region 6' },
  { ch: 'o', name: 'Lantern', region: 3, opens: 'the dark Lantern Cave (Region 8)' },
  { ch: '/', name: 'Machete', region: 2, opens: 'thorn & shortcuts, +1 damage' },
];

const idx = (x, y) => y * W + x;
export const regionOf = (x, y) => Math.min(2, (y / RH) | 0) * 3 + Math.min(2, (x / RW) | 0);

export function generate(seed) {
  const rng = makeRng(seed * 2654435761);
  const quest = QUESTS[ri(rng, 3)];
  const tiles = new Array(W * H).fill('.');
  // Biome ground per region, then mountain walls.
  const ground = ['.', '.', ',', '&', '~', '.', '^', '.', '.'];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const r = regionOf(x, y);
    tiles[idx(x, y)] = rng() < 0.72 ? ground[r] : '.';
    if (r === 0 && rng() < 0.10) tiles[idx(x, y)] = 'T';          // pines = arrow cover
    if (r === 6 && rng() < 0.07) tiles[idx(x, y)] = 'T';
    if (r === 5 && rng() < 0.08) tiles[idx(x, y)] = '^';          // high ground
    if (rng() < 0.085) tiles[idx(x, y)] = '#';                    // rock
  }
  for (let x = 0; x < W; x++) { tiles[idx(x, 0)] = '#'; tiles[idx(x, H - 1)] = '#'; }
  for (let y = 0; y < H; y++) { tiles[idx(0, y)] = '#'; tiles[idx(W - 1, y)] = '#'; }
  // Carve corridors between region centres (snake + vertical links) so the pass connects.
  const centre = r => ({ x: (r % 3) * RW + 12, y: ((r / 3) | 0) * RH + 4 });
  const carve = (a, b) => {
    let { x, y } = a;
    while (x !== b.x) { tiles[idx(x, y)] = '.'; tiles[idx(x, y + 1)] = '.'; x += Math.sign(b.x - x); }
    while (y !== b.y) { tiles[idx(x, y)] = '.'; tiles[idx(x + 1, y)] = '.'; y += Math.sign(b.y - y); }
    tiles[idx(x, y)] = '.';
  };
  const links = [[0,1],[1,2],[2,5],[5,4],[4,3],[3,6],[6,7],[7,8],[1,4],[4,7],[0,3],[2,5]];
  for (const [a, b] of links) carve(centre(a), centre(b));
  // Gear gates on the main route (a longer, enemy-held detour always exists around them).
  const gate = (x, y, ch) => { tiles[idx(x, y)] = ch; tiles[idx(x, y + 1)] = ch; };
  gate(47, 13, '=');            // chasm on the Region 5 -> 6 bridge (needs Rope)
  gate(59, 22, 'I');            // ice wall before the Summit Shrine (needs Crampons)
  for (let i = 0; i < 7; i++) tiles[idx(50 + i, 18)] = '&'; // thorn shortcut (Machete)
  // Detours around every gate: gear is the safe/fast way, never a hard lock.
  for (let x = 40; x <= 55; x++) tiles[idx(x, 10)] = '.';   // north around the chasm
  for (let y = 10; y <= 14; y++) { tiles[idx(40, y)] = '.'; tiles[idx(55, y)] = '.'; }
  for (let x = 52; x <= 66; x++) tiles[idx(x, 25)] = '.';   // south around the ice wall
  for (let y = 22; y <= 25; y++) { tiles[idx(52, y)] = '.'; tiles[idx(66, y)] = '.'; }
  for (let x = 24; x <= 47; x++) tiles[idx(x, 8)] = '.';    // signpost road always open
  for (let x = 3; x <= 30; x++) tiles[idx(x, 4)] = '.';
  for (let y = 4; y <= 8; y++) tiles[idx(30, y)] = '.';
  // Fixed landmarks.
  const start = { x: 3, y: 4 };
  tiles[idx(3, 4)] = '.'; tiles[idx(30, 4)] = '!';              // signpost (true clue)
  tiles[idx(6, 6)] = '*'; tiles[idx(38, 22)] = '*';             // campfires
  const shrine = { x: 66, y: 22 };
  tiles[idx(shrine.x, shrine.y)] = quest.target;
  // Place gear / supplies on open tiles inside their regions.
  const items = [];
  const openIn = r => {
    for (let t = 0; t < 300; t++) {
      const x = (r % 3) * RW + 2 + ri(rng, RW - 4), y = ((r / 3) | 0) * RH + 1 + ri(rng, RH - 2);
      if (tiles[idx(x, y)] === '.' && !items.some(i => i.x === x && i.y === y)) return { x, y };
    }
    return centre(r);
  };
  for (const g of GEAR) items.push({ ...openIn(g.region), ch: g.ch, name: g.name, kind: 'gear' });
  for (let i = 0; i < 5; i++) items.push({ ...openIn(ri(rng, 8)), ch: 'h', name: 'Potion', kind: 'potion' });
  for (let i = 0; i < 6; i++) items.push({ ...openIn(ri(rng, 8)), ch: ':', name: 'Stones', kind: 'stones' });
  // Enemies scale with region depth; types teach different tactical answers.
  const kinds = [
    { ch: 'w', name: 'Wolf', hp: 3, dmg: 2 }, { ch: 'a', name: 'Archer', hp: 2, dmg: 2 },
    { ch: 'B', name: 'Brute', hp: 6, dmg: 3 }, { ch: 's', name: 'Shaman', hp: 3, dmg: 1 },
  ];
  const enemies = [];
  for (let r = 1; r < 9; r++) {
    const n = 1 + ((r / 3) | 0) + (rng() < 0.5 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const k = kinds[r < 3 ? 0 : ri(rng, 4)], p = openIn(r);
      enemies.push({ ...p, ...k, maxHp: k.hp, intent: null, cd: ri(rng, 2), stunned: 0 });
    }
  }
  if (quest.id === 'beast') enemies.push({ x: 64, y: 21, ch: 'Y', name: 'Pass Beast', hp: 10, maxHp: 10, dmg: 3, intent: null, cd: 0, stunned: 0, boss: true });
  return { seed, quest, tiles, items, enemies, start, shrine, rngState: rng };
}
export const tileAt = (w, x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? '#' : w.tiles[idx(x, y)];
export function setTile(w, x, y, ch) { w.tiles[idx(x, y)] = ch; }
