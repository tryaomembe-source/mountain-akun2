// Input + screenshot staging (?shot=start|play|return|end&seed=N).
import { newGame, move, throwStone, dash, wait, potion, startReturn } from './game.js';
import { render } from './render.js';

const els = { map: document.getElementById('map'), panel: document.getElementById('panel'),
  banner: document.getElementById('banner'), end: document.getElementById('end') };
const q = new URLSearchParams(location.search);
let seed = Number(q.get('seed')) || 1;
let g = newGame(seed);
let pending = null; // 'throw' | 'dash' awaiting a direction

// Stage honest mid-game states for screenshots: same code paths as real play.
function stage(shot) {
  if (shot === 'play') {
    g.player.x = 30; g.player.y = 13; g.player.gear = ['Rope', 'Machete']; g.player.stones = 4;
    g.world.enemies = g.world.enemies.filter(e => Math.abs(e.x - 30) + Math.abs(e.y - 13) > 8);
    g.world.enemies.push(
      { x: 33, y: 13, ch: 'w', name: 'Wolf', hp: 3, maxHp: 3, dmg: 2, cd: 0, stunned: 0,
        intent: { kind: 'lunge', mark: '!', dx: -1, dy: 0, tiles: [[32, 13], [31, 13]], text: 'Wolf lunges west next turn — step sideways!' } },
      { x: 30, y: 8, ch: 'a', name: 'Archer', hp: 2, maxHp: 2, dmg: 2, cd: 0, stunned: 0,
        intent: { kind: 'shoot', mark: ':', dx: 0, dy: 1, tiles: [[30, 9], [30, 10], [30, 11], [30, 12], [30, 13]], text: 'Archer aims along the line — break sight behind a tree T!' } },
      { x: 26, y: 16, ch: 'B', name: 'Brute', hp: 6, maxHp: 6, dmg: 3, cd: 0, stunned: 0,
        intent: { kind: 'charge', mark: '!', dx: 1, dy: 0, tiles: [[27, 16], [28, 16], [29, 16]], text: 'Brute charges next turn — bait it into a wall # to stun it!' } });
    g.log = ['Three intents at once: dodge the lunge, break the archer line, bait the brute. Dash X is ready.'];
  } else if (shot === 'return') {
    g.player.x = 40; g.player.y = 13; g.player.gear = ['Crampons', 'Rope', 'Lantern', 'Machete'];
    g.questDone = true; startReturn(g);
  } else if (shot === 'end') {
    g.player.gear = ['Crampons', 'Rope', 'Lantern', 'Machete']; g.turn = 214; g.kills = 11; g.questDone = true;
    g.over = { win: true, text: `Quest complete and home alive: ${g.world.quest.name}. The mountain lets you go — this time.` };
  }
}
stage(q.get('shot') || 'start');
render(g, els);
// Mouse: click a neighbouring tile to step/attack that way; click farther to step toward it.
els.map.addEventListener('click', ev => {
  const r = els.map.getBoundingClientRect();
  const tx = Math.floor((ev.clientX - r.left - 12) / (r.width - 24) * 72);
  const ty = Math.floor((ev.clientY - r.top - 10) / (r.height - 20) * 27);
  const dx = Math.sign(tx - g.player.x), dy = Math.sign(ty - g.player.y);
  if (dx || dy) { move(g, dx, dy); render(g, els); }
});

const DIRS = { w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], q: [-1, -1], e: [1, -1], z: [-1, 1], c: [1, 1],
  arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] };
addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (k === 'r') { seed = (seed * 1103515245 + 12345) % 100000; g = newGame(seed); pending = null; els.end.style.display = 'none'; }
  else if (k === 'f') pending = 'throw';
  else if (k === 'x') pending = 'dash';
  else if (k === 'h') potion(g);
  else if (k === '.' || k === ' ') wait(g);
  else if (DIRS[k]) {
    const [dx, dy] = DIRS[k];
    if (pending === 'throw') throwStone(g, dx, dy);
    else if (pending === 'dash') dash(g, dx, dy);
    else move(g, dx, dy);
    pending = null;
  } else return;
  ev.preventDefault();
  render(g, els);
});
