import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import ts from "typescript";

// Install an isolated in-memory localStorage mock before importing browser UI modules.
class MemoryStorage {
  constructor() {
    this.map = new Map();
  }
  getItem(k) {
    return this.map.has(k) ? this.map.get(k) : null;
  }
  setItem(k, v) {
    this.map.set(String(k), String(v));
  }
  removeItem(k) {
    this.map.delete(String(k));
  }
  clear() {
    this.map.clear();
  }
}

const memStorage = new MemoryStorage();
globalThis.localStorage = memStorage;
globalThis.window = {
  localStorage: memStorage,
  addEventListener() {},
  removeEventListener() {},
  setInterval() { return 1; },
  clearInterval() {},
};

// Compile pure TS modules into a disposable temp dir with .mjs imports (zero extra packages).
const WEB_SRC = resolve(import.meta.dirname, "../src");
const TMP_DIR = mkdtempSync(join(tmpdir(), "sv-kamakura-unit-"));
process.on("exit", () => rmSync(TMP_DIR, { recursive: true, force: true }));

function compileModule(relPath, outName, importRewrites = {}) {
  const src = readFileSync(resolve(WEB_SRC, relPath), "utf8");
  let js = ts.transpileModule(src, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
    },
  }).outputText;
  for (const [fromSpec, toSpec] of Object.entries(importRewrites)) {
    js = js.replaceAll(`"${fromSpec}"`, `"${toSpec}"`).replaceAll(`'${fromSpec}'`, `'${toSpec}'`);
  }
  const outPath = join(TMP_DIR, outName);
  writeFileSync(outPath, js, "utf8");
  return pathToFileURL(outPath).href;
}

const isoNavUrl = compileModule("engine/isoNav.ts", "isoNav.mjs");
const audioUrl = compileModule("engine/audio.ts", "audio.mjs");
const backupCodecUrl = compileModule("ui/backupCodec.ts", "backupCodec.mjs");
const storyEngineUrl = compileModule("ui/storyEngine.ts", "storyEngine.mjs", {
  "./japaneseTheme": "./japaneseTheme.mjs",
});
const japaneseThemeUrl = compileModule("ui/japaneseTheme.ts", "japaneseTheme.mjs", {
  "./storyEngine": "./storyEngine.mjs",
});

const isoNav = await import(isoNavUrl);
const audioMod = await import(audioUrl);
const backupCodec = await import(backupCodecUrl);
const storyEngine = await import(storyEngineUrl);
const japaneseTheme = await import(japaneseThemeUrl);

// ============================================================================
// 1. isoNav.ts — Polygon Containment, Clamping & Doorway-Safe Pathfinding
// ============================================================================
test("isoNav: pointInPolygon, isWalkable, and clampToWalkable handle interior & outside points", () => {
  const room = [
    [100, 100],
    [200, 100],
    [200, 200],
    [100, 200],
  ];
  assert.equal(isoNav.pointInPolygon(150, 150, room), true);
  assert.equal(isoNav.pointInPolygon(50, 150, room), false);
  assert.equal(isoNav.isWalkable(150, 150, [room]), true);
  assert.equal(isoNav.isWalkable(250, 150, [room]), false);

  const [cx, cy] = isoNav.clampToWalkable(240, 150, [room]);
  assert.ok(Math.abs(cx - 200) < 0.01 && Math.abs(cy - 150) < 0.01, `Expected clamped to (200,150), got (${cx},${cy})`);
});

test("isoNav: findWalkPath routes cleanly around non-walkable divider via overlapping doorway polygon", () => {
  // Two rooms connected by a narrow doorway corridor along y=140..160
  const leftRoom = [
    [0, 0],
    [100, 0],
    [100, 200],
    [0, 200],
  ];
  const doorway = [
    [90, 140],
    [130, 140],
    [130, 160],
    [90, 160],
  ];
  const rightRoom = [
    [120, 0],
    [220, 0],
    [220, 200],
    [120, 200],
  ];
  const polys = [leftRoom, doorway, rightRoom];

  // From top-left of leftRoom to top-right of rightRoom cannot cross straight through gap at y=30
  const path = isoNav.findWalkPath([20, 30], [200, 30], polys);
  assert.ok(path.length >= 2, `Expected multi-waypoint doorway path, got ${JSON.stringify(path)}`);
  const last = path[path.length - 1];
  assert.ok(Math.hypot(last[0] - 200, last[1] - 30) < 1, "Path should terminate at destination");
  // Confirm path passes near the doorway y band (140..160) instead of teleporting across the wall
  const wentThroughDoorway = path.some(([x, y]) => x >= 85 && x <= 135 && y >= 130 && y <= 170);
  assert.equal(wentThroughDoorway, true, `Expected waypoint through doorway, got ${JSON.stringify(path)}`);
});

// ============================================================================
// 2. storyEngine.ts — Chapters, Flags, Motto, Field Notes, Gifts & Milestones
// ============================================================================
test("storyEngine: chapter progression, persistent storyFlags, and studio motto generation", () => {
  memStorage.clear();
  const baseCtx = {
    studioName: "Kamakura Lantern Works",
    day: 1,
    hiredIds: [],
    history: [],
    officeLevel: 1,
    weather: "breeze",
    mood: "morning",
    season: "spring",
  };

  assert.equal(storyEngine.evaluatePendingChapter(baseCtx, storyEngine.loadStoryState()), 1);
  storyEngine.markChapterSeen(1);
  assert.equal(storyEngine.evaluatePendingChapter(baseCtx, storyEngine.loadStoryState()), null);

  // Ship Game #1 -> unlocks Chapter 2
  const afterGame1 = { ...baseCtx, day: 5, hiredIds: ["mira"], history: [{ id: "p1", review: { score: 8 }, fit: "great", topicId: "gaming", typeId: "course" }] };
  assert.equal(storyEngine.evaluatePendingChapter(afterGame1, storyEngine.loadStoryState()), 2);
  storyEngine.recordStoryFlag("rivalryPact", "friendly_challenge", "Accept Challenge", "Accepted Mei's challenge", 5);
  storyEngine.markChapterSeen(2);

  // Ship Game #2 -> unlocks Chapter 3
  const afterGame2 = { ...afterGame1, day: 10, history: [...afterGame1.history, { id: "p2", review: { score: 7 }, fit: "good", topicId: "fitness", typeId: "course" }] };
  assert.equal(storyEngine.evaluatePendingChapter(afterGame2, storyEngine.loadStoryState()), 3);
  storyEngine.markChapterSeen(3);

  // Tier 2 Ocean Loft -> unlocks Chapter 4
  const tier2 = { ...afterGame2, officeLevel: 2 };
  assert.equal(storyEngine.evaluatePendingChapter(tier2, storyEngine.loadStoryState()), 4);
  storyEngine.recordStoryFlag("kuroganeDecision", "stay_independent", "Stay Independent", "Turned down Takeda", 12);
  storyEngine.markChapterSeen(4);

  // 8+ Hit -> unlocks Chapter 5
  assert.equal(storyEngine.evaluatePendingChapter(tier2, storyEngine.loadStoryState()), 5);
  storyEngine.markChapterSeen(5, true);

  // Award trophy or 4+ games -> unlocks Chapter 6 (Enoden Coastal Crossover)
  storyEngine.recordAwardCeremony({
    id: "aw1",
    productId: "p1",
    gameTitle: "Kamakura Cat Bakery",
    topicId: "gaming",
    typeId: "course",
    score: 8,
    category: "Best Cozy Pixel Craft",
    year: 1,
    day: 14,
    won: true,
  });
  assert.equal(storyEngine.evaluatePendingChapter(tier2, storyEngine.loadStoryState()), 6);
  const ch6 = storyEngine.buildChapterScene(6, tier2, storyEngine.loadStoryState().storyFlags);
  assert.equal(ch6.choices.length, 2);
  storyEngine.markChapterSeen(6);

  // Day 24+ (or 6+ Milestones) -> unlocks Chapter 7 (Shonan All-Night Indie Game Jam)
  assert.equal(storyEngine.evaluatePendingChapter({ ...tier2, day: 24 }, storyEngine.loadStoryState()), 7);
  storyEngine.markChapterSeen(7);

  // Record a Pier Jam Edition cartridge & verify Year 2 milestones (12 total!)
  storyEngine.recordJamCartridge({
    id: "jam_surf_cat_d24",
    title: "Mikan Wave Dash DX",
    topicId: "fitness",
    typeId: "software",
    modifierLabel: "One-Button Surfing Cat",
    crisisLabel: "Ren's 16-Bit FM Boss Track",
    score: 9,
    shellId: "enoden",
    stickerId: "fps60",
    day: 24,
  });
  assert.equal(storyEngine.CAREER_MILESTONES.length, 12);
  const msRes = storyEngine.evaluateCareerMilestones({
    history: tier2.history,
    hiredIds: ["mira", "theo", "creative"],
    officeLevel: 2,
    keepsakesCount: 4,
  });
  assert.equal(msRes.state.unlockedMilestones.includes("enoden_crossover"), true);
  assert.equal(msRes.state.unlockedMilestones.includes("pier_game_jam"), true);

  const st = storyEngine.loadStoryState();
  assert.equal(st.scrapbookUnlocked, true);
  assert.equal(st.customCartridgeUnlocked, true);
  assert.equal(st.jamCartridges.length, 1);
  assert.equal(st.storyFlags.rivalryPact, "friendly_challenge");
  assert.equal(st.storyFlags.kuroganeDecision, "stay_independent");
  assert.match(storyEngine.computeStudioMotto(st.storyFlags), /Unbought, Unrushed, Unbeatable/);
});

test("storyEngine: 12 Field Notes unlock Combo Rumors and Career Milestones evaluate accurately", () => {
  memStorage.clear();
  assert.equal(storyEngine.KAMAKURA_FIELD_NOTES.length, 12);

  for (let i = 0; i < 6; i++) {
    const note = storyEngine.KAMAKURA_FIELD_NOTES[i];
    storyEngine.recordFieldNoteDiscovery(note.id, `topic_${i}:course`);
  }
  assert.equal(storyEngine.getDiscoveredFieldNotes().size, 6);
  assert.equal(storyEngine.getRumoredCombos().has("topic_0:course"), true);

  const { state, newlyUnlocked } = storyEngine.evaluateCareerMilestones({
    history: [{ id: "p1", review: { score: 9 }, fit: "great", topicId: "gaming", typeId: "course" }],
    hiredIds: ["mira", "theo", "creative"],
    officeLevel: 2,
    keepsakesCount: 4,
  });
  const ids = new Set(state.unlockedMilestones);
  assert.equal(ids.has("first_cartridge"), true);
  assert.equal(ids.has("gold_seal"), true);
  assert.equal(ids.has("naturalist_6"), true);
  assert.equal(ids.has("ocean_loft"), true);
  assert.equal(ids.has("found_family"), true);
  assert.equal(ids.has("heart_of_kamakura"), true);
  assert.ok(newlyUnlocked.length >= 6);
});

test("storyEngine: Regional Gift tokens, Loved (♥♥) vs Liked (♥) gifting logic", () => {
  memStorage.clear();
  const day1 = storyEngine.syncDailyGiftToken(1);
  assert.equal(day1.tokens, 1);

  const claim1 = storyEngine.claimRegionalGift("uji_matcha", 1);
  assert.equal(claim1.ok, true);
  assert.equal(claim1.tokensLeft, 0);

  // Cannot claim again same day with 0 tokens
  const claimFail = storyEngine.claimRegionalGift("famicom_cart", 1);
  assert.equal(claimFail.ok, false);

  // Haru LOVES Uji Matcha (+2 hearts)
  const loved = storyEngine.giveRegionalGift("uji_matcha", "haru");
  assert.equal(loved.ok, true);
  assert.equal(loved.loved, true);
  assert.equal(loved.heartDelta, 2);
  assert.match(loved.reactionText, /Uji/i);

  // Next morning grants +1 token; Theo only LIKES Uji Matcha (+1 heart)
  const day2 = storyEngine.syncDailyGiftToken(2);
  assert.equal(day2.tokens, 1);
  storyEngine.claimRegionalGift("uji_matcha", 2);
  const liked = storyEngine.giveRegionalGift("uji_matcha", "theo");
  assert.equal(liked.ok, true);
  assert.equal(liked.loved, false);
  assert.equal(liked.heartDelta, 1);
});

// ============================================================================
// 3. japaneseTheme.ts — Sanitization, Sequel Naming & Reviewer Localization
// ============================================================================
test("japaneseTheme: sanitizeText strips real-world platform names and preserves clean Kamakura prose", () => {
  const dirty = "Launch on Whop or Shopify with Stripe billing and Discord alerts!";
  const clean = japaneseTheme.sanitizeText(dirty);
  assert.equal(/whop|shopify|stripe/i.test(clean), false, `Found leaked branding in: ${clean}`);
  assert.ok(clean.length > 10);
});

test("japaneseTheme: displayProductName respects custom titles & appends II for sequels, and localizeReviewers localizes critics", () => {
  memStorage.clear();
  japaneseTheme.saveCustomGameTitle("prod_1", "Kamakura Cat Bakery");
  assert.equal(
    japaneseTheme.displayProductName({ id: "prod_1", topicId: "gaming", typeId: "course", name: "Raw Product" }),
    "Kamakura Cat Bakery",
  );
  assert.equal(
    japaneseTheme.displayProductName({
      id: "prod_2",
      topicId: "gaming",
      typeId: "course",
      name: "Raw Sequel",
      sequel: { isSequel: true, fromId: "prod_1" },
    }),
    "Kamakura Cat Bakery II",
  );

  const critics = japaneseTheme.localizeReviewers([
    { name: "Original 1", score: 9, line: "Amazing!" },
    { name: "Original 2", score: 8, line: "Great!" },
    { name: "Original 3", score: 8, line: "Fun!" },
  ]);
  assert.equal(critics.length, 3);
  assert.equal(critics[0].name, "Famitsu Indie");
  assert.equal(critics[0].score, 9);
});

// ============================================================================
// 4. backupCodec.ts — Round-Trip Export/Import & Strict Corruption Rejection
// ============================================================================
test("backupCodec: round-trip export/import preserves studio name & metadata", () => {
  const srcStore = new MemoryStorage();
  srcStore.setItem("sv_kamakura_story_v1", JSON.stringify({ seenChapters: [1, 2], discoveredFieldNotes: ["fn_shrine_koi"] }));
  srcStore.setItem("sv_kamakura_hearts_v1", JSON.stringify({ mira: { hearts: 3 } }));
  srcStore.setItem("sv_kamakura_ema_wish_v1", "10/10 Cozy Hit!");

  const exported = backupCodec.serializeStudioBackup(
    {
      studioName: "Shonan Lantern Studio",
      officeLevel: 2,
      state: { clock: { day: 12 }, journey: { company: { cashCents: 45000, reputation: 14 }, tycoon: { history: [{ id: "g1" }] } } },
    },
    srcStore,
  );
  const parsed = backupCodec.parseAndValidateBackup(exported);
  assert.equal(parsed.schema, backupCodec.BACKUP_SCHEMA_V1);
  assert.equal(parsed.studioName, "Shonan Lantern Studio");
  assert.equal(parsed.studioSummary.officeLevel, 2);

  const dstStore = new MemoryStorage();
  const applied = backupCodec.applyStudioBackup(parsed, dstStore);
  assert.equal(applied.studioName, "Shonan Lantern Studio");
  assert.equal(JSON.parse(dstStore.getItem("sv_kamakura_story_v1")).discoveredFieldNotes[0], "fn_shrine_koi");
  assert.equal(dstStore.getItem("sv_kamakura_ema_wish_v1"), "10/10 Cozy Hit!");
});

test("backupCodec: strictly rejects malformed, corrupted, or wrong-schema payloads", () => {
  assert.throws(() => backupCodec.parseAndValidateBackup(""), /empty/i);
  assert.throws(() => backupCodec.parseAndValidateBackup("{not json"), /not valid JSON/i);
  assert.throws(() => backupCodec.parseAndValidateBackup(JSON.stringify({ schema: "wrong-v0" })), /Unrecognized/i);
  assert.throws(
    () => backupCodec.parseAndValidateBackup(JSON.stringify({ schema: backupCodec.BACKUP_SCHEMA_V1, studioName: "", localMeta: {} })),
    /studioName/i,
  );
  assert.throws(
    () =>
      backupCodec.parseAndValidateBackup(
        JSON.stringify({ schema: backupCodec.BACKUP_SCHEMA_V1, studioName: "Valid Studio", localMeta: "corrupted" }),
      ),
    /localMeta/i,
  );
  assert.throws(
    () =>
      backupCodec.parseAndValidateBackup(
        JSON.stringify({
          schema: backupCodec.BACKUP_SCHEMA_V1,
          studioName: "Valid Studio",
          localMeta: { storyState: [1, 2, 3] },
        }),
      ),
    /corrupted/i,
  );
});

// ============================================================================
// 5. Phase 3 & 4 — Awards Score Honesty & Ren's Coastal Jukebox
// ============================================================================
test("storyEngine: computeAwardBracket guarantees honest nominee scores & category tiers across 1..10", () => {
  for (let s = 1; s <= 10; s++) {
    const b = storyEngine.computeAwardBracket(s);
    assert.equal(b.playerScore, s);
    if (b.playerWins) {
      assert.ok(b.playerScore > b.meiScore, `Score ${s} won but did not beat Mei (${b.meiScore})`);
      assert.ok(b.playerScore > b.kuroScore, `Score ${s} won but did not beat Kurogane (${b.kuroScore})`);
    } else {
      assert.ok(b.meiScore > b.playerScore, `Score ${s} lost but Mei (${b.meiScore}) was not higher`);
    }
  }
  assert.match(storyEngine.computeAwardBracket(5).category, /Rising Indie/i);
  assert.match(storyEngine.computeAwardBracket(7).category, /Cozy Pixel Craft/i);
  assert.match(storyEngine.computeAwardBracket(9).category, /Game of the Year/i);
  assert.equal(storyEngine.computeAwardBracket(4).playerWins, false);
});

test("audio: Ren's Coastal Jukebox exposes 6 coastal tracks + Auto, toggles Music/SFX, and outputs 8 EQ bars", () => {
  memStorage.clear();
  assert.equal(audioMod.JUKEBOX_TRACKS.length, 7);
  const a = new audioMod.StudioAudio();
  assert.equal(a.getJukeboxTrack(), "auto");
  a.setScene("shrine");
  assert.equal(a.getEffectiveTrackId(), "shrine");

  a.setJukeboxTrack("lofi_rain");
  assert.equal(a.getJukeboxTrack(), "lofi_rain");
  assert.equal(a.getEffectiveTrackMeta().title, "Rainy Shoji Lo-Fi");

  a.setJukeboxTrack("midnight_boss");
  assert.equal(a.getEffectiveTrackMeta().title, "Midnight Pixel Boss");

  const eq = a.getEqLevels(1.25);
  assert.equal(eq.length, 8);
  assert.ok(eq.every((v) => v >= 0 && v <= 1));

  a.setMusicEnabled(false);
  assert.equal(a.isMusicEnabled(), false);
  a.setSfxEnabled(false);
  assert.equal(a.isSfxEnabled(), false);
});
