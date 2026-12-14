// HIGHFALL engine: pure rules, no DOM. The bot test imports this same file.
//
// One governing rule, two jobs for height:
//  1. DAMAGE — striking downhill: +2 damage and +8% crit per height step;
//     striking uphill: -2 damage and -10% accuracy per step. Climbing costs
//     extra movement; descending is free.
//  2. TEMPO BANK / VICTORY CLOCK — downhill hits earn tempo. Tempo is spent
//     two ways: 30 buys a unit an extra action now, or it stays banked and
//     banked tempo IS the victory clock: reach 100 and you win outright,
//     even with enemies standing. Holding summit ground (height 3-4) banks
//     tempo every round; losing the heights lets the clock bleed.

import { mulberry, CLASSES, SKILLS, ITEMS, ENEMIES, BOSSES, RELICS, BATTLEFIELDS } from "./data.js";

export const W = 10, H = 8;
export const TEMPO_EXTRA_ACTION = 30;
export const TEMPO_VICTORY = 100;

export function makeMap(field, rng) {
  const r = mulberry(field.seed);
  const heights = [];
  for (let y = 0; y < H; y++) {
    heights.push([]);
    for (let x = 0; x < W; x++) {
      // a ridge running diagonally, plus noise: heights 0..4
      const ridge = 4 - Math.abs((x + y * 0.6) - 6.5) * 0.75;
      heights[y].push(Math.max(0, Math.min(4, Math.round(ridge + (r() - 0.5) * 2.2))));
    }
  }
  const terrain = heights.map(row => row.map(h =>
    h >= 4 ? "summit" : h === 3 ? "ridge" : h === 0 ? "vale" : "slope"));
  return { heights, terrain, biome: field.biome, layout: field.layout };
}

let nextId = 1;
function unitFrom(tpl, side, x, y, rng, extra = {}) {
  return {
    id: nextId++, side, x, y, name: tpl.name, glyph: tpl.glyph || "●",
    color: tpl.color || (side === "player" ? "#ffd166" : "#ff6b6b"),
    maxHp: tpl.hp, hp: tpl.hp, atk: tpl.atk, def: tpl.def, move: tpl.move,
    range: tpl.range, boss: !!tpl.boss, acted: false, moved: false,
    skill: SKILLS[(rng() * SKILLS.length) | 0], skillCd: 0,
    item: ITEMS[(rng() * ITEMS.length) | 0], buff: 0, ...extra,
  };
}

export function newBattle({ layer = 1, seed = 7, party = null, relics = [] } = {}) {
  const rng = mulberry(seed * 7919 + layer * 104729);
  const field = BATTLEFIELDS[(layer * 9 + ((rng() * 12) | 0)) % BATTLEFIELDS.length];
  const map = makeMap(field, rng);
  const isBoss = layer % 6 === 0;
  const units = [];
  const partyTpl = party || [0, 13, 26, 5, 17, 30].map(i => CLASSES[i % CLASSES.length]);
  partyTpl.forEach((tpl, i) => {
    const u = unitFrom(tpl, "player", 1 + (i % 2), 1 + i, rng);
    if (relics.some(r => r.kind === 1)) { u.maxHp += 6; u.hp += 6; }
    units.push(u);
  });
  const foeCount = isBoss ? 5 : 6 + Math.min(3, (layer / 4) | 0);
  for (let i = 0; i < foeCount; i++) {
    const tpl = ENEMIES[Math.min(ENEMIES.length - 1, ((rng() * 24) | 0) + (layer > 12 ? 24 : 0) + (layer > 18 ? 24 : 0))];
    const eu = unitFrom(tpl, "enemy", 8 - (i % 2), (i * 1.3 | 0) % H, rng); eu.atk += (layer / 6) | 0; eu.maxHp += (layer/2)|0; eu.hp += (layer/2)|0; units.push(eu);
  }
  if (isBoss) units.push(unitFrom(BOSSES[(layer / 6 - 1) % BOSSES.length], "enemy", 8, 3, rng));
  // de-overlap
  const seen = new Set();
  for (const u of units) {
    while (seen.has(u.x + "," + u.y)) u.y = (u.y + 1) % H;
    seen.add(u.x + "," + u.y);
  }
  return {
    layer, seed, field, map, units, round: 1, tempo: 0, clock: 0,
    log: [`Layer ${layer} — ${field.biome} #${field.layout}${isBoss ? " · BOSS" : ""}`],
    over: null, relics, rngState: seed,
    rng: mulberry(seed * 31 + layer),
  };
}

export const heightAt = (s, x, y) => s.map.heights[y][x];
export const unitAt = (s, x, y) => s.units.find(u => u.hp > 0 && u.x === x && u.y === y);
export const alive = (s, side) => s.units.filter(u => u.hp > 0 && u.side === side);
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// movement: BFS, climbing a step costs +1, descending free, walls none
export function reachable(s, u) {
  const climbFree = s.relics.some(r => r.kind === 2);
  const best = new Map([[u.x + "," + u.y, 0]]);
  const q = [[u.x, u.y, 0]];
  while (q.length) {
    const [x, y, c] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      if (unitAt(s, nx, ny)) continue;
      const climb = Math.max(0, heightAt(s, nx, ny) - heightAt(s, x, y));
      const nc = c + 1 + (climbFree ? 0 : climb);
      if (nc > u.move) continue;
      const k = nx + "," + ny;
      if (best.has(k) && best.get(k) <= nc) continue;
      best.set(k, nc); q.push([nx, ny, nc]);
    }
  }
  best.delete(u.x + "," + u.y);
  return [...best.keys()].map(k => k.split(",").map(Number));
}

export function forecast(s, att, def) {
  const dh = heightAt(s, att.x, att.y) - heightAt(s, def.x, def.y);
  const highBonus = att.side === "player" && s.relics.some(r => r.kind === 3) && heightAt(s, att.x, att.y) >= 3 ? 2 : 0;
  const dmg = Math.max(1, att.atk + att.buff + highBonus + dh * 2 - def.def);
  const hit = Math.max(45, Math.min(100, 92 + (dh < 0 ? dh * 10 : 0)));
  const crit = Math.max(5, 5 + Math.max(0, dh) * 8);
  const tempo = dh > 0 ? 3 + dh * 3 + (s.relics.some(r => r.kind === 0) ? 4 : 0) : dh === 0 ? 1 : 0;
  return { dh, dmg, hit, crit, tempo, kill: dmg >= def.hp };
}

function checkEnd(s) {
  if (s.over) return;
  if (s.clock >= TEMPO_VICTORY) { s.over = "clock"; s.log.push("⏰ Victory clock full — the heights decide it!"); }
  else if (!alive(s, "enemy").length) { s.over = "win"; s.log.push("🏆 Enemy force broken."); }
  else if (!alive(s, "player").length) { s.over = "lose"; s.log.push("💀 Party wiped."); }
}

export function attack(s, att, def) {
  const f = forecast(s, att, def);
  const roll = s.rng() * 100;
  att.acted = true;
  if (roll > f.hit) {
    s.log.push(`${att.name} strikes uphill at ${def.name} — MISS (${f.hit}% to hit, Δh ${f.dh})`);
    return { miss: true, ...f };
  }
  const crit = s.rng() * 100 < f.crit;
  const dmg = crit ? Math.round(f.dmg * 1.6) : f.dmg;
  def.hp -= dmg;
  if (att.side === "player" && f.tempo > 0) {
    s.tempo += f.tempo; s.clock += f.tempo;
  }
  if (att.side === "enemy" && f.dh > 0 && s.clock > 0) {
    // the enemy holding the heights drains your victory clock
    const drain = Math.ceil(f.tempo / 2);
    s.clock = Math.max(0, s.clock - drain);
    s.log.push(`▽ Enemy downhill hit drains the clock -${drain} (now ${s.clock})`);
  }
  s.log.push(`${att.name} ${f.dh > 0 ? "falls on" : "hits"} ${def.name} for ${dmg}${crit ? " CRIT" : ""}` +
    (f.tempo && att.side === "player" ? ` · +${f.tempo} tempo banked` : "") +
    (def.hp <= 0 ? ` · ${def.name} falls!` : ` (${def.hp} HP left)`));
  checkEnd(s);
  return { miss: false, crit, dmg, ...f };
}

export function useSkill(s, u, target) {
  const sk = u.skill;
  if (u.skillCd > 0 || s.tempo < sk.tempoCost) return false;
  s.tempo -= sk.tempoCost; u.skillCd = sk.cooldown; u.acted = true;
  if (sk.kind === "heal") {
    target.hp = Math.min(target.maxHp, target.hp + sk.power + 8);
    s.log.push(`${u.name} ${sk.name}: ${target.name} +${sk.power + 8} HP`);
  } else if (sk.kind === "buff") {
    target.buff += 3; s.log.push(`${u.name} ${sk.name}: ${target.name} +3 atk`);
  } else if (sk.kind === "blast") {
    for (const e of alive(s, u.side === "player" ? "enemy" : "player"))
      if (dist(e, target) <= 1) { e.hp -= sk.power; }
    s.log.push(`${u.name} ${sk.name}: blast for ${sk.power} around ${target.name}`);
  } else {
    const f = forecast(s, u, target);
    target.hp -= sk.power + Math.max(0, f.dh) * 3;
    if (u.side === "player") { s.tempo += f.tempo; s.clock += f.tempo; }
    s.log.push(`${u.name} ${sk.name} on ${target.name} for ${sk.power + Math.max(0, f.dh) * 3}`);
  }
  checkEnd(s);
  return true;
}

export function buyExtraAction(s, u) {
  if (s.tempo < TEMPO_EXTRA_ACTION || !u.acted) return false;
  s.tempo -= TEMPO_EXTRA_ACTION; u.acted = false; u.moved = false;
  s.log.push(`⚡ ${u.name} spends ${TEMPO_EXTRA_ACTION} tempo — extra action! (clock keeps ${s.clock})`);
  return true;
}

// end of player phase: summit banking + clock bleed, then enemy phase
export function endPlayerPhase(s) {
  let banked = 0;
  for (const u of alive(s, "player")) {
    const h = heightAt(s, u.x, u.y);
    if (h >= 4) banked += 4; else if (h === 3) banked += 2;
  }
  if (s.relics.some(r => r.kind === 4)) banked += 2;
  if (banked) { s.tempo += banked; s.clock += banked; s.log.push(`▲ Summit banking +${banked} tempo (clock ${s.clock}/${TEMPO_VICTORY})`); }
  else if (s.clock > 0) { s.clock = Math.max(0, s.clock - 4); s.log.push(`▽ No high ground held — victory clock bleeds to ${s.clock}`); }
  checkEnd(s);
  if (s.over) return;
  for (const e of alive(s, "enemy")) aiAct(s, e);
  s.round++;
  for (const u of s.units) { u.acted = false; u.moved = false; u.skillCd = Math.max(0, u.skillCd - 1); }
  checkEnd(s);
}

// greedy AI for one unit (used for enemies and for the bot's player side)
export function aiAct(s, u) {
  if (u.hp <= 0 || s.over) return;
  const foes = alive(s, u.side === "player" ? "enemy" : "player");
  if (!foes.length) return;
  const inRange = foes.filter(f => dist(u, f) <= u.range);
  const score = f => { const fc = forecast(s, u, f); return fc.dmg * fc.hit / 100 + (fc.kill ? 40 : 0) + fc.tempo * 1.2 - f.hp * 0.05; };
  if (!inRange.length) {
    // move: prefer tiles that put a foe in range, then high ground, then close
    const tiles = reachable(s, u);
    let best = null, bestScore = -1e9;
    for (const [x, y] of tiles) {
      const h = heightAt(s, x, y);
      const near = Math.min(...foes.map(f => Math.abs(f.x - x) + Math.abs(f.y - y)));
      const canHit = foes.some(f => Math.abs(f.x - x) + Math.abs(f.y - y) <= u.range);
      const sc = (canHit ? 50 : 0) + h * 6 - near * 3 + (u.hp < u.maxHp * 0.35 ? -h : 0);
      if (sc > bestScore) { bestScore = sc; best = [x, y]; }
    }
    if (best) { u.x = best[0]; u.y = best[1]; u.moved = true; }
  }
  const targets = foes.filter(f => dist(u, f) <= u.range).sort((a, b) => score(b) - score(a));
  // skill when it clearly pays
  if (u.skillCd === 0 && s.tempo >= u.skill.tempoCost && u.side === "player") {
    if (u.skill.kind === "heal") {
      const hurt = alive(s, "player").sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurt && hurt.hp < hurt.maxHp * 0.55) { useSkill(s, u, hurt); return; }
    } else if (targets.length && u.skill.kind !== "buff") { useSkill(s, u, targets[0]); return; }
  }
  if (targets.length) attack(s, u, targets[0]);
  else u.acted = true;
}

// bot plays a whole battle (player side greedy + tempo spends)
export function botBattle(opts = {}) {
  const s = newBattle(opts);
  let guard = 0;
  while (!s.over && guard++ < 60) {
    for (const u of alive(s, "player")) if (!s.over) aiAct(s, u);
    // spend tempo on extra actions only when clock is far or a kill is live
    if (!s.over && s.tempo >= TEMPO_EXTRA_ACTION + 25) {
      const u = alive(s, "player").sort((a, b) => b.atk - a.atk)[0];
      if (u && buyExtraAction(s, u)) aiAct(s, u);
    }
    if (!s.over) endPlayerPhase(s);
  }
  return { result: s.over || "timeout", rounds: s.round, clock: s.clock, survivors: alive(s, "player").length };
}

// bot plays a campaign: 24 layers, relic draft + heal between, party persists
export function botCampaign(seed = 3) {
  const rng = mulberry(seed * 977);
  let party = [0, 13, 26, 5, 17, 30].map(i => ({ ...CLASSES[i] }));
  const relics = [];
  let cleared = 0;
  for (let layer = 1; layer <= 24; layer++) {
    const s = newBattle({ layer, seed: seed + layer, party, relics });
    let guard = 0;
    while (!s.over && guard++ < 60) {
      for (const u of alive(s, "player")) if (!s.over) aiAct(s, u);
      if (!s.over) endPlayerPhase(s);
    }
    if (s.over === "lose" || s.over === "timeout") return { cleared, diedAt: layer, relics: relics.length };
    cleared = layer;
    // survivors level up, party heals 60%, draft a relic every 2 layers
    const surv = alive(s, "player");
    party = party.map((tpl, i) => {
      const u = surv.find(v => v.name === tpl.name);
      return u ? { ...tpl, hp: tpl.hp + 2, atk: tpl.atk + (layer % 3 === 0 ? 1 : 0) } : tpl;
    });
    if (layer % 2 === 0) relics.push(RELICS[(rng() * RELICS.length) | 0]);
  }
  return { cleared, diedAt: null, relics: relics.length };
}
