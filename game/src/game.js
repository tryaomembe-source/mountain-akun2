// Turn logic: telegraphed enemy intents are the tactical core.
import { generate, tileAt, setTile, regionOf, REGIONS, W, H } from './world.js';

export function newGame(seed) {
  const world = generate(seed);
  return {
    world, seed, turn: 0, over: null, returning: false, storm: 0,
    player: { x: world.start.x, y: world.start.y, hp: 14, maxHp: 14, stones: 3, potions: 1, gear: [], dashCd: 0 },
    log: [`Seed ${seed}: ${world.quest.name}. Read the signpost ! in Region 2.`],
    kills: 0, questDone: false,
  };
}
const say = (g, s) => { g.log.unshift(s); g.log = g.log.slice(0, 4); };
const has = (g, name) => g.player.gear.includes(name);
const enemyAt = (g, x, y) => g.world.enemies.find(e => e.hp > 0 && e.x === x && e.y === y);

function passable(g, x, y, forEnemy = false) {
  const t = tileAt(g.world, x, y);
  if (t === '#' || t === 'T' || t === '%') return false;
  if (t === '=') return !forEnemy && has(g, 'Rope');
  if (t === 'I') return !forEnemy && has(g, 'Crampons');
  if (t === '&') return !forEnemy && has(g, 'Machete');
  return true;
}
function hurtPlayer(g, dmg, why) {
  g.player.hp -= dmg; say(g, `${why} You take ${dmg}. HP ${Math.max(0, g.player.hp)}/${g.player.maxHp}.`);
  if (g.player.hp <= 0) g.over = { win: false, text: 'Death ends the run. The mountain keeps its secret.' };
}
// Enemy intent for NEXT turn, drawn on the map so the player can answer it.
export function telegraphs(g) {
  const marks = new Map();
  for (const e of g.world.enemies) {
    if (e.hp <= 0 || !e.intent) continue;
    for (const [x, y] of e.intent.tiles) marks.set(x + ',' + y, e.intent.mark);
  }
  return marks;
}
function planIntent(g, e) {
  const p = g.player, dx = Math.sign(p.x - e.x), dy = Math.sign(p.y - e.y);
  const dist = Math.abs(p.x - e.x) + Math.abs(p.y - e.y);
  e.intent = null;
  if (dist > 7 || e.stunned > 0) return;
  if (e.ch === 'w' && dist <= 3 && (dx === 0 || dy === 0))
    e.intent = { kind: 'lunge', mark: '!', dx, dy, tiles: [[e.x + dx, e.y + dy], [e.x + 2 * dx, e.y + 2 * dy]],
      text: `Wolf lunges ${dx ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north')} next turn — step sideways!` };
  else if (e.ch === 'a' && (dx === 0 || dy === 0) && dist <= 6) {
    const tiles = []; for (let i = 1; i <= dist; i++) tiles.push([e.x + dx * i, e.y + dy * i]);
    e.intent = { kind: 'shoot', mark: ':', dx, dy, tiles, text: 'Archer aims along the line — break sight behind a tree T!' };
  } else if (e.ch === 'B' && dist <= 4 && (dx === 0 || dy === 0))
    e.intent = { kind: 'charge', mark: '!', dx, dy, tiles: [[e.x + dx, e.y + dy], [e.x + 2 * dx, e.y + 2 * dy], [e.x + 3 * dx, e.y + 3 * dy]],
      text: 'Brute charges next turn — bait it into a wall # to stun it!' };
  else if (e.ch === 's' && e.cd <= 0)
    e.intent = { kind: 'buff', mark: '+', dx: 0, dy: 0, tiles: [[e.x, e.y]], text: 'Shaman channels a heal — hit it now to interrupt!' };
}
function enemyTurn(g) {
  const p = g.player;
  for (const e of g.world.enemies) {
    if (e.hp <= 0 || g.over) continue;
    if (e.stunned > 0) { e.stunned--; e.intent = null; continue; }
    const it = e.intent; e.intent = null;
    if (it?.kind === 'lunge') {
      const nx = e.x + 2 * it.dx, ny = e.y + 2 * it.dy;
      if (passable(g, nx, ny, true) && !enemyAt(g, nx, ny)) { e.x = nx; e.y = ny; }
      if (Math.abs(p.x - e.x) + Math.abs(p.y - e.y) <= 1) hurtPlayer(g, 3, 'The wolf lunges!');
      else say(g, 'The wolf lunges past you — good dodge.');
    } else if (it?.kind === 'shoot') {
      let blocked = false;
      for (let i = 1; i < 7; i++) { const x = e.x + it.dx * i, y = e.y + it.dy * i;
        if (tileAt(g.world, x, y) === 'T' || tileAt(g.world, x, y) === '#') { blocked = true; break; }
        if (x === p.x && y === p.y) break; }
      if (!blocked && (p.x === e.x || p.y === e.y)) hurtPlayer(g, 2, 'An arrow finds you!');
      else say(g, 'The arrow thuds into cover.');
    } else if (it?.kind === 'charge') {
      let moved = 0;
      while (moved < 3 && passable(g, e.x + it.dx, e.y + it.dy, true) && !enemyAt(g, e.x + it.dx, e.y + it.dy)) { e.x += it.dx; e.y += it.dy; moved++; }
      if (Math.abs(p.x - e.x) + Math.abs(p.y - e.y) <= 1) hurtPlayer(g, 3, 'The brute slams into you!');
      else if (moved < 3) { e.stunned = 2; say(g, 'The brute crashes into rock — stunned 2 turns! Hit it free.'); }
    } else if (it?.kind === 'buff') {
      for (const a of g.world.enemies) if (a.hp > 0) a.hp = Math.min(a.maxHp, a.hp + 2);
      e.cd = 4; say(g, 'The shaman heals its pack +2.');
    } else {
      // Ordinary move: step toward the player, attack if adjacent.
      const dx = Math.sign(p.x - e.x), dy = Math.sign(p.y - e.y);
      if (Math.abs(p.x - e.x) + Math.abs(p.y - e.y) <= 1) hurtPlayer(g, e.dmg, `${e.name} hits you!`);
      else if (Math.abs(p.x - e.x) + Math.abs(p.y - e.y) <= 7) {
        const opts = Math.abs(p.x - e.x) > Math.abs(p.y - e.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
        for (const [mx, my] of opts) if (passable(g, e.x + mx, e.y + my, true) && !enemyAt(g, e.x + mx, e.y + my) && !(e.x + mx === p.x && e.y + my === p.y)) { e.x += mx; e.y += my; break; }
      }
    }
    if (e.cd > 0) e.cd--;
    planIntent(g, e);
  }
}
function afterPlayer(g) {
  const p = g.player, t = tileAt(g.world, p.x, p.y);
  const item = g.world.items.find(i => i.x === p.x && i.y === p.y);
  if (item) {
    g.world.items = g.world.items.filter(i => i !== item);
    if (item.kind === 'gear') { p.gear.push(item.name); say(g, `Picked up ${item.ch} ${item.name}! It opens new ground.`); }
    if (item.kind === 'potion') { p.potions++; say(g, 'Picked up a potion h (H to drink).'); }
    if (item.kind === 'stones') { p.stones += 3; say(g, 'Picked up 3 throwing stones (F).'); }
  }
  if (t === '!') say(g, g.world.quest.clue);
  if (t === '*') { p.hp = Math.min(p.maxHp, p.hp + 1); say(g, 'Campfire warmth: +1 HP. Wolves smell smoke…'); }
  if (t === '~' && !has(g, 'Crampons')) say(g, 'Ice! Without crampons [ you slide and lose footing.');
  if (!g.questDone && p.x === g.world.shrine.x && p.y === g.world.shrine.y) {
    if (g.world.quest.id === 'beast' && enemyAt(g, 64, 21)) say(g, 'The Pass Beast still guards the shrine — drive it out first!');
    else { g.questDone = true; startReturn(g); }
  }
  if (g.returning && regionOf(p.x, p.y) === 0 && p.x <= 5) {
    g.over = { win: true, text: `Quest complete and home alive: ${g.world.quest.name}. The mountain lets you go — this time.` };
  }
  enemyTurn(g);
  if (g.returning && !g.over) {
    g.storm++;
    if (g.storm % 5 === 0) { // wind shoves you east on the changed pass
      if (passable(g, p.x + 1, p.y) && !enemyAt(g, p.x + 1, p.y)) { p.x++; say(g, 'Storm wind shoves you east!'); }
    }
  }
  if (p.dashCd > 0) p.dashCd--;
  g.turn++;
}
export function startReturn(g) {
  g.returning = true;
  // The pass changes behind you: avalanche, broken bridge, fresh wolves.
  for (const [x, y] of [[24, 4], [24, 5], [36, 13], [36, 14], [48, 22], [48, 23]]) setTile(g.world, x, y, '%');
  setTile(g.world, 47, 13, '%'); setTile(g.world, 47, 14, '%');
  for (const [x, y] of [[18, 12], [30, 20], [54, 6]])
    g.world.enemies.push({ x, y, ch: 'w', name: 'Storm Wolf', hp: 3, maxHp: 3, dmg: 2, intent: null, cd: 0, stunned: 0 });
  say(g, 'QUEST DONE — but the storm hits! Avalanche % blocks old paths, the bridge is gone. Get back to Region 1!');
}
export function move(g, dx, dy) {
  if (g.over) return;
  const p = g.player, nx = p.x + dx, ny = p.y + dy, e = enemyAt(g, nx, ny);
  if (e) {
    const high = tileAt(g.world, p.x, p.y) === '^' ? 1 : 0;
    const dmg = 2 + (has(g, 'Machete') ? 1 : 0) + high;
    e.hp -= dmg; say(g, `You hit the ${e.name} for ${dmg}${high ? ' (high ground ^!)' : ''}. ${e.hp > 0 ? `Its HP ${e.hp}.` : 'It falls!'}`);
    if (e.hp <= 0) { g.kills++; if (e.boss) say(g, 'The Pass Beast flees over the ridge! Reach the shrine.'); }
  } else if (passable(g, nx, ny)) {
    p.x = nx; p.y = ny;
    if (tileAt(g.world, nx, ny) === '~' && !has(g, 'Crampons') && passable(g, nx + dx, ny + dy) && !enemyAt(g, nx + dx, ny + dy)) { p.x += dx; p.y += dy; say(g, 'You slide across the ice!'); }
    if (tileAt(g.world, nx, ny) === '&') { setTile(g.world, nx, ny, '.'); say(g, 'Machete cuts the thorn away.'); }
  } else {
    const t = tileAt(g.world, nx, ny);
    say(g, t === '=' ? 'A chasm = ! You need the Rope ( from Region 3.' :
           t === 'I' ? 'An ice wall I! You need Crampons [ from Region 5.' :
           t === '&' ? 'Thorn & chokes the way. A Machete / cuts it.' :
           t === '%' ? 'Avalanche debris % — the old way is buried. Find another route!' : 'Blocked.');
    return; // bumping a wall is free, no turn spent
  }
  afterPlayer(g);
}
export function throwStone(g, dx, dy) {
  const p = g.player;
  if (g.over || p.stones <= 0) { if (p.stones <= 0) say(g, 'No stones left.'); return; }
  p.stones--;
  for (let i = 1; i <= 5; i++) {
    const x = p.x + dx * i, y = p.y + dy * i, e = enemyAt(g, x, y);
    if (e) { e.hp -= 2; say(g, `Stone hits the ${e.name} for 2.${e.hp <= 0 ? ' It falls!' : ''}`); if (e.hp <= 0) g.kills++; break; }
    if (tileAt(g.world, x, y) === '#' || tileAt(g.world, x, y) === 'T') { say(g, 'The stone clatters off rock.'); break; }
    if (i === 5) say(g, 'The stone sails wide.');
  }
  afterPlayer(g);
}
export function dash(g, dx, dy) {
  const p = g.player;
  if (g.over) return;
  if (p.dashCd > 0) { say(g, `Dash recharging (${p.dashCd} turns).`); return; }
  let steps = 0;
  while (steps < 2 && passable(g, p.x + dx, p.y + dy) && !enemyAt(g, p.x + dx, p.y + dy)) { p.x += dx; p.y += dy; steps++; }
  if (!steps) { say(g, 'No room to dash.'); return; }
  p.dashCd = 4; say(g, 'You dash — out of the telegraphed line!');
  afterPlayer(g);
}
export function wait(g) { if (!g.over) { say(g, 'You wait, watching intents…'); afterPlayer(g); } }
export function potion(g) {
  const p = g.player;
  if (g.over) return;
  if (p.potions <= 0) { say(g, 'No potions left.'); return; }
  p.potions--; p.hp = Math.min(p.maxHp, p.hp + 6); say(g, `Potion! HP ${p.hp}/${p.maxHp}.`);
  afterPlayer(g);
}
export { REGIONS, W, H, regionOf };
