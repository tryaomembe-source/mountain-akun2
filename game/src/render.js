// Rendering: coloured ASCII map + a panel that names seed/region/quest/clue/gear.
import { tileAt, regionOf, REGIONS, GEAR, W, H } from './world.js';
import { telegraphs } from './game.js';

const COL = { '#': '#5b7a99', 'T': '#4caf7d', '~': '#9fd8ff', 'I': '#cfeeff', '=': '#ffb86b', '&': '#7ac74f',
  '^': '#d8c690', '*': '#ffb347', '!': '#ffd479', '%': '#e8f2ff', '@': '#ffffff', 'w': '#ff8f8f', 'a': '#ff8f8f',
  'B': '#ff6b6b', 's': '#e08fff', 'Y': '#ff4757', 'R': '#ffd700', 'C': '#9fd8ff' };
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function render(g, els) {
  const p = g.player, marks = telegraphs(g);
  const dark = regionOf(p.x, p.y) === 7 && !p.gear.includes('Lantern');
  let html = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let ch = tileAt(g.world, x, y), col = COL[ch] || '#8fa6bb';
      const item = g.world.items.find(i => i.x === x && i.y === y);
      if (item) { ch = item.ch; col = '#ffe08a'; }
      const e = g.world.enemies.find(e => e.hp > 0 && e.x === x && e.y === y);
      if (e) { ch = e.ch; col = COL[ch]; }
      const mark = marks.get(x + ',' + y);
      if (mark && !(x === p.x && y === p.y)) { ch = mark; col = '#ff4757'; }
      if (x === p.x && y === p.y) { ch = '@'; col = '#ffffff'; }
      else if (x % 24 === 1 && y % 9 === 1) { ch = String(regionOf(x, y) + 1); col = '#ffd479'; }
      if (dark && Math.abs(x - p.x) + Math.abs(y - p.y) > 2) { ch = ' '; }
      html += `<span style="color:${col}">${esc(ch)}</span>`;
    }
    html += '\n';
  }
  els.map.innerHTML = html;
  const region = regionOf(p.x, p.y);
  const intents = g.world.enemies.filter(e => e.hp > 0 && e.intent).map(e => `<div class="warn">⚠ ${esc(e.intent.text)}</div>`).join('');
  const gearList = GEAR.map(gr => p.gear.includes(gr.name)
    ? `<div class="good">${gr.ch} ${gr.name} — opens ${gr.opens}</div>`
    : `<div class="dim">${gr.ch} ${gr.name} — not found yet (opens ${gr.opens})</div>`).join('');
  els.panel.innerHTML = `
    <h2>SEED ${g.seed} · REGION ${region + 1}/9 — ${REGIONS[region].slice(2)}</h2>
    <div>HP <span class="hp">${'♥'.repeat(Math.max(0, p.hp))}</span> ${p.hp}/${p.maxHp}
      · Stones ${p.stones} · Potions ${p.potions} · Dash ${p.dashCd ? p.dashCd + ' turns' : 'READY'} · Turn ${g.turn} · Kills ${g.kills}</div>
    <h2>QUEST: ${esc(g.world.quest.name)}</h2>
    <div>${g.questDone ? '<span class="good">Done — RETURN to Region 1 Trailhead alive!</span>'
      : `Cross the nine regions to Region 9 and ${esc(g.world.quest.verb)}.`}</div>
    <div class="dim">${esc(g.world.quest.clue)}</div>
    <h2>GEAR (gates the danger)</h2>${gearList}
    <h2>ENEMY INTENTS — your tactical choice</h2>
    ${intents || '<div class="dim">No telegraphed attack this turn. Wolves lunge !, archers aim :, brutes charge, shamans channel + — each has an answer.</div>'}
    <div id="log">${g.log.map(l => `<div>› ${esc(l)}</div>`).join('')}</div>`;
  els.banner.style.display = g.returning && !g.over ? 'block' : 'none';
  if (g.returning) els.banner.textContent = '⛈ THE PASS HAS CHANGED — avalanche, broken bridge, storm wolves. Get home!';
  if (g.over) {
    els.end.style.display = 'block';
    els.end.innerHTML = `<h1>${g.over.win ? '🏔 YOU MADE IT HOME' : '💀 THE MOUNTAIN CLAIMS YOU'}</h1>
      <div>${esc(g.over.text)}</div>
      <div>Outcome: <b>${g.over.win ? 'VICTORY' : 'DEATH'}</b> · Seed ${g.seed} · Quest: ${esc(g.world.quest.name)}<br>
      Region reached: ${region + 1}/9 ${REGIONS[region]} · Turns ${g.turn} · Kills ${g.kills} · Gear: ${p.gear.join(', ') || 'none'}</div>
      <div class="dim">Press R for a new seed. Original ASCII art &amp; code by Akun 2 — no external assets.</div>`;
  }
}
