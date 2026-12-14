// Bot self-test: greedy player AI vs enemy AI across layers, plus full
// 24-layer campaign runs. Run: node test/bot.mjs
import { botBattle, botCampaign } from "../game/src/engine.js";
import { COUNTS } from "../game/src/data.js";

console.log("counts", JSON.stringify(COUNTS));
let wins = 0, clockWins = 0, rounds = 0;
const N = 60;
for (let i = 0; i < N; i++) {
  const layer = 1 + (i % 24);
  const r = botBattle({ layer, seed: 100 + i });
  if (r.result === "win" || r.result === "clock") wins++;
  if (r.result === "clock") clockWins++;
  rounds += r.rounds;
}
console.log(`battles: ${wins}/${N} won (${(wins / N * 100).toFixed(0)}%), victory-clock wins ${clockWins}, avg rounds ${(rounds / N).toFixed(1)}`);
for (const seed of [3, 5, 9]) {
  const c = botCampaign(seed);
  console.log(`campaign seed ${seed}: cleared ${c.cleared}/24 layers${c.diedAt ? `, fell at layer ${c.diedAt}` : " — FULL CLEAR"}, relics drafted ${c.relics}`);
}
