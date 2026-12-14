// HIGHFALL data tables. Every headline count is generated here from explicit
// name/stat tables, so the numbers in the title are the numbers in the game:
// 36 classes, 216 battlefields, 96 skills+items, 72 enemies, 18 bosses,
// 60 relics, 48 events, 24 campaign layers.

export function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- 36 classes: 12 callings x 3 orders, each with its own stat line ----
const CALLINGS = [
  // name, glyph, hp, atk, def, move, range, skill flavour
  ["Lancer", "♞", 34, 11, 3, 4, 1, "pierce"], ["Archer", "➶", 26, 10, 1, 4, 3, "volley"],
  ["Bulwark", "⛨", 46, 8, 6, 3, 1, "guard"], ["Hexer", "☽", 25, 12, 1, 4, 3, "hex"],
  ["Cleric", "✚", 28, 7, 2, 4, 2, "mend"], ["Rogue", "🗡", 27, 13, 1, 5, 1, "ambush"],
  ["Pyre", "♨", 24, 13, 0, 4, 3, "burn"], ["Frost", "❄", 25, 11, 1, 4, 3, "freeze"],
  ["Storm", "ϟ", 25, 12, 1, 5, 2, "chain"], ["Warden", "♜", 40, 9, 5, 3, 1, "root"],
  ["Bard", "♪", 27, 8, 2, 5, 2, "song"], ["Golem", "⬢", 54, 10, 7, 2, 1, "slam"],
];
const ORDERS = [
  ["Ridge", "#ffd166", 0, 0, 0], ["Vale", "#7be0a3", 4, 1, 1], ["Summit", "#ff8fa3", 8, 3, 0],
];
export const CLASSES = [];
for (const [order, color, hpB, atkB, mvB] of ORDERS)
  for (const [name, glyph, hp, atk, def, move, range, flavour] of CALLINGS)
    CLASSES.push({
      id: CLASSES.length, name: `${order} ${name}`, calling: name, order, glyph, color,
      hp: hp + hpB, atk: atk + atkB, def, move: move + (name === "Golem" ? 0 : mvB > 1 ? 1 : 0),
      range, flavour,
    });

// ---- 96 skills + items: 48 skills, 48 items, generated from verb tables ----
const SKILL_VERBS = ["Falling", "Rising", "Sundering", "Gilded", "Silent", "Howling",
  "Amber", "Iron", "Velvet", "Thorned", "Lunar", "Solar"];
const SKILL_NOUNS = ["Arc", "Step", "Brand", "Veil"];
const SKILL_KINDS = ["strike", "heal", "buff", "blast"];
export const SKILLS = [];
for (let i = 0; i < 48; i++) {
  const kind = SKILL_KINDS[i % 4];
  SKILLS.push({
    id: i, name: `${SKILL_VERBS[i % 12]} ${SKILL_NOUNS[(i / 12) | 0]}`, kind,
    power: 6 + (i % 7) * 2, range: kind === "strike" ? 2 : 3,
    cooldown: 2 + (i % 3), tempoCost: 10 + (i % 4) * 5,
    desc: { strike: "heavy downhill strike", heal: "restore an ally", buff: "raise atk+def", blast: "splash around target" }[kind],
  });
}
const ITEM_ADJ = ["Copper", "Glass", "Ember", "Mist", "Onyx", "Ivory", "Thorn", "Gale",
  "Dusk", "Dawn", "Salt", "Rune"];
const ITEM_NOUN = ["Charm", "Boots", "Lens", "Sigil"];
export const ITEMS = [];
for (let i = 0; i < 48; i++)
  ITEMS.push({
    id: i, name: `${ITEM_ADJ[i % 12]} ${ITEM_NOUN[(i / 12) | 0]}`,
    stat: ["atk", "def", "move", "hp"][i % 4], bonus: 1 + (i % 3),
  });

// ---- 72 enemies: 24 species x 3 grades; 18 bosses ----
const SPECIES = ["Gnawer", "Pikeman", "Slinger", "Brute", "Shade", "Cultist", "Hound",
  "Sapper", "Wraith", "Marauder", "Acolyte", "Stinger", "Mauler", "Oracle", "Reaver",
  "Trapper", "Husk", "Lancer-foe", "Pyromancer", "Frostbite", "Stormcaller", "Sentinel",
  "Howler", "Colossus"];
const GRADES = [["", 0, 0], ["Elite ", 8, 2], ["Dread ", 16, 4]];
export const ENEMIES = [];
for (const [grade, hpB, atkB] of GRADES)
  SPECIES.forEach((sp, i) => ENEMIES.push({
    id: ENEMIES.length, name: grade + sp, glyph: "✦",
    hp: 20 + (i % 9) * 4 + hpB, atk: 7 + (i % 6) + atkB, def: i % 4,
    move: 3 + (i % 3), range: i % 5 === 2 ? 3 : i % 5 === 4 ? 2 : 1,
  }));
const BOSS_NAMES = ["The Cartographer", "Mother of Steps", "King Underhill", "The Leveler",
  "Saint of Falling", "The Ninth Terrace", "Widow of the Ridge", "The Plumb Line",
  "General Gravity", "The Low Choir", "Emperor of Valleys", "The Surveyor",
  "Grandmother Cliff", "The Counterweight", "Lord of the Last Step", "The Horizon Thief",
  "Abbot of Altitudes", "The Final Descent"];
export const BOSSES = BOSS_NAMES.map((name, i) => ({
  id: i, name, glyph: "♛", hp: 90 + i * 9, atk: 13 + (i % 5), def: 3 + (i % 4),
  move: 3, range: i % 3 === 0 ? 2 : 1, boss: true,
}));

// ---- 60 relics, 48 events ----
const RELIC_A = ["Bronze", "Paper", "Obsidian", "Silver", "Bone", "Crystal", "Iron",
  "Feather", "Amber", "Marble", "Cedar", "Void"];
const RELIC_B = ["Compass", "Hourglass", "Bell", "Key", "Crown"];
export const RELICS = [];
for (let i = 0; i < 60; i++)
  RELICS.push({
    id: i, name: `${RELIC_A[i % 12]} ${RELIC_B[(i / 12) | 0]}`,
    effect: ["+4 tempo per downhill hit", "+6 max HP, all units", "climbing costs 0 extra",
      "+2 atk on high ground", "victory clock banks +2/round", "first skill each battle is free"][i % 6],
    kind: i % 6,
  });
const EVENT_A = ["A rope bridge", "A fallen shrine", "A travelling surveyor", "A sealed stair",
  "A singing well", "A abandoned camp", "A stone orchard", "A flooded terrace",
  "A mirror pool", "A toll gate", "A buried bell", "A cliff market"];
const EVENT_B = ["offers a shortcut", "demands a toll of tempo", "hides a relic",
  "tests your nerve"];
export const EVENTS = [];
for (let i = 0; i < 48; i++)
  EVENTS.push({
    id: i, name: `${EVENT_A[i % 12]} ${EVENT_B[(i / 12) | 0]}`,
    choice: ["Take the high road (+tempo, harder fight)", "Take the low road (heal, lose tempo)",
      "Press on unchanged"][i % 3],
  });

// ---- 216 battlefields: 18 biomes x 12 layouts; 24 campaign layers ----
export const BIOMES = ["Ember Terraces", "Mist Steps", "Glass Ridge", "Thorn Valleys",
  "Salt Flats", "Amber Cliffs", "Frozen Stairs", "Verdant Shelves", "Obsidian Bowl",
  "Sunken Court", "Howling Pass", "Gilded Heights", "Ashen Slopes", "Coral Steps",
  "Iron Highlands", "Velvet Descent", "Storm Balconies", "The Last Terrace"];
export const BATTLEFIELDS = [];
for (let b = 0; b < 18; b++)
  for (let l = 0; l < 12; l++)
    BATTLEFIELDS.push({ id: BATTLEFIELDS.length, biome: BIOMES[b], layout: l + 1, seed: 1000 + b * 131 + l * 17 });
export const LAYERS = 24; // 4 acts x 6 layers, boss every 6th

export const COUNTS = {
  classes: CLASSES.length, battlefields: BATTLEFIELDS.length,
  skillsItems: SKILLS.length + ITEMS.length, enemies: ENEMIES.length,
  bosses: BOSSES.length, relics: RELICS.length, events: EVENTS.length, layers: LAYERS,
};
