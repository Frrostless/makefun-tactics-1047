// HIGHFALL entry: opens mid-battle (two rounds already fought by the same
// AI the bot test uses), so the first screen is a live fight, not a menu.
import {
  newBattle, reachable, forecast, attack, useSkill, buyExtraAction,
  endPlayerPhase, aiAct, alive, unitAt, heightAt, TEMPO_EXTRA_ACTION,
} from "./engine.js";
import { drawBoard, drawPanels, TILE } from "./render.js";
import { RELICS } from "./data.js";

const q = new URLSearchParams(location.search);
const shot = q.get("shot") || "play";
const layer = shot === "boss" ? 6 : shot === "campaign" ? 13 : shot === "victory" ? 4 : 3;
const s = newBattle({ layer, seed: 11, relics: [RELICS[4], RELICS[11]] });

// hot start: fight two real rounds, then hand over mid-round-3
for (let r = 0; r < 2 && !s.over; r++) {
  for (const u of alive(s, "player")) aiAct(s, u);
  if (!s.over) endPlayerPhase(s);
}
if (shot === "victory") {
  let guard = 0;
  while (!s.over && guard++ < 40) {
    for (const u of alive(s, "player")) if (!s.over) aiAct(s, u);
    if (!s.over) endPlayerPhase(s);
  }
} else {
  // a couple of units already acted this round; tempo is live in the bank
  const party = alive(s, "player");
  if (party[0]) aiAct(s, party[0]);
  if (party[1]) aiAct(s, party[1]);
}

const ui = { selected: null, moves: [], targets: [] };
function select(u) {
  ui.selected = u;
  ui.moves = u && !u.moved && !u.acted ? reachable(s, u) : [];
  ui.targets = u && !u.acted
    ? alive(s, "enemy").filter(e => Math.abs(e.x - u.x) + Math.abs(e.y - u.y) <= u.range) : [];
  refresh();
}
function forecastText(att, def) {
  const f = forecast(s, att, def);
  return `⚔ ${att.name} (h${heightAt(s, att.x, att.y)}) → ${def.name} (h${heightAt(s, def.x, def.y)}): ` +
    `<b>${f.dmg} dmg</b> · ${f.hit}% hit · ${f.crit}% crit · Δh ${f.dh > 0 ? "+" : ""}${f.dh}` +
    (f.tempo ? ` · <b>+${f.tempo} tempo banked</b>` : " · no tempo (not downhill)") +
    (f.kill ? " · ☠ LETHAL" : "");
}
function refresh() {
  drawBoard(s, ui); drawPanels(s, ui);
  const u = ui.selected;
  $("forecast").innerHTML = s.over
    ? `Battle over — <b>${s.over === "lose" ? "defeat" : "victory"}</b>. Press Next Layer / New Battle.`
    : u && ui.targets.length ? forecastText(u, ui.targets[0])
    : u ? `${u.glyph} <b>${u.name}</b> on height ${heightAt(s, u.x, u.y)} — blue tiles move (climb +1/step), ` +
          `get above an enemy to bank tempo. Tempo ${s.tempo}, clock ${s.clock}/100.`
    : `Round ${s.round} · select a unit. Downhill hits bank tempo; hold height 3–4 to bank more.`;
  $("actions").innerHTML = "";
  const btn = (label, fn, dis) => {
    const b = document.createElement("button");
    b.textContent = label; b.disabled = !!dis; b.onclick = fn; $("actions").append(b);
  };
  btn("⏭ End Turn (E)", () => { endPlayerPhase(s); select(alive(s, "player").find(x => !x.acted) || null); }, s.over);
  btn(`⚡ Extra Action · ${TEMPO_EXTRA_ACTION} tempo (X)`, () => { if (u && buyExtraAction(s, u)) select(u); },
    !u || !u.acted || s.tempo < TEMPO_EXTRA_ACTION);
  btn(u ? `✦ ${u.skill.name} · ${u.skill.tempoCost} tempo (S)` : "✦ Skill (S)", () => {
    if (!u) return;
    const t = u.skill.kind === "heal" || u.skill.kind === "buff"
      ? alive(s, "player").sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]
      : ui.targets[0];
    if (t && useSkill(s, u, t)) select(u);
  }, !u || u.acted || u.skillCd > 0 || s.tempo < u.skill.tempoCost);
  btn(s.over && s.over !== "lose" ? "⛰ Next Layer" : "↻ New Battle", () => location.reload());
}
const $ = id => document.getElementById(id);

$("board").addEventListener("click", ev => {
  if (s.over) return;
  const r = $("board").getBoundingClientRect();
  const x = Math.floor((ev.clientX - r.left) / TILE), y = Math.floor((ev.clientY - r.top) / TILE);
  const clicked = unitAt(s, x, y);
  const u = ui.selected;
  if (u && clicked && clicked.side === "enemy" && ui.targets.includes(clicked)) {
    attack(s, u, clicked); select(u); return;
  }
  if (clicked && clicked.side === "player") { select(clicked); return; }
  if (u && ui.moves.some(([mx, my]) => mx === x && my === y)) {
    u.x = x; u.y = y; u.moved = true;
    s.log.push(`${u.name} ${heightAt(s, x, y) >= 3 ? "claims the heights" : "moves"} → height ${heightAt(s, x, y)}`);
    select(u);
  }
});
$("board").addEventListener("mousemove", ev => {
  const r = $("board").getBoundingClientRect();
  const x = Math.floor((ev.clientX - r.left) / TILE), y = Math.floor((ev.clientY - r.top) / TILE);
  const hovered = unitAt(s, x, y);
  if (ui.selected && hovered && hovered.side === "enemy")
    $("forecast").innerHTML = forecastText(ui.selected, hovered);
});
addEventListener("keydown", ev => {
  const k = ev.key.toLowerCase();
  if (k === "e") { endPlayerPhase(s); select(alive(s, "player").find(x => !x.acted) || null); }
  if (k === "x" && ui.selected && buyExtraAction(s, ui.selected)) select(ui.selected);
  if (k === "n") {
    const rest = alive(s, "player").filter(x => !x.acted);
    select(rest[(rest.indexOf(ui.selected) + 1) % Math.max(1, rest.length)] || null);
  }
});

// opening selection: a unit with a live downhill target if one exists
const opener = alive(s, "player").find(u => !u.acted && !u.moved &&
  alive(s, "enemy").some(e => Math.abs(e.x - u.x) + Math.abs(e.y - u.y) <= u.range &&
    heightAt(s, u.x, u.y) > heightAt(s, e.x, e.y)))
  || alive(s, "player").find(u => !u.acted && !u.moved) || alive(s, "player").find(u => !u.acted) || alive(s, "player")[0];
select(opener || null);
window.__highfall = { s, ui, select };
