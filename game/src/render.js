// Rendering: canvas board (height-shaded grid, units, move/attack overlays)
// plus the persistent side panels (campaign, roster, skills, relics, log)
// and the tempo / victory-clock gauges that never leave the screen.
import { W, H, heightAt, alive, TEMPO_EXTRA_ACTION, TEMPO_VICTORY } from "./engine.js";
import { COUNTS, RELICS, EVENTS } from "./data.js";

export const TILE = 64;
const HEIGHT_COLORS = ["#2e4a3a", "#3d6b4a", "#7a8b3d", "#c98a2e", "#e8e3d0"];
const $ = id => document.getElementById(id);

export function drawBoard(s, ui) {
  const ctx = $("board").getContext("2d");
  ctx.clearRect(0, 0, W * TILE, H * TILE);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const h = heightAt(s, x, y);
    ctx.fillStyle = HEIGHT_COLORS[h];
    ctx.fillRect(x * TILE + 1, y * TILE + 1, TILE - 2, TILE - 2);
    // height pips + number: the board's governing stat, always readable
    ctx.fillStyle = h >= 3 ? "#5a3a00" : "rgba(255,255,255,.75)";
    ctx.font = "bold 13px Georgia";
    ctx.fillText("▲".repeat(h) || "·", x * TILE + 5, y * TILE + 16);
    ctx.font = "11px Georgia";
    ctx.fillText("h" + h, x * TILE + TILE - 20, y * TILE + TILE - 6);
    if (h >= 3) { ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2; ctx.strokeRect(x * TILE + 3, y * TILE + 3, TILE - 6, TILE - 6); }
  }
  for (const [x, y] of ui.moves) {
    ctx.fillStyle = "rgba(84,200,255,.45)";
    ctx.fillRect(x * TILE + 4, y * TILE + 4, TILE - 8, TILE - 8);
  }
  for (const t of ui.targets) {
    ctx.strokeStyle = "#ff4757"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(t.x * TILE + 32, t.y * TILE + 32, 27, 0, 7); ctx.stroke();
  }
  for (const u of s.units.filter(u => u.hp > 0)) {
    const cx = u.x * TILE + 32, cy = u.y * TILE + 34;
    ctx.beginPath(); ctx.arc(cx, cy, u.boss ? 26 : 21, 0, 7);
    ctx.fillStyle = u.side === "player" ? "#2a1b4a" : "#4a1020"; ctx.fill();
    ctx.lineWidth = ui.selected === u ? 4 : 2.5;
    ctx.strokeStyle = ui.selected === u ? "#ffffff" : u.side === "player" ? "#ffd166" : "#ff6b6b";
    ctx.stroke();
    ctx.fillStyle = u.color; ctx.font = (u.boss ? 26 : 21) + "px Georgia"; ctx.textAlign = "center";
    ctx.fillText(u.glyph, cx, cy + 7); ctx.textAlign = "left";
    // hp bar + numbers
    ctx.fillStyle = "#1a1228"; ctx.fillRect(cx - 22, cy + 23, 44, 7);
    ctx.fillStyle = u.side === "player" ? "#7be0a3" : "#ff6b6b";
    ctx.fillRect(cx - 22, cy + 23, 44 * Math.max(0, u.hp) / u.maxHp, 7);
    ctx.fillStyle = "#fff"; ctx.font = "bold 11px Georgia"; ctx.textAlign = "center";
    ctx.fillText(`${u.hp}`, cx, cy - 24); ctx.textAlign = "left";
    if (u.acted && u.side === "player") { ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.font = "12px Georgia"; ctx.fillText("✓", cx + 14, cy - 14); }
  }
  if (s.over) {
    ctx.fillStyle = "rgba(20,16,31,.72)"; ctx.fillRect(0, 0, W * TILE, H * TILE);
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 44px Georgia"; ctx.textAlign = "center";
    ctx.fillText(s.over === "lose" ? "THE VALLEY KEEPS YOU" : "THE HEIGHTS ARE YOURS", W * TILE / 2, H * TILE / 2 - 10);
    ctx.font = "20px Georgia"; ctx.fillStyle = "#f2e9d8";
    ctx.fillText(s.over === "clock" ? "Victory clock banked to 100 — tempo wins outright"
      : s.over === "win" ? "Enemy force broken" : "Party wiped on the slopes", W * TILE / 2, H * TILE / 2 + 28);
    ctx.textAlign = "left";
  }
}

function gauge(el, label, val, max, note) {
  el.innerHTML = `<div class="lbl">${label} — <b>${val}</b> / ${max} · ${note}</div>
    <div class="bar"><div class="fill" style="width:${Math.min(100, val / max * 100)}%"></div></div>`;
}

export function drawPanels(s, ui) {
  gauge($("tempo-gauge"), "⚡ TEMPO (spendable)", s.tempo, TEMPO_VICTORY, `${TEMPO_EXTRA_ACTION} = extra action`);
  gauge($("clock-gauge"), "⏰ VICTORY CLOCK (banked)", s.clock, TEMPO_VICTORY, "100 wins outright");
  $("counts").innerHTML =
    `${COUNTS.classes} classes · ${COUNTS.battlefields} battlefields · ${COUNTS.skillsItems} skills+items<br>` +
    `${COUNTS.enemies} enemies · ${COUNTS.bosses} bosses · ${COUNTS.relics} relics · ${COUNTS.events} events · ${COUNTS.layers} layers`;

  const dots = Array.from({ length: COUNTS.layers }, (_, i) => {
    const n = i + 1;
    const cls = n < s.layer ? "done" : n === s.layer ? "now" : n % 6 === 0 ? "boss" : "";
    return `<span class="layer-dot ${cls}" title="Layer ${n}${n % 6 === 0 ? " BOSS" : ""}">${n % 6 === 0 ? "♛" : n}</span>`;
  }).join("");
  $("campaign-panel").innerHTML = `<h2>⛰ CAMPAIGN — LAYER ${s.layer}/${COUNTS.layers}</h2>
    <div>${dots}</div>
    <div class="row"><span>${s.field.biome} #${s.field.layout}</span><b>Round ${s.round}</b></div>
    <div class="row"><span>Enemies left</span><b>${alive(s, "enemy").length}</b></div>
    <div class="row"><span>Next event</span><span>${EVENTS[s.layer % EVENTS.length].name}</span></div>`;

  const unitRow = u => `<div class="${ui.selected === u ? "sel" : ""}">
    <div class="row"><span style="color:${u.color}">${u.glyph} ${u.name}</span>
    <span>h${heightAt(s, u.x, u.y)} · ⚔${u.atk + u.buff} ⛨${u.def} ➶${u.range} 👣${u.move}</span></div>
    <div class="hpbar ${u.side === "enemy" ? "foe" : ""}"><i style="width:${Math.max(0, u.hp) / u.maxHp * 100}%"></i></div>
    <div class="row"><span>${Math.max(0, u.hp)}/${u.maxHp} HP</span><span>${u.skill.name}${u.skillCd ? ` (cd ${u.skillCd})` : ""}</span></div></div>`;
  $("roster-panel").innerHTML = `<h2>♞ YOUR PARTY (${alive(s, "player").length})</h2>` +
    alive(s, "player").map(unitRow).join("") +
    `<h2 style="margin-top:8px">✦ ENEMY FORCE (${alive(s, "enemy").length})</h2>` +
    alive(s, "enemy").slice(0, 4).map(unitRow).join("");

  const u = ui.selected;
  $("skill-panel").innerHTML = `<h2>✦ SKILLS &amp; ITEMS</h2>` + (u ? `
    <div class="row"><span class="big">${u.glyph} ${u.name}</span><span>height ${heightAt(s, u.x, u.y)}</span></div>
    <div class="row"><span>Skill: <b>${u.skill.name}</b></span><span>${u.skill.tempoCost} tempo</span></div>
    <div class="row"><span>${u.skill.desc}, power ${u.skill.power}, cd ${u.skill.cooldown}</span></div>
    <div class="row"><span>Item: ${u.item.name}</span><span>+${u.item.bonus} ${u.item.stat}</span></div>
    <div class="row"><span>Downhill from here</span><b>+${heightAt(s, u.x, u.y) * 2} dmg vs h0</b></div>`
    : `<div>Select a unit.</div>`);
  const owned = s.relics.length ? s.relics : [RELICS[4], RELICS[11]];
  $("relic-panel").innerHTML = `<h2>🏺 RELICS (${s.relics.length} held · ${COUNTS.relics} exist)</h2>` +
    owned.map(r => `<div class="row"><span>${r.name}</span><span>${r.effect}</span></div>`).join("");
  $("log-panel").innerHTML = `<h2>📜 BATTLE LOG</h2>` +
    s.log.slice(-9).reverse().map(l => `<div>${l}</div>`).join("");

  const order = [...s.units.filter(x => x.hp > 0)]
    .sort((a, b) => (a.side === b.side ? b.atk - a.atk : a.side === "player" ? -1 : 1));
  $("turn-order").innerHTML = `<b>TURN ORDER</b>` + order.slice(0, 9).map(x =>
    `<span class="chip ${x.side} ${x.acted ? "done" : ""}">${x.glyph} ${x.name.split(" ").pop()}</span>`).join("");
}
