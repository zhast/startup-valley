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
const studioCrestUrl = compileModule("ui/studioCrest.ts", "studioCrest.mjs");
const kamakuraWorldDataUrl = compileModule("ui/story/kamakuraWorldData.ts", "kamakuraWorldData.mjs");
const storyStateUrl = compileModule("ui/story/storyState.ts", "storyState.mjs", {
  "../japaneseTheme": "./japaneseTheme.mjs",
  "../studioCrest": "./studioCrest.mjs",
  "./kamakuraWorldData": "./kamakuraWorldData.mjs",
});
const storyChaptersUrl = compileModule("ui/story/storyChapters.ts", "storyChapters.mjs", {
  "../japaneseTheme": "./japaneseTheme.mjs",
  "./storyState": "./storyState.mjs",
});
const seasonalChallengesUrl = compileModule("ui/story/seasonalChallenges.ts", "seasonalChallenges.mjs", {
  "./storyState": "./storyState.mjs",
});
const seasonPlannerUrl = compileModule("ui/story/seasonPlanner.ts", "seasonPlanner.mjs");
const storyEngineUrl = compileModule("ui/storyEngine.ts", "storyEngine.mjs", {
  "./story/kamakuraWorldData": "./kamakuraWorldData.mjs",
  "./story/storyState": "./storyState.mjs",
  "./story/storyChapters": "./storyChapters.mjs",
  "./story/seasonalChallenges": "./seasonalChallenges.mjs",
  "./story/seasonPlanner": "./seasonPlanner.mjs",
});
const japaneseThemeUrl = compileModule("ui/japaneseTheme.ts", "japaneseTheme.mjs", {
  "./storyEngine": "./storyEngine.mjs",
  "./studioCrest": "./studioCrest.mjs",
});
const boxArtUrl = compileModule("ui/boxArt.ts", "boxArt.mjs", {
  "./studioCrest": "./studioCrest.mjs",
});
const sceneDirectorUrl = compileModule("engine/sceneDirector.ts", "sceneDirector.mjs", {
  "../ui/storyEngine": "./storyEngine.mjs",
});
const postcardUrl = compileModule("ui/postcard.ts", "postcard.mjs", {
  "./boxArt": "./boxArt.mjs",
  "./storyEngine": "./storyEngine.mjs",
  "./studioCrest": "./studioCrest.mjs",
});
const scrapbookUrl = compileModule("ui/scrapbook.ts", "scrapbook.mjs");
const hudActionsUrl = compileModule("ui/hudActions.ts", "hudActions.mjs", {
  "./japaneseTheme": "./japaneseTheme.mjs",
  "./storyEngine": "./storyEngine.mjs",
});
const tabContextUrl = compileModule("ui/tabs/tabContext.ts", "tabContext.mjs");
const dialogueFlowsUrl = compileModule("ui/dialogueFlows.ts", "dialogueFlows.mjs", {
  "./japaneseTheme": "./japaneseTheme.mjs",
  "./storyEngine": "./storyEngine.mjs",
  "./tabs/tabContext": "./tabContext.mjs",
});
const hudChromeUrl = compileModule("ui/hudChrome.ts", "hudChrome.mjs", {
  "../engine/sceneDirector": "./sceneDirector.mjs",
  "./boxArt": "./boxArt.mjs",
  "./japaneseTheme": "./japaneseTheme.mjs",
  "./storyEngine": "./storyEngine.mjs",
  "./studioCrest": "./studioCrest.mjs",
  "./tabs/tabContext": "./tabContext.mjs",
});

const isoNav = await import(isoNavUrl);
const audioMod = await import(audioUrl);
const studioCrestMod = await import(studioCrestUrl);
const backupCodec = await import(backupCodecUrl);
const storyEngine = await import(storyEngineUrl);
const japaneseTheme = await import(japaneseThemeUrl);
await import(boxArtUrl);
const sceneDirector = await import(sceneDirectorUrl);
const postcardMod = await import(postcardUrl);
const scrapbookMod = await import(scrapbookUrl);
const hudActionsMod = await import(hudActionsUrl);
const dialogueFlowsMod = await import(dialogueFlowsUrl);
const hudChromeMod = await import(hudChromeUrl);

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
  assert.equal(parsed.schema, backupCodec.BACKUP_SCHEMA_V5);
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

// ============================================================================
// 6. Studio Decor, 3 CRT Genre Modes, Arcade Leaderboard, Scene Director & Postcard
// ============================================================================
test("studioDecor: evaluates unlocks for all 6 pixel decor items accurately", () => {
  memStorage.clear();
  assert.equal(storyEngine.STUDIO_DECOR_CATALOG.length, 6);
  const initial = storyEngine.evaluateStudioDecor({ shippedCount: 0, keepsakeCount: 0, ownedUpgradeIds: [] });
  assert.equal(initial.unlocked.length, 0);

  storyEngine.markChapterSeen(2);
  storyEngine.markChapterSeen(6);
  storyEngine.recordFieldNoteDiscovery("fn_1", "gaming:course");
  storyEngine.recordFieldNoteDiscovery("fn_2", "fitness:course");
  storyEngine.recordFieldNoteDiscovery("fn_3", "cooking:course");
  storyEngine.setNiboshiTreatsOwned(true);

  const all = storyEngine.evaluateStudioDecor({ shippedCount: 2, keepsakeCount: 2, ownedUpgradeIds: ["standing_desk"] });
  assert.equal(all.unlocked.length, 6);
  assert.equal(all.placed.length, 6);
});

test("studioDecor: toggleStudioDecor persists stored/placed state and survives backupCodec round-trip", () => {
  memStorage.clear();
  storyEngine.evaluateStudioDecor({ shippedCount: 1, keepsakeCount: 0, ownedUpgradeIds: ["standing_desk"] });
  const afterOff = storyEngine.toggleStudioDecor("wall_posters");
  assert.equal(afterOff, false);
  let res = storyEngine.evaluateStudioDecor({ shippedCount: 1, keepsakeCount: 0, ownedUpgradeIds: ["standing_desk"] });
  assert.equal(res.placed.includes("wall_posters"), false);
  assert.equal(res.placed.includes("mikan_lantern"), true);

  const exported = backupCodec.serializeStudioBackup({ studioName: "Decor Bay", state: {}, officeLevel: 2 }, memStorage);
  const dst = new MemoryStorage();
  backupCodec.applyStudioBackup(backupCodec.parseAndValidateBackup(exported), dst);
  const restored = JSON.parse(dst.getItem("sv_kamakura_story_v1"));
  assert.equal(restored.disabledDecor.includes("wall_posters"), true);
  assert.equal(restored.unlockedDecor.includes("mikan_lantern"), true);

  const afterOn = storyEngine.toggleStudioDecor("wall_posters");
  assert.equal(afterOn, true);
  res = storyEngine.evaluateStudioDecor({ shippedCount: 1, keepsakeCount: 0, ownedUpgradeIds: ["standing_desk"] });
  assert.equal(res.placed.includes("wall_posters"), true);
});

test("crtDemo: getCrtGenreMode maps all 6 Genres to ACTION, PUZZLE, or COZY RHYTHM", () => {
  assert.equal(storyEngine.getCrtGenreMode("course").id, "action");
  assert.equal(storyEngine.getCrtGenreMode("software").id, "action");
  assert.equal(storyEngine.getCrtGenreMode("template_pack").id, "puzzle");
  assert.equal(storyEngine.getCrtGenreMode("coaching").id, "puzzle");
  assert.equal(storyEngine.getCrtGenreMode("community").id, "rhythm");
  assert.equal(storyEngine.getCrtGenreMode("newsletter").id, "rhythm");
  assert.equal(storyEngine.getCrtGenreMode("template_pack").badge, "PUZZLE");
  assert.equal(storyEngine.getCrtGenreMode("community").badge, "COZY RHYTHM");
});

test("crtDemo: getArcadeLeaderboard merges shipped & Jam cartridges sorted descending by HI-SCORE", () => {
  memStorage.clear();
  storyEngine.recordCrtHighScore("g1", 120);
  storyEngine.recordCrtHighScore("jam_surf_d5", 340);
  storyEngine.recordCrtHighScore("g2", 90);
  const board = storyEngine.getArcadeLeaderboard(
    [
      { id: "g1", name: "Cat RPG", topicId: "gaming", typeId: "course", review: { score: 8 } },
      { id: "g2", name: "Tea Puzzle", topicId: "cooking", typeId: "template_pack", review: { score: 7 } },
      { id: "g3", name: "Unplayed Sim", topicId: "dating", typeId: "community", review: { score: 6 } },
    ],
    [
      {
        id: "jam_surf_d5",
        title: "Mikan Wave Dash DX",
        topicId: "fitness",
        typeId: "software",
        modifierLabel: "Surf Cat",
        crisisLabel: "FM Track",
        score: 9,
        shellId: "enoden",
        stickerId: "fps60",
        day: 5,
      },
    ],
  );
  assert.equal(board.length, 3);
  assert.equal(board[0].title, "Mikan Wave Dash DX");
  assert.equal(board[0].hiScore, 340);
  assert.equal(board[1].hiScore, 120);
  assert.equal(board[2].modeBadge, "PUZZLE");
});

test("sceneDirector: walk-off portals match Studio Tier 1, Tier 2, Town, Shrine, and Expo exits", () => {
  assert.equal(sceneDirector.findActivePortal("studio", 1, 602, 250)?.targetScene, "town");
  assert.equal(sceneDirector.findActivePortal("studio", 1, 300, 220), null);
  assert.equal(sceneDirector.findActivePortal("studio", 2, 180, 286)?.targetScene, "town");
  assert.equal(sceneDirector.findActivePortal("town", 1, 470, 182)?.targetScene, "shrine");
  const townPierPortal = sceneDirector.findActivePortal("town", 1, 196, 256);
  assert.equal(townPierPortal?.id, "town-to-expo");
  assert.equal(townPierPortal?.targetScene, "expo");
  assert.equal(townPierPortal?.autoEdge(180, 260), true);
  assert.equal(sceneDirector.findActivePortal("town", 1, 334, 216), null);
  assert.equal(sceneDirector.findActivePortal("town", 1, 200, 175), null);
  assert.equal(sceneDirector.findActivePortal("shrine", 1, 250, 275)?.targetScene, "town");
  assert.equal(sceneDirector.findActivePortal("expo", 1, 600, 270)?.targetScene, "town");
});

test("sceneDirector: selectWorldBanter computes collision-avoidance offsets for close speakers", () => {
  const pos = new Map([
    ["aoi", { x: 260, y: 210 }],
    ["mei", { x: 290, y: 222 }],
  ]);
  const sel = sceneDirector.selectWorldBanter("town", pos, 0);
  assert.ok(sel);
  assert.equal(sel.speakerA, "aoi");
  assert.equal(sel.speakerB, "mei");
  assert.ok(sel.offAX < 0 && sel.offBX > 0, "Expected horizontal separation for close speakers");
  assert.notEqual(sel.offAY, sel.offBY, "Expected vertical stagger for close speakers");
});

test("sceneDirector: afternoon visitor, desk bugs, work bubbles, and clock phases are deterministic", () => {
  const v = sceneDirector.selectAfternoonVisitor(4, 2);
  assert.equal(v.id, "aoi");
  assert.deepEqual(v.start, [178, 280]);
  assert.equal(sceneDirector.getDeskBugSpots(1, 5).length, 3);
  assert.equal(sceneDirector.getDeskBugSpots(2, 0).length, 0);
  assert.equal(sceneDirector.computeWorkBubbleKind("theo", 0, "even", 1), "code");
  assert.equal(sceneDirector.computeWorkBubbleKind("mira", 2, "even", 4), "bug");
  assert.equal(sceneDirector.phaseForMinute(760), "lunch");
  assert.equal(sceneDirector.moodForMinute(1080), "dusk");
});

test("sceneDirector: WorldBanterController delivers beat-1 immediately and beat-2 after delay", () => {
  const barks = [];
  const makeActor = (id, x, y) => ({
    x,
    y,
    faceToward() {},
    triggerBark(line) {
      barks.push(`${id}:${line}`);
      return line || "";
    },
  });
  const actors = new Map([
    ["aoi", makeActor("aoi", 260, 210)],
    ["mei", makeActor("mei", 340, 210)],
  ]);
  const ctrl = new sceneDirector.WorldBanterController();
  const res = ctrl.triggerNow("town", actors, false);
  assert.ok(res);
  assert.equal(barks.length, 1);
  ctrl.update(1.0, "town", actors);
  assert.equal(barks.length, 1);
  ctrl.update(1.2, "town", actors);
  assert.equal(barks.length, 2);
});

test("postcard: formatPostcardStampMeta formats Studio, Location, Festival Sky tag & safe PNG filename", () => {
  const meta = postcardMod.formatPostcardStampMeta({
    studioName: "Shonan Lantern Studio!",
    season: "summer",
    year: 2,
    day: 14,
    scene: "studio",
    tier: 2,
    motto: "Handmade pixel worlds.",
    festivalAtmosphere: "summer_fireworks",
  });
  assert.match(meta.headerLine, /SHONAN LANTERN STUDIO! — TWO-TIER OCEAN LOFT/);
  assert.match(meta.subLine, /SUMMER · YEAR 2 · DAY 14 · HANABI FIREWORKS/);
  assert.equal(meta.postmarkLine, "KAMAKURA BAY · Y2");
  assert.equal(meta.filename, "shonan-lantern-studio-y2-d14-postcard.png");
});

// ============================================================================
// 11. seasonalChallenges, backupCodec v3, scrapbook, teamMood & Studio Tour
// ============================================================================
test("seasonalChallenges: getChallengesForSeason returns 3 unique challenges per season (12 total)", () => {
  assert.equal(storyEngine.SEASONAL_CHALLENGES.length, 12);
  for (const s of storyEngine.SEASON_ORDER) {
    assert.equal(storyEngine.getChallengesForSeason(s).length, 3);
    assert.ok(storyEngine.SEASONAL_SEALS[s]?.postmarkWord);
  }
});

test("seasonalChallenges: evaluates Spring challenges & unlocks Spring Postmark Seal cleanly", () => {
  memStorage.clear();
  storyEngine.recordFieldNoteDiscovery("fn_studio_boat");
  storyEngine.recordFieldNoteDiscovery("fn_shrine_koi");
  storyEngine.claimRegionalGift("uji_matcha", 1);
  const giftRes = storyEngine.giveRegionalGift("uji_matcha", "mira");
  assert.equal(giftRes.loved, true);

  const rep = storyEngine.evaluateSeasonalChallenges({
    season: "spring",
    shippedCount: 1,
    hasZeroBugShip: true,
    discoveredCombos: 1,
    bestScore: 7,
    townDayTaken: false,
    expoBooked: false,
    officeLevel: 1,
    engineOwned: false,
    heartKeepsakes: 0,
    placedDecorCount: 1,
  });
  assert.equal(rep.completedCount, 3);
  assert.equal(rep.sealEarned, true);
  assert.equal(rep.newlyEarnedSeal, "spring");
  assert.ok(rep.earnedSeals.includes("spring"));
});

test("seasonalChallenges: preserves earned seals across seasons and unlocks Summer/Fall/Winter", () => {
  memStorage.clear();
  storyEngine.recordCrtHighScore("g1", 55);
  const sum = storyEngine.evaluateSeasonalChallenges({
    season: "summer",
    shippedCount: 1,
    hasZeroBugShip: false,
    discoveredCombos: 4,
    bestScore: 9,
    townDayTaken: true,
    expoBooked: false,
    officeLevel: 2,
    engineOwned: true,
    heartKeepsakes: 2,
    placedDecorCount: 3,
  });
  assert.equal(sum.sealEarned, true);
  assert.ok(sum.earnedSeals.includes("summer"));
  assert.ok(sum.earnedSeals.includes("fall"));
});

test("backupCodec: v3 round-trip preserves seasonal seals & scrapbook, and stays v1/v2 backwards-compatible", () => {
  memStorage.clear();
  storyEngine.recordFieldNoteDiscovery("fn_studio_boat");
  storyEngine.recordFieldNoteDiscovery("fn_shrine_koi");
  storyEngine.claimRegionalGift("uji_matcha", 1);
  storyEngine.giveRegionalGift("uji_matcha", "mira");
  storyEngine.evaluateSeasonalChallenges({
    season: "spring",
    shippedCount: 1,
    hasZeroBugShip: true,
    discoveredCombos: 2,
    bestScore: 8,
    townDayTaken: false,
    expoBooked: false,
    officeLevel: 1,
    engineOwned: false,
    heartKeepsakes: 0,
    placedDecorCount: 2,
  });
  scrapbookMod.pinScrapbookPhoto({
    thumbDataUrl: "data:image/jpeg;base64,/9j/4AAQ",
    caption: "Spring sakura over Kamakura",
    studioName: "Lantern Bay Works",
    season: "spring",
    year: 1,
    day: 4,
    locationName: "Kamakura Seaside Studio",
    motto: "Handmade pixel worlds.",
    filename: "lantern-y1-d4.png",
    earnedSeals: ["spring"],
  }, memStorage);

  const rawV3 = backupCodec.serializeStudioBackup(
    { studioName: "Lantern Bay Works", state: { clock: { day: 4 }, journey: { company: { cashCents: 25000, reputation: 12 }, tycoon: { history: [{}] } } }, officeLevel: 1 },
    memStorage,
  );
  const parsedV3 = backupCodec.parseAndValidateBackup(rawV3);
  assert.equal(parsedV3.schema, backupCodec.BACKUP_SCHEMA_V5);
  assert.equal(parsedV3.localMeta.scrapbook?.length, 1);

  const target = new MemoryStorage();
  backupCodec.applyStudioBackup(parsedV3, target);
  assert.equal(scrapbookMod.loadScrapbookPhotos(target).length, 1);

  // Backwards-compatibility check: v1 and v2 payloads without scrapbook must still parse & apply!
  for (const oldSchema of [backupCodec.BACKUP_SCHEMA_V1, backupCodec.BACKUP_SCHEMA_V2]) {
    const legacy = JSON.stringify({
      schema: oldSchema,
      exportedAt: "2026-01-01T00:00:00.000Z",
      studioName: "Legacy Kamakura",
      studioSummary: { day: 3, cashCents: 10000, fans: 4, shippedGames: 1, officeLevel: 1 },
      localMeta: { storyState: { seenChapters: [1] }, hearts: null, heartEvents: null, gameTitles: null, emaWish: "Ship great games!" },
    });
    const ok = backupCodec.parseAndValidateBackup(legacy);
    assert.equal(ok.schema, oldSchema);
    assert.equal(ok.studioName, "Legacy Kamakura");
  }
});

test("scrapbook: pin, edit caption, unpin, and cap cleanly at MAX_SCRAPBOOK_PHOTOS (6)", () => {
  memStorage.clear();
  let lastId = "";
  for (let i = 1; i <= 8; i++) {
    const { photo } = scrapbookMod.pinScrapbookPhoto({
      thumbDataUrl: `data:image/jpeg;base64,thumb${i}`,
      caption: `Memory #${i}`,
      studioName: "Shonan Studio",
      season: "summer",
      year: 1,
      day: i,
      locationName: "Enoshima Lantern Pier",
      festivalAtmosphere: "summer_fireworks",
      motto: "Pixel tide.",
      filename: `shot-${i}.png`,
    }, memStorage);
    lastId = photo.id;
  }
  const all = scrapbookMod.loadScrapbookPhotos(memStorage);
  assert.equal(all.length, scrapbookMod.MAX_SCRAPBOOK_PHOTOS);
  assert.equal(all[0].caption, "Memory #8");

  const edited = scrapbookMod.updateScrapbookCaption(lastId, "Hanabi night with the whole team!", memStorage);
  assert.equal(edited?.caption, "Hanabi night with the whole team!");
  assert.equal(scrapbookMod.loadScrapbookPhotos(memStorage)[0].caption, "Hanabi night with the whole team!");

  const afterUnpin = scrapbookMod.unpinScrapbookPhoto(lastId, memStorage);
  assert.equal(afterUnpin.length, 5);
});

test("scrapbook: gracefully handles localStorage quota errors without throwing", () => {
  const tightStorage = {
    val: null,
    getItem() { return this.val; },
    setItem(_k, v) {
      if (v.length > 350) throw new Error("QuotaExceededError");
      this.val = v;
    },
    removeItem() { this.val = null; },
  };
  const saved = scrapbookMod.saveScrapbookPhotos(
    [
      {
        id: "p1",
        thumbDataUrl: "data:image/jpeg;base64," + "A".repeat(400),
        caption: "Huge",
        studioName: "S",
        season: "spring",
        year: 1,
        day: 1,
        locationName: "Studio",
        festivalAtmosphere: "none",
        motto: "",
        filename: "p.png",
        earnedSeals: [],
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ],
    tightStorage,
  );
  assert.equal(saved, true);
  assert.equal(scrapbookMod.loadScrapbookPhotos(tightStorage).length, 0);
});

test("teamMood: computeTeamMemberMood prioritizes Needs Tea -> Inspired -> In the Zone -> Cozy", () => {
  const tea = storyEngine.computeTeamMemberMood({
    charId: "theo",
    isDeveloping: true,
    bugsCount: 3,
    crunchActive: false,
    townDayTaken: true,
    recentHitScore: 9,
    lovedGiftReceived: true,
    hearts: 4,
  });
  assert.equal(tea.id, "needs_tea");

  const inspired = storyEngine.computeTeamMemberMood({
    charId: "mira",
    isDeveloping: true,
    bugsCount: 0,
    crunchActive: false,
    townDayTaken: false,
    recentHitScore: 6,
    lovedGiftReceived: true,
    hearts: 2,
  });
  assert.equal(inspired.id, "inspired");

  const zone = storyEngine.computeTeamMemberMood({
    charId: "creative",
    isDeveloping: true,
    bugsCount: 1,
    crunchActive: false,
    townDayTaken: false,
    recentHitScore: 6,
    lovedGiftReceived: false,
    hearts: 1,
  });
  assert.equal(zone.id, "in_zone");

  const cozy = storyEngine.computeTeamMemberMood({
    charId: "mira",
    isDeveloping: false,
    bugsCount: 0,
    crunchActive: false,
    townDayTaken: false,
    recentHitScore: 6,
    lovedGiftReceived: false,
    hearts: 1,
  });
  assert.equal(cozy.id, "cozy");
});

test("sceneDirector: buildStudioTourStops returns 4 stops for Tier 1 & Tier 2 referencing decor & top game", () => {
  const t1 = sceneDirector.buildStudioTourStops(1, {
    studioName: "Shonan Lantern Studio",
    topGameTitle: "Mikan Wave Dash DX",
    topGameScore: 9,
    placedDecorIds: ["wall_posters", "lantern_garland", "desk_bonsai", "mikan_lantern"],
    niboshiOwned: true,
  });
  assert.equal(t1.length, 4);
  assert.match(t1[1].caption, /Mikan Wave Dash DX/);
  assert.match(t1[1].caption, /Gold Seal/);
  assert.match(t1[2].caption, /Sakura Desk Bonsai/);

  const t2 = sceneDirector.buildStudioTourStops(2, {
    studioName: "Shonan Lantern Studio",
    placedDecorIds: [],
  });
  assert.equal(t2.length, 4);
  assert.notEqual(t2[1].x, t1[1].x);
});

test("storyEngine: barrel re-exports chapters, world data, state, and seasonal challenges cleanly", () => {
  assert.equal(storyEngine.CHAPTER_CATALOG.length, 7);
  assert.equal(storyEngine.KAMAKURA_FIELD_NOTES.length, 12);
  assert.equal(storyEngine.REGIONAL_GIFTS.length, 5);
  assert.equal(storyEngine.STUDIO_DECOR_CATALOG.length, 6);
  assert.equal(typeof storyEngine.evaluateSeasonalChallenges, "function");
  assert.equal(typeof storyEngine.computeTeamMemberMood, "function");
});

test("postcard: formatPostcardStampMeta handles all 4 locations & Winter Snow Lanterns", () => {
  const town = postcardMod.formatPostcardStampMeta({
    studioName: "Kamakura Works",
    season: "winter",
    year: 3,
    day: 21,
    scene: "town",
    tier: 1,
    motto: "Cozy snow.",
    festivalAtmosphere: "winter_lanterns",
  });
  assert.match(town.headerLine, /KAMAKURA COASTAL LANE/);
  assert.match(town.subLine, /WINTER · YEAR 3 · DAY 21 · SNOW LANTERNS/);
  assert.equal(town.locationName, "Kamakura Coastal Lane");
});

// ============================================================================
// 12. Active-Build Phase, Theme Monitors, Matcha Ritual, Go & Talk, Franchises & Almanac
// ============================================================================
test("activeBuild: computeActiveBuildPhase maps Pre-Prod, Build, and Polish stages cleanly", () => {
  const pre = sceneDirector.computeActiveBuildPhase(0, 4, false);
  assert.equal(pre.stageIndex, 0);
  assert.equal(pre.stageLabel, "Pre-Prod");

  const pre3 = sceneDirector.computeActiveBuildPhase(0, 3, false);
  assert.equal(pre3.stageIndex, 0);
  assert.equal(pre3.stageLabel, "Pre-Prod");

  const day1of3 = sceneDirector.computeActiveBuildPhase(1, 3, false);
  assert.equal(day1of3.stageIndex, 1);
  assert.equal(day1of3.stageLabel, "Build");

  const day1of4 = sceneDirector.computeActiveBuildPhase(1, 4, false);
  assert.equal(day1of4.stageIndex, 1);
  assert.equal(day1of4.stageLabel, "Build");

  const mid = sceneDirector.computeActiveBuildPhase(2, 4, false);
  assert.equal(mid.stageIndex, 1);
  assert.equal(mid.stageLabel, "Build");

  const pol = sceneDirector.computeActiveBuildPhase(3, 4, false);
  assert.equal(pol.stageIndex, 2);
  assert.equal(pol.stageLabel, "Polish");

  const done = sceneDirector.computeActiveBuildPhase(1, 4, true);
  assert.equal(done.stageIndex, 2);
  assert.equal(done.pct, 100);
});

test("themeMonitors: getThemeMonitorPalette returns distinct palettes & motifs across themes", () => {
  const surf = sceneDirector.getThemeMonitorPalette("fitness");
  const cyber = sceneDirector.getThemeMonitorPalette("cyber");
  const dung = sceneDirector.getThemeMonitorPalette("gaming");
  const romance = sceneDirector.getThemeMonitorPalette("dating");
  assert.equal(surf.motif, "wave");
  assert.equal(cyber.motif, "neon");
  assert.equal(dung.motif, "torch");
  assert.equal(romance.motif, "petal");
  assert.notEqual(surf.glow, cyber.glow);
});

test("matchaRitual: evaluateWhiskTap scores Sweet Spot (3), Smooth (2), and Gentle (1)", () => {
  assert.equal(storyEngine.evaluateWhiskTap(0.50).points, 3);
  assert.equal(storyEngine.evaluateWhiskTap(0.60).points, 3);
  assert.equal(storyEngine.evaluateWhiskTap(0.74).points, 2);
  assert.equal(storyEngine.evaluateWhiskTap(0.05).points, 1);
});

test("matchaRitual: gradeMatchaRitual grades Silky/Warm/Rustic and grants Inspired", () => {
  const silky = storyEngine.gradeMatchaRitual([3, 3, 2]);
  assert.equal(silky.gradeTitle, "Silky Uji Microfoam!");
  assert.equal(silky.grantsInspired, true);

  const warm = storyEngine.gradeMatchaRitual([2, 2, 1]);
  assert.equal(warm.gradeTitle, "Warm Fragrant Matcha!");

  const rustic = storyEngine.gradeMatchaRitual([1, 1, 1]);
  assert.equal(rustic.gradeTitle, "Cozy Rustic Brew!");
});

test("matchaRitual: recordMatchaRitualCompleted persists daily state and unlocks Inspired mood", () => {
  memStorage.clear();
  assert.equal(storyEngine.hasMatchaInspiredToday(3), false);
  storyEngine.recordMatchaRitualCompleted(3);
  assert.equal(storyEngine.hasMatchaInspiredToday(3), true);
  assert.equal(storyEngine.hasMatchaInspiredToday(4), false);

  const mood = storyEngine.computeTeamMemberMood({
    charId: "mira",
    isDeveloping: true,
    bugsCount: 0,
    crunchActive: false,
    townDayTaken: false,
    recentHitScore: 5,
    lovedGiftReceived: false,
    hearts: 1,
    matchaInspiredToday: true,
  });
  assert.equal(mood.id, "inspired");
  assert.match(mood.tip, /Uji matcha/i);
});

test("worldMap: getNpcLiveActivity returns live contextual labels across all 4 scenes", () => {
  assert.equal(japaneseTheme.getNpcLiveActivity("theo", "studio", 600, true), "Coding at Desk");
  assert.equal(japaneseTheme.getNpcLiveActivity("mira", "studio", 760, true), "Sipping Veranda Tea");
  assert.equal(japaneseTheme.getNpcLiveActivity("aoi", "town", 600, false), "Curating Cartridges");
  assert.equal(japaneseTheme.getNpcLiveActivity("kenji", "shrine", 600, false), "Sketching at Shrine");
  assert.equal(japaneseTheme.getNpcLiveActivity("mei", "expo", 600, false), "Testing Pier CRT");
  assert.equal(japaneseTheme.getNpcLiveActivity("haru", "studio", 600, false), "Pouring Matcha");
});

test("franchises: groupFranchiseLineages groups sequels, revenue & peak score accurately", () => {
  memStorage.clear();
  japaneseTheme.saveCustomGameTitle("g1", "Kamakura Cat Bakery");
  japaneseTheme.saveCustomGameTitle("g2", "Kamakura Cat Bakery II");
  japaneseTheme.saveCustomGameTitle("g3", "Shonan Wave Quest");
  const lineages = storyEngine.groupFranchiseLineages([
    { id: "g1", topicId: "cooking", typeId: "course", salesCents: 45000, review: { score: 8 } },
    { id: "g2", topicId: "cooking", typeId: "course", salesCents: 82000, review: { score: 9 }, sequel: { isSequel: true } },
    { id: "g3", topicId: "fitness", typeId: "template_pack", salesCents: 31000, review: { score: 7 } },
  ]);
  assert.equal(lineages.length, 2);
  assert.equal(lineages[0].baseTitle, "Kamakura Cat Bakery");
  assert.equal(lineages[0].titleCount, 2);
  assert.equal(lineages[0].isSeries, true);
  assert.equal(lineages[0].totalRevenueCents, 127000);
  assert.equal(lineages[0].peakScore, 9);
  assert.equal(lineages[1].isSeries, false);
});

test("almanac: buildYearAlmanacData assembles Top Cartridge, Closest Friend, Seals & Featured Photo", () => {
  memStorage.clear();
  storyEngine.recordFieldNoteDiscovery("fn_studio_boat");
  storyEngine.recordFieldNoteDiscovery("fn_shrine_koi");
  storyEngine.claimRegionalGift("uji_matcha", 1);
  storyEngine.giveRegionalGift("uji_matcha", "mira");
  storyEngine.evaluateSeasonalChallenges({
    season: "spring",
    shippedCount: 1,
    hasZeroBugShip: true,
    discoveredCombos: 2,
    bestScore: 9,
    townDayTaken: false,
    expoBooked: false,
    officeLevel: 1,
    engineOwned: false,
    heartKeepsakes: 0,
    placedDecorCount: 2,
  });

  japaneseTheme.saveCustomGameTitle("p1", "Kamakura Cat Bakery");
  const almanac = storyEngine.buildYearAlmanacData({
    studioName: "Shonan Lantern Studio",
    year: 1,
    day: 28,
    fans: 42,
    history: [
      { id: "p1", topicId: "cooking", typeId: "course", salesCents: 95000, review: { score: 9 } },
    ],
    friends: [
      { id: "haru", name: "Haru", hearts: 2 },
      { id: "mira", name: "Mina", hearts: 4 },
    ],
    featuredPhoto: {
      thumbDataUrl: "data:image/jpeg;base64,abc",
      caption: "Hanabi night!",
      locationName: "Kamakura Seaside Studio",
      year: 1,
      day: 28,
    },
  });
  assert.equal(almanac.topGame?.title, "Kamakura Cat Bakery");
  assert.equal(almanac.topGame?.score, 9);
  assert.equal(almanac.closestFriend?.id, "mira");
  assert.equal(almanac.closestFriend?.hearts, 4);
  assert.ok(almanac.earnedSeals.includes("spring"));
  assert.equal(almanac.featuredPhoto?.caption, "Hanabi night!");
});

test("almanac: falls back cleanly to Jam Cartridge when no regular game shipped yet", () => {
  memStorage.clear();
  storyEngine.recordJamCartridge({
    id: "jam_1",
    title: "Mikan Wave Dash DX",
    topicId: "fitness",
    typeId: "course",
    score: 9,
    shellId: "enoden",
    stickerId: "indie",
    day: 5,
  });
  const almanac = storyEngine.buildYearAlmanacData({
    studioName: "Fresh Coast",
    year: 1,
    day: 5,
    fans: 5,
    history: [],
    friends: [{ id: "haru", name: "Haru", hearts: 1 }],
  });
  assert.equal(almanac.topGame?.title, "Mikan Wave Dash DX");
  assert.equal(almanac.shippedCount, 0);
});

test("audio: StudioAudio exposes playWhiskSwish and playTramBell safely offline", () => {
  const audio = new audioMod.StudioAudio();
  assert.doesNotThrow(() => audio.playWhiskSwish(true));
  assert.doesNotThrow(() => audio.playWhiskSwish(false));
  assert.doesNotThrow(() => audio.playTramBell());
});

test("backupCodec: v3 round-trip preserves matchaRitualDay alongside seasonal seals & scrapbook", () => {
  memStorage.clear();
  storyEngine.recordMatchaRitualCompleted(7);
  const raw = backupCodec.serializeStudioBackup(
    { studioName: "Tea Studio", state: { clock: { day: 7 }, journey: { company: { cashCents: 12000, reputation: 8 }, tycoon: { history: [] } } }, officeLevel: 1 },
    memStorage,
  );
  const parsed = backupCodec.parseAndValidateBackup(raw);
  const target = new MemoryStorage();
  backupCodec.applyStudioBackup(parsed, target);
  const restoredStory = JSON.parse(target.getItem("sv_kamakura_story_v1") || "{}");
  assert.equal(restoredStory.matchaRitualDay, 7);
});

// ============================================================================
// 13. Morning Gazette, Bubble Stagger, Wardrobe/Crest, Post-Mortem & CRT Medals
// ============================================================================
test("gazette: buildMorningGazetteData builds dynamic launch/trend headlines & 5 daily checklist items", () => {
  memStorage.clear();
  const g1 = storyEngine.buildMorningGazetteData({
    studioName: "Kamakura Lantern Works",
    day: 4,
    season: "spring",
    seasonLabel: "Spring 4 · Year 1",
    weather: "sunny",
    trendingTopics: ["Ramen & Café", "Coastal Surfing"],
    rivalTopicName: "Pixel Dungeon",
    latestLaunch: { title: "Kamakura Cat Bakery", score: 9 },
    seasonalDone: 1,
    seasonalTotal: 3,
    seasonalSealEarned: false,
    mail: { from: "Aoi", subject: "Sold Out!", body: "Cartridges flew off the shelves!", day: 4 },
  });
  assert.equal(g1.editionNum, 4);
  assert.match(g1.headline, /Kamakura Cat Bakery/);
  assert.match(g1.headline, /9\/10/);
  assert.equal(g1.checklist.length, 5);
  assert.equal(g1.checklist.every((c) => !c.done), true);
  assert.equal(g1.mail?.from, "Aoi");

  // Also test non-launch trend/rival headline
  const g2 = storyEngine.buildMorningGazetteData({
    studioName: "Kamakura Lantern Works",
    day: 2,
    season: "summer",
    seasonLabel: "Summer 2 · Year 1",
    weather: "rain",
    trendingTopics: ["Coastal Surfing"],
    rivalTopicName: "Cyber Tokyo",
    seasonalDone: 0,
    seasonalTotal: 3,
    seasonalSealEarned: false,
    mail: null,
  });
  assert.match(g2.headline, /Coastal Surfing|Kitsune Softworks/i);
  assert.match(g2.weatherLabel, /Rain/);
});

test("gazette: marks matcha, gift token, and seasonal challenges done accurately", () => {
  memStorage.clear();
  storyEngine.recordMatchaRitualCompleted(5);
  storyEngine.claimRegionalGift("uji_matcha", 5);
  storyEngine.giveRegionalGift("uji_matcha", "mira");
  const g = storyEngine.buildMorningGazetteData({
    studioName: "Lantern Bay",
    day: 5,
    season: "spring",
    seasonLabel: "Spring 5 · Year 1",
    weather: "breeze",
    trendingTopics: ["Ramen & Café"],
    seasonalDone: 3,
    seasonalTotal: 3,
    seasonalSealEarned: true,
    mail: null,
  });
  const byId = Object.fromEntries(g.checklist.map((i) => [i.id, i]));
  assert.equal(byId.matcha.done, true);
  assert.equal(byId.gift.done, true);
  assert.equal(byId.seasonal.done, true);
});

test("bubbleStagger: computeStaggeredBubblePos separates nearby simultaneous bubbles into clean lanes", () => {
  const existing = [];
  const p0 = sceneDirector.computeStaggeredBubblePos(260, 180, existing, 32);
  existing.push(p0);
  const p1 = sceneDirector.computeStaggeredBubblePos(262, 181, existing, 32);
  existing.push(p1);
  const p2 = sceneDirector.computeStaggeredBubblePos(261, 180, existing, 32);
  assert.equal(p0.x, 260);
  assert.equal(p0.y, 180);
  // Subsequent nearby bubbles must shift vertically/horizontally so they never stack on top of p0
  assert.notEqual(p1.y, p0.y);
  assert.notEqual(p2.y, p1.y);
  assert.ok(p2.y < p1.y && p1.y < p0.y);

  // Far-away bubble stays untouched
  const far = sceneDirector.computeStaggeredBubblePos(480, 210, existing, 32);
  assert.equal(far.x, 480);
  assert.equal(far.y, 210);
});

test("studioCrest: remapFounderJacketRgb swaps only blue jacket pixels while preserving skin, hair & outlines", () => {
  // Blue jacket pixel: (62, 92, 138)
  const matchaJacket = studioCrestMod.remapFounderJacketRgb(62, 92, 138, "matcha");
  assert.ok(matchaJacket[1] > matchaJacket[2], "Matcha jacket should be green-dominant");
  assert.ok(matchaJacket[1] > matchaJacket[0], "Matcha jacket should be green-dominant over red");

  const persimmonJacket = studioCrestMod.remapFounderJacketRgb(62, 92, 138, "persimmon");
  assert.ok(persimmonJacket[0] > persimmonJacket[2] + 40, "Persimmon jacket should be warm orange-red");

  // Default indigo leaves pixels unchanged
  const indigoSame = studioCrestMod.remapFounderJacketRgb(62, 92, 138, "indigo");
  assert.deepEqual(indigoSame, [62, 92, 138]);

  // Skin pixel (235, 190, 155), dark outline (32, 24, 20), cream shirt (240, 232, 215) must stay untouched!
  assert.deepEqual(studioCrestMod.remapFounderJacketRgb(235, 190, 155, "sakura"), [235, 190, 155]);
  assert.deepEqual(studioCrestMod.remapFounderJacketRgb(32, 24, 20, "matcha"), [32, 24, 20]);
  assert.deepEqual(studioCrestMod.remapFounderJacketRgb(240, 232, 215, "persimmon"), [240, 232, 215]);
});

test("studioCrest: renderStudioCrestDataUrl renders crisp data URLs for all 6 studio crests", () => {
  assert.equal(studioCrestMod.STUDIO_CRESTS.length, 6);
  assert.equal(studioCrestMod.FOUNDER_OUTFITS.length, 4);
  for (const crest of studioCrestMod.STUDIO_CRESTS) {
    const url = studioCrestMod.renderStudioCrestDataUrl(crest.id);
    assert.ok(url.startsWith("data:image/"), `Crest ${crest.id} must produce a data:image URL`);
    assert.ok(url.length > 60);
  }
});

test("wardrobe & crest: get/setFounderOutfit and get/setStudioCrest persist cleanly", () => {
  memStorage.clear();
  assert.equal(storyEngine.getFounderOutfit(), "indigo");
  assert.equal(storyEngine.getStudioCrest(), "lantern");
  storyEngine.setFounderOutfit("persimmon");
  storyEngine.setStudioCrest("mikan");
  assert.equal(storyEngine.getFounderOutfit(), "persimmon");
  assert.equal(storyEngine.getStudioCrest(), "mikan");
});

test("backupCodec: v4 round-trip preserves founderOutfit & studioCrest and accepts v1/v2/v3 legacy payloads", () => {
  memStorage.clear();
  storyEngine.setFounderOutfit("matcha");
  storyEngine.setStudioCrest("wave");
  const raw = backupCodec.serializeStudioBackup(
    { studioName: "Wave Crest Works", state: { clock: { day: 6 }, journey: { company: { cashCents: 30000, reputation: 15 }, tycoon: { history: [] } } }, officeLevel: 1 },
    memStorage,
  );
  const parsed = backupCodec.parseAndValidateBackup(raw);
  assert.equal(parsed.schema, backupCodec.BACKUP_SCHEMA_V5);

  const target = new MemoryStorage();
  backupCodec.applyStudioBackup(parsed, target);
  const restoredStory = JSON.parse(target.getItem("sv_kamakura_story_v1") || "{}");
  assert.equal(restoredStory.founderOutfit, "matcha");
  assert.equal(restoredStory.studioCrest, "wave");

  // v3 legacy payload must still parse cleanly
  const legacyV3 = JSON.stringify({
    schema: backupCodec.BACKUP_SCHEMA_V3,
    exportedAt: "2026-01-01T00:00:00.000Z",
    studioName: "Legacy v3 Studio",
    studioSummary: { day: 4, cashCents: 18000, fans: 6, shippedGames: 1, officeLevel: 1 },
    localMeta: { storyState: { seenChapters: [1, 2] }, hearts: null, heartEvents: null, gameTitles: null, emaWish: "" },
  });
  const okV3 = backupCodec.parseAndValidateBackup(legacyV3);
  assert.equal(okV3.schema, backupCodec.BACKUP_SCHEMA_V3);
  assert.equal(okV3.studioName, "Legacy v3 Studio");
});

test("postMortem: computeLaunchPostMortem rewards clean 9+ Gold Foil Trend hits with celebratory Mina tip", () => {
  const pm = japaneseTheme.computeLaunchPostMortem(
    { topicId: "cooking", typeId: "course", fit: "great", design: 14, tech: 10, hype: 11, bugs: 0, review: { score: 9 } },
    { trendTopicIds: ["cooking"], rivalTopicId: "gaming" },
  );
  assert.equal(pm.pills.length, 4);
  const byId = Object.fromEntries(pm.pills.map((p) => [p.id, p]));
  assert.equal(byId.fit.tone, "great");
  assert.equal(byId.polish.tone, "great");
  assert.match(byId.polish.value, /0 Bugs Clean/);
  assert.equal(byId.market.tone, "great");
  assert.match(byId.market.value, /\+20% Trend/);
  assert.match(pm.minaTip, /Gold Foil/i);
});

test("postMortem: computeLaunchPostMortem flags bugs & Rival clashes with targeted Mina tips", () => {
  const buggy = japaneseTheme.computeLaunchPostMortem(
    { topicId: "gaming", typeId: "software", fit: "great", design: 8, tech: 9, hype: 6, bugs: 2, review: { score: 6 } },
    { trendTopicIds: ["cooking"], rivalTopicId: "gaming" },
  );
  const byBug = Object.fromEntries(buggy.pills.map((p) => [p.id, p]));
  assert.equal(byBug.polish.tone, "danger");
  assert.equal(byBug.market.tone, "danger");
  assert.match(buggy.minaTip, /2 remaining bugs/i);

  const rivalHit = japaneseTheme.computeLaunchPostMortem(
    { topicId: "gaming", typeId: "software", fit: "great", design: 12, tech: 12, hype: 10, bugs: 0, review: { score: 7 } },
    { trendTopicIds: ["cooking"], rivalTopicId: "gaming" },
  );
  assert.match(rivalHit.minaTip, /Kitsune Softworks/i);
});

test("crtMedals: getCrtMedalTier maps Bronze (30+), Silver (60+), Gold (100+) and null (<30)", () => {
  assert.equal(storyEngine.getCrtMedalTier(0), null);
  assert.equal(storyEngine.getCrtMedalTier(29), null);
  assert.equal(storyEngine.getCrtMedalTier(30)?.id, "bronze");
  assert.equal(storyEngine.getCrtMedalTier(59)?.id, "bronze");
  assert.equal(storyEngine.getCrtMedalTier(60)?.id, "silver");
  assert.equal(storyEngine.getCrtMedalTier(99)?.id, "silver");
  assert.equal(storyEngine.getCrtMedalTier(100)?.id, "gold");
  assert.equal(storyEngine.getCrtMedalTier(240)?.id, "gold");
});

test("audio: StudioAudio exposes playCatPlayChirp safely offline", () => {
  const audio = new audioMod.StudioAudio();
  assert.doesNotThrow(() => audio.playCatPlayChirp());
});

// ============================================================================
// 14. Pitch Readiness, Launch-Day Bunting, Ledger Highlights, Enoden Poster & Shortcut Hygiene
// ============================================================================
test("pitchReadiness: PITCH_FOCUS_PILLS exposes 4 exact authoritative tycoon focus IDs", () => {
  assert.equal(storyEngine.PITCH_FOCUS_PILLS.length, 4);
  assert.deepEqual(
    storyEngine.PITCH_FOCUS_PILLS.map((p) => p.id),
    ["balanced", "design", "tech", "hype"],
  );
});

test("pitchReadiness: computeTeamCraftReadiness aggregates staff totals, inspired count, engine & trend synergy", () => {
  const res = storyEngine.computeTeamCraftReadiness({
    staff: [
      { id: "founder", hired: true, design: 2, tech: 2, hype: 2 },
      { id: "mira", hired: true, design: 4, tech: 2, hype: 1 },
      { id: "theo", hired: false, design: 1, tech: 5, hype: 3 },
    ],
    inspiredCount: 2,
    engineId: "kuma2d",
    discoveredFit: "great",
    isFavored: true,
    isRivalTopic: false,
  });
  assert.equal(res.teamCount, 2);
  assert.equal(res.totalDesign, 6);
  assert.equal(res.totalTech, 4);
  assert.equal(res.totalHype, 3);
  assert.equal(res.inspiredCount, 2);
  assert.equal(res.engineLabel, "Kuma2D (+1 Score)");
  assert.equal(res.synergyTone, "great");
  assert.match(res.synergyLabel, /Great.*\+20%/);
});

test("pitchReadiness: computeTeamCraftReadiness flags Rival Clash and Rumor Hint accurately", () => {
  const rival = storyEngine.computeTeamCraftReadiness({
    staff: [{ id: "founder", hired: true, design: 2, tech: 2, hype: 2 }],
    isRivalTopic: true,
  });
  assert.equal(rival.synergyTone, "danger");
  assert.match(rival.synergyLabel, /Rival/);

  const rumor = storyEngine.computeTeamCraftReadiness({
    staff: [{ id: "founder", hired: true, design: 2, tech: 2, hype: 2 }],
    isRumored: true,
  });
  assert.equal(rumor.synergyTone, "amber");
  assert.match(rumor.synergyLabel, /Rumor/);
});

test("launchDay: getActiveLaunchProduct detects live released game vs complete/developing entries", () => {
  assert.equal(storyEngine.getActiveLaunchProduct([]), null);
  assert.equal(storyEngine.getActiveLaunchProduct([{ id: "p1", status: "complete" }]), null);
  const live = storyEngine.getActiveLaunchProduct([
    { id: "p1", status: "complete" },
    { id: "p2", status: "released", topicId: "cooking" },
  ]);
  assert.equal(live?.id, "p2");
});

test("launchDay: buildCharacterDialogue surfaces Launch-Day excitement barks for Kaito, Aoi & Haru", () => {
  const baseCtx = {
    activeGameName: null,
    liveSellingTitle: "Kamakura Cat Bakery",
    bugsRemaining: 0,
    lastScore: 8,
    lastGameName: "Kamakura Cat Bakery",
    season: "spring",
    weather: "sunny",
    mood: "afternoon",
    isLunch: false,
    hearts: 2,
  };
  assert.match(japaneseTheme.buildCharacterDialogue("kaito", baseCtx), /Kamakura Cat Bakery/);
  assert.match(japaneseTheme.buildCharacterDialogue("aoi", baseCtx), /Kamakura Cat Bakery/);
  assert.match(japaneseTheme.buildCharacterDialogue("haru", baseCtx), /Kamakura Cat Bakery/);
});

test("dayLedger: buildDayHighlights assembles compact ritual & launch highlight chips cleanly", () => {
  const chips = storyEngine.buildDayHighlights({
    day: 5,
    matchaDone: true,
    giftGivenToday: true,
    fieldNotesTotal: 3,
    earnedSealsCount: 2,
    activeLaunchTitle: "Kamakura Cat Bakery",
  });
  assert.equal(chips.length, 5);
  assert.ok(chips.some((c) => c.label.includes("Kamakura Cat Bakery")));
  assert.ok(chips.some((c) => c.label.includes("Matcha")));
  assert.ok(chips.some((c) => c.label.includes("Coastal Gift")));
  assert.ok(chips.some((c) => c.label.includes("3/12 Field Notes")));
  assert.ok(chips.some((c) => c.label.includes("2 Seasonal Seals")));
});

test("enodenPoster: formatEnodenPosterMeta generates safe PNG filename, railway edition line & cartridge caption", () => {
  const meta = postcardMod.formatEnodenPosterMeta({
    studioName: "Shonan Lantern Studio",
    year: 2,
    day: 14,
    season: "fall",
    motto: "Unbought, Unrushed, Unbeatable on the Bay.",
    topGame: { title: "Kamakura Cat Bakery", topicId: "cooking", typeId: "course", score: 9 },
  });
  assert.equal(meta.filename, "shonan-lantern-studio-enoden-poster-y2.png");
  assert.match(meta.titleLine, /SHONAN LANTERN STUDIO.*ENODEN LINE/);
  assert.match(meta.editionLine, /AUTUMN.*YEAR 2/);
  assert.match(meta.caption, /Kamakura Cat Bakery/);
});

test("enodenPoster: pinned Enoden poster integrates cleanly into Kamakura Photo Scrapbook", () => {
  memStorage.clear();
  const meta = postcardMod.formatEnodenPosterMeta({
    studioName: "Lantern Bay",
    year: 1,
    day: 6,
    season: "spring",
    motto: "Handmade pixel worlds.",
    topGame: { title: "Tide Rider Quest", topicId: "fitness", typeId: "course", score: 8 },
  });
  const { photos } = scrapbookMod.pinScrapbookPhoto(
    {
      thumbDataUrl: "data:image/jpeg;base64,/9j/enodenposter",
      caption: meta.caption,
      studioName: "Lantern Bay",
      season: "spring",
      year: 1,
      day: 6,
      locationName: "Enoden Coastal Line",
      motto: "Handmade pixel worlds.",
      filename: meta.filename,
      earnedSeals: ["spring"],
    },
    memStorage,
  );
  assert.equal(photos.length, 1);
  assert.equal(photos[0].locationName, "Enoden Coastal Line");
  assert.match(photos[0].caption, /Tide Rider Quest/);
});

test("shortcutHygiene: shouldAllowGlobalShortcut blocks hotkeys while typing or inside modals/CRT/dialogue while allowing Escape", () => {
  // Normal world play allows global hotkeys
  assert.equal(
    storyEngine.shouldAllowGlobalShortcut({ key: "g", targetTag: "BODY", modalOpen: false, dialogueOpen: false, crtOpen: false }),
    true,
  );
  assert.equal(
    storyEngine.shouldAllowGlobalShortcut({ key: "1", targetTag: "BODY", modalOpen: false, dialogueOpen: false, crtOpen: false }),
    true,
  );
  // Typing in INPUT / TEXTAREA / SELECT / contentEditable blocks all shortcuts including Escape
  assert.equal(
    storyEngine.shouldAllowGlobalShortcut({ key: "g", targetTag: "INPUT", modalOpen: false, dialogueOpen: false, crtOpen: false }),
    false,
  );
  assert.equal(
    storyEngine.shouldAllowGlobalShortcut({ key: " ", targetTag: "TEXTAREA", modalOpen: false, dialogueOpen: false, crtOpen: false }),
    false,
  );
  // Active modal / dialogue / CRT blocks 1-4, G, M, J, T, P, Space, but ALLOWS Escape!
  for (const key of ["1", "2", "3", "4", "g", "m", "j", "t", "p", " ", "z"]) {
    assert.equal(
      storyEngine.shouldAllowGlobalShortcut({ key, targetTag: "BODY", modalOpen: true, dialogueOpen: false, crtOpen: false }),
      false,
      `Key "${key}" should be blocked while modal is open`,
    );
    assert.equal(
      storyEngine.shouldAllowGlobalShortcut({ key, targetTag: "BODY", modalOpen: false, dialogueOpen: false, crtOpen: true }),
      false,
      `Key "${key}" should be blocked while CRT is open`,
    );
  }
  assert.equal(
    storyEngine.shouldAllowGlobalShortcut({ key: "Escape", targetTag: "BODY", modalOpen: true, dialogueOpen: false, crtOpen: false }),
    true,
  );
  // Modifier chords (Cmd/Ctrl/Alt) are ignored
  assert.equal(
    storyEngine.shouldAllowGlobalShortcut({ key: "p", metaKey: true, targetTag: "BODY", modalOpen: false, dialogueOpen: false, crtOpen: false }),
    false,
  );
});

// ============================================================================
// 15. Post-Wake Parity Regression Tests (Normal Wake vs Wake & Read Gazette)
// ============================================================================
function createWakeTestHarness(opts = {}) {
  const calls = [];
  let modalOpen = Boolean(opts.startModalOpen);
  let dialogueOpen = false;
  const afterClosedQueue = [];
  const deferredQueue = [];
  const host = {
    state: {
      journey: {
        tycoon: {
          developing: opts.developing ?? { id: "dev1", devDays: 1, ready: false },
          history: opts.history ?? [{ id: "g1", review: { score: 8 } }],
          calendar: opts.calendar ?? { year: 1, nextEvent: null },
        },
      },
    },
    app: {
      burstDailySalesCelebration(delta, title) {
        calls.push({ op: "salesBurst", delta, title });
      },
    },
    modals: {
      scheduleAfterAllClosed(fn) {
        if (!modalOpen) fn();
        else afterClosedQueue.push(fn);
      },
    },
    isAnyModalOpen: () => modalOpen,
    isDialogueOpen: () => dialogueOpen,
    checkCareerMilestones(show) {
      calls.push({ op: "milestones", show });
      return 1;
    },
    openAwardsCeremony(_p, mark) {
      calls.push({ op: "awards", mark });
      modalOpen = true;
      return true;
    },
    maybeTriggerStoryChapter() {
      calls.push({ op: "story" });
      if (opts.storyOpensDialogue) dialogueOpen = true;
      return Boolean(opts.storyTriggered ?? opts.storyOpensDialogue);
    },
    openMidBuildSparkCard(force) {
      calls.push({ op: "spark", force });
      return true;
    },
    openMorningGazette() {
      calls.push({ op: "gazette" });
      modalOpen = true;
    },
    toast(msg) {
      calls.push({ op: "toast", msg });
    },
  };

  return {
    host,
    calls,
    setModalOpen(v) {
      modalOpen = v;
    },
    closeAllModals() {
      modalOpen = false;
      const list = afterClosedQueue.splice(0, afterClosedQueue.length);
      for (const fn of list) fn();
    },
    schedule: (fn) => deferredQueue.push(fn),
    flushDeferred() {
      const list = deferredQueue.splice(0, deferredQueue.length);
      for (const fn of list) fn();
    },
  };
}

test("postWake: Wake Up — Start Day X runs sales celebration, milestones, story & spark exactly once", () => {
  const h = createWakeTestHarness();
  const wake = hudActionsMod.createPostWakeOrchestrator({
    nextDay: 4,
    studioName: "Shonan Studio",
    tycoon: h.host.state.journey.tycoon,
    cashDelta: 42000,
    liveLaunchTitle: "Kamakura Cat Bakery",
    host: h.host,
    schedule: h.schedule,
    getStoryState: () => ({ annualAwardYearsSeen: [] }),
  });

  wake.wakeNormal();
  // Calling twice must be idempotent (never duplicate sales burst or post-wake checks!)
  wake.wakeNormal();
  h.flushDeferred();

  assert.equal(wake.hasRunPostWakeChecks(), true);
  assert.equal(h.calls.filter((c) => c.op === "salesBurst").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "milestones").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "story").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "spark").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "gazette").length, 0);
});

test("postWake: Wake Up & Read Gazette runs identical post-wake checks exactly once AFTER Gazette closes", () => {
  const h = createWakeTestHarness({ startModalOpen: true });
  const wake = hudActionsMod.createPostWakeOrchestrator({
    nextDay: 4,
    studioName: "Shonan Studio",
    tycoon: h.host.state.journey.tycoon,
    cashDelta: 42000,
    liveLaunchTitle: "Kamakura Cat Bakery",
    host: h.host,
    schedule: h.schedule,
    getStoryState: () => ({ annualAwardYearsSeen: [] }),
  });

  wake.wakeAndReadGazette();
  // While Gazette is still open, post-wake checks must NOT prematurely interrupt or run!
  h.flushDeferred();
  assert.equal(wake.hasRunPostWakeChecks(), false);
  assert.equal(h.calls.filter((c) => c.op === "gazette").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "salesBurst").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "milestones").length, 0);

  // Now close Gazette back to studio -> post-wake checks fire cleanly once!
  h.closeAllModals();
  h.flushDeferred();
  assert.equal(wake.hasRunPostWakeChecks(), true);
  assert.equal(h.calls.filter((c) => c.op === "milestones").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "story").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "spark").length, 1);

  // Closing again or calling wakeNormal afterward must NEVER duplicate checks!
  h.closeAllModals();
  wake.wakeNormal();
  h.flushDeferred();
  assert.equal(h.calls.filter((c) => c.op === "milestones").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "story").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "spark").length, 1);
});

test("postWake: Wake Up & Read Gazette triggers Year-End Awards cleanly AFTER Gazette closes without clobbering", () => {
  const h = createWakeTestHarness({
    startModalOpen: true,
    calendar: { year: 2, nextEvent: { id: "festival" } },
  });
  const wake = hudActionsMod.createPostWakeOrchestrator({
    nextDay: 29,
    studioName: "Shonan Studio",
    tycoon: h.host.state.journey.tycoon,
    cashDelta: 0,
    liveLaunchTitle: null,
    host: h.host,
    schedule: h.schedule,
    getStoryState: () => ({ annualAwardYearsSeen: [1] }),
  });

  wake.wakeAndReadGazette();
  h.flushDeferred();
  assert.equal(h.calls.filter((c) => c.op === "awards").length, 0);

  h.closeAllModals();
  h.flushDeferred();
  assert.equal(h.calls.filter((c) => c.op === "milestones").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "awards").length, 1);
  // Year-End Awards returns early so story/spark don't stack on top of the Awards modal
  assert.equal(h.calls.filter((c) => c.op === "story").length, 0);
  assert.equal(h.calls.filter((c) => c.op === "spark").length, 0);
});

test("postWake: Story chapter cutscene opening suppresses mid-build spark overlap on both wake paths", () => {
  const h = createWakeTestHarness({ startModalOpen: true, storyOpensDialogue: true });
  const wake = hudActionsMod.createPostWakeOrchestrator({
    nextDay: 5,
    studioName: "Shonan Studio",
    tycoon: h.host.state.journey.tycoon,
    cashDelta: 0,
    liveLaunchTitle: null,
    host: h.host,
    schedule: h.schedule,
    getStoryState: () => ({ annualAwardYearsSeen: [] }),
  });

  wake.wakeAndReadGazette();
  h.closeAllModals();
  h.flushDeferred();

  assert.equal(h.calls.filter((c) => c.op === "milestones").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "story").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "spark").length, 0);
});

test("postWake: async Chapter 5 / off-scene story transition suppresses mid-build spark even before dialogue opens", () => {
  // Dialogue stays false synchronously while async fade/travel runs, yet storyTriggered = true!
  const h = createWakeTestHarness({ storyTriggered: true, storyOpensDialogue: false });
  const wake = hudActionsMod.createPostWakeOrchestrator({
    nextDay: 9,
    studioName: "Shonan Studio",
    tycoon: h.host.state.journey.tycoon,
    cashDelta: 0,
    liveLaunchTitle: null,
    host: h.host,
    schedule: h.schedule,
    getStoryState: () => ({ annualAwardYearsSeen: [] }),
  });

  wake.wakeNormal();
  h.flushDeferred();

  assert.equal(wake.hasRunPostWakeChecks(), true);
  assert.equal(h.calls.filter((c) => c.op === "story").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "spark").length, 0);
});

test("dialogueFlows: openMidBuildSparkFlow refuses to open or mark sparkCardShownIds during async story transition", () => {
  const sparkCardShownIds = new Set();
  let openedDialogue = false;
  const flowHost = {
    state: {
      employees: [{ id: "mira" }],
      journey: {
        company: { cashCents: 50000 },
        tycoon: {
          developing: { id: "dev-ch5", topicId: "cooking", typeId: "course", devDays: 1, ready: false },
        },
      },
    },
    sparkCardShownIds,
    isAnyModalOpen: () => false,
    isStoryTransitionPending: () => true,
    dialogue: {
      isOpen: () => false,
      open: () => {
        openedDialogue = true;
      },
    },
    toast: () => {},
  };

  const opened = dialogueFlowsMod.openMidBuildSparkFlow(flowHost, false);
  assert.equal(opened, false);
  assert.equal(openedDialogue, false);
  assert.equal(sparkCardShownIds.has("dev-ch5"), false, "Must NOT mark spark shown when blocked by async story transition");
});

test("postWake: Gazette -> Visit Shrine async modal chain preserves pending Year-End Awards until Shrine closes", () => {
  const h = createWakeTestHarness({
    startModalOpen: true,
    calendar: { year: 2, nextEvent: { id: "festival" } },
  });
  // Simulate beginAsyncChain holding modal busy across Gazette close -> async travel -> Shrine open -> Shrine close
  let asyncChainActive = false;
  const origIsAnyModalOpen = h.host.isAnyModalOpen;
  h.host.isAnyModalOpen = () => origIsAnyModalOpen() || asyncChainActive;
  const origSchedule = h.host.modals.scheduleAfterAllClosed;
  const heldAfterClose = [];
  h.host.modals.scheduleAfterAllClosed = (fn) => {
    if (!h.host.isAnyModalOpen()) fn();
    else heldAfterClose.push(fn);
  };
  const drainIfFree = () => {
    if (!h.host.isAnyModalOpen()) {
      for (const fn of heldAfterClose.splice(0, heldAfterClose.length)) fn();
    }
  };

  const wake = hudActionsMod.createPostWakeOrchestrator({
    nextDay: 29,
    studioName: "Shonan Studio",
    tycoon: h.host.state.journey.tycoon,
    cashDelta: 0,
    liveLaunchTitle: null,
    host: h.host,
    schedule: h.schedule,
    getStoryState: () => ({ annualAwardYearsSeen: [1] }),
  });

  wake.wakeAndReadGazette();
  // User clicks Visit Shrine -> Gazette closes visually while asyncChainActive holds travel!
  asyncChainActive = true;
  h.setModalOpen(false);
  drainIfFree();
  h.flushDeferred();
  assert.equal(h.calls.filter((c) => c.op === "awards").length, 0, "Must NOT fire during async Shrine travel");

  // Travel finishes, Shrine modal opens, async chain releases
  h.setModalOpen(true);
  asyncChainActive = false;
  drainIfFree();
  h.flushDeferred();
  assert.equal(h.calls.filter((c) => c.op === "awards").length, 0, "Must NOT fire while Shrine modal is open");

  // User closes Shrine modal -> pending Year-End Awards now fires cleanly once!
  h.setModalOpen(false);
  drainIfFree();
  h.flushDeferred();
  assert.equal(h.calls.filter((c) => c.op === "awards").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "milestones").length, 1);
  // Extra close must never duplicate
  drainIfFree();
  h.flushDeferred();
  assert.equal(h.calls.filter((c) => c.op === "awards").length, 1);
  void origSchedule;
});

test("postWake: modal opening during 220ms wake delay re-queues pending mid-build spark without dropping it", () => {
  const h = createWakeTestHarness({ startModalOpen: false });
  const wake = hudActionsMod.createPostWakeOrchestrator({
    nextDay: 6,
    studioName: "Shonan Studio",
    tycoon: h.host.state.journey.tycoon,
    cashDelta: 0,
    liveLaunchTitle: null,
    host: h.host,
    schedule: h.schedule,
    getStoryState: () => ({ annualAwardYearsSeen: [] }),
  });

  wake.wakeNormal();
  // Suppose a modal opens before the 220ms post-wake timer fires
  h.setModalOpen(true);
  h.flushDeferred();
  assert.equal(wake.hasRunPostWakeChecks(), false, "Must re-queue instead of marking executed while modal is open");
  assert.equal(h.calls.filter((c) => c.op === "spark").length, 0);

  // Closing that modal re-schedules and executes the pending post-wake checks exactly once!
  h.closeAllModals();
  h.flushDeferred();
  assert.equal(wake.hasRunPostWakeChecks(), true);
  assert.equal(h.calls.filter((c) => c.op === "spark").length, 1);
});

test("postWake: Day Ledger Escape dismiss runs required wake checks once and never duplicates", () => {
  const h = createWakeTestHarness({ startModalOpen: false });
  const wake = hudActionsMod.createPostWakeOrchestrator({
    nextDay: 7,
    studioName: "Shonan Studio",
    tycoon: h.host.state.journey.tycoon,
    cashDelta: 25000,
    liveLaunchTitle: "Kamakura Cat Bakery",
    host: h.host,
    schedule: h.schedule,
    getStoryState: () => ({ annualAwardYearsSeen: [] }),
  });

  // Simulate Day Ledger Escape dismiss invoking onDismiss -> wakeNormal()
  let wakeHandled = false;
  const onDismiss = () => {
    if (wakeHandled) return;
    wakeHandled = true;
    wake.wakeNormal();
  };
  onDismiss();
  // Even if triggered again, both wakeHandled and orchestrator idempotency guarantee exact-once!
  onDismiss();
  wake.wakeNormal();
  h.flushDeferred();

  assert.equal(wake.hasRunPostWakeChecks(), true);
  assert.equal(h.calls.filter((c) => c.op === "salesBurst").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "milestones").length, 1);
  assert.equal(h.calls.filter((c) => c.op === "spark").length, 1);
});

// ============================================================================
// 16. resetStudio() & Multi-Run Lifecycle Isolation Tests
// ============================================================================
test("resetStudio: clearStudioLocalMeta wipes ALL 9 studio keys (including emaWish & cartDesigns) while preserving global user prefs", () => {
  const s = new MemoryStorage();
  // Populate every single studio-scoped key
  for (const key of japaneseTheme.STUDIO_LOCAL_STORAGE_KEYS) {
    s.setItem(key, JSON.stringify({ populated: key }));
  }
  assert.equal(japaneseTheme.STUDIO_LOCAL_STORAGE_KEYS.includes("sv_kamakura_ema_wish_v1"), true);
  assert.equal(japaneseTheme.STUDIO_LOCAL_STORAGE_KEYS.includes("sv_kamakura_cart_designs_v1"), true);
  assert.equal(japaneseTheme.STUDIO_LOCAL_STORAGE_KEYS.length, 9);

  // Populate global user accessibility & audio preferences that MUST survive Start New Studio!
  const globalPrefs = [
    ["sv_kamakura_calm_motion_v1", "1"],
    ["sv_kamakura_audio_muted_v1", "1"],
    ["sv_kamakura_music_on_v1", "0"],
    ["sv_kamakura_sfx_on_v1", "1"],
    ["sv_kamakura_jukebox_track_v1", "lofi_rain"],
    ["sv_kamakura_volume_v1", "0.65"],
  ];
  for (const [k, v] of globalPrefs) s.setItem(k, v);

  japaneseTheme.clearStudioLocalMeta(s);

  for (const key of japaneseTheme.STUDIO_LOCAL_STORAGE_KEYS) {
    assert.equal(s.getItem(key), null, `Studio key ${key} must be wiped on Start New Studio`);
  }
  for (const [k, v] of globalPrefs) {
    assert.equal(s.getItem(k), v, `Global user preference ${k} must be preserved across Start New Studio`);
  }
});

test("resetStudio: clearing studio metadata resets storyState, outfit, crest, hearts, emaWish, scrapbook & cartridge designs cleanly", () => {
  memStorage.clear();
  japaneseTheme.saveStudioName("Old Seaside Works");
  japaneseTheme.saveEmaWish("Ship a 10/10 hit!");
  japaneseTheme.markMailRead(9);
  storyEngine.setFounderOutfit("matcha");
  storyEngine.setStudioCrest("wave");
  storyEngine.recordMatchaRitualCompleted(9);
  scrapbookMod.pinScrapbookPhoto(
    {
      thumbDataUrl: "data:image/jpeg;base64,abc",
      caption: "Old run",
      studioName: "Old Seaside Works",
      season: "spring",
      year: 1,
      day: 9,
      locationName: "Seaside Studio",
      motto: "Old motto",
      filename: "old.png",
      earnedSeals: ["spring"],
    },
    memStorage,
  );
  memStorage.setItem("sv_kamakura_cart_designs_v1", JSON.stringify({ p1: { shellId: "enoden", stickerId: "ost" } }));
  memStorage.setItem("sv_kamakura_calm_motion_v1", "1");

  japaneseTheme.clearStudioLocalMeta();

  assert.equal(japaneseTheme.getSavedStudioName(), null);
  assert.equal(japaneseTheme.getSavedEmaWish(), "");
  assert.equal(japaneseTheme.getLastReadMailDay(), 0);
  assert.equal(storyEngine.getFounderOutfit(), "indigo");
  assert.equal(storyEngine.getStudioCrest(), "lantern");
  assert.equal(storyEngine.hasMatchaInspiredToday(9), false);
  assert.equal(scrapbookMod.loadScrapbookPhotos(memStorage).length, 0);
  assert.equal(memStorage.getItem("sv_kamakura_cart_designs_v1"), null);
  assert.equal(memStorage.getItem("sv_kamakura_calm_motion_v1"), "1");
});

// ============================================================================
// 17. 7-Day Kamakura Seasonal Timeline & Release Planner Tests
// ============================================================================
test("seasonPlanner: marks Today, Projected Launch, Festival, Payday, and Season Flip across day 26..28..1", () => {
  const view = storyEngine.buildSeasonPlanner({
    calendar: {
      season: "spring",
      seasonName: "Spring",
      dayOfSeason: 26,
      year: 1,
      favoredTopics: [{ id: "cooking", name: "Ramen & Café" }],
      event: null,
      nextEvent: { id: "expo", name: "Enoshima Pixel Expo", daysUntil: 3 },
    },
    payroll: { cents: 16000, payday: "Spring 28" },
    developing: { ready: false, devDays: 1, devDaysRequired: 3, topicId: "cooking", name: "Cat Ramen" },
    rival: { topicId: "gaming" },
    cashCents: 40000,
  });

  assert.equal(view.days.length, 7);
  assert.equal(view.days[0].isToday, true);
  assert.equal(view.days[2].isLaunchDay, true, "2 remaining dev days should mark offset +2 as launch day");
  assert.equal(view.days[2].isPayday, true, "Day 28 of Spring should mark Payday");
  assert.equal(view.days[2].badgeIcon, "🚀💴", "Coincident Launch + Payday must visibly show BOTH icons");
  assert.equal(view.days[2].badgeText, "Rdy+Pay", "Coincident Launch + Payday must visibly show dual label");
  assert.equal(view.days[3].isSeasonFlip, true, "Day 1 of Summer should mark Season Flip");
  assert.equal(view.days[3].season, "summer");
  assert.equal(view.days[3].isFestival, true, "daysUntil=3 should mark offset +3 as Festival");
  assert.equal(view.hintTone, "great");
  assert.match(view.strategicHint, /Enoshima Pixel Expo/);
});

test("seasonPlanner: emits urgent danger hint when Season Payday is within 4d and cash is tight", () => {
  const view = storyEngine.buildSeasonPlanner({
    calendar: {
      season: "fall",
      seasonName: "Fall",
      dayOfSeason: 26,
      year: 1,
      favoredTopics: [],
      event: null,
      nextEvent: { id: "festival", name: "Lantern Festival", daysUntil: 5 },
    },
    payroll: { cents: 16000, payday: "Fall 28" },
    developing: null,
    cashCents: 8000,
  });

  assert.equal(view.paydayDaysLeft, 2);
  assert.equal(view.hintTone, "danger");
  assert.match(view.strategicHint, /\$160.*2d.*Freelance Contract/i);
});

test("seasonPlanner: flags Rival Clash and Trending active builds accurately", () => {
  const rivalView = storyEngine.buildSeasonPlanner({
    calendar: {
      season: "summer",
      dayOfSeason: 5,
      favoredTopics: [{ id: "fitness", name: "Coastal Surfing" }],
      nextEvent: { id: "expo", name: "Expo", daysUntil: 12 },
    },
    payroll: { cents: 0, payday: "Summer 28" },
    developing: { ready: false, devDays: 1, devDaysRequired: 3, topicId: "gaming" },
    rival: { topicId: "gaming" },
    cashCents: 30000,
  });
  assert.equal(rivalView.hintTone, "amber");
  assert.match(rivalView.strategicHint, /Kitsune Softworks/);

  const trendView = storyEngine.buildSeasonPlanner({
    calendar: {
      season: "summer",
      dayOfSeason: 5,
      favoredTopics: [{ id: "fitness", name: "Coastal Surfing" }],
      nextEvent: { id: "expo", name: "Expo", daysUntil: 12 },
    },
    payroll: { cents: 0, payday: "Summer 28" },
    developing: { ready: false, devDays: 1, devDaysRequired: 3, topicId: "fitness" },
    rival: { topicId: "gaming" },
    cashCents: 30000,
  });
  assert.equal(trendView.hintTone, "great");
  assert.match(trendView.strategicHint, /\+20% Trend/);
});

// ============================================================================
// 18. Phase 3 — Retro Dev Capsules, Backup v5, Avatar Tooltips & Jukebox Volume
// ============================================================================
test("devCapsule: pullDailyDevCapsule dispenses 1x/day unique retro trivia and blocks same-day repeat", () => {
  memStorage.clear();
  assert.equal(storyEngine.RETRO_DEV_CAPSULES.length, 12);

  const day1 = storyEngine.pullDailyDevCapsule(1);
  assert.equal(day1.ok, true);
  assert.equal(day1.alreadyPulledToday, false);
  assert.equal(day1.isNew, true);
  assert.equal(day1.collectedCount, 1);
  assert.equal(day1.totalCount, 12);
  assert.ok(day1.capsule?.title);

  // Pulling again on Day 1 returns alreadyPulledToday=true without incrementing count
  const day1Repeat = storyEngine.pullDailyDevCapsule(1);
  assert.equal(day1Repeat.ok, false);
  assert.equal(day1Repeat.alreadyPulledToday, true);
  assert.equal(day1Repeat.collectedCount, 1);

  // Day 2 pulls a distinct second capsule
  const day2 = storyEngine.pullDailyDevCapsule(2);
  assert.equal(day2.ok, true);
  assert.equal(day2.isNew, true);
  assert.equal(day2.collectedCount, 2);
  assert.notEqual(day2.capsule?.id, day1.capsule?.id);

  const prog = storyEngine.getDevCapsuleProgress();
  assert.equal(prog.collectedCount, 2);
  assert.equal(prog.lastCapsuleDay, 2);
  assert.equal(prog.latestCapsule?.id, day2.capsule?.id);
});

test("backupCodec: v5 round-trip preserves collectedDevCapsules and accepts v1..v4 legacy payloads", () => {
  memStorage.clear();
  storyEngine.pullDailyDevCapsule(3);
  storyEngine.pullDailyDevCapsule(4);
  const raw = backupCodec.serializeStudioBackup(
    { studioName: "Capsule Bay Studio", state: { clock: { day: 4 }, journey: { company: { cashCents: 22000, reputation: 9 }, tycoon: { history: [] } } }, officeLevel: 1 },
    memStorage,
  );
  const parsed = backupCodec.parseAndValidateBackup(raw);
  assert.equal(parsed.schema, backupCodec.BACKUP_SCHEMA_V5);

  const target = new MemoryStorage();
  backupCodec.applyStudioBackup(parsed, target);
  const restoredStory = JSON.parse(target.getItem("sv_kamakura_story_v1") || "{}");
  assert.equal(restoredStory.collectedDevCapsules.length, 2);
  assert.equal(restoredStory.lastCapsuleDay, 4);

  // v4 legacy payload must still parse cleanly!
  const legacyV4 = JSON.stringify({
    schema: backupCodec.BACKUP_SCHEMA_V4,
    exportedAt: "2026-06-01T00:00:00.000Z",
    studioName: "Legacy v4 Studio",
    studioSummary: { day: 8, cashCents: 45000, fans: 14, shippedGames: 1, officeLevel: 1 },
    localMeta: { storyState: { founderOutfit: "matcha", studioCrest: "wave" }, hearts: null, heartEvents: null, gameTitles: null, emaWish: "" },
  });
  const okV4 = backupCodec.parseAndValidateBackup(legacyV4);
  assert.equal(okV4.schema, backupCodec.BACKUP_SCHEMA_V4);
  assert.equal(okV4.studioName, "Legacy v4 Studio");
});

test("avatarDock: computeAvatarDockStatus derives live contextual tooltips across work, bugs, lunch & exploration", () => {
  assert.equal(
    storyEngine.computeAvatarDockStatus({ charId: "mira", isDeveloping: true, inspired: true }),
    "Mina · Designing ✨",
  );
  assert.equal(
    storyEngine.computeAvatarDockStatus({ charId: "theo", isDeveloping: true, bugsCount: 2 }),
    "Theo · Squashing Bugs 🐞",
  );
  assert.equal(
    storyEngine.computeAvatarDockStatus({ charId: "creative", isDeveloping: false }),
    "Sora · Idle on Veranda 🌿",
  );
  assert.equal(
    storyEngine.computeAvatarDockStatus({ charId: "mira", isDeveloping: true, isLunch: true }),
    "Mina · Veranda Lunch 🍱",
  );
  assert.equal(
    storyEngine.computeAvatarDockStatus({ charId: "founder", isDeveloping: false, scene: "expo" }),
    "Founder · Exploring Enoshima Pier 🎪",
  );
  assert.equal(
    storyEngine.computeAvatarDockStatus({ charId: "founder", isDeveloping: false, isReadyToShip: true }),
    "Founder · Ready to Ship 🚀",
  );
});

test("audio: Master Volume clamps 0..1, persists across instances, survives clearStudioLocalMeta & plays encore safely", () => {
  memStorage.clear();
  const a1 = new audioMod.StudioAudio();
  assert.equal(a1.getMasterVolume(), 0.85);
  assert.equal(a1.setMasterVolume(1.5), 1);
  assert.equal(a1.setMasterVolume(-0.2), 0);
  assert.equal(a1.setMasterVolume(0.6), 0.6);
  assert.equal(memStorage.getItem("sv_kamakura_volume_v1"), "0.6");
  assert.doesNotThrow(() => a1.playEncoreChord());

  // Studio reset must preserve global Master Volume preference!
  japaneseTheme.clearStudioLocalMeta();
  assert.equal(memStorage.getItem("sv_kamakura_volume_v1"), "0.6");
  const a2 = new audioMod.StudioAudio();
  assert.equal(a2.getMasterVolume(), 0.6);
});

test("devCapsule: resetStudio / clearStudioLocalMeta resets collected trivia capsules cleanly to 0/12", () => {
  memStorage.clear();
  storyEngine.pullDailyDevCapsule(1);
  storyEngine.pullDailyDevCapsule(2);
  assert.equal(storyEngine.getDevCapsuleProgress().collectedCount, 2);

  japaneseTheme.clearStudioLocalMeta();
  const after = storyEngine.getDevCapsuleProgress();
  assert.equal(after.collectedCount, 0);
  assert.equal(after.lastCapsuleDay, 0);
  assert.equal(after.latestCapsule, null);
});

test("seasonPlanner: handles Winter->Spring year rollover cleanly on day 27..28..1", () => {
  const view = storyEngine.buildSeasonPlanner({
    calendar: {
      season: "winter",
      seasonName: "Winter",
      dayOfSeason: 27,
      year: 1,
      favoredTopics: [],
      nextEvent: { id: "expo", name: "Spring Pixel Expo", daysUntil: 15 },
    },
    payroll: { cents: 8000, payday: "Winter 28" },
    developing: { ready: true, devDays: 3, devDaysRequired: 3, topicId: "gaming" },
    cashCents: 30000,
  });
  assert.equal(view.days[0].isLaunchDay, true);
  assert.equal(view.days[1].isPayday, true);
  assert.equal(view.days[2].isSeasonFlip, true);
  assert.equal(view.days[2].season, "spring");
  assert.equal(view.hintTone, "great");
  assert.match(view.strategicHint, /ready to ship/i);
});

test("seasonPlanner: armed slip.pending shifts projected ready day by +1d across Spring 28 -> Summer 1 rollover (fail-old/pass-new)", () => {
  const view = storyEngine.buildSeasonPlanner({
    calendar: {
      season: "spring",
      seasonName: "Spring",
      dayOfSeason: 26,
      year: 1,
      favoredTopics: [],
      event: null,
      nextEvent: { id: "drop_day", name: "Drop Day", daysUntil: 13 },
    },
    payroll: { cents: 12000, payday: "Spring 28" },
    developing: {
      ready: false,
      devDays: 1,
      devDaysRequired: 3,
      slip: { enabled: false, pending: true, reason: "Already held." },
      topicId: "gaming",
      name: "Slip Quest",
    },
    cashCents: 40000,
  });

  // Base remaining = 2d, armed slip adds +1 held day => 3d total -> lands on Summer 1 (offset 3), NOT Spring 28 (offset 2)!
  assert.equal(view.slipHeld, true);
  assert.equal(view.launchDaysLeft, 3);
  assert.equal(view.days[2].isPayday, true);
  assert.equal(view.days[2].isLaunchDay, false, "Spring 28 must NOT be marked Ready while slip is armed");
  assert.equal(view.days[2].badgeIcon, "💴");
  assert.equal(view.days[3].season, "summer");
  assert.equal(view.days[3].dayOfSeason, 1);
  assert.equal(view.days[3].isSeasonFlip, true);
  assert.equal(view.days[3].isLaunchDay, true, "Summer 1 (offset +3) must be marked Ready with +1d held slip");
  assert.equal(view.days[3].badgeIcon, "🚀☀");
  assert.equal(view.days[3].badgeText, "Rdy+Sum");
  assert.match(view.days[3].tooltip, /\+1d held slip/);
});

test("seasonPlanner: already-ready build stays at offset 0 (Ship+Pay on Day 28) even if slip.pending is set", () => {
  const view = storyEngine.buildSeasonPlanner({
    calendar: {
      season: "fall",
      seasonName: "Fall",
      dayOfSeason: 28,
      year: 1,
      favoredTopics: [],
      nextEvent: { id: "cozy_gift_guide", name: "Cozy Gift Guide", daysUntil: 25 },
    },
    payroll: { cents: 8000, payday: "Fall 28" },
    developing: {
      ready: true,
      devDays: 3,
      devDaysRequired: 3,
      slip: { enabled: false, pending: true, reason: "" },
      topicId: "cooking",
    },
    cashCents: 30000,
  });

  assert.equal(view.slipHeld, false);
  assert.equal(view.launchDaysLeft, 0);
  assert.equal(view.days[0].isToday, true);
  assert.equal(view.days[0].isLaunchDay, true);
  assert.equal(view.days[0].isPayday, true);
  assert.equal(view.days[0].badgeIcon, "🚀💴");
  assert.equal(view.days[0].badgeText, "Ship+Pay");
});

// ============================================================================
// 19. Shrine Whisper & Calendar Trend Normalization (Fail-Old / Pass-New)
// ============================================================================
test("japaneseTheme: topicName & extractFavoredTopicNames normalize authoritative {id, name} favoredTopics without [object Object]", () => {
  // Authoritative harness TycoonCalendar.favoredTopics shape: Array<{ id, name }>
  const springCalendar = {
    favoredTopics: [
      { id: "fitness", name: "Fitness" },
      { id: "dating", name: "Dating" },
    ],
  };
  const summerCalendar = {
    favoredTopics: [
      { id: "gaming", name: "Gaming" },
      { id: "trading", name: "Trading" },
    ],
  };

  // Fail-old: previously topicName({ id: "fitness", name: "Fitness" }) returned the object itself -> "[object Object]"
  assert.equal(japaneseTheme.topicName({ id: "fitness", name: "Fitness" }), "Coastal Surfing");
  assert.equal(japaneseTheme.topicName({ id: "dating", name: "Dating" }), "Shrine Romance");
  assert.equal(japaneseTheme.topicName({ id: "unknown_id", name: "Sea Lanterns" }), "Sea Lanterns");
  assert.equal(japaneseTheme.topicName("cooking"), "Ramen & Café");

  const springNames = japaneseTheme.extractFavoredTopicNames(springCalendar);
  assert.deepEqual(springNames, ["Coastal Surfing", "Shrine Romance"]);
  assert.equal(springNames.join(" & ").includes("[object Object]"), false);

  const springIds = japaneseTheme.extractFavoredTopicIds(springCalendar);
  assert.deepEqual(springIds, ["fitness", "dating"]);

  const summerNames = japaneseTheme.extractFavoredTopicNames(summerCalendar);
  assert.deepEqual(summerNames, ["Pixel Dungeon", "Shinkansen Rail"]);

  // Legacy string arrays and empty/null entries also normalize safely without duplicates
  assert.deepEqual(
    japaneseTheme.extractFavoredTopicNames({ favoredTopics: ["fitness", { id: "fitness", name: "Fitness" }, null, ""] }),
    ["Coastal Surfing"],
  );
  assert.deepEqual(japaneseTheme.extractFavoredTopicIds({ favoredTopics: null }), []);
});

test("japaneseTheme: drawDailyOmikuji renders real Kamakura theme names for both object and string favoredTopics (fail-old/pass-new)", () => {
  // Authoritative object array passed directly (defensive guard against future caller mistakes)
  const fromObjects = japaneseTheme.drawDailyOmikuji(2, [
    { id: "fitness", name: "Fitness" },
    { id: "dating", name: "Dating" },
  ]);
  assert.equal(fromObjects.hint.includes("[object Object]"), false);
  assert.equal(
    fromObjects.hint,
    "Shrine Whisper: Players are craving Coastal Surfing & Shrine Romance themes (+20% sales) this season!",
  );

  // Pre-localized names from extractFavoredTopicNames
  const fromNames = japaneseTheme.drawDailyOmikuji(2, ["Coastal Surfing", "Shrine Romance"]);
  assert.equal(
    fromNames.hint,
    "Shrine Whisper: Players are craving Coastal Surfing & Shrine Romance themes (+20% sales) this season!",
  );

  // Empty fallback
  const empty = japaneseTheme.drawDailyOmikuji(2, []);
  assert.match(empty.hint, /Watch the Board for seasonal festivals/);
});

test("postMortem: extractFavoredTopicIds wires authoritative calendar.favoredTopics to 🔥 +20% Trend pill (fail-old/pass-new)", () => {
  // Authoritative harness calendar has `favoredTopics`, NOT `trendTopicIds`
  const authoritativeCalendar = {
    season: "spring",
    favoredTopics: [
      { id: "fitness", name: "Fitness" },
      { id: "dating", name: "Dating" },
    ],
  };
  const trendTopicIds = japaneseTheme.extractFavoredTopicIds(authoritativeCalendar);
  assert.deepEqual(trendTopicIds, ["fitness", "dating"]);

  const pmHit = japaneseTheme.computeLaunchPostMortem(
    { topicId: "fitness", typeId: "course", fit: "great", design: 10, tech: 10, hype: 10, bugs: 0, review: { score: 8 } },
    { trendTopicIds, rivalTopicId: "gaming" },
  );
  const marketPill = pmHit.pills.find((p) => p.id === "market");
  assert.equal(marketPill?.value, "🔥 +20% Trend");
  assert.equal(marketPill?.tone, "great");
});

test("japaneseTheme: legacy & malformed calendars (empty favoredTopics + populated trendTopicIds, non-arrays, bad entries) normalize safely", () => {
  // Empty favoredTopics alongside populated trendTopicIds MUST fall back to trendTopicIds!
  const emptyPrimary = { favoredTopics: [], trendTopicIds: ["fitness", "dating"] };
  assert.deepEqual(japaneseTheme.extractFavoredTopicIds(emptyPrimary), ["fitness", "dating"]);
  assert.deepEqual(japaneseTheme.extractFavoredTopicNames(emptyPrimary), ["Coastal Surfing", "Shrine Romance"]);

  // Malformed entries in favoredTopics alongside valid trendTopicIds MUST ignore garbage and fall back!
  const malformedPrimary = {
    favoredTopics: [null, undefined, 42, {}, [], { id: 123, name: {} }, "[object Object]", "   "],
    trendTopicIds: ["gaming", { id: "cooking", name: "Cooking" }],
  };
  assert.deepEqual(japaneseTheme.extractFavoredTopicIds(malformedPrimary), ["gaming", "cooking"]);
  assert.deepEqual(japaneseTheme.extractFavoredTopicNames(malformedPrimary), ["Pixel Dungeon", "Ramen & Café"]);

  // Non-array favoredTopics alongside valid trendTopicIds MUST NOT throw!
  const nonArrayPrimary = { favoredTopics: "corrupted", trendTopicIds: ["trading"] };
  assert.deepEqual(japaneseTheme.extractFavoredTopicIds(nonArrayPrimary), ["trading"]);
  assert.deepEqual(japaneseTheme.extractFavoredTopicNames(nonArrayPrimary), ["Shinkansen Rail"]);

  // drawDailyOmikuji with completely malformed entries falls back cleanly to generic Board whisper (never [object Object])
  const badOmikuji = japaneseTheme.drawDailyOmikuji(3, [null, {}, 99, "[object Object]"]);
  assert.equal(badOmikuji.hint.includes("[object Object]"), false);
  assert.match(badOmikuji.hint, /Watch the Board for seasonal festivals/);
});

// ============================================================================
// 20. Calm Stardew-Loop Simplification: Pitch, Build Guidance, Deferral & v1-v5
// ============================================================================
test("pitchDisclosure: collapses strategy/box-art drawer by default & auto-equips owned Kuma2D engine", () => {
  const firstGame = storyEngine.computePitchDisclosureDefaults({
    shippedCount: 0,
    engineOwned: false,
    engineId: "kuma2d",
    userToggledAdvanced: null,
    userEngineChoice: null,
    focusLabel: "Balanced",
    sizeLabel: "Catalog",
    priceLabel: "Catalog",
    pricePercent: 100,
  });
  assert.equal(firstGame.advancedOpen, false);
  assert.equal(firstGame.recommendedEngineId, "");
  assert.equal(firstGame.summaryLine, "Balanced · Standard · Hand-Rolled");

  const returningWithEngine = storyEngine.computePitchDisclosureDefaults({
    shippedCount: 2,
    engineOwned: true,
    engineId: "kuma2d",
    userToggledAdvanced: null,
    userEngineChoice: null,
    focusLabel: "Design",
    sizeLabel: "Mini (-1d)",
    priceLabel: "+20% Deluxe",
  });
  assert.equal(returningWithEngine.advancedOpen, false);
  assert.equal(returningWithEngine.recommendedEngineId, "kuma2d");
  assert.equal(returningWithEngine.summaryLine, "Design · Mini (-1d) · Kuma2D · +20% Deluxe");

  // Respects explicit opt-out back to Hand-Rolled and explicit toggle open
  const optedOut = storyEngine.computePitchDisclosureDefaults({
    shippedCount: 2,
    engineOwned: true,
    engineId: "kuma2d",
    userToggledAdvanced: true,
    userEngineChoice: "",
    focusLabel: "Balanced",
    sizeLabel: "Standard",
    priceLabel: "Standard",
  });
  assert.equal(optedOut.advancedOpen, true);
  assert.equal(optedOut.recommendedEngineId, "");
  assert.equal(optedOut.summaryLine, "Balanced · Standard · Hand-Rolled");
});

test("buildGuidance: chooses contextual primary action, honest bug warning & surfaces armed tactics on summary", () => {
  const readyWithBugs = storyEngine.computeBuildCardGuidance({
    ready: true,
    devDays: 3,
    devDaysRequired: 3,
    bugsCount: 2,
    bugsFixing: false,
    hasPendingSpark: false,
    armedTactics: ["Side-Quest ✓"],
    pivotOpen: false,
    userToggledTactics: null,
  });
  assert.equal(readyWithBugs.primaryAction, "ship");
  assert.equal(readyWithBugs.recommendationTone, "amber");
  assert.match(readyWithBugs.recommendationBanner || "", /2 bugs left/i);
  assert.match(readyWithBugs.tacticsSummaryLabel, /Side-Quest ✓/);
  assert.equal(readyWithBugs.tacticsOpen, false);

  const day2PendingSpark = storyEngine.computeBuildCardGuidance({
    ready: false,
    devDays: 1,
    devDaysRequired: 3,
    bugsCount: 0,
    bugsFixing: false,
    hasPendingSpark: true,
    armedTactics: [],
    pivotOpen: false,
  });
  assert.equal(day2PendingSpark.primaryAction, "work_end_day");
  assert.equal(day2PendingSpark.recommendationTone, "great");
  assert.match(day2PendingSpark.recommendationBanner || "", /creative direction spark/i);

  const pivotActive = storyEngine.computeBuildCardGuidance({
    ready: false,
    devDays: 2,
    devDaysRequired: 3,
    bugsCount: 0,
    bugsFixing: false,
    hasPendingSpark: false,
    armedTactics: ["Day Held ✓"],
    pivotOpen: true,
  });
  assert.equal(pivotActive.tacticsOpen, true);
  assert.match(pivotActive.tacticsSummaryLabel, /Day Held ✓/);
});

test("postWake: Days 1-3 Game #1 defers Mid-Build Spark into lossless invitation without auto-interrupting", () => {
  assert.equal(storyEngine.shouldDeferEarlyMidBuildSpark({ day: 2, shippedCount: 0 }), true);
  assert.equal(storyEngine.shouldDeferEarlyMidBuildSpark({ day: 3, shippedCount: 0 }), true);
  assert.equal(storyEngine.shouldDeferEarlyMidBuildSpark({ day: 4, shippedCount: 0 }), false);
  assert.equal(storyEngine.shouldDeferEarlyMidBuildSpark({ day: 2, shippedCount: 1 }), false);

  const events = [];
  const timers = [];
  const wake = hudActionsMod.createPostWakeOrchestrator({
    nextDay: 2,
    studioName: "Kamakura Calm Studio",
    tycoon: { calendar: { year: 1 }, history: [], developing: { id: "p1", devDays: 1, ready: false } },
    cashDelta: 0,
    liveLaunchTitle: null,
    schedule: (fn) => timers.push(fn),
    getStoryState: () => ({ annualAwardYearsSeen: [] }),
    host: {
      state: { journey: { tycoon: { history: [], developing: { id: "p1", devDays: 1, ready: false } } } },
      app: { burstDailySalesCelebration: () => events.push("sales") },
      modals: { scheduleAfterAllClosed: (fn) => fn() },
      isAnyModalOpen: () => false,
      isDialogueOpen: () => false,
      checkCareerMilestones: () => 0,
      openAwardsCeremony: () => false,
      maybeTriggerStoryChapter: () => false,
      openMidBuildSparkCard: () => {
        events.push("spark_forced_modal");
        return true;
      },
      offerDeferredMidBuildSpark: (pid) => {
        events.push(`spark_deferred:${pid}`);
        return true;
      },
      openMorningGazette: () => events.push("gazette"),
      onPostWakeExecuted: (info) => events.push(`done:${info.outcome}`),
      toast: () => {},
    },
  });

  wake.wakeNormal();
  while (timers.length) timers.shift()();
  assert.deepEqual(events, ["spark_deferred:p1", "done:spark_deferred"]);
});

test("backupCodec: full v1, v2, v3, v4 & v5 backup migration preserves studio data & global user prefs", () => {
  const versions = [
    {
      schema: "kamakura-studio-backup-v1",
      exportedAt: "2026-01-01T00:00:00Z",
      studioName: "V1 Pier Workshop",
      studioSummary: { day: 3, cashCents: 18000, fans: 4, shippedGames: 1, officeLevel: 1 },
      localMeta: {
        storyState: { seenChapters: [1], decisions: [], storyFlags: {} },
        hearts: { haru: 2 },
      },
    },
    {
      schema: "kamakura-studio-backup-v2",
      exportedAt: "2026-02-01T00:00:00Z",
      studioName: "V2 Lantern Loft",
      studioSummary: { day: 8, cashCents: 42000, fans: 14, shippedGames: 2, officeLevel: 1 },
      localMeta: {
        storyState: { seenChapters: [1, 2], discoveredFieldNotes: ["fn_studio_boat"], unlockedDecor: ["wall_posters"] },
        hearts: { mira: 3 },
        gameTitles: { p1: "Wave Runner" },
      },
    },
    {
      schema: "kamakura-studio-backup-v3",
      exportedAt: "2026-03-01T00:00:00Z",
      studioName: "V3 Sakura Postcard",
      studioSummary: { day: 14, cashCents: 65000, fans: 28, shippedGames: 3, officeLevel: 2 },
      localMeta: {
        storyState: { seenChapters: [1, 2, 3], earnedSeasonalSeals: ["spring"], matchaRitualDay: 6 },
        scrapbook: [{ id: "ph1", caption: "Sunset Pier", thumbDataUrl: "data:image/jpeg;base64,aa", locationName: "Studio", year: 1, day: 6 }],
      },
    },
    {
      schema: "kamakura-studio-backup-v4",
      exportedAt: "2026-04-01T00:00:00Z",
      studioName: "V4 Matcha Identity",
      studioSummary: { day: 20, cashCents: 91000, fans: 45, shippedGames: 4, officeLevel: 2 },
      localMeta: {
        storyState: { seenChapters: [1, 2, 3, 4], founderOutfit: "matcha", studioCrest: "wave" },
        cartridgeDesigns: { p1: { shellId: "enoden", stickerId: "indie" } },
      },
    },
    {
      schema: "kamakura-studio-backup-v5",
      exportedAt: "2026-05-01T00:00:00Z",
      studioName: "V5 Trivia Archive",
      studioSummary: { day: 29, cashCents: 140000, fans: 72, shippedGames: 5, officeLevel: 2 },
      localMeta: {
        storyState: { seenChapters: [1, 2, 3, 4, 5], collectedDevCapsules: ["cap_01", "cap_02"], founderOutfit: "sakura", studioCrest: "mikan" },
        emaWish: "Ship a 10/10 cozy classic!",
      },
    },
  ];

  for (const rawObj of versions) {
    const target = new MemoryStorage();
    // Seed global accessibility/audio preferences BEFORE import — migration must NEVER wipe them!
    target.setItem("sv_kamakura_calm_motion_v1", "1");
    target.setItem("sv_kamakura_volume_v1", "0.72");

    const parsed = backupCodec.parseAndValidateBackup(JSON.stringify(rawObj));
    const applied = backupCodec.applyStudioBackup(parsed, target);
    assert.equal(applied.studioName, rawObj.studioName);
    assert.equal(target.getItem("sv_kamakura_calm_motion_v1"), "1");
    assert.equal(target.getItem("sv_kamakura_volume_v1"), "0.72");
    const restoredStory = JSON.parse(target.getItem("sv_kamakura_story_v1") || "{}");
    assert.ok(Array.isArray(restoredStory.seenChapters) && restoredStory.seenChapters.includes(1));
  }
});

// ============================================================================
// 21. Preflight Hold Regressions (Fail-Before-Fix Unit Suite)
// ============================================================================
test("hudCss & escapePriority: gentle-pulse keyframes, tools-open stacking, and Escape modal priority", () => {
  const baseHudCss = readFileSync(resolve(WEB_SRC, "ui/styles/base-hud.css"), "utf8");
  assert.match(baseHudCss, /@keyframes\s+gentle-pulse\b/, "base-hud.css must define @keyframes gentle-pulse");
  assert.match(
    baseHudCss,
    /@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)/,
    "base-hud.css must respect prefers-reduced-motion for gentle-pulse",
  );
  assert.match(
    baseHudCss,
    /\.hud-layer\.tools-open\s+\.hud-top-bar[\s\S]*?z-index:\s*50\b/,
    "base-hud.css must elevate .hud-top-bar to z-index: 50 when .tools-open so popover clears desktop (30) and mobile (48) drawers",
  );

  // Escape must NEVER close #hud-tools-popover or hijack focus when a higher-priority modal/CRT/dialogue is open
  assert.equal(
    storyEngine.resolveEscapeDismissTarget({
      crtOpen: true,
      modalOpen: true,
      dialogueOpen: true,
      toolsMenuOpen: true,
      tourActive: true,
      photoMode: true,
      drawerOpen: true,
    }),
    "crt",
  );
  assert.equal(
    storyEngine.resolveEscapeDismissTarget({
      crtOpen: false,
      modalOpen: true,
      dialogueOpen: false,
      toolsMenuOpen: true,
      tourActive: false,
      photoMode: false,
      drawerOpen: true,
    }),
    "modal",
  );
  assert.equal(
    storyEngine.resolveEscapeDismissTarget({
      crtOpen: false,
      modalOpen: false,
      dialogueOpen: true,
      toolsMenuOpen: true,
      tourActive: false,
      photoMode: false,
      drawerOpen: false,
    }),
    "dialogue",
  );
  assert.equal(
    storyEngine.resolveEscapeDismissTarget({
      crtOpen: false,
      modalOpen: false,
      dialogueOpen: false,
      toolsMenuOpen: true,
      tourActive: true,
      photoMode: false,
      drawerOpen: true,
    }),
    "tools",
  );
  assert.equal(
    storyEngine.resolveEscapeDismissTarget({
      crtOpen: false,
      modalOpen: false,
      dialogueOpen: false,
      toolsMenuOpen: false,
      tourActive: false,
      photoMode: false,
      drawerOpen: true,
    }),
    "drawer",
  );
});

test("pitchDisclosure: non-default Audience & paid Launch Promo surface in collapsed summaryLine; tacticsMetaLabel aligns", () => {
  const withAudienceAndPromo = storyEngine.computePitchDisclosureDefaults({
    shippedCount: 1,
    engineOwned: false,
    engineId: null,
    userToggledAdvanced: false,
    userEngineChoice: null,
    focusLabel: "Design",
    sizeLabel: "Catalog",
    priceLabel: "Catalog",
    pricePercent: 100,
    audienceId: "regulars",
    audienceLabel: "Regulars",
    marketingId: "small",
    marketingLabel: "Small ad",
    marketingCostCents: 5000,
  });
  assert.equal(withAudienceAndPromo.summaryLine, "Design · Standard · Hand-Rolled · Regulars · Small ad ($50)");

  const defaultsOnly = storyEngine.computePitchDisclosureDefaults({
    shippedCount: 0,
    engineOwned: false,
    focusLabel: "Balanced",
    sizeLabel: "Catalog",
    priceLabel: "Catalog",
    pricePercent: 100,
    audienceId: "everyone",
    audienceLabel: "Everyone",
    marketingId: "none",
    marketingLabel: "None",
    marketingCostCents: 0,
  });
  assert.equal(defaultsOnly.summaryLine, "Balanced · Standard · Hand-Rolled");

  const tacticsGuidance = storyEngine.computeBuildCardGuidance({
    ready: false,
    devDays: 1,
    devDaysRequired: 3,
    bugsCount: 0,
    bugsFixing: false,
    hasPendingSpark: false,
    armedTactics: ["Side-Quest ✓", "Day Held ✓"],
    pivotOpen: false,
  });
  assert.equal(tacticsGuidance.tacticsMetaLabel, "Side-Quest ✓ · Day Held ✓");
  assert.equal(tacticsGuidance.tacticsSummaryLabel, "🧰 Producer Tactics · Side-Quest ✓ · Day Held ✓");

  const emptyTactics = storyEngine.computeBuildCardGuidance({
    ready: false,
    devDays: 1,
    devDaysRequired: 3,
    bugsCount: 0,
    bugsFixing: false,
    hasPendingSpark: false,
    armedTactics: [],
    pivotOpen: false,
  });
  assert.equal(emptyTactics.tacticsMetaLabel, "Optional");
});

test("sparkLifecycle: pending spark persists in StoryState, survives Escape/close, and only marks resolved on choice click", () => {
  memStorage.clear();
  // Legacy saves without spark fields default cleanly
  memStorage.setItem("sv_kamakura_story_v1", JSON.stringify({ seenChapters: [1] }));
  const legacyLoaded = storyEngine.loadStoryState();
  assert.equal(legacyLoaded.pendingSparkProductId, null);
  assert.deepEqual(legacyLoaded.sparkCardShownIds, []);

  // Persists pendingSparkProductId across reload
  storyEngine.setPendingSparkProductId("prod_day2");
  assert.equal(storyEngine.loadStoryState().pendingSparkProductId, "prod_day2");
  assert.equal(storyEngine.hasSparkCardBeenShown("prod_day2"), false);

  // Opening spark dialogue does NOT mark spark shown or resolved — dismissing with Escape/× preserves it!
  let capturedActions = [];
  const resolvedIds = [];
  const sparkShown = new Set();
  const host = {
    state: {
      employees: [{ id: "mira" }],
      journey: {
        company: { cashCents: 20000 },
        tycoon: {
          developing: {
            id: "prod_day2",
            topicId: "gaming",
            typeId: "course",
            bugs: { count: 0, fixing: false },
            feature: { added: false },
            crunch: { state: "idle" },
          },
        },
      },
    },
    studioName: "Spark Studio",
    app: { spawnEmoteAt() {}, spawnWorkBubblesNow() {} },
    worker: {
      addFeature: async () => {},
      setDayPlan: async () => {},
      crunch: async () => {},
      bootstrap: async () => ({}),
    },
    dialogue: {
      isOpen: () => false,
      open: (payload) => {
        capturedActions = payload.actions || [];
      },
      close: () => {},
    },
    hudLayerEl: { classList: { add() {}, remove() {} } },
    toastEl: { classList: { remove() {} } },
    sceneFadeEl: { classList: { add() {}, remove() {} } },
    sparkCardShownIds: sparkShown,
    onSparkResolved: (pid) => {
      resolvedIds.push(pid);
      storyEngine.markSparkCardResolved(pid);
    },
    isAnyModalOpen: () => false,
    isStoryTransitionPending: () => false,
    toggleDrawer() {},
    openDrawer() {},
    openGameShop() {},
    travelToScene: async () => {},
    refreshChrome() {},
    refreshMorningMail() {},
    getStoryRuntimeContext: () => ({}),
    handleTownDay: async () => {},
    syncFromBootstrap: async () => {},
    checkCareerMilestones: () => 0,
    replayHeartCutscene() {},
    toast() {},
  };

  const opened1 = dialogueFlowsMod.openMidBuildSparkFlow(host, false);
  assert.equal(opened1, true);
  assert.equal(capturedActions.length, 2);
  // Before clicking a choice (i.e. if user presses Escape or ×), spark MUST NOT be marked shown or cleared!
  assert.equal(sparkShown.has("prod_day2"), false, "Opening spark dialogue must NOT mark sparkCardShownIds before choice click");
  assert.equal(resolvedIds.length, 0);
  assert.equal(storyEngine.loadStoryState().pendingSparkProductId, "prod_day2");

  // Re-opening after Escape works cleanly
  const opened2 = dialogueFlowsMod.openMidBuildSparkFlow(host, false);
  assert.equal(opened2, true);

  // Clicking Choice B resolves & persists sparkCardShownIds and clears pendingSparkProductId!
  capturedActions[1].onClick();
  assert.equal(sparkShown.has("prod_day2"), true);
  assert.deepEqual(resolvedIds, ["prod_day2"]);
  const afterResolve = storyEngine.loadStoryState();
  assert.equal(afterResolve.pendingSparkProductId, null);
  assert.deepEqual(afterResolve.sparkCardShownIds, ["prod_day2"]);

  // Subsequent non-forced call must NOT duplicate spark
  assert.equal(dialogueFlowsMod.openMidBuildSparkFlow(host, false), false);

  // Studio reset wipes persisted spark state cleanly
  japaneseTheme.clearStudioLocalMeta();
  assert.equal(storyEngine.loadStoryState().pendingSparkProductId, null);
  assert.deepEqual(storyEngine.loadStoryState().sparkCardShownIds, []);
});

test("releaseDeferral: executeRelease and executeEarlyAccess defer Chapter 2 via skipStoryAutoTrigger & announcePendingStoryChapter", async () => {
  const makeHost = () => {
    const log = [];
    const boot = {
      journey: {
        tycoon: {
          calendar: { favoredTopics: [{ id: "gaming", name: "Gaming" }] },
          rival: { topicId: "cooking" },
          history: [{ id: "p_ship_1", topicId: "gaming", typeId: "course", review: { score: 8 } }],
        },
      },
    };
    const host = {
      state: boot,
      studioName: "Release Test Studio",
      app: {
        audio: { playUiClick: () => log.push("click") },
        burstShipCelebration: (opts) => log.push(`burst:${Boolean(opts?.isFirstLaunch)}`),
      },
      worker: {
        releaseProject: async (pid) => log.push(`release:${pid}`),
        earlyAccess: async () => log.push("earlyAccess"),
        bootstrap: async () => boot,
      },
      modals: {
        showReviewCeremony: (_prod, onDone) => {
          log.push("reviewModal");
          onDone();
        },
      },
      weatherForDay: () => "sunny",
      isAnyModalOpen: () => false,
      isDialogueOpen: () => false,
      toggleDrawer: (open) => log.push(`drawer:${open}`),
      syncFromBootstrap: async (_b, reset, skipStory) => {
        log.push(`sync:reset=${Boolean(reset)},skipStory=${Boolean(skipStory)}`);
      },
      maybeTriggerStoryChapter: () => {
        log.push("UNEXPECTED_AUTO_STORY");
        return true;
      },
      announcePendingStoryChapter: () => {
        log.push("announcePending:2");
        return 2;
      },
      checkCareerMilestones: () => 0,
      openAwardsCeremony: () => false,
      openMidBuildSparkCard: () => false,
      openMorningGazette: () => {},
      toast: (msg) => log.push(`toast:${msg}`),
    };
    return { host, log };
  };

  const rel = makeHost();
  await hudActionsMod.executeRelease(rel.host, "p_ship_1");
  assert.ok(rel.log.includes("sync:reset=false,skipStory=true"), "executeRelease must pass skipStoryAutoTrigger=true");
  assert.ok(rel.log.includes("announcePending:2"), "executeRelease must announce pending chapter on review close");
  assert.equal(rel.log.includes("UNEXPECTED_AUTO_STORY"), false);
  const reviewIdx = rel.log.indexOf("reviewModal");
  const burstIdx = rel.log.indexOf("burst:true");
  assert.ok(reviewIdx >= 0 && burstIdx > reviewIdx, `Ship celebration must fire AFTER review ceremony closes (not behind blurred modal): ${JSON.stringify(rel.log)}`);

  const ea = makeHost();
  await hudActionsMod.executeEarlyAccess(ea.host, "p_ship_1");
  assert.ok(ea.log.includes("sync:reset=false,skipStory=true"), "executeEarlyAccess must pass skipStoryAutoTrigger=true");
  assert.ok(ea.log.includes("announcePending:2"), "executeEarlyAccess must announce pending chapter on review close");
  assert.equal(ea.log.includes("UNEXPECTED_AUTO_STORY"), false);
});

test("boardRdDisclosure: guards Infinity minResearchCost when all topics/types unlocked", () => {
  const allUnlockedWithRp = storyEngine.computeBoardRdDisclosure({
    rp: 3,
    lockedCosts: [],
    shippedCount: 0,
    engineOwned: false,
    engineCanBuy: false,
    hasEngine: true,
  });
  assert.equal(allUnlockedWithRp.autoOpen, false);
  assert.equal(allUnlockedWithRp.summaryMeta.includes("Infinity"), false, `Never render Infinity RP: ${allUnlockedWithRp.summaryMeta}`);
  assert.match(allUnlockedWithRp.summaryMeta, /3 RP/);

  const lockedNormal = storyEngine.computeBoardRdDisclosure({
    rp: 2,
    lockedCosts: [4, 6],
    shippedCount: 0,
    engineOwned: false,
    engineCanBuy: false,
    hasEngine: true,
  });
  assert.equal(lockedNormal.autoOpen, false);
  assert.equal(lockedNormal.summaryMeta, "2 RP · Unlocks at 4 RP");

  const affordable = storyEngine.computeBoardRdDisclosure({
    rp: 4,
    lockedCosts: [4, 6],
    shippedCount: 0,
    engineOwned: false,
    engineCanBuy: false,
    hasEngine: true,
  });
  assert.equal(affordable.autoOpen, true);
  assert.equal(affordable.summaryMeta, "4 RP");
});

test("seasonPlanner: empty or malformed favoredTopics falls back cleanly to trendTopicIds", () => {
  const emptyPrimary = storyEngine.buildSeasonPlanner({
    calendar: {
      season: "summer",
      dayOfSeason: 4,
      favoredTopics: [],
      trendTopicIds: ["gaming"],
      nextEvent: { id: "expo", name: "Expo", daysUntil: 12 },
    },
    payroll: { cents: 0, payday: "Summer 28" },
    developing: { ready: false, devDays: 1, devDaysRequired: 3, topicId: "gaming" },
    cashCents: 20000,
  });
  assert.equal(emptyPrimary.hintTone, "great");
  assert.match(emptyPrimary.strategicHint, /\+20% Trend/);

  const malformedPrimary = storyEngine.buildSeasonPlanner({
    calendar: {
      season: "summer",
      dayOfSeason: 4,
      favoredTopics: [null, {}, "[object Object]"],
      trendTopicIds: ["gaming"],
      nextEvent: { id: "expo", name: "Expo", daysUntil: 12 },
    },
    payroll: { cents: 0, payday: "Summer 28" },
    developing: { ready: false, devDays: 1, devDaysRequired: 3, topicId: "gaming" },
    cashCents: 20000,
  });
  assert.equal(malformedPrimary.hintTone, "great");
  assert.match(malformedPrimary.strategicHint, /\+20% Trend/);
  assert.equal(malformedPrimary.strategicHint.includes("[object Object]"), false);
});

test("backupCodec: v1-v5 migration over populated Studio B clears omitted/null studio keys while preserving all 6 global prefs", () => {
  const GLOBAL_PREFS = {
    sv_kamakura_calm_motion_v1: "1",
    sv_kamakura_audio_muted_v1: "1",
    sv_kamakura_music_on_v1: "0",
    sv_kamakura_sfx_on_v1: "1",
    sv_kamakura_jukebox_track_v1: "evening_tide",
    sv_kamakura_volume_v1: "0.72",
  };

  const seedPopulatedStudioB = () => {
    const s = new MemoryStorage();
    // Seed ALL 9 studio-scoped keys from a rich prior Studio B
    s.setItem("sv_kamakura_studio_name_v1", "Populated Studio B");
    s.setItem("sv_kamakura_story_v1", JSON.stringify({ seenChapters: [1, 2, 3, 4, 5], founderOutfit: "sakura", pendingSparkProductId: "stale_p" }));
    s.setItem("sv_kamakura_hearts_v1", JSON.stringify({ mira: 5, theo: 4 }));
    s.setItem("sv_kamakura_heart_events_v1", JSON.stringify({ mira: [2, 4] }));
    s.setItem("sv_kamakura_game_titles_v1", JSON.stringify({ stale_p: "Stale Studio B Hit" }));
    s.setItem("sv_kamakura_cart_designs_v1", JSON.stringify({ stale_p: { shellId: "gold", stickerId: "goty" } }));
    s.setItem("sv_kamakura_scrapbook_v1", JSON.stringify([{ id: "stale_photo", caption: "Studio B Photo" }]));
    s.setItem("sv_kamakura_ema_wish_v1", "Stale Studio B Ema Wish");
    s.setItem("sv_kamakura_mail_read_day_v1", "19");
    // Seed ALL 6 global user preferences
    for (const [k, v] of Object.entries(GLOBAL_PREFS)) s.setItem(k, v);
    return s;
  };

  const assertGlobalPrefsIntact = (s, label) => {
    for (const [k, v] of Object.entries(GLOBAL_PREFS)) {
      assert.equal(s.getItem(k), v, `${label}: global preference ${k} must never be modified`);
    }
  };

  // v1 backup: has storyState & hearts only; omits heartEvents, gameTitles, cartridgeDesigns, scrapbook, emaWish
  const s1 = seedPopulatedStudioB();
  const p1 = backupCodec.parseAndValidateBackup(JSON.stringify({
    schema: "kamakura-studio-backup-v1",
    exportedAt: "2026-01-01T00:00:00Z",
    studioName: "V1 Pier Workshop",
    studioSummary: { day: 3, cashCents: 18000, fans: 4, shippedGames: 1, officeLevel: 1 },
    localMeta: {
      storyState: { seenChapters: [1], decisions: [], storyFlags: {} },
      hearts: { haru: 2 },
    },
  }));
  backupCodec.applyStudioBackup(p1, s1);
  assertGlobalPrefsIntact(s1, "v1");
  assert.deepEqual(JSON.parse(s1.getItem("sv_kamakura_story_v1") || "{}").seenChapters, [1]);
  assert.deepEqual(JSON.parse(s1.getItem("sv_kamakura_hearts_v1") || "{}"), { haru: 2 });
  assert.equal(s1.getItem("sv_kamakura_heart_events_v1"), null, "v1 import must clear stale heartEvents");
  assert.equal(s1.getItem("sv_kamakura_game_titles_v1"), null, "v1 import must clear stale gameTitles");
  assert.equal(s1.getItem("sv_kamakura_cart_designs_v1"), null, "v1 import must clear stale cartridgeDesigns");
  assert.equal(s1.getItem("sv_kamakura_scrapbook_v1"), null, "v1 import must clear stale scrapbook");
  assert.equal(s1.getItem("sv_kamakura_ema_wish_v1"), null, "v1 import must clear stale emaWish");
  assert.equal(s1.getItem("sv_kamakura_mail_read_day_v1"), null, "v1 import must clear stale mailReadDay");

  // v2 backup: has storyState, hearts, gameTitles; omits cartridgeDesigns, scrapbook, emaWish
  const s2 = seedPopulatedStudioB();
  const p2 = backupCodec.parseAndValidateBackup(JSON.stringify({
    schema: "kamakura-studio-backup-v2",
    exportedAt: "2026-02-01T00:00:00Z",
    studioName: "V2 Lantern Loft",
    studioSummary: { day: 8, cashCents: 42000, fans: 14, shippedGames: 2, officeLevel: 1 },
    localMeta: {
      storyState: { seenChapters: [1, 2], discoveredFieldNotes: ["fn_studio_boat"], unlockedDecor: ["wall_posters"] },
      hearts: { mira: 3 },
      gameTitles: { p1: "Wave Runner" },
    },
  }));
  backupCodec.applyStudioBackup(p2, s2);
  assertGlobalPrefsIntact(s2, "v2");
  assert.deepEqual(JSON.parse(s2.getItem("sv_kamakura_game_titles_v1") || "{}"), { p1: "Wave Runner" });
  assert.deepEqual(JSON.parse(s2.getItem("sv_kamakura_story_v1") || "{}").discoveredFieldNotes, ["fn_studio_boat"]);
  assert.equal(s2.getItem("sv_kamakura_scrapbook_v1"), null, "v2 import must clear stale scrapbook");
  assert.equal(s2.getItem("sv_kamakura_cart_designs_v1"), null, "v2 import must clear stale cartridgeDesigns");

  // v3 backup: has storyState (seals + matchaRitualDay) & scrapbook; null hearts/gameTitles
  const s3 = seedPopulatedStudioB();
  const p3 = backupCodec.parseAndValidateBackup(JSON.stringify({
    schema: "kamakura-studio-backup-v3",
    exportedAt: "2026-03-01T00:00:00Z",
    studioName: "V3 Sakura Postcard",
    studioSummary: { day: 14, cashCents: 65000, fans: 28, shippedGames: 3, officeLevel: 2 },
    localMeta: {
      storyState: { seenChapters: [1, 2, 3], earnedSeasonalSeals: ["spring"], matchaRitualDay: 6 },
      hearts: null,
      gameTitles: null,
      scrapbook: [{ id: "ph1", caption: "Sunset Pier", thumbDataUrl: "data:image/jpeg;base64,aa", locationName: "Studio", year: 1, day: 6 }],
    },
  }));
  backupCodec.applyStudioBackup(p3, s3);
  assertGlobalPrefsIntact(s3, "v3");
  assert.equal(JSON.parse(s3.getItem("sv_kamakura_scrapbook_v1") || "[]")[0]?.caption, "Sunset Pier");
  assert.equal(JSON.parse(s3.getItem("sv_kamakura_story_v1") || "{}").matchaRitualDay, 6);
  assert.equal(s3.getItem("sv_kamakura_hearts_v1"), null, "v3 null hearts must clear stale hearts");
  assert.equal(s3.getItem("sv_kamakura_game_titles_v1"), null, "v3 null gameTitles must clear stale gameTitles");

  // v4 backup: has founderOutfit, studioCrest & cartridgeDesigns; omits scrapbook
  const s4 = seedPopulatedStudioB();
  const p4 = backupCodec.parseAndValidateBackup(JSON.stringify({
    schema: "kamakura-studio-backup-v4",
    exportedAt: "2026-04-01T00:00:00Z",
    studioName: "V4 Matcha Identity",
    studioSummary: { day: 20, cashCents: 91000, fans: 45, shippedGames: 4, officeLevel: 2 },
    localMeta: {
      storyState: { seenChapters: [1, 2, 3, 4], founderOutfit: "matcha", studioCrest: "wave" },
      cartridgeDesigns: { p1: { shellId: "enoden", stickerId: "indie" } },
    },
  }));
  backupCodec.applyStudioBackup(p4, s4);
  assertGlobalPrefsIntact(s4, "v4");
  assert.equal(JSON.parse(s4.getItem("sv_kamakura_story_v1") || "{}").founderOutfit, "matcha");
  assert.equal(JSON.parse(s4.getItem("sv_kamakura_story_v1") || "{}").studioCrest, "wave");
  assert.equal(JSON.parse(s4.getItem("sv_kamakura_cart_designs_v1") || "{}").p1?.shellId, "enoden");
  assert.equal(s4.getItem("sv_kamakura_scrapbook_v1"), null, "v4 omitted scrapbook must clear stale scrapbook");

  // v5 backup: has collectedDevCapsules & emaWish; omits cartridgeDesigns & scrapbook
  const s5 = seedPopulatedStudioB();
  const p5 = backupCodec.parseAndValidateBackup(JSON.stringify({
    schema: "kamakura-studio-backup-v5",
    exportedAt: "2026-05-01T00:00:00Z",
    studioName: "V5 Trivia Archive",
    studioSummary: { day: 29, cashCents: 140000, fans: 72, shippedGames: 5, officeLevel: 2 },
    localMeta: {
      storyState: { seenChapters: [1, 2, 3, 4, 5], collectedDevCapsules: ["cap_01", "cap_02"], founderOutfit: "sakura", studioCrest: "mikan" },
      emaWish: "Ship a 10/10 cozy classic!",
    },
  }));
  backupCodec.applyStudioBackup(p5, s5);
  assertGlobalPrefsIntact(s5, "v5");
  assert.deepEqual(JSON.parse(s5.getItem("sv_kamakura_story_v1") || "{}").collectedDevCapsules, ["cap_01", "cap_02"]);
  assert.equal(s5.getItem("sv_kamakura_ema_wish_v1"), "Ship a 10/10 cozy classic!");
  assert.equal(s5.getItem("sv_kamakura_cart_designs_v1"), null, "v5 omitted cartridgeDesigns must clear stale cartridgeDesigns");
  assert.equal(s5.getItem("sv_kamakura_scrapbook_v1"), null, "v5 omitted scrapbook must clear stale scrapbook");

  // Backwards-compatibility: minimal StorageLike without removeItem still succeeds cleanly
  const minimalMap = new Map();
  const minimalStorage = {
    getItem: (k) => (minimalMap.has(k) ? minimalMap.get(k) : null),
    setItem: (k, v) => minimalMap.set(k, v),
  };
  assert.doesNotThrow(() => backupCodec.applyStudioBackup(p1, minimalStorage));
  assert.equal(JSON.parse(minimalStorage.getItem("sv_kamakura_hearts_v1") || "{}").haru, 2);
});

// ============================================================================
// Diegetic World Next-Action Beacon & Walk-Up Station Proximity (Stardew feel)
// ============================================================================
test("sceneDirector: computeWorldNextActionCue guides first-time, mid-build, returning, and away scenes with at most one beacon", () => {
  const base = {
    scene: "studio",
    tier: 1,
    day: 1,
    hiredCount: 0,
    shippedCount: 0,
    isDeveloping: false,
    isReady: false,
    bugsCount: 0,
    bugsFixing: false,
    hasPendingSpark: false,
    ownedUpgrades: 0,
    hasAffordableUpgrade: false,
    matchaDoneToday: false,
    giftTokensRemaining: 1,
    devCapsulePulledToday: false,
  };

  // First-time Day 1: Recruit Mina -> Pitch Game #1 -> Calm build
  assert.deepEqual(sceneDirector.computeWorldNextActionCue(base), {
    stationId: "dev-desks",
    label: "Recruit Mina",
    intent: "recruit",
    tone: "amber",
  });
  assert.deepEqual(sceneDirector.computeWorldNextActionCue({ ...base, hiredCount: 1 }), {
    stationId: "dev-desks",
    label: "Pitch Game #1",
    intent: "pitch",
    tone: "amber",
  });
  assert.equal(
    sceneDirector.computeWorldNextActionCue({ ...base, hiredCount: 1, isDeveloping: true }),
    null,
    "Day 1 mid-build stays calm without nagging",
  );

  // Day 2 active build: suppressed while desk Idea! spark is pending, then invites optional Tea Break?
  assert.equal(
    sceneDirector.computeWorldNextActionCue({ ...base, day: 2, hiredCount: 1, isDeveloping: true, hasPendingSpark: true }),
    null,
    "Must not double-beacon when desk spark widget is already pending",
  );
  assert.deepEqual(
    sceneDirector.computeWorldNextActionCue({ ...base, day: 2, hiredCount: 1, isDeveloping: true, hasPendingSpark: false }),
    { stationId: "seaside-deck", label: "Tea Break?", intent: "matcha", tone: "teal", optional: true },
  );
  assert.equal(
    sceneDirector.computeWorldNextActionCue({
      ...base,
      day: 2,
      hiredCount: 1,
      isDeveloping: true,
      hasPendingSpark: false,
      matchaDismissedToday: true,
    }),
    null,
    "Dismissing Tea Break? quiets the optional veranda cue for the rest of today",
  );
  assert.deepEqual(
    sceneDirector.computeWorldNextActionCue({ ...base, tier: 2, day: 2, hiredCount: 1, isDeveloping: true }),
    { stationId: "coffee-bar", label: "Tea Break?", intent: "matcha", tone: "teal", optional: true },
  );
  assert.equal(
    sceneDirector.computeWorldNextActionCue({ ...base, day: 2, hiredCount: 1, isDeveloping: true, matchaDoneToday: true }),
    null,
  );

  // Bugs & Ready-to-Ship priority
  assert.deepEqual(
    sceneDirector.computeWorldNextActionCue({ ...base, day: 3, hiredCount: 1, isDeveloping: true, bugsCount: 1, isReady: true }),
    { stationId: "dev-desks", label: "1 Bug Left", intent: "bugs", tone: "danger" },
  );
  assert.deepEqual(
    sceneDirector.computeWorldNextActionCue({ ...base, day: 3, hiredCount: 1, isDeveloping: true, bugsCount: 3 }),
    { stationId: "dev-desks", label: "3 Bugs", intent: "bugs", tone: "danger" },
  );
  assert.deepEqual(
    sceneDirector.computeWorldNextActionCue({ ...base, day: 3, hiredCount: 1, isDeveloping: true, bugsCount: 1, bugsFixing: true, isReady: true }),
    { stationId: "dev-desks", label: "Fix Today", intent: "bugs", tone: "amber" },
  );
  assert.deepEqual(
    sceneDirector.computeWorldNextActionCue({ ...base, day: 4, hiredCount: 1, isDeveloping: true, bugsCount: 0, isReady: true }),
    { stationId: "dev-desks", label: "Ship Game!", intent: "ship", tone: "great" },
  );

  // Returning player idle studio: Adopt Mikan? as optional invitation when affordable -> Pitch Next Game
  assert.deepEqual(
    sceneDirector.computeWorldNextActionCue({
      ...base,
      day: 6,
      hiredCount: 1,
      shippedCount: 1,
      ownedUpgrades: 0,
      hasAffordableUpgrade: true,
    }),
    { stationId: "coffee-bar", label: "Adopt Mikan?", intent: "upgrades", tone: "amber", optional: true },
  );
  assert.deepEqual(
    sceneDirector.computeWorldNextActionCue({
      ...base,
      day: 8,
      hiredCount: 2,
      shippedCount: 2,
      ownedUpgrades: 1,
      hasAffordableUpgrade: true,
    }),
    { stationId: "dev-desks", label: "Pitch Next Game", intent: "pitch", tone: "teal" },
  );

  // Away scenes: town, shrine, expo (all marked optional: true)
  assert.deepEqual(
    sceneDirector.computeWorldNextActionCue({ ...base, scene: "town", giftTokensRemaining: 1 }),
    { stationId: "town-shop", label: "Free Gift!", intent: "shop", tone: "amber", optional: true },
  );
  assert.deepEqual(
    sceneDirector.computeWorldNextActionCue({ ...base, scene: "town", giftTokensRemaining: 0, devCapsulePulledToday: false }),
    { stationId: "town-shop", label: "Dev Capsule", intent: "shop", tone: "teal", optional: true },
  );
  assert.equal(
    sceneDirector.computeWorldNextActionCue({ ...base, scene: "town", giftTokensRemaining: 0, devCapsulePulledToday: true }),
    null,
  );
  assert.deepEqual(
    sceneDirector.computeWorldNextActionCue({ ...base, scene: "shrine" }),
    { stationId: "shrine-omikuji", label: "Draw Omikuji", intent: "shrine", tone: "teal", optional: true },
  );
  assert.deepEqual(
    sceneDirector.computeWorldNextActionCue({ ...base, scene: "expo", shippedCount: 0 }),
    { stationId: "expo-stage", label: "Live Encore", intent: "encore", tone: "teal", optional: true },
  );
  assert.deepEqual(
    sceneDirector.computeWorldNextActionCue({ ...base, scene: "expo", shippedCount: 2 }),
    { stationId: "expo-booth", label: "Play CRT", intent: "expo", tone: "amber", optional: true },
  );
});

test("sceneDirector: findNearestStation stays quiet at studio spawns and triggers on walk-up proximity", () => {
  const tier1Stations = [
    { id: "dev-desks", label: "Dev Desks", x: 392, y: 144, icon: "code", action: "projects" },
    { id: "corkboard", label: "Milestone Board", x: 562, y: 134, icon: "plan", action: "story" },
    { id: "coffee-bar", label: "Coffee & Gear", x: 510, y: 186, icon: "coffee", action: "upgrades" },
    { id: "seaside-deck", label: "Veranda Tea Table", x: 274, y: 228, icon: "deck", action: "team" },
  ];
  // Tier 1 spawn (388, 236) stays clear of accidental proximity popups
  assert.equal(sceneDirector.findNearestStation(388, 236, tier1Stations, 58), null);
  // Walking near dev-desks or seaside-deck surfaces the closest station
  assert.equal(sceneDirector.findNearestStation(400, 184, tier1Stations, 58)?.id, "dev-desks");
  assert.equal(sceneDirector.findNearestStation(292, 224, tier1Stations, 58)?.id, "seaside-deck");

  const tier2Stations = [
    { id: "dev-desks", label: "Loft Dev Desks", x: 362, y: 108, icon: "code", action: "projects" },
    { id: "collab-table", label: "Studio Table", x: 402, y: 168, icon: "plan", action: "team" },
  ];
  // Tier 2 spawn (356, 212) stays clear
  assert.equal(sceneDirector.findNearestStation(356, 212, tier2Stations, 58), null);
  assert.equal(sceneDirector.findNearestStation(392, 180, tier2Stations, 58)?.id, "collab-table");
});

test("sceneDirector: object-fit:cover projection is bijective across 16:9, portrait 390x844, and ultrawide 1440x540", () => {
  // 1. Exact 16:9 desktop (1280x720): zero crop, scale = 2
  const deskRect = { left: 0, top: 0, width: 1280, height: 720 };
  const deskProj = sceneDirector.computeCoverProjection(deskRect, 640, 360);
  assert.equal(deskProj.scale, 2);
  assert.equal(deskProj.offsetX, 0);
  assert.equal(deskProj.offsetY, 0);
  assert.equal(deskProj.visibleStageMinX, 0);
  assert.equal(deskProj.visibleStageMaxX, 640);
  const deskClient = sceneDirector.coverStageToClientPoint(392, 138, deskRect, 640, 360);
  assert.deepEqual(deskClient, { x: 784, y: 276 });
  assert.deepEqual(sceneDirector.clientToCoverStagePoint(784, 276, deskRect, 640, 360), { x: 392, y: 138 });

  // 2. Portrait mobile (390x844): horizontal crop! dev-desks (392, 138) renders at ~363.8px (NOT linear 238.9px!)
  const mobRect = { left: 0, top: 0, width: 390, height: 844 };
  const mobProj = sceneDirector.computeCoverProjection(mobRect, 640, 360);
  assert.ok(Math.abs(mobProj.scale - 844 / 360) < 1e-9);
  assert.ok(mobProj.offsetX < -550 && mobProj.offsetY === 0);
  const mobClient = sceneDirector.coverStageToClientPoint(392, 138, mobRect, 640, 360);
  assert.ok(Math.abs(mobClient.x - 363.822) < 0.05, `Expected portrait visual X ~363.8, got ${mobClient.x}`);
  assert.ok(Math.abs(mobClient.y - 323.533) < 0.05, `Expected portrait visual Y ~323.5, got ${mobClient.y}`);
  const mobBack = sceneDirector.clientToCoverStagePoint(mobClient.x, mobClient.y, mobRect, 640, 360);
  assert.ok(Math.abs(mobBack.x - 392) < 1e-9 && Math.abs(mobBack.y - 138) < 1e-9);
  // Former phantom linear coordinate (238.875, 323.533) must map to empty space ~53px left of dev-desks!
  const phantomStage = sceneDirector.clientToCoverStagePoint(238.875, 323.533, mobRect, 640, 360);
  assert.ok(Math.abs(phantomStage.x - 392) > 50, `Phantom point must not map near dev-desks: ${phantomStage.x}`);

  // 3. Contrasting ultrawide (1440x540): vertical crop! dev-desks (392, 138) renders at y=175.5 (NOT linear 207!)
  const wideRect = { left: 10, top: 20, width: 1440, height: 540 };
  const wideProj = sceneDirector.computeCoverProjection(wideRect, 640, 360);
  assert.equal(wideProj.scale, 2.25);
  assert.equal(wideProj.offsetX, 0);
  assert.equal(wideProj.offsetY, -135);
  const wideClient = sceneDirector.coverStageToClientPoint(392, 138, wideRect, 640, 360);
  assert.deepEqual(wideClient, { x: 892, y: 195.5 });
  const wideBack = sceneDirector.clientToCoverStagePoint(wideClient.x, wideClient.y, wideRect, 640, 360);
  assert.ok(Math.abs(wideBack.x - 392) < 1e-9 && Math.abs(wideBack.y - 138) < 1e-9);

  // 4. Degenerate 0x0 rect fallback does not throw or return NaN
  const zeroProj = sceneDirector.computeCoverProjection({ left: 0, top: 0, width: 0, height: 0 }, 640, 360);
  assert.equal(zeroProj.scale, 1);
  assert.deepEqual(sceneDirector.clientToCoverStagePoint(100, 50, { left: 0, top: 0, width: 0, height: 0 }, 640, 360), { x: 100, y: 50 });
});

test("pitchTradeoff: surfaces genre craft emphasis, unit price scaling, and contrasting second-game tradeoffs without prescribing a dominant option", () => {
  const lastLaunch = {
    title: "Pixel Shrine: Odyssey",
    topicId: "gaming",
    topicName: "Pixel Dungeon",
    score: 7,
    fit: "okay",
    bugs: 1,
    wasRivalClash: false,
  };

  // Pitch A: Trending fast 2d Code-led Pixel Puzzle ($19)
  const pitchA = storyEngine.buildPitchTradeoffBrief({
    selectedTopicId: "fitness",
    selectedTopicName: "Coastal Surfing",
    selectedTypeName: "Pixel Puzzle",
    typeWeights: { devDays: 2, priceCents: 1900, design: 2, tech: 3, hype: 1 },
    estDays: 2,
    teamDesign: 5,
    teamTech: 4,
    teamHype: 3,
    discoveredFit: null,
    isRumored: false,
    isFavored: true,
    isRivalTopic: false,
    selectedSize: "catalog",
    selectedAudience: "everyone",
    selectedPrice: 100,
    selectedFocus: "balanced",
    hasPriorOnTopic: false,
    lastLaunch,
  });
  assert.equal(pitchA.genreLeadLabel, "Code-led");
  assert.equal(pitchA.unitPriceDollars, 19);
  assert.equal(pitchA.hasPriorOnTopic, false);
  assert.match(pitchA.tradeoffLine, /\+20% season demand/);
  assert.match(pitchA.tradeoffLine, /\$19/);
  assert.match(pitchA.lastLaunchLine, /★7\/10/);
  assert.match(pitchA.lastLaunchLine, /1 bug/);

  // Pitch B: Repeat Game #1 pair (Pixel Dungeon x Cozy RPG, discovered Okay)
  const pitchB = storyEngine.buildPitchTradeoffBrief({
    selectedTopicId: "gaming",
    selectedTopicName: "Pixel Dungeon",
    selectedTypeName: "Cozy RPG",
    typeWeights: { devDays: 3, priceCents: 4900, design: 3, tech: 1, hype: 2 },
    estDays: 3,
    teamDesign: 5,
    teamTech: 4,
    teamHype: 3,
    discoveredFit: "okay",
    priorComboScore: 7,
    isRumored: false,
    isFavored: false,
    isRivalTopic: false,
    selectedSize: "catalog",
    selectedAudience: "everyone",
    selectedPrice: 100,
    selectedFocus: "balanced",
    hasPriorOnTopic: true,
    lastLaunch,
  });
  assert.equal(pitchB.genreLeadLabel, "Design-led");
  assert.equal(pitchB.unitPriceDollars, 49);
  assert.equal(pitchB.hasPriorOnTopic, true);
  assert.equal(pitchB.tradeoffTone, "amber");
  assert.match(pitchB.tradeoffLine, /△ Okay/);
  assert.match(pitchB.tradeoffLine, /★7\/10/);
});

test("pitchTradeoff: explains active Strategy levers accurately including Regulars eligibility warning and price-vs-copies tradeoff", () => {
  // Regulars on an UNTRIED theme warns clearly (+0★)
  const warnBrief = storyEngine.buildPitchTradeoffBrief({
    selectedTopicId: "fitness",
    selectedTopicName: "Coastal Surfing",
    selectedTypeName: "Cozy RPG",
    typeWeights: { devDays: 3, priceCents: 4900, design: 3, tech: 1, hype: 2 },
    estDays: 4,
    teamDesign: 5,
    teamTech: 4,
    teamHype: 3,
    discoveredFit: null,
    isRumored: false,
    isFavored: true,
    isRivalTopic: false,
    selectedSize: "long",
    selectedAudience: "regulars",
    selectedPrice: 120,
    selectedFocus: "design",
    hasPriorOnTopic: false,
    lastLaunch: null,
  });
  assert.equal(warnBrief.unitPriceDollars, 59);
  assert.equal(warnBrief.tradeoffTone, "warn");
  assert.match(warnBrief.tradeoffLine, /needs a past Coastal Surfing game/);
  assert.match(warnBrief.tradeoffLine, /Long \(\+1d build, \+10% copies\)/);
  assert.match(warnBrief.tradeoffLine, /\+20% price \(\$59, −20% copies\)/);
  assert.equal(warnBrief.lastLaunchLine, null);

  // Regulars on a RETURNING theme confirms +2★ and -20% price shows +20% copies
  const activeBrief = storyEngine.buildPitchTradeoffBrief({
    selectedTopicId: "gaming",
    selectedTopicName: "Pixel Dungeon",
    selectedTypeName: "Cozy RPG",
    typeWeights: { devDays: 3, priceCents: 4900, design: 3, tech: 1, hype: 2 },
    estDays: 2,
    teamDesign: 5,
    teamTech: 4,
    teamHype: 3,
    discoveredFit: "okay",
    isRumored: false,
    isFavored: false,
    isRivalTopic: false,
    selectedSize: "short",
    selectedAudience: "regulars",
    selectedPrice: 80,
    selectedFocus: "balanced",
    hasPriorOnTopic: true,
    lastLaunch: {
      title: "Sunrise Swell",
      topicId: "fitness",
      topicName: "Coastal Surfing",
      score: 8,
      fit: "great",
      bugs: 0,
      wasRivalClash: false,
    },
  });
  assert.equal(activeBrief.unitPriceDollars, 39);
  assert.equal(activeBrief.tradeoffTone, "good");
  assert.match(activeBrief.tradeoffLine, /Regulars \(\+2★ on returning Pixel Dungeon\)/);
  assert.match(activeBrief.tradeoffLine, /Short \(−1d build, −10% copies\)/);
  assert.match(activeBrief.tradeoffLine, /−20% price \(\$39, \+20% copies\)/);
  assert.match(activeBrief.lastLaunchLine, /returning to Coastal Surfing unlocks Regulars/);
});

test("activeBuildDirection: surfaces distinct committed tradeoffs for Short Code-led vs Long Design-led builds and aligns work bubbles", () => {
  const shortCode = storyEngine.buildActiveBuildDirection({
    dev: {
      topicId: "fitness",
      typeId: "template_pack",
      pricePercent: 100,
      priceCents: 1900,
      size: null,
      audience: null,
      focus: null,
    },
    typeWeights: { design: 2, tech: 3, hype: 1, priceCents: 1900 },
    favoredTopicIds: ["fitness", "dating"],
    rivalTopicId: "cooking",
    shippedHistory: [{ topicId: "gaming", typeId: "course" }],
  });
  assert.equal(shortCode.leadStat, "tech");
  assert.equal(shortCode.focusHintLabel, "Genre favors Code");
  assert.deepEqual(
    shortCode.tags.map((t) => t.label),
    ["Code-led · $19", "🔥 +20% Trend"],
  );

  const longDesign = storyEngine.buildActiveBuildDirection({
    dev: {
      topicId: "gaming",
      typeId: "course",
      pricePercent: 120,
      priceCents: 5880,
      size: { id: "long", label: "Long" },
      audience: { id: "regulars", label: "Regulars" },
      focus: { id: "design", label: "Design", stat: "design", bonus: 1 },
    },
    typeWeights: { design: 3, tech: 1, hype: 2, priceCents: 4900 },
    favoredTopicIds: ["fitness", "dating"],
    rivalTopicId: "cooking",
    shippedHistory: [{ topicId: "gaming", typeId: "course" }],
  });
  assert.equal(longDesign.leadStat, "design");
  assert.equal(longDesign.focusHintLabel, "Genre favors Design");
  assert.deepEqual(
    longDesign.tags.map((t) => t.label),
    ["Design-led · $59 (+20%)", "Long (+10% copies)", "Regulars (+2★ ✓)", "Start +1 Design"],
  );

  // Untried Regulars + Rival clash warns accurately
  const rivalUntried = storyEngine.buildActiveBuildDirection({
    dev: {
      topicId: "cooking",
      typeId: "newsletter",
      pricePercent: 80,
      priceCents: 720,
      size: { id: "short", label: "Short" },
      audience: { id: "regulars", label: "Regulars" },
      focus: null,
    },
    typeWeights: { design: 1, tech: 1, hype: 3, priceCents: 900 },
    favoredTopicIds: ["fitness"],
    rivalTopicId: "cooking",
    shippedHistory: [{ topicId: "gaming", typeId: "course" }],
  });
  assert.equal(rivalUntried.leadStat, "hype");
  assert.deepEqual(
    rivalUntried.tags.map((t) => t.label),
    ["Hype-led · $7 (−20%)", "⚠ −10% Rival", "Short (−10% copies)", "Regulars (+0★)"],
  );

  // Work bubble alignment under default "even" plan vs explicit override
  assert.equal(sceneDirector.computeWorkBubbleKind("founder", 0, "even", 0, "tech"), "code");
  assert.equal(sceneDirector.computeWorkBubbleKind("founder", 0, "even", 0, "design"), "design");
  assert.equal(sceneDirector.computeWorkBubbleKind("founder", 0, "hype", 0, "tech"), "hype");
  assert.equal(sceneDirector.computeWorkBubbleKind("founder", 2, "even", 0, "tech"), "bug");
});

test("readyBugSquash: arming Squash Bugs on a ready build flips primary CTA to End Day, keeps honest cost/escape hatch, and updates Day Ledger", () => {
  const unarmed = storyEngine.computeBuildCardGuidance({
    ready: true,
    devDays: 3,
    devDaysRequired: 3,
    bugsCount: 1,
    bugsFixing: false,
    hasPendingSpark: false,
    armedTactics: [],
    pivotOpen: false,
  });
  assert.equal(unarmed.primaryAction, "ship");
  assert.equal(unarmed.recommendationTone, "amber");
  assert.match(unarmed.recommendationBanner || "", /1 extra day/i);

  const armed = storyEngine.computeBuildCardGuidance({
    ready: true,
    devDays: 3,
    devDaysRequired: 3,
    bugsCount: 2,
    bugsFixing: true,
    hasPendingSpark: false,
    armedTactics: [],
    pivotOpen: false,
  });
  assert.equal(armed.primaryAction, "work_end_day");
  assert.equal(armed.recommendationTone, "great");
  assert.match(armed.recommendationBanner || "", /Run Bug-Squash Pass & End Day/i);
  assert.match(armed.recommendationBanner || "", /Ship Now Anyway/i);
});

test("executeEndDay: armed bug-squash pass surfaces cleared bug count in Day Ledger and calls burstBugSquash(true)", async () => {
  let ledgerData = null;
  const bugBursts = [];
  const host = {
    state: {
      clock: { day: 4 },
      journey: {
        company: { cashCents: 0, reputation: 0 },
        tycoon: {
          developing: { id: "p1", name: "Starlit Blade", devDays: 3, devDaysRequired: 3, ready: true, bugs: { count: 2, cleared: 0, fixing: true } },
          history: [],
        },
      },
    },
    studioName: "Shonan Studio",
    app: {
      burstBugSquash: (resolved) => bugBursts.push(resolved),
      spawnWorkBubblesNow: () => {},
      celebrateDailySales: () => {},
    },
    worker: {
      endDay: async () => ({}),
      bootstrap: async () => ({
        clock: { day: 5 },
        journey: {
          company: { cashCents: 0, reputation: 0 },
          tycoon: {
            calendar: { season: "spring", label: "Spring 5 · Year 1" },
            developing: {
              id: "p1",
              name: "Starlit Blade",
              devDays: 4,
              devDaysRequired: 3,
              ready: true,
              design: 15,
              tech: 12,
              hype: 9,
              bugs: { count: 0, cleared: 3, fixing: false },
            },
            history: [],
          },
        },
      }),
    },
    modals: {
      showDayLedger: (data) => {
        ledgerData = data;
      },
      scheduleAfterAllClosed: () => {},
    },
    weatherForDay: () => "sunny",
    isAnyModalOpen: () => false,
    isDialogueOpen: () => false,
    toggleDrawer: () => {},
    syncFromBootstrap: async () => {},
    maybeTriggerStoryChapter: () => false,
    checkCareerMilestones: () => 0,
    openAwardsCeremony: () => false,
    openMidBuildSparkCard: () => false,
    openMorningGazette: () => {},
    toast: () => {},
  };

  await hudActionsMod.executeEndDay(host);
  assert.ok(ledgerData);
  assert.match(ledgerData.devSummary, /Squashed 2 bugs! ✓ Clean & READY TO SHIP!/);
  assert.deepEqual(bugBursts, [true]);
});

test("executeEndDay: ending a day while away in Town returns home to Studio, surfaces a single gift + Dev Capsule even after next-day token sync, and avoids false positives on studio-only days", async () => {
  memStorage.clear();
  storyEngine.syncDailyGiftToken(5);
  // Claim just ONE regional gift via real API and pull 1 Retro Dev Capsule on Day 5
  const claim = storyEngine.claimRegionalGift("uji_matcha", 5);
  assert.equal(claim.ok, true);
  const st = storyEngine.loadStoryState();
  st.lastCapsuleDay = 5;
  storyEngine.saveStoryState(st);

  let currentScene = "town";
  let returnedHomeCount = 0;
  let ledgerData = null;
  let clockDay = 5;

  const host = {
    state: {
      clock: { day: 5 },
      journey: {
        company: { cashCents: 83300, reputation: 3 },
        tycoon: {
          developing: { id: "p2", name: "Saltwind Board", devDays: 1, devDaysRequired: 3, ready: false, bugs: { count: 0, cleared: 0, fixing: false } },
          history: [],
        },
      },
    },
    studioName: "Kamakura Lantern Works",
    app: {
      getScene: () => currentScene,
      burstBugSquash: () => {},
      spawnWorkBubblesNow: () => {},
      celebrateDailySales: () => {},
    },
    worker: {
      endDay: async () => {
        clockDay += 1;
        return {};
      },
      bootstrap: async () => ({
        clock: { day: clockDay },
        journey: {
          company: { cashCents: 132300, reputation: 5 },
          tycoon: {
            calendar: { season: "spring", label: `Spring ${clockDay} · Year 1` },
            developing: { id: "p2", name: "Saltwind Board", devDays: 2, devDaysRequired: 3, ready: false, design: 10, tech: 8, hype: 6, bugs: { count: 1, cleared: 0, fixing: false } },
            history: [],
          },
        },
      }),
    },
    modals: {
      showDayLedger: (data) => {
        ledgerData = data;
      },
      scheduleAfterAllClosed: () => {},
    },
    weatherForDay: () => "rain",
    isAnyModalOpen: () => false,
    isDialogueOpen: () => false,
    toggleDrawer: () => {},
    returnToStudioForNewDay: async () => {
      returnedHomeCount += 1;
      currentScene = "studio";
    },
    syncFromBootstrap: async (boot) => {
      // Mirrors real hud.ts:766 which advances giftTokenDay to nextDay during syncFromBootstrap
      storyEngine.syncDailyGiftToken(Number(boot?.clock?.day ?? 1));
      host.state.clock.day = Number(boot?.clock?.day ?? host.state.clock.day);
    },
    maybeTriggerStoryChapter: () => false,
    checkCareerMilestones: () => 0,
    openAwardsCeremony: () => false,
    openMidBuildSparkCard: () => false,
    openMorningGazette: () => {},
    toast: () => {},
  };

  await hudActionsMod.executeEndDay(host);
  assert.equal(returnedHomeCount, 1, "Ending a day from Town must return home to Studio cleanly");
  assert.equal(currentScene, "studio");
  assert.ok(ledgerData);
  const labels = (ledgerData.highlights || []).map((h) => h.label);
  assert.ok(labels.includes("Coastal Gift Shared"), `Expected Coastal Gift Shared after 1 gift even after next-day token sync, got: ${JSON.stringify(labels)}`);
  assert.ok(labels.includes("Retro Dev Capsule"), `Expected Retro Dev Capsule highlight, got: ${JSON.stringify(labels)}`);

  // Day 6 Direct Studio Day (already in Studio, no gift claimed/given today even though tokens < 3)
  ledgerData = null;
  await hudActionsMod.executeEndDay(host);
  assert.equal(returnedHomeCount, 1, "Should not call returnToStudioForNewDay when already in Studio");
  const day6Labels = (ledgerData.highlights || []).map((h) => h.label);
  assert.equal(day6Labels.includes("Coastal Gift Shared"), false, `Must not false-positive Coastal Gift Shared on a studio-only day, got: ${JSON.stringify(day6Labels)}`);
  assert.equal(day6Labels.includes("Retro Dev Capsule"), false);
});

test("cross-day reload: isAnnualAwardsDue detects unseen Day-29 season rollover awards once and never duplicates", () => {
  const tycoonWithHistory = { calendar: { year: 1, season: "summer", dayOfSeason: 1 }, history: [{ id: "p1" }] };
  assert.equal(hudActionsMod.isAnnualAwardsDue(29, tycoonWithHistory, []), true);
  assert.equal(hudActionsMod.isAnnualAwardsDue(29, tycoonWithHistory, [1]), false, "Already-seen Year 1 awards must not re-fire on reload");
  assert.equal(hudActionsMod.isAnnualAwardsDue(28, tycoonWithHistory, []), false, "Spring 28 is not a rollover day");
  assert.equal(hudActionsMod.isAnnualAwardsDue(1, tycoonWithHistory, []), false, "Day 1 is never an annual awards day");
  assert.equal(hudActionsMod.isAnnualAwardsDue(29, { calendar: { year: 1 }, history: [] }, []), false, "No shipped games -> no awards");
  assert.equal(
    hudActionsMod.isAnnualAwardsDue(113, { calendar: { year: 2, season: "spring", dayOfSeason: 1 }, history: [{ id: "p1" }] }, [1]),
    true,
    "Year 2 rollover should be eligible once Year 1 is seen",
  );
});

test("cross-day reload: computeWorldNextActionCue surfaces an accepted Freelance Commission in Studio without overriding active builds or onboarding", () => {
  const base = {
    scene: "studio",
    tier: 1,
    day: 4,
    hiredCount: 1,
    shippedCount: 1,
    isDeveloping: false,
    isReady: false,
    bugsCount: 0,
    bugsFixing: false,
    hasPendingSpark: false,
    hasAcceptedContract: true,
    ownedUpgrades: 1,
    hasAffordableUpgrade: false,
    matchaDoneToday: false,
    giftTokensRemaining: 1,
    devCapsulePulledToday: false,
  };
  assert.deepEqual(sceneDirector.computeWorldNextActionCue(base), {
    stationId: "dev-desks",
    label: "Commission",
    intent: "pitch",
    tone: "amber",
  });
  // Does not override an active build or first-day recruit
  assert.equal(sceneDirector.computeWorldNextActionCue({ ...base, isDeveloping: true })?.label, "Tea Break?");
  assert.equal(sceneDirector.computeWorldNextActionCue({ ...base, hiredCount: 0, shippedCount: 0 })?.label, "Recruit Mina");
  // Once contract is cleared, falls back to normal Pitch Next Game
  assert.deepEqual(sceneDirector.computeWorldNextActionCue({ ...base, hasAcceptedContract: false }), {
    stationId: "dev-desks",
    label: "Pitch Next Game",
    intent: "pitch",
    tone: "teal",
  });
});

test("dialogue CSS: mobile portrait dialogue constrains right grid track and wraps long chapter badges without ellipsis truncation", () => {
  const modalCss = readFileSync(resolve(WEB_SRC, "ui/styles/modals-dialogue.css"), "utf8");
  const respCss = readFileSync(resolve(WEB_SRC, "ui/styles/responsive.css"), "utf8");
  assert.match(modalCss, /\.dialogue-box\s*\{[^}]*grid-template-columns:\s*116px\s+minmax\(0,\s*1fr\)/s);
  assert.match(respCss, /\.dialogue-box\s*\{[^}]*grid-template-columns:\s*76px\s+minmax\(0,\s*1fr\)/s);
  assert.match(modalCss, /\.dialogue-main\s*\{[^}]*min-width:\s*0/s);
  const badgeRule = modalCss.match(/\.dialogue-main\s+\.badge\s*\{([^}]*)\}/s);
  assert.ok(badgeRule, "Expected .dialogue-main .badge wrap rule");
  assert.match(badgeRule[1], /white-space:\s*normal/);
  assert.match(badgeRule[1], /overflow-wrap:\s*anywhere/);
  assert.doesNotMatch(badgeRule[1], /text-overflow:\s*ellipsis/, "Must wrap chapter titles readably rather than truncating with ellipsis");
  assert.match(modalCss, /\.dialogue-top-row\s+\.drawer-close\s*\{[^}]*flex-shrink:\s*0/s);
});

test("first launch payoff: formatDayLedgerDevSummary celebrates same-day launch instead of resting, and post-mortem grammar handles 1 bug", () => {
  const shipped = {
    id: "p1",
    name: "Fitness Template Pack",
    topicId: "fitness",
    typeId: "template_pack",
    releasedDay: 3,
    review: { score: 7 },
    salesCents: 38000,
    fans: 4,
    bugs: 1,
    fit: "okay",
    design: 10,
    tech: 8,
    hype: 6,
  };
  japaneseTheme.saveCustomGameTitle("p1", "Wavebound: Shonan");
  const launchNight = hudActionsMod.formatDayLedgerDevSummary({
    dev: null,
    bugsClearedToday: 0,
    bugsAfter: 0,
    shippedToday: shipped,
  });
  assert.equal(launchNight, '🚀 Shipped "Wavebound: Shonan" (★ 7/10 · $380 · +4★)!');

  const idleNight = hudActionsMod.formatDayLedgerDevSummary({
    dev: null,
    bugsClearedToday: 0,
    bugsAfter: 0,
    shippedToday: null,
  });
  assert.equal(idleNight, "Studio rested & refreshed");

  const pm1 = japaneseTheme.computeLaunchPostMortem(shipped, { trendTopicIds: ["fitness"], rivalTopicId: null });
  assert.match(pm1.minaTip, /Clear that 1 remaining bug before shipping/);
  const pm2 = japaneseTheme.computeLaunchPostMortem({ ...shipped, bugs: 2 }, { trendTopicIds: ["fitness"], rivalTopicId: null });
  assert.match(pm2.minaTip, /Clear those 2 remaining bugs before shipping/);

  // Desktop overlap regression: seated employee (y=198 -> bubbleY=160) vs standing founder (y=212 -> base 158)
  const launchY = sceneDirector.computeShipLaunchBubbleY(212, [160]);
  assert.ok(launchY <= 128, `Expected LAUNCHED! bubble bottom (${launchY}) to clear employee pill and desk pin (y=133)`);
  assert.equal(sceneDirector.computeShipLaunchBubbleY(212, []), 158);
});

test("veranda launch CRT entry: getActiveLaunchProduct picks newest active release & Haru dialogue exposes Matcha + contextual CRT only during Launch Week", () => {
  const p1 = { id: "p1", name: "Fitness Template Pack", topicId: "fitness", typeId: "template_pack", status: "released", releasedDay: 3, salesDays: 3, review: { score: 7 } };
  const p2 = { id: "p2", name: "Cooking Template Pack", topicId: "cooking", typeId: "template_pack", status: "released", releasedDay: 5, salesDays: 1, review: { score: 8 } };
  const pExpired = { ...p1, status: "complete", salesDays: 4 };

  japaneseTheme.saveCustomGameTitle("p1", "Wavebound: Shonan");
  japaneseTheme.saveCustomGameTitle("p2", "Ramen Express DX");

  assert.equal(storyEngine.getActiveLaunchProduct([]), null);
  assert.equal(storyEngine.getActiveLaunchProduct([pExpired]), null);
  assert.equal(storyEngine.getActiveLaunchProduct([p2, p1])?.id, "p2");
  assert.equal(storyEngine.getActiveLaunchProduct([p1, p2])?.id, "p2", "Must pick newest releasedDay even if array order varies");

  const runHaruDialogue = (history) => {
    let openedPayload = null;
    let dialogueClosed = false;
    let crtOpenedWith = null;
    let matchaOpened = false;
    const host = {
      state: {
        clock: { day: 5 },
        employees: [],
        journey: {
          company: { cashCents: 38000 },
          tycoon: { history, calendar: { season: "spring" }, developing: null, townDay: { taken: false, costCents: 2000 } },
        },
      },
      studioName: "Shonan Wave Works",
      app: {
        getWeather: () => "sunny",
        getMood: () => "morning",
        getDayPhase: () => "work",
        getScene: () => "studio",
        spawnHeartAt: () => {},
        audio: { playCoin: () => {}, playTeaPour: () => {} },
      },
      dialogue: {
        open: (p) => { openedPayload = p; },
        close: () => { dialogueClosed = true; },
      },
      openMatchaRitual: () => { matchaOpened = true; },
      openCrtPlaytest: (prod) => { crtOpenedWith = prod; },
      toast: () => {},
      toggleDrawer: () => {},
      toastEl: { classList: { remove: () => {} } },
      hudLayerEl: { classList: { add: () => {}, remove: () => {} } },
      handleTownDay: async () => {},
      openDrawer: () => {},
    };
    dialogueFlowsMod.openCharacterDialogueFlow(host, "haru");
    return {
      actions: openedPayload?.actions ?? [],
      isClosed: () => dialogueClosed,
      getCrt: () => crtOpenedWith,
      isMatcha: () => matchaOpened,
    };
  };

  // 1. Single active launch (Day 3/4): Matcha intact + contextual Play CRT for exact title
  const single = runHaruDialogue([p1]);
  assert.ok(single.actions.some((a) => a.label.includes("Whisk Studio Matcha")), "Veranda Matcha must stay available");
  const crtAct1 = single.actions.find((a) => a.label.includes("Play") && a.label.includes("CRT"));
  assert.ok(crtAct1, "Expected contextual CRT action during Launch Week");
  assert.match(crtAct1.label, /Wavebound: Shonan/);
  crtAct1.onClick();
  assert.equal(single.isClosed(), true);
  assert.equal(single.getCrt()?.id, "p1");

  // 2. Two simultaneously eligible active releases: matches newest active launch (p2)
  const dual = runHaruDialogue([p1, p2]);
  const crtAct2 = dual.actions.find((a) => a.label.includes("Play") && a.label.includes("CRT"));
  assert.ok(crtAct2);
  assert.match(crtAct2.label, /Ramen Express DX/);
  crtAct2.onClick();
  assert.equal(dual.getCrt()?.id, "p2");

  // 3. No active launch (expired Launch Week): Matcha still offered, zero CRT action
  const expired = runHaruDialogue([pExpired]);
  assert.ok(expired.actions.some((a) => a.label.includes("Whisk Studio Matcha")));
  assert.equal(expired.actions.some((a) => a.label.includes("CRT")), false, "Must omit Play CRT after Launch Week expires");
});

test("launch ticker navigation: resolveLaunchTickerTargetId matches active release and falls back deterministically without inventing a release", () => {
  const p1 = { id: "p1", name: "Fitness Template Pack", topicId: "fitness", typeId: "template_pack", status: "released", releasedDay: 3, salesDays: 3 };
  const p2 = { id: "p2", name: "Cooking Template Pack", topicId: "cooking", typeId: "template_pack", status: "released", releasedDay: 5, salesDays: 1 };
  const p1Expired = { ...p1, status: "complete", salesDays: 4 };

  // Single active launch
  assert.equal(storyEngine.resolveLaunchTickerTargetId("p1", [p1]), "p1");
  // Two simultaneous active releases: explicit ticker id wins when still actively selling
  assert.equal(storyEngine.resolveLaunchTickerTargetId("p2", [p2, p1]), "p2");
  assert.equal(storyEngine.resolveLaunchTickerTargetId("p2", [p1, p2]), "p2");
  // Unset ticker id falls back deterministically to newest active release
  assert.equal(storyEngine.resolveLaunchTickerTargetId(null, [p1, p2]), "p2");
  // Stale/expired ticker id NEVER invents or jumps to a different release
  assert.equal(storyEngine.resolveLaunchTickerTargetId("p1", [p2, p1Expired]), null);
  assert.equal(storyEngine.resolveLaunchTickerTargetId("ghost", [p2]), null);
  // No active release / empty history -> null deterministic fallback
  assert.equal(storyEngine.resolveLaunchTickerTargetId("p1", [p1Expired]), null);
  assert.equal(storyEngine.resolveLaunchTickerTargetId(null, [p1Expired]), null);
  assert.equal(storyEngine.resolveLaunchTickerTargetId(null, []), null);
});

test("post-launch investments: computeTeamCraftReadiness includes studio upgrades, office tier & training today, and deriveAuthoritativeBaseSalaryCents matches harness", () => {
  const twoDevs = [
    { id: "founder", hired: true, design: 2, tech: 2, hype: 2, trainedToday: false },
    { id: "mira", hired: true, design: 3, tech: 2, hype: 1, trainedToday: false },
  ];
  const control = storyEngine.computeTeamCraftReadiness({ staff: twoDevs, upgrades: [], officeLevel: 1 });
  assert.equal(control.totalDesign, 5);
  assert.equal(control.totalTech, 4);
  assert.equal(control.totalHype, 3);
  assert.equal(control.trainingTodayCount, 0);

  // Adopting Mikan (standing_desk: +1 Design per teammate per dev day) raises 2-dev Design from 5 -> 7
  const withMikan = storyEngine.computeTeamCraftReadiness({
    staff: twoDevs,
    upgrades: [{ id: "standing_desk", kind: "design", owned: true }],
    officeLevel: 1,
  });
  assert.equal(withMikan.totalDesign, 7);
  assert.equal(withMikan.upgradeBonusDesign, 2);
  assert.equal(withMikan.totalTech, 4);

  // Tier 2 Ocean Loft adds +1 Design and +1 Code flat team bonus
  const withLoft = storyEngine.computeTeamCraftReadiness({
    staff: twoDevs,
    upgrades: [{ id: "standing_desk", kind: "design", owned: true }, { id: "second_monitor", kind: "tech", owned: true }],
    officeLevel: 2,
  });
  assert.equal(withLoft.totalDesign, 8);
  assert.equal(withLoft.totalTech, 7);

  // Training today flags trainingTodayCount so Pitch warns before ending a dev day
  const trainedMina = storyEngine.computeTeamCraftReadiness({
    staff: [twoDevs[0], { ...twoDevs[1], tech: 3, trainedToday: true }],
    upgrades: [],
    officeLevel: 1,
  });
  assert.equal(trainedMina.totalTech, 5);
  assert.equal(trainedMina.trainingTodayCount, 1);

  // Authoritative seasonal salary derivation (1.5x raise - 0.5x profitShare) without hardcoding
  assert.equal(storyEngine.deriveAuthoritativeBaseSalaryCents({ id: "founder" }), 0);
  assert.equal(storyEngine.deriveAuthoritativeBaseSalaryCents({ id: "mira", raise: { salaryCents: 12000 }, profitShare: { salaryCents: 4000 } }), 8000);
  assert.equal(storyEngine.deriveAuthoritativeBaseSalaryCents({ id: "theo", raise: { salaryCents: 15000 }, profitShare: { salaryCents: 5000 } }), 10000);
  assert.equal(storyEngine.deriveAuthoritativeBaseSalaryCents({ id: "creative", raise: { salaryCents: 18000 }, profitShare: { salaryCents: 6000 } }), 12000);
  assert.equal(storyEngine.deriveAuthoritativeBaseSalaryCents({ id: "theo" }), null);
});

test("payroll squeeze: computeEffectiveStaffCraft & computeTeamCraftReadiness match harness Part-Time and Raise math", () => {
  // Theo (1/2/3) Part-Time: Math.floor(1/2)=0, Math.floor(2/2)=1, Math.floor(3/2)=1
  const theoPart = storyEngine.computeEffectiveStaffCraft({
    id: "theo",
    design: 1,
    tech: 2,
    hype: 3,
    pace: { value: "part" },
    raise: { raised: false, stat: "design" },
  });
  assert.deepEqual(
    { d: theoPart.design, t: theoPart.tech, h: theoPart.hype, modified: theoPart.modified },
    { d: 0, t: 1, h: 1, modified: true },
  );

  // Mina (3/2/1) Raised: +1 to lowest stored stat (hype) -> 3/2/2
  const minaRaised = storyEngine.computeEffectiveStaffCraft({
    id: "mira",
    design: 3,
    tech: 2,
    hype: 1,
    pace: { value: "full" },
    raise: { raised: true, stat: "hype" },
  });
  assert.deepEqual(
    { d: minaRaised.design, t: minaRaised.tech, h: minaRaised.hype, raiseStat: minaRaised.raiseStat },
    { d: 3, t: 2, h: 2, raiseStat: "hype" },
  );

  // Stacked Part-Time + Raise: halves first (3/2/1 -> 1/1/0), then +1 to lowest raw stat (hype -> 1/1/1, NOT halved)
  const minaPartRaised = storyEngine.computeEffectiveStaffCraft({
    id: "mira",
    design: 3,
    tech: 2,
    hype: 1,
    pace: { value: "part" },
    raise: { raised: true },
  });
  assert.deepEqual(
    { d: minaPartRaised.design, t: minaPartRaised.tech, h: minaPartRaised.hype, raiseStat: minaPartRaised.raiseStat },
    { d: 1, t: 1, h: 1, raiseStat: "hype" },
  );

  // Tie order when raise.stat omitted: design -> tech -> hype
  const tieRaised = storyEngine.computeEffectiveStaffCraft({
    id: "theo",
    design: 2,
    tech: 2,
    hype: 2,
    pace: { value: "full" },
    raise: { raised: true },
  });
  assert.deepEqual({ d: tieRaised.design, t: tieRaised.tech, h: tieRaised.hype, raiseStat: tieRaised.raiseStat }, { d: 3, t: 2, h: 2, raiseStat: "design" });

  // Team Readiness with Founder (2/2/2), Mina (3/2/1), Theo (1/2/3) + second_monitor (+3 Code)
  const baseCrew = [
    { id: "founder", hired: true, design: 2, tech: 2, hype: 2, pace: { value: "full" }, raise: { raised: false } },
    { id: "mira", hired: true, design: 3, tech: 2, hype: 1, pace: { value: "full" }, raise: { raised: false, stat: "hype" } },
    { id: "theo", hired: true, design: 1, tech: 2, hype: 3, pace: { value: "full" }, raise: { raised: false, stat: "design" } },
  ];
  const mon = [{ id: "second_monitor", kind: "tech", owned: true }];

  // Part-Time Theo: 6/9/6 -> 5/8/4 (matches authoritative Day 27 dev craft!)
  const rPart = storyEngine.computeTeamCraftReadiness({
    staff: [baseCrew[0], baseCrew[1], { ...baseCrew[2], pace: { value: "part" } }],
    upgrades: mon,
    officeLevel: 1,
  });
  assert.equal(rPart.totalDesign, 5);
  assert.equal(rPart.totalTech, 8);
  assert.equal(rPart.totalHype, 4);
  assert.equal(rPart.partTimeCount, 1);
  assert.equal(rPart.raisedCount, 0);

  // Raised Mina: 6/9/6 -> 6/9/7 (matches authoritative Day 27 dev craft!)
  const rRaise = storyEngine.computeTeamCraftReadiness({
    staff: [baseCrew[0], { ...baseCrew[1], raise: { raised: true, stat: "hype" } }, baseCrew[2]],
    upgrades: mon,
    officeLevel: 1,
  });
  assert.equal(rRaise.totalDesign, 6);
  assert.equal(rRaise.totalTech, 9);
  assert.equal(rRaise.totalHype, 7);
  assert.equal(rRaise.partTimeCount, 0);
  assert.equal(rRaise.raisedCount, 1);
});

test("payroll squeeze: computeStaffCompensationSummary derives exact harness salaries across all 6 pace/raise/share states", () => {
  // Theo ($100 base = 10000c)
  const theoFull = storyEngine.computeStaffCompensationSummary({
    id: "theo", pace: { value: "full" }, raise: { raised: false, salaryCents: 15000 }, profitShare: { shared: false, salaryCents: 5000, percent: 10 },
  });
  assert.equal(theoFull.baseSalaryCents, 10000);
  assert.equal(theoFull.currentSalaryCents, 10000);
  assert.equal(theoFull.togglePaceSalaryCents, 5000);

  // Theo Part-Time (harness reports raise.salaryCents = 7500, profitShare.salaryCents = 0)
  const theoPart = storyEngine.computeStaffCompensationSummary({
    id: "theo", pace: { value: "part" }, raise: { raised: false, salaryCents: 7500 }, profitShare: { shared: false, salaryCents: 0, percent: 10 },
  });
  assert.equal(theoPart.baseSalaryCents, 10000);
  assert.equal(theoPart.currentSalaryCents, 5000);
  assert.equal(theoPart.togglePaceSalaryCents, 10000);
  assert.equal(storyEngine.deriveAuthoritativeBaseSalaryCents({ id: "theo", pace: { value: "part" }, raise: { salaryCents: 7500 }, profitShare: { salaryCents: 0 } }), 10000);

  // Theo Profit Share full-time -> $50/s, toggling to Part-Time drops to $0/s
  const theoShareFull = storyEngine.computeStaffCompensationSummary({
    id: "theo", pace: { value: "full" }, raise: { raised: false, salaryCents: 15000 }, profitShare: { shared: true, salaryCents: 5000, percent: 10 },
  });
  assert.equal(theoShareFull.currentSalaryCents, 5000);
  assert.equal(theoShareFull.togglePaceSalaryCents, 0);

  // Theo Profit Share + Part-Time -> $0/s, toggling to Full-Time restores $50/s
  const theoSharePart = storyEngine.computeStaffCompensationSummary({
    id: "theo", pace: { value: "part" }, raise: { raised: false, salaryCents: 7500 }, profitShare: { shared: true, salaryCents: 0, percent: 10 },
  });
  assert.equal(theoSharePart.currentSalaryCents, 0);
  assert.equal(theoSharePart.togglePaceSalaryCents, 5000);

  // Mina ($80 base) Raised full-time -> $120/s, toggling Part-Time -> $60/s
  const minaRaiseFull = storyEngine.computeStaffCompensationSummary({
    id: "mira", pace: { value: "full" }, raise: { raised: true, salaryCents: 12000 }, profitShare: { shared: false, salaryCents: 4000, percent: 10 },
  });
  assert.equal(minaRaiseFull.currentSalaryCents, 12000);
  assert.equal(minaRaiseFull.togglePaceSalaryCents, 6000);

  // Mina Raised + Part-Time -> $60/s, toggling Full-Time -> $120/s
  const minaRaisePart = storyEngine.computeStaffCompensationSummary({
    id: "mira", pace: { value: "part" }, raise: { raised: true, salaryCents: 6000 }, profitShare: { shared: false, salaryCents: 0, percent: 10 },
  });
  assert.equal(minaRaisePart.currentSalaryCents, 6000);
  assert.equal(minaRaisePart.togglePaceSalaryCents, 12000);

  // Founder & missing-payload legacy safety
  assert.equal(storyEngine.computeStaffCompensationSummary({ id: "founder" }).currentSalaryCents, 0);
  assert.equal(storyEngine.computeStaffCompensationSummary({ id: "theo" }).currentSalaryCents, null);
});

test("payroll squeeze: buildTeamPayrollSummary & buildSeasonPlanner fix Day 28 grammar and give honest shortfall guidance", () => {
  // Solo founder ($0 payroll) -> null banner (keeps Day 1 clean)
  assert.equal(storyEngine.buildTeamPayrollSummary({ payrollCents: 0, paydayLabel: "Spring 28", dayOfSeason: 1, cashCents: 20000 }), null);

  // Day 26 constrained ($135 cash vs $180 payroll -> $45 short, danger tone)
  const squeeze = storyEngine.buildTeamPayrollSummary({ payrollCents: 18000, paydayLabel: "Spring 28", dayOfSeason: 26, cashCents: 13500 });
  assert.ok(squeeze);
  assert.equal(squeeze.tone, "danger");
  assert.equal(squeeze.shortfallCents, 4500);
  assert.match(squeeze.text, /\$180 due Spring 28 \(in 2d\)/);
  assert.match(squeeze.text, /\$45 short/);
  assert.match(squeeze.text, /Part-Time or Profit Share/);

  // Fractional-cent shortfall ($179.60 cash vs $180 payroll) never says "$0 short"
  const fracShort = storyEngine.buildTeamPayrollSummary({ payrollCents: 18000, paydayLabel: "Spring 28", dayOfSeason: 28, cashCents: 17960 });
  assert.ok(fracShort);
  assert.match(fracShort.text, /\(today\)/);
  assert.match(fracShort.text, /\$1 short/);
  assert.doesNotMatch(fracShort.text, /\$0 short/);

  // Covered after cutting payroll to $130
  const covered = storyEngine.buildTeamPayrollSummary({ payrollCents: 13000, paydayLabel: "Spring 28", dayOfSeason: 26, cashCents: 13500 });
  assert.ok(covered);
  assert.equal(covered.tone, "amber"); // within 4d of payday
  assert.match(covered.text, /Covered by \$135 cash/);

  // Season Planner on Day 28 (paydayDaysLeft === 0) with active non-ready build:
  // NEVER says "in today" and NEVER advises locked Freelance Contract while building!
  const plannerBuilding = storyEngine.buildSeasonPlanner({
    calendar: { season: "spring", seasonName: "Spring", dayOfSeason: 28, year: 1, favoredTopics: ["fitness"] },
    payroll: { cents: 18000, payday: "Spring 28" },
    developing: { ready: false, devDays: 2, devDaysRequired: 3, topicId: "cooking" },
    cashCents: 13500,
  });
  assert.equal(plannerBuilding.hintTone, "danger");
  assert.match(plannerBuilding.strategicHint, /lands today \(\$45 short\)/);
  assert.doesNotMatch(plannerBuilding.strategicHint, /in today/i);
  assert.doesNotMatch(plannerBuilding.strategicHint, /Freelance Contract/i);
  assert.match(plannerBuilding.strategicHint, /Part-Time\/Profit Share/);

  // Season Planner on Day 28 with NO active build: Freelance Commission IS valid advice
  const plannerIdle = storyEngine.buildSeasonPlanner({
    calendar: { season: "spring", seasonName: "Spring", dayOfSeason: 28, year: 1, favoredTopics: ["fitness"] },
    payroll: { cents: 18000, payday: "Spring 28" },
    developing: null,
    cashCents: 13500,
  });
  assert.equal(plannerIdle.hintTone, "danger");
  assert.match(plannerIdle.strategicHint, /lands today \(\$45 short\)/);
  assert.match(plannerIdle.strategicHint, /Freelance Contract/);
});

test("review post-mortem: computeGenreCraftDiagnosis & computeLaunchPostMortem explain authoritative genre-lead craft and spread bugs", () => {
  const vnWeights = { design: 1, tech: 1, hype: 3, devDays: 2 };
  const lifeSimWeights = { design: 2, tech: 1, hype: 3, devDays: 3 };

  // Pair 1A: Visual Novel (2d, ideal=8, Hype-led) with Hype Focus -> 10D/8C/7H, 0 bugs, 9/10 Gold Foil
  const diag1A = japaneseTheme.computeGenreCraftDiagnosis(
    { design: 10, tech: 8, hype: 7, devDaysRequired: 2 },
    vnWeights,
  );
  assert.equal(diag1A.ideal, 8);
  assert.equal(diag1A.leadStat, "hype");
  assert.equal(diag1A.leadLagging, true); // 7 < 8
  assert.equal(diag1A.spreadBugs, 0);
  assert.equal(diag1A.qualityMilli, 925);

  const pm1A = japaneseTheme.computeLaunchPostMortem(
    {
      topicId: "cooking",
      typeId: "newsletter",
      fit: "good",
      devDaysRequired: 2,
      design: 10,
      tech: 8,
      hype: 7,
      bugs: null,
      focus: { id: "hype", stat: "hype", bonus: 1 },
      releasedDay: 9,
      review: { score: 9 },
    },
    { trendTopicIds: ["fitness"], rivalTopicId: "cooking", typeWeights: vnWeights, currentDay: 9 },
  );
  const craft1A = pm1A.pills.find((p) => p.id === "craft");
  assert.equal(craft1A.tone, "great");
  assert.match(craft1A.value, /Fits Hype \(10D·8C·7H\)/);
  assert.match(pm1A.minaTip, /Gold Foil hit! Hype focus matched Visual Novel's lead cleanly with 0 bugs/i);

  // Pair 1B: Visual Novel with Design Focus -> 10D/8C/6H, 1 spread bug, 8/10 (NEVER falsely green "Balanced"!)
  const pm1B = japaneseTheme.computeLaunchPostMortem(
    {
      topicId: "cooking",
      typeId: "newsletter",
      fit: "good",
      devDaysRequired: 2,
      design: 10,
      tech: 8,
      hype: 6,
      bugs: 1,
      focus: { id: "design", stat: "design", bonus: 1 },
      releasedDay: 9,
      review: { score: 8 },
    },
    { trendTopicIds: ["fitness"], rivalTopicId: "cooking", typeWeights: vnWeights, currentDay: 9 },
  );
  const craft1B = pm1B.pills.find((p) => p.id === "craft");
  assert.equal(craft1B.tone, "amber");
  assert.match(craft1B.value, /Hype 6\/8/);
  assert.doesNotMatch(craft1B.value, /Balanced/i);
  assert.match(pm1B.minaTip, /Visual Novel leans on Hype \(6\/8\)/);
  assert.match(pm1B.minaTip, /10-vs-6 gap/);
  assert.match(pm1B.minaTip, /1 spread bug/);

  // Pair 2A: Life Sim (3d, ideal=12, Hype-led) Day-1 Hype -> 10D/8C/18H, 2 spread bugs, 7/10
  const pm2A = japaneseTheme.computeLaunchPostMortem(
    {
      topicId: "cooking",
      typeId: "community",
      fit: "good",
      devDaysRequired: 3,
      design: 10,
      tech: 8,
      hype: 18,
      bugs: 2,
      releasedDay: 10,
      review: { score: 7 },
    },
    { trendTopicIds: ["fitness"], rivalTopicId: "cooking", typeWeights: lifeSimWeights, currentDay: 10 },
  );
  const craft2A = pm2A.pills.find((p) => p.id === "craft");
  assert.equal(craft2A.tone, "amber");
  assert.match(craft2A.value, /Spread/);
  assert.match(pm2A.minaTip, /Hype hit Life Sim's target.*18-vs-8 stat spread spawned 2 bugs/i);

  // Pair 2B: Life Sim Day-1 Code -> 10D/20C/6H (Code > 18 overstuffed + Hype 6/12 lagging + 3 spread bugs, 4/10)
  const diag2B = japaneseTheme.computeGenreCraftDiagnosis(
    { design: 10, tech: 20, hype: 6, devDaysRequired: 3 },
    lifeSimWeights,
  );
  assert.equal(diag2B.overstuffedStat, "tech");
  assert.equal(diag2B.overstuffedActual, 20);
  assert.equal(diag2B.spreadBugs, 3);
  assert.equal(diag2B.qualityMilli, 690);

  const pm2B = japaneseTheme.computeLaunchPostMortem(
    {
      topicId: "cooking",
      typeId: "community",
      fit: "good",
      devDaysRequired: 3,
      design: 10,
      tech: 20,
      hype: 6,
      bugs: 3,
      releasedDay: 10,
      review: { score: 4 },
    },
    { trendTopicIds: ["fitness"], rivalTopicId: "cooking", typeWeights: lifeSimWeights, currentDay: 10 },
  );
  const craft2B = pm2B.pills.find((p) => p.id === "craft");
  assert.equal(craft2B.tone, "danger");
  assert.match(craft2B.value, /Hype 6\/12 · Code 20↑/);
  assert.match(pm2B.minaTip, /Life Sim leans on Hype \(6\/12\)/);
  assert.match(pm2B.minaTip, /pushing Code to 20 left Hype short and spawned 3 spread bugs/i);
});

test("review post-mortem: avoids false Trend-to-Review claim, guards cross-season Market Timing, and carries craft takeaway to Next Pitch", () => {
  const vnWeights = { design: 1, tech: 1, hype: 3, devDays: 2 };

  // Clean 0-bug Good-fit non-trend 8/10 build: must NOT claim Seasonal Trend raises review score to Gold Foil
  const clean8 = japaneseTheme.computeLaunchPostMortem(
    {
      topicId: "gaming",
      typeId: "newsletter",
      fit: "good",
      devDaysRequired: 2,
      design: 8,
      tech: 8,
      hype: 8,
      bugs: 0,
      releasedDay: 9,
      review: { score: 8 },
    },
    { trendTopicIds: ["fitness"], rivalTopicId: "cooking", typeWeights: vnWeights, currentDay: 9 },
  );
  assert.match(clean8.minaTip, /Great combo or Kuma2D Engine \(\+1 review\)/);
  assert.match(clean8.minaTip, /Trends boost sales copies/i);

  // Season rollover: Spring launch (Day 9) viewed in Summer (Day 30) must NOT be stamped with Summer's trend/rival
  const rolledOver = japaneseTheme.computeLaunchPostMortem(
    {
      topicId: "gaming",
      typeId: "newsletter",
      fit: "good",
      devDaysRequired: 2,
      design: 8,
      tech: 8,
      hype: 8,
      bugs: 0,
      releasedDay: 9,
      review: { score: 8 },
    },
    { trendTopicIds: ["gaming"], rivalTopicId: "gaming", typeWeights: vnWeights, currentDay: 30 },
  );
  const marketPill = rolledOver.pills.find((p) => p.id === "market");
  assert.equal(marketPill.value, "📅 Past Season");

  // Next Pitch lastLaunchLine distinguishes genre-lead lag + bugs vs spread bugs vs clean lead lag
  const basePitch = {
    selectedTopicId: "fitness",
    selectedTopicName: "Coastal Surfing",
    selectedTypeName: "Cozy RPG",
    typeWeights: { devDays: 3, priceCents: 4900, design: 3, tech: 1, hype: 2 },
    estDays: 3,
    teamDesign: 5,
    teamTech: 4,
    teamHype: 3,
    discoveredFit: null,
    isRumored: false,
    isFavored: false,
    isRivalTopic: false,
    selectedSize: "catalog",
    selectedAudience: "everyone",
    selectedPrice: 100,
    selectedFocus: "balanced",
    hasPriorOnTopic: false,
  };
  const briefLagAndBugs = storyEngine.buildPitchTradeoffBrief({
    ...basePitch,
    lastLaunch: {
      title: "Ramen & Café Life Sim",
      topicId: "cooking",
      topicName: "Ramen & Café",
      score: 4,
      fit: "good",
      bugs: 3,
      wasRivalClash: true,
      leadLagging: { statLabel: "Hype", actual: 6, ideal: 12 },
      spreadBugs: 3,
    },
  });
  assert.match(briefLagAndBugs.lastLaunchLine, /Hype lagged \(6\/12\) & 3 bugs — align Focus with the genre's lead/);

  const briefSpreadOnly = storyEngine.buildPitchTradeoffBrief({
    ...basePitch,
    lastLaunch: {
      title: "Ramen & Café Life Sim",
      topicId: "cooking",
      topicName: "Ramen & Café",
      score: 7,
      fit: "good",
      bugs: 2,
      wasRivalClash: true,
      leadLagging: null,
      spreadBugs: 2,
    },
  });
  assert.match(briefSpreadOnly.lastLaunchLine, /2 spread bugs docked polish — keep stats closer or squash bugs/);

  const briefCleanLag = storyEngine.buildPitchTradeoffBrief({
    ...basePitch,
    lastLaunch: {
      title: "Ramen & Café Visual Novel",
      topicId: "cooking",
      topicName: "Ramen & Café",
      score: 8,
      fit: "good",
      bugs: 0,
      wasRivalClash: false,
      leadLagging: { statLabel: "Hype", actual: 6, ideal: 8 },
      spreadBugs: 0,
    },
  });
  assert.match(briefCleanLag.lastLaunchLine, /Hype lagged \(6\/8\) — match Focus or crew to the genre's lead/);
});

test("seasonal opportunity: evaluateSeasonalLaunchWindow matches harness per-sales-day trend & release-day rival timing across rollovers", () => {
  // Mid-Spring (Day 14, 3d build -> ships Spring 17, sales Spring 17..20): full 4/4 days + active rival
  const mid = storyEngine.evaluateSeasonalLaunchWindow({
    dayOfSeason: 14,
    estDaysRemaining: 3,
    isFavoredToday: true,
    isRivalToday: false,
  });
  assert.equal(mid.trendWindow, "full");
  assert.equal(mid.trendSalesDays, 4);
  assert.equal(mid.launchDayOfSeason, 17);

  // Partial overlap (Day 26, 2d build -> ships Spring 28): 1/4 sales day in Spring, 3/4 in Summer
  const partial1 = storyEngine.evaluateSeasonalLaunchWindow({
    dayOfSeason: 26,
    estDaysRemaining: 2,
    isFavoredToday: true,
    isRivalToday: false,
  });
  assert.equal(partial1.trendWindow, "partial");
  assert.equal(partial1.trendSalesDays, 1);

  // Partial overlap (Day 24, 3d build -> ships Spring 27): 2/4 sales days (Spring 27 & 28)
  const partial2 = storyEngine.evaluateSeasonalLaunchWindow({
    dayOfSeason: 24,
    estDaysRemaining: 3,
    isFavoredToday: true,
    isRivalToday: false,
  });
  assert.equal(partial2.trendWindow, "partial");
  assert.equal(partial2.trendSalesDays, 2);

  // Across-rollover missed (Day 27, 3d build -> ships Summer 2): 0/4 Spring trend days AND Spring rival clears!
  const missedTrend = storyEngine.evaluateSeasonalLaunchWindow({
    dayOfSeason: 27,
    estDaysRemaining: 3,
    isFavoredToday: true,
    isRivalToday: false,
  });
  assert.equal(missedTrend.trendWindow, "missed");
  assert.equal(missedTrend.trendSalesDays, 0);

  const clearedRival = storyEngine.evaluateSeasonalLaunchWindow({
    dayOfSeason: 27,
    estDaysRemaining: 3,
    isFavoredToday: false,
    isRivalToday: true,
  });
  assert.equal(clearedRival.rivalWindow, "clears");

  // Day 28 ready build (0d remaining) ships today -> 1/4 Spring trend day & active Spring rival
  const shipDay28 = storyEngine.evaluateSeasonalLaunchWindow({
    dayOfSeason: 28,
    estDaysRemaining: 0,
    isFavoredToday: true,
    isRivalToday: true,
  });
  assert.equal(shipDay28.trendWindow, "partial");
  assert.equal(shipDay28.trendSalesDays, 1);
  assert.equal(shipDay28.rivalWindow, "active");
});

test("seasonal opportunity: Pitch, Active Build, Season Planner & Shrine Whisper stop promising trends/rivals across rollover", () => {
  // Pitch readiness & brief on Spring 27 for 3d Spring-favored Coastal Surfing
  const rMissed = storyEngine.computeTeamCraftReadiness({
    staff: [{ id: "founder", hired: true, design: 2, tech: 2, hype: 2 }],
    isFavored: true,
    trendWindow: "missed",
    trendSalesDays: 0,
  });
  assert.equal(rMissed.synergyLabel, "⏳ Trend Ends Pre-Ship");
  assert.equal(rMissed.synergyTone, "amber");

  const bMissed = storyEngine.buildPitchTradeoffBrief({
    selectedTopicId: "fitness",
    selectedTopicName: "Coastal Surfing",
    selectedTypeName: "Cozy RPG",
    typeWeights: { devDays: 3, priceCents: 4900, design: 3, tech: 1, hype: 2 },
    estDays: 3,
    teamDesign: 5,
    teamTech: 4,
    teamHype: 3,
    discoveredFit: null,
    isRumored: false,
    isFavored: true,
    isRivalTopic: false,
    trendWindow: "missed",
    trendSalesDays: 0,
    rivalWindow: "none",
    seasonName: "Spring",
    selectedSize: "catalog",
    selectedAudience: "everyone",
    selectedPrice: 100,
    selectedFocus: "balanced",
    hasPriorOnTopic: false,
  });
  assert.match(bMissed.tradeoffLine, /Spring's \+20% Coastal Surfing trend ends before this 3d build ships \(0\/4 sales days\)/);

  // Pitch brief on Spring 27 for 3d Spring-rival Ramen & Café (ships Summer 2 -> no Spring clash!)
  const bClears = storyEngine.buildPitchTradeoffBrief({
    selectedTopicId: "cooking",
    selectedTopicName: "Ramen & Café",
    selectedTypeName: "Cozy RPG",
    typeWeights: { devDays: 3, priceCents: 4900, design: 3, tech: 1, hype: 2 },
    estDays: 3,
    teamDesign: 5,
    teamTech: 4,
    teamHype: 3,
    discoveredFit: null,
    isRumored: false,
    isFavored: false,
    isRivalTopic: true,
    trendWindow: "none",
    trendSalesDays: 0,
    rivalWindow: "clears",
    seasonName: "Spring",
    selectedSize: "catalog",
    selectedAudience: "everyone",
    selectedPrice: 100,
    selectedFocus: "balanced",
    hasPriorOnTopic: false,
  });
  assert.match(bClears.tradeoffLine, /Spring's Ramen & Café rival rotates before this 3d build ships/);
  assert.doesNotMatch(bClears.tradeoffLine, /Kitsune Softworks clashes/);

  // Active Build Direction on Spring 27 with 0/3d Spring-favored build -> amber Ends Pre-Ship tag (not green +20%!)
  const dirMissed = storyEngine.buildActiveBuildDirection({
    dev: { topicId: "fitness", devDays: 0, devDaysRequired: 3, ready: false, pricePercent: 100, priceCents: 4900 },
    typeWeights: { design: 3, tech: 1, hype: 2, priceCents: 4900 },
    favoredTopicIds: ["fitness"],
    rivalTopicId: "cooking",
    dayOfSeason: 27,
  });
  const trendTag = dirMissed.tags.find((t) => t.id === "trend");
  assert.equal(trendTag?.label, "⏳ Trend Ends Pre-Ship");
  assert.equal(trendTag?.tone, "amber");

  // Season Planner on Spring 27 with active 0/3d Spring-favored build (ships Summer 2 -> NOT riding Spring +20%!)
  const plannerMissed = storyEngine.buildSeasonPlanner({
    calendar: { season: "spring", seasonName: "Spring", dayOfSeason: 27, year: 1, favoredTopics: [{ id: "fitness", name: "Fitness" }] },
    developing: { ready: false, devDays: 0, devDaysRequired: 3, topicId: "fitness" },
    cashCents: 40000,
  });
  assert.equal(plannerMissed.hintTone, "amber");
  assert.match(plannerMissed.strategicHint, /Summer arrives in 2d.*0\/4 Spring trend days/);
  assert.doesNotMatch(plannerMissed.strategicHint, /rides this season's \+20% Trend/);

  // Shrine Whisper on Day 27 notes rollover, and on Summer 1 when all favored are locked notes Research Lab
  const shrine27 = japaneseTheme.drawDailyOmikuji(27, ["Coastal Surfing", "Shrine Romance"], { dayOfSeason: 27 });
  assert.match(shrine27.hint, /Season flips in 2d — check build time/);
  const shrineLocked = japaneseTheme.drawDailyOmikuji(29, ["Street Skate", "Sumo & Tactics"], { dayOfSeason: 1, allFavoredLocked: true });
  assert.match(shrineLocked.hint, /Unlock in Board → Research Lab/);
});

test("buildBoardResearchSummary surfaces trending locked themes first, live RP affordability, alternatives & no-research pitch reminder", () => {
  const lockedTopics = [
    { id: "reselling", name: "Flea Market", cost: 4, trending: false },
    { id: "sneakers", name: "Street Skate", cost: 4, trending: true },
    { id: "sports_betting", name: "Sumo & Tactics", cost: 4, trending: true },
  ];
  const lockedTypes = [
    { id: "coaching", name: "Tactics RPG", cost: 6, devDays: 3, priceCents: 7900 },
    { id: "software", name: "Metroidvania", cost: 6, devDays: 4, priceCents: 3900 },
  ];

  // 1. Just-enough RP (4 RP): trending locked themes sorted first with 🔥, genre save-up hint shown
  const enough = storyEngine.buildBoardResearchSummary({
    rp: 4,
    lockedTopics,
    lockedTypes,
    engineOwned: false,
    engineCanBuy: true,
  });
  assert.equal(enough.badgeTone, "great");
  assert.equal(enough.canAffordTrending, true);
  assert.equal(enough.canAffordGenre, false);
  assert.deepEqual(
    enough.topicButtons.map((b) => b.id),
    ["sneakers", "sports_betting", "reselling"],
  );
  assert.equal(enough.topicButtons[0].label, "Theme: Street Skate 🔥 (4 RP)");
  assert.equal(enough.topicButtons[0].affordable, true);
  assert.match(enough.topicButtons[0].title, /\+20% seasonal sales/);
  assert.equal(enough.topicButtons[2].label, "Theme: Flea Market (4 RP)");
  assert.equal(enough.typeButtons[0].label, "Genre: Tactics RPG (6 RP · 3d/$79)");
  assert.equal(enough.typeButtons[0].affordable, false);
  assert.match(enough.typeButtons[0].title, /Need 2 more RP \(4\/6 RP\)/);
  assert.equal(enough.typeButtons[1].label, "Genre: Metroidvania (6 RP · 4d/$39)");
  assert.match(enough.guidanceLine, /4 RP ready.*trending theme \(4 RP.*save 2 more RP for a 6 RP genre.*Pitching needs no research/i);

  // 2. Short RP (1 RP): amber badge (not green!), exact shortfall, cash engine distinction, disabled titles populated
  const short = storyEngine.buildBoardResearchSummary({
    rp: 1,
    lockedTopics,
    lockedTypes,
    engineOwned: false,
    engineCanBuy: true,
  });
  assert.equal(short.badgeTone, "amber");
  assert.equal(short.canAffordAny, false);
  assert.equal(short.topicButtons[0].affordable, false);
  assert.equal(short.topicButtons[0].shortBy, 3);
  assert.match(short.topicButtons[0].title, /Need 3 more RP \(1\/4 RP\)/);
  assert.match(short.guidanceLine, /1 RP on hand — need 3 more RP from shipping games for a 🔥 trending theme \(4 RP\)\. Kuma2D Engine uses cash below\. Pitching needs no research\./);

  // 3. Zero RP with unaffordable engine: neutral badge, no cash-engine false promise
  const zeroNoEng = storyEngine.buildBoardResearchSummary({
    rp: 0,
    lockedTopics,
    lockedTypes,
    engineOwned: false,
    engineCanBuy: false,
  });
  assert.equal(zeroNoEng.badgeTone, "");
  assert.doesNotMatch(zeroNoEng.guidanceLine, /Kuma2D Engine uses cash/);
  assert.match(zeroNoEng.guidanceLine, /0 RP on hand — need 4 more RP/);

  // 4. High RP (6 RP): both trending theme and genre affordable
  const rich = storyEngine.buildBoardResearchSummary({
    rp: 6,
    lockedTopics,
    lockedTypes,
    engineOwned: false,
    engineCanBuy: false,
  });
  assert.equal(rich.badgeTone, "great");
  assert.equal(rich.canAffordGenre, true);
  assert.equal(rich.typeButtons[0].affordable, true);
  assert.match(rich.guidanceLine, /6 RP ready.*trending theme \(4 RP.*or a 6 RP genre/);

  // 5. All unlocked
  const allDone = storyEngine.buildBoardResearchSummary({
    rp: 2,
    lockedTopics: [],
    lockedTypes: [],
    engineOwned: true,
    engineCanBuy: false,
  });
  assert.equal(allDone.badgeTone, "great");
  assert.equal(allDone.guidanceLine, "All themes & genres unlocked!");
});

test("shouldShrineInputEscapeDismiss allows local Escape on Shrine wish input while respecting IME composition and preserving global INPUT guard", () => {
  // Plain Escape inside #inp-ema-wish closes Shrine without submitting
  assert.equal(storyEngine.shouldShrineInputEscapeDismiss({ key: "Escape" }), true);
  assert.equal(
    storyEngine.shouldShrineInputEscapeDismiss({
      key: "Escape",
      isComposing: false,
      keyCode: 27,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
    }),
    true,
  );
  // Active IME composition or legacy keyCode 229 MUST NOT dismiss
  assert.equal(storyEngine.shouldShrineInputEscapeDismiss({ key: "Escape", isComposing: true }), false);
  assert.equal(storyEngine.shouldShrineInputEscapeDismiss({ key: "Escape", keyCode: 229 }), false);
  // Modified shortcuts and non-Escape keys (including Enter and [E]) MUST NOT dismiss
  assert.equal(storyEngine.shouldShrineInputEscapeDismiss({ key: "Escape", ctrlKey: true }), false);
  assert.equal(storyEngine.shouldShrineInputEscapeDismiss({ key: "Escape", metaKey: true }), false);
  assert.equal(storyEngine.shouldShrineInputEscapeDismiss({ key: "Escape", altKey: true }), false);
  assert.equal(storyEngine.shouldShrineInputEscapeDismiss({ key: "Enter" }), false);
  assert.equal(storyEngine.shouldShrineInputEscapeDismiss({ key: "e" }), false);
  // Global shortcut guard remains UNCHANGED for ordinary non-Shrine <input> controls
  assert.equal(
    storyEngine.shouldAllowGlobalShortcut({
      key: "Escape",
      targetTag: "INPUT",
      isContentEditable: false,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      modalOpen: false,
      dialogueOpen: false,
      crtOpen: false,
    }),
    false,
  );
});

test("sceneDirector: computeClampedCameraTarget enables cover-cropped portrait drag-pan without out-of-bounds void or desktop shift", () => {
  // 16:9 desktop (1280x720) at zoom 1.0: zero pan allowed, stays exact center (320, 180)
  const desk = sceneDirector.computeClampedCameraTarget({
    rect: { left: 0, top: 0, width: 1280, height: 720 },
    virtualW: 640,
    virtualH: 360,
    zoom: 1,
    targetX: 480,
    targetY: 220,
    panOffsetX: 180,
    panOffsetY: -60,
  });
  assert.equal(desk.maxPanX, 0);
  assert.equal(desk.maxPanY, 0);
  assert.equal(desk.tx, 320);
  assert.equal(desk.ty, 180);

  // 390x844 portrait phone at zoom 1.0: centered when unpanned, full 0..640 pan range with zero void!
  const mobCenter = sceneDirector.computeClampedCameraTarget({
    rect: { left: 0, top: 0, width: 390, height: 844 },
    virtualW: 640,
    virtualH: 360,
    zoom: 1,
    targetX: 406,
    targetY: 212,
    panOffsetX: 0,
    panOffsetY: 0,
  });
  assert.equal(mobCenter.tx, 320);
  assert.equal(mobCenter.ty, 180);
  assert.ok(mobCenter.maxPanX > 230 && mobCenter.maxPanX < 240, `expected ~236.8 maxPanX, got ${mobCenter.maxPanX}`);

  const mobPanRight = sceneDirector.computeClampedCameraTarget({
    rect: { left: 0, top: 0, width: 390, height: 844 },
    virtualW: 640,
    virtualH: 360,
    zoom: 1,
    targetX: 406,
    targetY: 212,
    panOffsetX: 500,
    panOffsetY: 0,
  });
  assert.ok(Math.abs(mobPanRight.tx - (320 + mobCenter.maxPanX)) < 0.01);
  // Visible right edge = tx + visHalfW = 640 (zero black bars!)
  assert.ok(Math.abs(mobPanRight.tx + (320 - mobCenter.maxPanX) - 640) < 0.01);

  const mobPanLeft = sceneDirector.computeClampedCameraTarget({
    rect: { left: 0, top: 0, width: 390, height: 844 },
    virtualW: 640,
    virtualH: 360,
    zoom: 1,
    targetX: 406,
    targetY: 212,
    panOffsetX: -500,
    panOffsetY: 0,
  });
  assert.ok(Math.abs(mobPanLeft.tx - (320 - mobCenter.maxPanX)) < 0.01);

  // 360x640 narrow portrait phone at zoom 1.0: maxPanX ~ 218.75
  const mob360 = sceneDirector.computeClampedCameraTarget({
    rect: { left: 0, top: 0, width: 360, height: 640 },
    virtualW: 640,
    virtualH: 360,
    zoom: 1,
    targetX: 388,
    targetY: 236,
    panOffsetX: 250,
    panOffsetY: 0,
  });
  assert.ok(mob360.maxPanX > 215 && mob360.maxPanX < 222);
  assert.ok(Math.abs(mob360.tx - (320 + mob360.maxPanX)) < 0.01);

  // Zoomed-in desktop (1.5x) follows targetX cleanly within bounds
  const zoomed = sceneDirector.computeClampedCameraTarget({
    rect: { left: 0, top: 0, width: 1280, height: 720 },
    virtualW: 640,
    virtualH: 360,
    zoom: 1.5,
    targetX: 520,
    targetY: 240,
    panOffsetX: 0,
    panOffsetY: 0,
  });
  assert.ok(zoomed.tx > 400 && zoomed.tx <= 640 - 320 / 1.5 + 0.01);
});

test("Haru's Coffee Stand Tea Picnic shows authoritative cost, fan benefit, and scene-accurate toast", () => {
  const act = dialogueFlowsMod.formatTeaPicnicDialogueAction({ costCents: 2000, fans: 2, season: "Spring" });
  assert.equal(act.label, "Host Tea Picnic ($20 → +2★ Fans)");
  assert.match(act.title, /Once per Spring/i);
  assert.match(act.title, /\$20/);
  assert.match(act.title, /\+2 Fans/);
  assert.match(act.title, /no office day spent/i);

  const townToast = dialogueFlowsMod.formatTeaPicnicToast({ costCents: 2000, fans: 2, season: "Spring" }, "town");
  assert.equal(townToast, "Hosted a Matcha Tea Picnic at Haru's Coffee Stand! (−$20, +2★ Fans · Spring)");

  const studioToast = dialogueFlowsMod.formatTeaPicnicToast({ costCents: 2000, fans: 2, season: "Autumn" }, "studio");
  assert.equal(studioToast, "Hosted a Matcha Tea Picnic on the veranda! (−$20, +2★ Fans · Autumn)");

  const openHaru = (cashCents, taken) => {
    let opened = null;
    const host = {
      state: {
        clock: { day: 5 },
        employees: [],
        journey: {
          company: { cashCents },
          tycoon: {
            history: [],
            calendar: { season: "spring" },
            developing: null,
            townDay: { taken, costCents: 2000, fans: 2, season: "Spring" },
          },
        },
      },
      studioName: "Kamakura Lantern Works",
      app: {
        getWeather: () => "sunny",
        getMood: () => "morning",
        getDayPhase: () => "work",
        getScene: () => "town",
        spawnHeartAt: () => {},
        audio: { playCoin: () => {}, playTeaPour: () => {} },
      },
      dialogue: {
        open: (p) => { opened = p; },
        close: () => {},
      },
      openMatchaRitual: () => {},
      toast: () => {},
      toggleDrawer: () => {},
      toastEl: { classList: { remove: () => {} } },
      hudLayerEl: { classList: { add: () => {}, remove: () => {} } },
      handleTownDay: async () => {},
      openDrawer: () => {},
    };
    dialogueFlowsMod.openCharacterDialogueFlow(host, "haru");
    return opened?.actions ?? [];
  };

  const affordable = openHaru(66700, false);
  const picnicBtn = affordable.find((a) => a.label.includes("Host Tea Picnic"));
  assert.ok(picnicBtn, "Expected Host Tea Picnic action when affordable and untaken");
  assert.equal(picnicBtn.label, "Host Tea Picnic ($20 → +2★ Fans)");
  assert.match(picnicBtn.title ?? "", /Once per Spring/);
  assert.ok(affordable.some((a) => a.label === "Share Matcha ♥"), "Pure flavor chat option stays uncluttered");

  const alreadyTaken = openHaru(66700, true);
  assert.equal(alreadyTaken.some((a) => a.label.includes("Host Tea Picnic")), false, "Spent seasonal picnic disappears cleanly");

  const lowCash = openHaru(0, false);
  assert.equal(lowCash.some((a) => a.label.includes("Host Tea Picnic")), false, "Unaffordable picnic does not nag on Day 2");
});

test("mid-build reload cues: armed/unarmed bugs align across Goal Bar, Active Build Pill, and desk spark beacon", () => {
  const mkClassList = () => {
    const s = new Set();
    return {
      add: (...xs) => xs.forEach((x) => s.add(x)),
      remove: (...xs) => xs.forEach((x) => s.delete(x)),
      toggle: (x, f) => {
        if (f === undefined) s.has(x) ? s.delete(x) : s.add(x);
        else if (f) s.add(x);
        else s.delete(x);
      },
      contains: (x) => s.has(x),
    };
  };
  const mkEl = () => ({
    innerHTML: "",
    textContent: "",
    title: "",
    dataset: {},
    classList: mkClassList(),
    onclick: null,
    querySelector: () => null,
  });

  const renderTop = (dev, hasPendingSpark = false) => {
    const topStatsEl = mkEl();
    const chapterPillBtn = mkEl();
    const studioBtn = mkEl();
    const endDayBtn = mkEl();
    const goalEl = mkEl();
    const goalActionBtn = mkEl();
    hudChromeMod.renderHudTopBar({
      topStatsEl,
      chapterPillBtn,
      studioBtn,
      endDayBtn,
      goalEl,
      goalActionBtn,
      drawerOpen: false,
      app: { getWeather: () => "sunny", getTier: () => 1, getScene: () => "studio" },
      clock: { day: 3, minuteOfDay: 490 },
      company: { cashCents: 0, reputation: 0, researchPoints: 2 },
      tycoon: { developing: dev, history: [], calendar: { season: "spring", label: "Spring 3 · Y1" }, upgrades: [] },
      hiredIds: ["mira"],
      storyCtx: {
        studioName: "Kamakura Lantern Works",
        day: 3,
        hiredIds: ["mira"],
        history: [],
        officeLevel: 1,
        weather: "sunny",
        mood: "morning",
        season: "spring",
      },
      pendingStoryChapter: null,
      hasPendingSpark,
    });
    return { endDay: endDayBtn.textContent, goal: goalEl.textContent, goalAction: goalActionBtn.dataset.goalAction };
  };

  const baseDev = {
    id: "p1",
    topicId: "gaming",
    typeId: "community",
    devDays: 2,
    devDaysRequired: 4,
    ready: false,
    design: 12,
    tech: 0,
    hype: 0,
    bugs: { count: 3, cleared: 0, fixing: false },
  };

  const ordinary = renderTop({ ...baseDev, devDays: 1, devDaysRequired: 3, bugs: { count: 0, cleared: 0, fixing: false } });
  assert.equal(ordinary.endDay, "Work & End Day");
  assert.match(ordinary.goal, /^Building .* \(1\/3d\) — explore or Work & End Day!$/);

  const unarmed = renderTop(baseDev);
  assert.equal(unarmed.endDay, "Work & End Day");
  assert.match(unarmed.goal, /^3 bugs on .* \(2\/4d\) — swat\/squash or keep building!$/);

  const armed = renderTop({ ...baseDev, bugs: { count: 3, cleared: 0, fixing: true } });
  assert.equal(armed.endDay, "Fix & End Day");
  assert.match(armed.goal, /^Fix armed \(3 bugs\) on .* \(2\/4d\) — explore or Fix & End Day!$/);

  // Active Build Pill must show Fix Armed mid-build when fixing=true, and keep Idea! visible alongside compact Fix when spark is pending
  const prevDoc = globalThis.document;
  globalThis.document = {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({
        imageSmoothingEnabled: false,
        fillStyle: "",
        strokeStyle: "",
        lineWidth: 1,
        font: "",
        textAlign: "",
        globalAlpha: 1,
        fillRect() {},
        strokeRect() {},
        clearRect() {},
        beginPath() {},
        arc() {},
        fill() {},
        stroke() {},
        moveTo() {},
        lineTo() {},
        closePath() {},
        fillText() {},
        drawImage() {},
        createLinearGradient: () => ({ addColorStop() {} }),
      }),
      toDataURL: () => "data:image/png;base64,stub",
    }),
  };
  try {
    const pillUnarmed = mkEl();
    hudChromeMod.renderHudActiveBuildPill(pillUnarmed, { developing: baseDev }, false, () => {}, () => {}, false);
    assert.equal(pillUnarmed.innerHTML.includes("pill-bug-fix-armed"), false);

    const pillArmed = mkEl();
    hudChromeMod.renderHudActiveBuildPill(
      pillArmed,
      { developing: { ...baseDev, bugs: { count: 3, cleared: 0, fixing: true } } },
      false,
      () => {},
      () => {},
      false,
    );
    assert.equal(pillArmed.innerHTML.includes('id="pill-bug-fix-armed">🐞 Fix Armed<'), true);

    const pillArmedWithSpark = mkEl();
    hudChromeMod.renderHudActiveBuildPill(
      pillArmedWithSpark,
      { developing: { ...baseDev, bugs: { count: 3, cleared: 0, fixing: true } } },
      false,
      () => {},
      () => {},
      true,
      () => {},
    );
    assert.equal(pillArmedWithSpark.innerHTML.includes('id="btn-pill-spark"'), true);
    assert.equal(pillArmedWithSpark.innerHTML.includes('id="pill-bug-fix-armed">🐞 Fix<'), true);
  } finally {
    globalThis.document = prevDoc;
  }

  // Desk world cue must never double-beacon "3 Bugs" on top of the active mid-build "Idea!" desk spark
  const cueBase = {
    scene: "studio",
    tier: 1,
    day: 3,
    hiredCount: 1,
    shippedCount: 0,
    isDeveloping: true,
    isReady: false,
    bugsCount: 3,
    bugsFixing: false,
    hasPendingSpark: true,
    ownedUpgrades: 0,
    hasAffordableUpgrade: false,
    matchaDoneToday: false,
    giftTokensRemaining: 1,
    devCapsulePulledToday: false,
  };
  assert.equal(sceneDirector.computeWorldNextActionCue(cueBase), null, "Must suppress dev-desks bug beacon while Idea! spark is on desk");
  assert.deepEqual(sceneDirector.computeWorldNextActionCue({ ...cueBase, hasPendingSpark: false }), {
    stationId: "dev-desks",
    label: "3 Bugs",
    intent: "bugs",
    tone: "danger",
  });
  assert.deepEqual(sceneDirector.computeWorldNextActionCue({ ...cueBase, hasPendingSpark: false, bugsFixing: true }), {
    stationId: "seaside-deck",
    label: "Tea Break?",
    intent: "matcha",
    tone: "teal",
    optional: true,
  });
});

test("Field Note mementos: Chronicle surfaces only discovered notes with title/place/caption and blocks duplicate rumors", () => {
  memStorage.clear();

  assert.deepEqual(storyEngine.buildDiscoveredFieldNoteMementos([]), [], "No locked checklist slots when 0 notes discovered");

  const first = storyEngine.recordFieldNoteDiscovery("fn_town_noren", "fitness:course");
  assert.equal(first.isNew, true);
  assert.deepEqual(first.state.discoveredFieldNotes, ["fn_town_noren"]);
  assert.deepEqual(first.state.rumoredCombos, ["fitness:course"]);

  // Duplicate collection of the same Field Note must NOT grant a second combo rumor
  const dup = storyEngine.recordFieldNoteDiscovery("fn_town_noren", "fitness:coaching");
  assert.equal(dup.isNew, false);
  assert.deepEqual(dup.state.discoveredFieldNotes, ["fn_town_noren"]);
  assert.deepEqual(dup.state.rumoredCombos, ["fitness:course"]);

  const mementos = storyEngine.buildDiscoveredFieldNoteMementos(["fn_town_noren", "fn_town_noren", "unknown_id", "fn_town_pier"]);
  assert.equal(mementos.length, 2);
  assert.equal(mementos[0].id, "fn_town_noren");
  assert.equal(mementos[0].title, "Aoi's Swaying Noren");
  assert.equal(mementos[0].placeLabel, "Kamakura Coastal Lane");
  assert.match(mementos[0].caption, /crimson-and-teal noren curtain/);
  assert.equal(mementos[1].id, "fn_town_pier");
  assert.equal(mementos[1].title, "Harbor Gulls on the Pier");
});

test("sceneDirector: [E] proximity arbitration strictly prioritizes Portal > Station > Field Note", () => {
  const townNotes = sceneDirector.getUndiscoveredFieldNotesForDiorama("kamakura-town", new Set());

  // Near Aoi's noren on the lane (293, 175): fn_town_noren is within 74px
  const nearNoren = sceneDirector.findNearestFieldNote(293, 175, townNotes, 74);
  assert.equal(nearNoren?.id, "fn_town_noren");

  // Farther away in the middle of the lane (350, 230): no Field Note triggers
  assert.equal(sceneDirector.findNearestFieldNote(350, 230, townNotes, 74), null);

  // Strict arbitration: portal > station > field_note
  assert.deepEqual(
    sceneDirector.resolveWorldInteractTarget({
      activePortalId: "town-to-expo",
      nearbyStationId: "town-shop",
      nearbyFieldNoteId: "fn_town_pier",
    }),
    { kind: "portal", id: "town-to-expo" },
  );
  assert.deepEqual(
    sceneDirector.resolveWorldInteractTarget({
      activePortalId: null,
      nearbyStationId: "town-shop",
      nearbyFieldNoteId: "fn_town_noren",
    }),
    { kind: "station", id: "town-shop" },
  );
  assert.deepEqual(
    sceneDirector.resolveWorldInteractTarget({
      activePortalId: null,
      nearbyStationId: null,
      nearbyFieldNoteId: "fn_town_noren",
    }),
    { kind: "field_note", id: "fn_town_noren" },
  );
  assert.equal(
    sceneDirector.resolveWorldInteractTarget({
      activePortalId: null,
      nearbyStationId: null,
      nearbyFieldNoteId: null,
    }),
    null,
  );
});

test("fn_studio_boat shore viewpoint is keyboard-reachable from the northwest veranda railing without wall reach-through", () => {
  const studioNotes = sceneDirector.getUndiscoveredFieldNotesForDiorama("tier1-seaside-studio", new Set());
  const boat = studioNotes.find((n) => n.id === "fn_studio_boat");
  assert.ok(boat, "Expected fn_studio_boat in Tier 1 Studio");

  const manifest = JSON.parse(
    readFileSync(resolve(import.meta.dirname, "../public/dioramas/tier1-seaside-studio/diorama.json"), "utf8"),
  );
  const indoorPoly = manifest.walkablePolygons[0];
  const verandaDeck = manifest.stations.find((s) => s.id === "seaside-deck");
  assert.ok(verandaDeck, "Expected seaside-deck station");

  // Reachable from the open northwest veranda railing overlooking the moored rowboat (clear of seaside-deck)
  const atRailing = sceneDirector.findNearestFieldNote(200, 196, studioNotes, 74);
  assert.equal(atRailing?.id, "fn_studio_boat");
  assert.ok(Math.hypot(200 - verandaDeck.x, 196 - verandaDeck.y) > 58, "Railing viewpoint must sit clear of seaside-deck");

  // Unreachable from every vertex/point of the indoor studio polygon (zero wall reach-through!)
  for (const [ix, iy] of indoorPoly) {
    assert.ok(
      Math.hypot(ix - boat.x, iy - boat.y) > 74,
      `Indoor point (${ix},${iy}) must stay outside 74px of fn_studio_boat`,
    );
  }
  assert.equal(sceneDirector.findNearestFieldNote(332, 204, studioNotes, 74), null);

  // Standing at Veranda Tea Table keeps seaside-deck station strictly first
  assert.equal(sceneDirector.findNearestFieldNote(verandaDeck.x, verandaDeck.y, studioNotes, 74), null);
});

test("computeSceneAmbienceMix differentiates indoor studio vs outdoor Coastal Lane and silences all beds when Music is OFF", () => {
  const studioMix = audioMod.computeSceneAmbienceMix("studio", {
    musicEnabled: true,
    raining: false,
    effectiveTrackId: "studio",
    windGust: 0.4,
  });
  const townMix = audioMod.computeSceneAmbienceMix("town", {
    musicEnabled: true,
    raining: false,
    effectiveTrackId: "town",
    windGust: 0.4,
  });
  assert.ok(townMix.oceanFilterHz > studioMix.oceanFilterHz, "Outdoor Coastal Lane ocean lowpass must open wider than indoor Studio");
  assert.ok(townMix.oceanGain > studioMix.oceanGain, "Outdoor Coastal Lane ocean bed must lift above indoor Studio");
  assert.ok(townMix.windGain > studioMix.windGain, "Outdoor Coastal Lane breeze must lift above indoor Studio");
  assert.ok(townMix.windFilterHz > studioMix.windFilterHz, "Outdoor Coastal Lane breeze filter must brighten outdoors");

  const musicOffStudio = audioMod.computeSceneAmbienceMix("studio", {
    musicEnabled: false,
    raining: true,
    effectiveTrackId: "lofi_rain",
    windGust: 0.9,
  });
  assert.equal(musicOffStudio.oceanGain, 0.0001);
  assert.equal(musicOffStudio.rainGain, 0.0001);
  assert.equal(musicOffStudio.windGain, 0.0001);
});

test("StudioAudio scene transitions, rapid bounce, muted/music-off reload, and suspend recovery obey lifecycle guarantees", () => {
  const savedWindow = globalThis.window;
  const savedDoc = globalThis.document;

  function makeFakeEnv() {
    const winListeners = new Map();
    const docListeners = new Map();
    const timeouts = new Map();
    const intervals = new Map();
    let nextTimerId = 1;
    const createdContexts = [];

    class FakeAudioParam {
      constructor(v = 0) {
        this.value = v;
        this.ops = [];
      }
      setValueAtTime(v, t) {
        this.value = v;
        this.ops.push({ op: "setValue", v, t });
      }
      setTargetAtTime(v, t, tc) {
        this.value = v;
        this.ops.push({ op: "setTarget", v, t, tc });
      }
      linearRampToValueAtTime(v, t) {
        this.ops.push({ op: "linearRamp", v, t });
      }
      exponentialRampToValueAtTime(v, t) {
        this.ops.push({ op: "expRamp", v, t });
      }
      cancelScheduledValues(t) {
        this.ops.push({ op: "cancel", t });
      }
    }

    class FakeAudioContext {
      constructor() {
        this.state = "running";
        this.currentTime = 1.0;
        this.sampleRate = 48000;
        this.destination = { kind: "dest" };
        this.resumeCalls = 0;
        this.oscillators = [];
        this.gains = [];
        this.filters = [];
        this.stateListeners = [];
        createdContexts.push(this);
      }
      addEventListener(ev, fn) {
        if (ev === "statechange") this.stateListeners.push(fn);
      }
      resume() {
        this.resumeCalls += 1;
        this.state = "running";
        for (const fn of this.stateListeners) fn();
        return Promise.resolve();
      }
      createBuffer(_ch, len) {
        return { getChannelData: () => new Float32Array(len) };
      }
      createBufferSource() {
        return { buffer: null, loop: false, connect() {}, start() {}, stop() {} };
      }
      createBiquadFilter() {
        const f = { type: "lowpass", frequency: new FakeAudioParam(350), Q: new FakeAudioParam(1), connect() {} };
        this.filters.push(f);
        return f;
      }
      createGain() {
        const g = { gain: new FakeAudioParam(1), connect() {} };
        this.gains.push(g);
        return g;
      }
      createOscillator() {
        const o = {
          type: "sine",
          frequency: new FakeAudioParam(440),
          started: false,
          connect() {},
          start() {
            this.started = true;
          },
          stop() {},
        };
        this.oscillators.push(o);
        return o;
      }
    }

    const fakeDoc = {
      hidden: false,
      addEventListener(ev, fn) {
        if (!docListeners.has(ev)) docListeners.set(ev, new Set());
        docListeners.get(ev).add(fn);
      },
      dispatch(ev) {
        for (const fn of docListeners.get(ev) ?? []) fn();
      },
    };

    const fakeWin = {
      localStorage: memStorage,
      AudioContext: FakeAudioContext,
      addEventListener(ev, fn) {
        if (!winListeners.has(ev)) winListeners.set(ev, new Set());
        winListeners.get(ev).add(fn);
      },
      removeEventListener(ev, fn) {
        winListeners.get(ev)?.delete(fn);
      },
      dispatch(ev) {
        for (const fn of winListeners.get(ev) ?? []) fn();
      },
      setTimeout(fn, ms) {
        const id = nextTimerId++;
        timeouts.set(id, { fn, ms });
        return id;
      },
      clearTimeout(id) {
        timeouts.delete(id);
      },
      setInterval(fn, ms) {
        const id = nextTimerId++;
        intervals.set(id, { fn, ms });
        return id;
      },
      clearInterval(id) {
        intervals.delete(id);
      },
    };

    globalThis.window = fakeWin;
    globalThis.document = fakeDoc;
    return { fakeWin, fakeDoc, timeouts, intervals, createdContexts };
  }

  try {
    // 1. Normal Studio -> Town -> Studio walk & rapid bounce cancellation
    memStorage.clear();
    const env1 = makeFakeEnv();
    const a1 = new audioMod.StudioAudio();
    assert.equal(env1.createdContexts.length, 0, "AudioContext must not be created before user gesture");

    env1.fakeWin.dispatch("pointerdown");
    assert.equal(env1.createdContexts.length, 1);
    const ctx1 = env1.createdContexts[0];
    assert.equal(env1.timeouts.size, 1, "Initial unlock schedules one short intro cue");
    assert.equal(ctx1.filters[0].frequency.value, 260, "Studio starts with warm indoor ocean lowpass (260Hz)");

    // Flush initial Studio intro timer -> schedules D-major Rhodes chord + starts 1 interval
    const [introId, introEntry] = [...env1.timeouts.entries()][0];
    env1.timeouts.delete(introId);
    introEntry.fn();
    assert.equal(env1.intervals.size, 1);
    const studioNotes = ctx1.oscillators.filter((o) => o.type === "triangle").map((o) => o.frequency.value);
    assert.ok(studioNotes.includes(293.66), "Studio Rhodes intro played");

    // Same-scene setScene("studio") is a no-op (does not churn interval)
    const prevIntervalId = [...env1.intervals.keys()][0];
    a1.setScene("studio");
    assert.equal([...env1.intervals.keys()][0], prevIntervalId, "Same-scene setScene must not restart interval");

    // Step outdoors to Coastal Lane -> ocean filter opens to 460Hz + schedules 1 short arrival cue
    const oscBeforeTown = ctx1.oscillators.length;
    a1.setScene("town");
    assert.equal(ctx1.filters[0].frequency.value, 460, "Coastal Lane opens ocean lowpass to 460Hz");
    assert.equal(env1.intervals.size, 0, "Old studio interval cleared while Town intro waits");
    assert.equal(env1.timeouts.size, 1, "One Town intro timer scheduled");
    const [townIntroId, townIntro] = [...env1.timeouts.entries()][0];
    env1.timeouts.delete(townIntroId);
    townIntro.fn();
    assert.equal(env1.intervals.size, 1, "Exactly one active motif interval after Town arrival");
    const townNotes = ctx1.oscillators.slice(oscBeforeTown).map((o) => o.frequency.value);
    assert.ok(townNotes.includes(392), "Town Coastal Lane Koto intro played within arrival cue");

    // Rapid bounce: Studio -> Town -> Studio before 420ms fires -> Town intro is cancelled, zero Town leak
    const oscBeforeBounce = ctx1.oscillators.length;
    a1.setScene("studio");
    a1.setScene("town");
    a1.setScene("studio");
    assert.equal(env1.timeouts.size, 1, "Rapid bounce keeps at most one pending intro timer");
    const [bounceId, bounceFn] = [...env1.timeouts.entries()][0];
    env1.timeouts.delete(bounceId);
    bounceFn.fn();
    assert.equal(env1.intervals.size, 1, "Rapid bounce ends with exactly one active interval");
    const bounceNotes = ctx1.oscillators.slice(oscBeforeBounce).map((o) => o.frequency.value);
    assert.ok(bounceNotes.includes(293.66) && !bounceNotes.includes(587.33), "Cancelled Town cue must not leak into Studio");

    // Suspend + visibilitychange + gesture recovery
    ctx1.state = "suspended";
    env1.fakeDoc.hidden = false;
    env1.fakeDoc.dispatch("visibilitychange");
    assert.equal(ctx1.resumeCalls, 1, "visibilitychange visible resumes suspended AudioContext");

    ctx1.state = "suspended";
    env1.fakeWin.dispatch("keydown");
    assert.equal(ctx1.resumeCalls, 2, "Subsequent keydown gesture resumes suspended AudioContext");

    // Muted context must NOT be resumed by visibilitychange or gesture
    a1.setMuted(true);
    ctx1.state = "suspended";
    env1.fakeDoc.dispatch("visibilitychange");
    env1.fakeWin.dispatch("pointerdown");
    assert.equal(ctx1.resumeCalls, 2, "Muted player choice must never be overridden by resume handlers");

    // 2. Muted reload control: zero AudioContext created until explicit unmute
    memStorage.clear();
    memStorage.setItem("sv_kamakura_audio_muted_v1", "1");
    const env2 = makeFakeEnv();
    const a2 = new audioMod.StudioAudio();
    env2.fakeWin.dispatch("pointerdown");
    a2.setScene("town");
    assert.equal(env2.createdContexts.length, 0, "Muted reload must not create AudioContext on pointer/walk");
    a2.setMuted(false);
    assert.equal(env2.createdContexts.length, 1, "Explicit unmute unlocks AudioContext cleanly");

    // 3. Music OFF reload control: ambient beds initialize silent (0.0001)
    memStorage.clear();
    memStorage.setItem("sv_kamakura_music_on_v1", "0");
    const env3 = makeFakeEnv();
    const a3 = new audioMod.StudioAudio();
    env3.fakeWin.dispatch("pointerdown");
    assert.equal(env3.createdContexts.length, 1);
    const ctx3 = env3.createdContexts[0];
    // gains: [0]=master, [1]=motif, [2]=lfoGain, [3]=oceanGain, [4]=rainGain, [5]=windGain
    assert.equal(ctx3.gains[3].gain.value, 0.0001, "Ocean bed must initialize silent when Music is OFF");
    assert.equal(ctx3.gains[4].gain.value, 0.0001, "Rain bed must initialize silent when Music is OFF");
    assert.equal(ctx3.gains[5].gain.value, 0.0001, "Wind bed must initialize silent when Music is OFF");
    a3.setScene("town");
    assert.equal(ctx3.gains[3].gain.value, 0.0001);
    assert.equal(ctx3.gains[5].gain.value, 0.0001);
  } finally {
    globalThis.window = savedWindow;
    globalThis.document = savedDoc;
    memStorage.clear();
  }
});

test("formatGiftStallHint explains free $0 cost, Gift Pouch storage, Give Gift use, and claimRegionalGift blocks repeat grants at 0 tokens", () => {
  memStorage.clear();

  // Initial voluntary visit before pickup: explains $0 free token, Gift Pouch, and Give Gift payoff
  const initialHint = storyEngine.formatGiftStallHint({ tokens: 1, pouchCount: 0 });
  assert.match(initialHint, /Free \(\$0\)/);
  assert.match(initialHint, /Gift Pouch/);
  assert.match(initialHint, /Give Gift/);

  // Immediately after picking up a gift with 0 tokens left: confirms exact item + where to use it + tomorrow refresh
  const postClaim0 = storyEngine.formatGiftStallHint({
    tokens: 0,
    pouchCount: 1,
    lastClaimedName: "🍵 First-Flush Uji Matcha",
  });
  assert.match(postClaim0, /Added 🍵 First-Flush Uji Matcha/);
  assert.match(postClaim0, /1 in Gift Pouch/);
  assert.match(postClaim0, /Give Gift/);
  assert.match(postClaim0, /tomorrow morning/i);

  // Returning after reload with carried pouch items & 0 tokens left
  const revisitCarried = storyEngine.formatGiftStallHint({ tokens: 0, pouchCount: 2 });
  assert.match(revisitCarried, /2 in your Gift Pouch/);
  assert.match(revisitCarried, /Give Gift/);

  // Empty pouch with 0 tokens left
  const empty0 = storyEngine.formatGiftStallHint({ tokens: 0, pouchCount: 0 });
  assert.match(empty0, /empty for today/i);
  assert.match(empty0, /\$0/);

  // Repeat-grant guard on Day 1: 1 token -> claim succeeds -> 2nd claim refused -> same-day sync does not refill
  const sync1 = storyEngine.syncDailyGiftToken(1);
  assert.equal(sync1.tokens, 1);
  const firstClaim = storyEngine.claimRegionalGift("uji_matcha", 1);
  assert.equal(firstClaim.ok, true);
  assert.equal(firstClaim.tokensLeft, 0);
  assert.equal(firstClaim.pouch.uji_matcha, 1);

  const repeatClaim = storyEngine.claimRegionalGift("famicom_cart", 1);
  assert.equal(repeatClaim.ok, false);
  assert.equal(repeatClaim.tokensLeft, 0);
  assert.equal(repeatClaim.pouch.famicom_cart ?? 0, 0);

  const reloadSameDay = storyEngine.syncDailyGiftToken(1);
  assert.equal(reloadSameDay.tokens, 0);
  assert.equal(reloadSameDay.pouch.uji_matcha, 1);
  memStorage.clear();
});

test("worldMap: getNpcSceneLocations tracks Founder exclusively in currentScene across Studio, Coastal Lane, Shrine, and Lantern Pier", () => {
  const scenes = ["studio", "town", "shrine", "expo"];
  for (const activeScene of scenes) {
    const locs = japaneseTheme.getNpcSceneLocations(540, ["mira"], false, activeScene);
    for (const sc of scenes) {
      const hasFounder = locs[sc].includes("founder");
      assert.equal(
        hasFounder,
        sc === activeScene,
        `Expected founder in ${sc} to be ${sc === activeScene} while visiting ${activeScene}`,
      );
    }
    assert.equal(locs[activeScene][0], "founder", `Founder should lead the active ${activeScene} card`);
    assert.ok(locs.studio.includes("mira"), "Hired teammate Mina remains tracked in Studio");
  }
  assert.equal(japaneseTheme.getNpcLiveActivity("founder", "studio", 540, true), "Directing Studio");
  assert.equal(japaneseTheme.getNpcLiveActivity("founder", "expo", 540, true), "Exploring Kamakura");
  // Backwards-compatible default without 4th arg still places Founder in studio
  const defaultLocs = japaneseTheme.getNpcSceneLocations(540, ["mira"], false);
  assert.equal(defaultLocs.studio[0], "founder");
  assert.equal(defaultLocs.expo.includes("founder"), false);
});

test("buildDevCrtTakeaway reports honest authoritative build state and marks CRT preview as arcade-only", () => {
  // High CRT score on a Low-forecast build must NOT falsely praise the build
  const lowHighScore = storyEngine.buildDevCrtTakeaway({
    reactorName: "Mina",
    title: "Pixel Dungeon Life Sim",
    crtScore: 60,
    playtestBand: "low",
    bugsCount: 0,
    leadStatLabel: "Hype",
    ready: false,
    devDays: 1,
    devDaysRequired: 3,
  });
  assert.match(lowHighScore.inModalNote, /Optional arcade preview.*build stats unchanged/i);
  assert.match(lowHighScore.inModalNote, /Low \(1–4\)/);
  assert.match(lowHighScore.inModalNote, /Favors Hype/);
  assert.match(lowHighScore.closeToast, /60 pts CRT preview \(arcade only\)/);
  assert.match(lowHighScore.closeToast, /Low \(1–4\)/);
  assert.match(lowHighScore.closeToast, /try Hype Focus in Studio/);
  assert.doesNotMatch(lowHighScore.closeToast, /super snappy/i);
  assert.equal(lowHighScore.emote, "♪");

  // Early 0-score dismiss gives the same honest build readout without scolding or hiding arcade-only nature
  const zeroDismiss = storyEngine.buildDevCrtTakeaway({
    reactorName: "Mina",
    title: "Pixel Dungeon Life Sim",
    crtScore: 0,
    playtestBand: "low",
    bugsCount: 0,
    leadStatLabel: "Hype",
    ready: false,
    devDays: 1,
    devDaysRequired: 3,
  });
  assert.match(zeroDismiss.closeToast, /Quick CRT preview \(arcade only\)/);
  assert.match(zeroDismiss.closeToast, /Low \(1–4\)/);

  // Bugged build prioritizes actionable bug cleanup
  const bugged = storyEngine.buildDevCrtTakeaway({
    reactorName: "Mina",
    title: "Wavebound DX",
    crtScore: 40,
    playtestBand: "mid",
    bugsCount: 2,
    leadStatLabel: "Design",
    ready: false,
    devDays: 2,
    devDaysRequired: 3,
  });
  assert.match(bugged.inModalNote, /2 Bugs/);
  assert.match(bugged.closeToast, /has 2 bugs \(Mid \(5–7\)\)/);
  assert.match(bugged.closeToast, /Squash Bugs in Studio/);
  assert.equal(bugged.emote, "🐞");

  // Clean ready High build points directly to Ship
  const readyHigh = storyEngine.buildDevCrtTakeaway({
    reactorName: "Mina",
    title: "Wavebound DX",
    crtScore: 30,
    playtestBand: "high",
    bugsCount: 0,
    leadStatLabel: "Design",
    ready: true,
    devDays: 3,
    devDaysRequired: 3,
  });
  assert.match(readyHigh.inModalNote, /Ready to ship/);
  assert.match(readyHigh.closeToast, /clean & ready \(High \(8–10\)\)/);
  assert.match(readyHigh.closeToast, /open Studio to Ship/);
  assert.equal(readyHigh.emote, "✨");
});

test("formatExpoBoothCopy matches authoritative TycoonExpo cost, +3 fans, fair date, and no-day-spent timing", () => {
  assert.equal(typeof storyEngine.formatExpoBoothCopy, "function", "formatExpoBoothCopy must be exported");

  const affordable = storyEngine.formatExpoBoothCopy(
    { costCents: 6000, fans: 3, when: "Spring 14", booked: false },
    32300,
  );
  assert.equal(affordable.canBook, true);
  assert.match(affordable.headerSubtitle, /\$60/);
  assert.match(affordable.headerSubtitle, /\+3★ Fans/);
  assert.match(affordable.headerSubtitle, /Spring 14/);
  assert.match(affordable.headerSubtitle, /no day spent/i);
  assert.doesNotMatch(affordable.headerSubtitle, /\+4/);
  assert.match(affordable.bookBtnLabel, /\$60/);
  assert.match(affordable.bookBtnLabel, /\+3★/);
  assert.match(affordable.bookBtnLabel, /Spring 14/);
  assert.match(affordable.bookBtnTitle, /does not end today/i);
  assert.match(affordable.bookedToast, /−\$60/);
  assert.match(affordable.bookedToast, /\+3★ Fans arrive at Spring 14 day-end/);
  assert.doesNotMatch(affordable.bookedToast, /\+4/);

  const booked = storyEngine.formatExpoBoothCopy(
    { costCents: 6000, fans: 3, when: "Spring 14", booked: true },
    26300,
  );
  assert.equal(booked.canBook, false);
  assert.match(booked.headerSubtitle, /Spring 14/);
  assert.match(booked.headerSubtitle, /\+3★ Fans arrive at Spring 14 day-end/);
  assert.doesNotMatch(booked.headerSubtitle, /\+4/);
  assert.match(booked.bookBtnLabel, /Booth Booked \(Spring 14 · \+3★\)/);

  const shortCash = storyEngine.formatExpoBoothCopy(
    { costCents: 6000, fans: 3, when: "Spring 14", booked: false },
    0,
  );
  assert.equal(shortCash.canBook, false);
  assert.match(shortCash.bookBtnLabel, /Need \$60/);
  assert.match(shortCash.bookBtnTitle, /Need \$60 cash \(you have \$0\)/);
});

test("shrine-to-town return portal check and autoEdge intersect kamakura-shrine walkable ground without hitting spawn or stations", () => {
  const manifest = JSON.parse(
    readFileSync(resolve("public/dioramas/kamakura-shrine/diorama.json"), "utf8"),
  );
  const shrinePortal = sceneDirector
    .getScenePortals("shrine", 1)
    .find((p) => p.id === "shrine-to-town");
  assert.ok(shrinePortal, "shrine-to-town portal must exist");

  // Top of stone steps reachable via WASD from koi pond (266, 256) must trigger prompt
  assert.equal(isoNav.isWalkable(266, 256, manifest.walkablePolygons), true);
  assert.equal(shrinePortal.check(266, 256), true, "walkable top of shrine steps (266, 256) must activate shrine-to-town prompt");

  // autoEdge must overlap actual walkable pixels at the lower stone stair landing
  let autoWalkable = 0;
  for (let x = 140; x <= 320; x += 2) {
    for (let y = 240; y <= 320; y += 2) {
      if (isoNav.isWalkable(x, y, manifest.walkablePolygons) && shrinePortal.autoEdge(x, y)) {
        autoWalkable++;
      }
    }
  }
  assert.ok(autoWalkable > 20, `shrine-to-town autoEdge must cover walkable pixels (got ${autoWalkable})`);

  // Spawn and shrine stations must remain outside the exit portal
  assert.equal(shrinePortal.check(manifest.spawn.x, manifest.spawn.y), false);
  for (const st of manifest.stations) {
    assert.equal(shrinePortal.check(st.x, st.y), false, `station ${st.id} must not overlap shrine-to-town portal`);
  }
});

test("second-pitch duration, marketing option labels, and active build promo tag match authoritative harness rules", () => {
  assert.equal(typeof storyEngine.computeEstimatedPitchDays, "function", "computeEstimatedPitchDays must be exported");
  assert.equal(storyEngine.computeEstimatedPitchDays(2, "short"), 1, "Short on 2d genre must match authoritative 1d");
  assert.equal(storyEngine.computeEstimatedPitchDays(1, "short"), 1, "Short never drops below 1d");
  assert.equal(storyEngine.computeEstimatedPitchDays(3, "short"), 2);
  assert.equal(storyEngine.computeEstimatedPitchDays(3, "catalog"), 3);
  assert.equal(storyEngine.computeEstimatedPitchDays(3, "long"), 4);

  assert.equal(typeof storyEngine.formatMarketingOptionLabel, "function", "formatMarketingOptionLabel must be exported");
  assert.equal(storyEngine.formatMarketingOptionLabel({ id: "none", label: "None", costCents: 0, unitPercent: 100 }), "None");
  assert.equal(
    storyEngine.formatMarketingOptionLabel({ id: "small", label: "Small ad", costCents: 5000, unitPercent: 120 }),
    "Small ad ($50 · +20% copies)",
  );
  assert.equal(
    storyEngine.formatMarketingOptionLabel({ id: "big", label: "Big ad", costCents: 15000, unitPercent: 150 }),
    "Big ad ($150 · +50% copies)",
  );

  const dirWithPromo = storyEngine.buildActiveBuildDirection({
    dev: {
      topicId: "gaming",
      typeId: "template_pack",
      devDays: 0,
      devDaysRequired: 1,
      pricePercent: 100,
      priceCents: 1900,
      size: { id: "short" },
      audience: { id: "regulars" },
      focus: { stat: "tech" },
      marketing: "small",
    },
    typeWeights: { design: 2, tech: 3, hype: 1, priceCents: 1900 },
    shippedHistory: [{ topicId: "gaming" }],
  });
  assert.ok(
    dirWithPromo.tags.some((t) => t.id === "marketing" && /Small ad \(\+20% copies\)/.test(t.label)),
    "Active build direction must retain committed paid Launch Promo",
  );
});

test("neighbor continuity: resolved veranda visitor dilemma never re-triggers, preserves cue on decline, and routes repeat visits to normal dialogue", () => {
  memStorage.clear();
  const openedPayloads = [];
  const clearedCues = [];
  let toastMsg = "";
  const makeHost = (day) => ({
    state: {
      clock: { day },
      journey: {
        company: { cashCents: 10000 },
        tycoon: {
          developing: { id: "p1", topicId: "gaming", typeId: "course", name: "Tidebound", bugs: { count: 0 } },
          history: [],
          calendar: { season: "spring" },
        },
      },
    },
    studioName: "Kamakura Cove",
    app: {
      spawnHeartAt() {},
      spawnEmoteAt() {},
      clearVisitorMiniCue(id) {
        clearedCues.push(id);
      },
      audio: { playCoin() {}, playTeaPour() {} },
      getWeather: () => "breeze",
      getMood: () => "afternoon",
      getDayPhase: () => "work",
      getScene: () => "studio",
    },
    worker: {},
    dialogue: {
      open(payload) {
        openedPayloads.push(payload);
      },
      close() {},
      isOpen: () => false,
    },
    hudLayerEl: { classList: { add() {}, remove() {} } },
    toastEl: { classList: { add() {}, remove() {} } },
    sceneFadeEl: { classList: { add() {}, remove() {} } },
    sparkCardShownIds: new Set(),
    isAnyModalOpen: () => false,
    toggleDrawer() {},
    openDrawer() {},
    openGameShop() {},
    travelToScene: async () => {},
    refreshChrome() {},
    refreshMorningMail() {},
    getStoryRuntimeContext: () => ({}),
    handleTownDay: async () => {},
    syncFromBootstrap: async () => {},
    checkCareerMilestones: () => 0,
    replayHeartCutscene() {},
    toast(m) {
      toastMsg = m;
    },
  });

  // 1. Unresolved Day 2 visit: opening dilemma does NOT clear cue or record a decision (decline leaves state untouched)
  assert.equal(dialogueFlowsMod.hasResolvedVisitorDilemma("mei"), false);
  dialogueFlowsMod.openVisitorDilemmaFlow(makeHost(2), "mei");
  assert.equal(openedPayloads.length, 1);
  assert.deepEqual(
    openedPayloads[0].actions.map((a) => a.label),
    ["Swap Playtest Notes 🎮", "Cheer Her On & Polish ✨"],
  );
  assert.equal(clearedCues.length, 0, "Declining/opening without choosing must not clear the visitor cue");
  assert.equal(storyEngine.loadStoryState().storyFlags.visitor_mei, undefined);

  // 2. Commit Choice A ("Swap Playtest Notes") -> records flag, decision, clears cue
  openedPayloads[0].actions[0].onClick();
  assert.equal(storyEngine.loadStoryState().storyFlags.visitor_mei, "swap_playtest");
  assert.equal(storyEngine.loadStoryState().decisions.length, 1);
  assert.deepEqual(clearedCues, ["mei"], "Resolving dilemma must clear Mei's veranda [!] cue");
  assert.equal(dialogueFlowsMod.hasResolvedVisitorDilemma("mei"), true);
  assert.equal(dialogueFlowsMod.hasResolvedVisitorDilemma("kenji"), false);
  openedPayloads[1].actions[0].onClick(); // "Thanks for stopping by!"
  assert.match(toastMsg, /Mei/);

  // 3. Repeat veranda click immediately (Day 2) and on Day 5 revisit -> must open normal dialogue, NOT repeat dilemma
  const beforeRepeatCount = openedPayloads.length;
  dialogueFlowsMod.openVisitorDilemmaFlow(makeHost(2), "mei");
  assert.equal(openedPayloads.length, beforeRepeatCount + 1);
  const repeatPayload = openedPayloads[openedPayloads.length - 1];
  assert.ok(
    !repeatPayload.actions.some((a) => /Swap Playtest Notes|Cheer Her On/.test(a.label)),
    `Repeat click after resolution must not re-open the veranda dilemma (got actions: ${repeatPayload.actions.map((a) => a.label).join(", ")})`,
  );
  assert.ok(repeatPayload.actions.some((a) => a.label === "Close"), "Repeat click should delegate to normal neighbor dialogue");

  dialogueFlowsMod.openVisitorDilemmaFlow(makeHost(5), "mei");
  const day5Payload = openedPayloads[openedPayloads.length - 1];
  assert.ok(
    !day5Payload.actions.some((a) => /Swap Playtest Notes|Cheer Her On/.test(a.label)),
    "Day 5 revisit must never re-trigger an already-resolved veranda dilemma",
  );
  assert.equal(storyEngine.loadStoryState().storyFlags.visitor_mei, "swap_playtest");
  assert.equal(storyEngine.loadStoryState().decisions.length, 1, "No duplicate Chronicle decisions");

  // 4. Continuity callback is included in Mei's dialogue after swap_playtest and absent when declined
  const heardAfter = new Set();
  for (let i = 0; i < 4; i++) {
    heardAfter.add(
      japaneseTheme.buildCharacterDialogue("mei", {
        activeGameName: "Tidebound",
        bugsRemaining: 0,
        lastScore: null,
        lastGameName: null,
        season: "spring",
        weather: "breeze",
        mood: "afternoon",
        isLunch: false,
        hearts: 1,
      }),
    );
  }
  assert.ok(
    [...heardAfter].some((line) => /veranda playtest swap/i.test(line)),
    "Mei must recall the veranda playtest swap in follow-up dialogue",
  );

  // Control: fresh save without visitor_mei never mentions the playtest swap
  memStorage.clear();
  for (let i = 0; i < 4; i++) {
    const line = japaneseTheme.buildCharacterDialogue("mei", {
      activeGameName: "Tidebound",
      bugsRemaining: 0,
      lastScore: null,
      lastGameName: null,
      season: "spring",
      weather: "breeze",
      mood: "afternoon",
      isLunch: false,
      hearts: 0,
    });
    assert.ok(!/veranda playtest swap/i.test(line), "Control without visitor_mei must not emit playtest swap callback");
  }
});

test("veranda hit targets: Tier 1 afternoon visitor stands on walkable deck vertically clear of seaside-deck Tea Break beacon", () => {
  const manifest = JSON.parse(
    readFileSync(resolve(import.meta.dirname, "../public/dioramas/tier1-seaside-studio/diorama.json"), "utf8"),
  );
  const deck = manifest.stations.find((s) => s.id === "seaside-deck");
  assert.ok(deck, "Expected seaside-deck station in Tier 1 manifest");

  const plan = sceneDirector.selectAfternoonVisitor(2, 1);
  assert.equal(plan.id, "mei");
  const [vx, vy] = plan.target;
  assert.equal(
    isoNav.isWalkable(vx, vy, manifest.walkablePolygons),
    true,
    `Tier 1 visitor target (${vx},${vy}) must lie inside walkable veranda deck`,
  );

  // seaside-deck beacon pill occupies [deck.y - 26, deck.y - 14] with 2px hitArea padding -> bottom = deck.y - 12 (216)
  // CharacterActor sprite top = vy - 45 and hitArea = Rectangle(-14, -44, 28, 46) -> top = vy - 44
  const beaconHitBottom = deck.y - 12;
  const visitorHitTop = vy - 44;
  assert.ok(
    visitorHitTop > beaconHitBottom,
    `Visitor hitArea top (${visitorHitTop}) must sit below seaside-deck Tea Break beacon hitArea bottom (${beaconHitBottom}) so narrow-viewport horizontal clamping can never cover the visitor`,
  );
  assert.ok(
    Math.hypot(vx - deck.x, vy - deck.y) >= 72,
    `Visitor (${vx},${vy}) must maintain comfortable separation from seaside-deck (${deck.x},${deck.y})`,
  );
});

test("tier 2 expansion copy & authoritative office level: shows +1 Design/+1 Tech craft bonus, eligibility status, and never treats cosmetic preview as owned", () => {
  assert.equal(typeof storyEngine.formatOfficeExpansionCopy, "function", "formatOfficeExpansionCopy must be exported");

  const lockedHires = storyEngine.formatOfficeExpansionCopy({
    office: { level: 1, next: { costCents: 60000, requiredHires: 2, enabled: false, reason: "Hire 2 people first." } },
    hiredCount: 1,
    cashCents: 75000,
  });
  assert.match(lockedHires.effectLine, /\+1 Design & \+1 Tech\/day/);
  assert.match(lockedHires.reqLine, /1\/2 hired/);
  assert.match(lockedHires.reqLine, /\$600/);

  const lockedCash = storyEngine.formatOfficeExpansionCopy({
    office: { level: 1, next: { costCents: 60000, requiredHires: 2, enabled: false, reason: "Need $600 game cash." } },
    hiredCount: 2,
    cashCents: 46000,
  });
  assert.match(lockedCash.reqLine, /2 hires ✓/);
  assert.match(lockedCash.reqLine, /\$460 on hand/);

  const ready = storyEngine.formatOfficeExpansionCopy({
    office: { level: 1, next: { costCents: 60000, requiredHires: 2, enabled: true, reason: "" } },
    hiredCount: 2,
    cashCents: 95400,
  });
  assert.match(ready.reqLine, /Ready:/);

  const owned = storyEngine.formatOfficeExpansionCopy({
    office: { level: 2, next: null },
    hiredCount: 2,
    cashCents: 35400,
  });
  assert.match(owned.effectLine, /Active: \+1 Design & \+1 Tech\/day/);
  assert.equal(owned.reqLine, "");

  // Authoritative office level helper never promotes Tier 1 preview to Tier 2
  assert.equal(storyEngine.resolveAuthoritativeOfficeLevel({ office: { level: 1 } }), 1);
  assert.equal(storyEngine.resolveAuthoritativeOfficeLevel({ office: { level: 2 } }), 2);
  assert.equal(storyEngine.resolveAuthoritativeOfficeLevel(null), 1);
});

test("winter challenge: lost award (won: false) does not satisfy Year-End Legend, Gazette shows Winter icon, and Board payoff/progress copy is explicit", () => {
  memStorage.clear();
  for (const id of ["fn_studio_boat", "fn_studio_pine", "fn_town_enoden", "fn_town_lantern", "fn_shrine_koi", "fn_shrine_torii"]) {
    storyEngine.recordFieldNoteDiscovery(id);
  }
  // Runner-up / lost award (won: false) with 0 Pier Game Jams must NOT complete winter_award_or_jam
  storyEngine.recordAwardCeremony({
    id: "award_lost_y1",
    productId: "p1",
    gameTitle: "Tidebound",
    topicId: "gaming",
    typeId: "template_pack",
    score: 5,
    category: "Best Seaside Indie",
    year: 1,
    day: 29,
    won: false,
  });

  const lostRep = storyEngine.evaluateSeasonalChallenges({
    season: "winter",
    shippedCount: 2,
    hasZeroBugShip: true,
    discoveredCombos: 2,
    bestScore: 5,
    townDayTaken: false,
    expoBooked: false,
    officeLevel: 2,
    engineOwned: false,
    heartKeepsakes: 0,
    placedDecorCount: 2,
  });
  const legendLost = lostRep.challenges.find((c) => c.id === "winter_award_or_jam");
  assert.equal(legendLost?.completed, false, "Lost award (won: false) with 0 jams must not complete Year-End Legend");
  assert.equal(lostRep.sealEarned, false, "Winter Seal must not unlock when Year-End Legend was lost");
  assert.ok(!lostRep.earnedSeals.includes("winter"));

  // Winning an actual award (won: true) DOES complete Year-End Legend and unlocks Winter Seal
  storyEngine.recordAwardCeremony({
    id: "award_won_y2",
    productId: "p2",
    gameTitle: "Shonan Tide",
    topicId: "cooking",
    typeId: "course",
    score: 9,
    category: "Best Seaside Indie",
    year: 2,
    day: 57,
    won: true,
  });
  const wonRep = storyEngine.evaluateSeasonalChallenges({
    season: "winter",
    shippedCount: 3,
    hasZeroBugShip: true,
    discoveredCombos: 3,
    bestScore: 9,
    townDayTaken: false,
    expoBooked: false,
    officeLevel: 2,
    engineOwned: false,
    heartKeepsakes: 0,
    placedDecorCount: 2,
  });
  assert.equal(wonRep.challenges.find((c) => c.id === "winter_award_or_jam")?.completed, true);
  assert.equal(wonRep.sealEarned, true);
  assert.equal(wonRep.newlyEarnedSeal, "winter");

  // Gazette Winter row shows snowflake icon & Winter title (not Spring cherry blossom)
  const gWinter = storyEngine.buildMorningGazetteData({
    studioName: "Kamakura Cove",
    day: 85,
    season: "winter",
    seasonLabel: "Winter 1 · Year 1",
    weather: "sunny",
    trendingTopics: ["Ramen & Café"],
    seasonalDone: 2,
    seasonalTotal: 3,
    seasonalSealEarned: false,
    mail: null,
  });
  const seasonalRow = gWinter.checklist.find((c) => c.id === "seasonal");
  assert.equal(seasonalRow?.icon, "❄", "Winter Gazette row must show ❄ instead of Spring 🌸");
  assert.match(seasonalRow?.title || "", /Winter Challenges/i);

  // Explicit Board payoff copy helper
  assert.equal(typeof storyEngine.formatSeasonalSealPayoffLine, "function");
  assert.match(storyEngine.formatSeasonalSealPayoffLine("winter", false), /optional.*Winter Seal.*YUKI.*Chronicle & Postcards/i);
  assert.match(storyEngine.formatSeasonalSealPayoffLine("winter", true), /Winter Seal.*YUKI.*earned/i);
});

test("pier game jam: unlock gate requires Chapter 7 or existing jam cart consistently across Chronicle and Expo Pier", () => {
  assert.equal(typeof storyEngine.isPierGameJamUnlocked, "function", "isPierGameJamUnlocked must be exported");
  assert.equal(storyEngine.isPierGameJamUnlocked({ seenChapters: [1, 2], jamCartridges: [] }), false);
  assert.equal(storyEngine.isPierGameJamUnlocked({ seenChapters: [1, 2, 3, 4, 5, 6], jamCartridges: [] }), false);
  assert.equal(storyEngine.isPierGameJamUnlocked({ seenChapters: [1, 2, 3, 4, 5, 6, 7], jamCartridges: [] }), true);
  assert.equal(
    storyEngine.isPierGameJamUnlocked({
      seenChapters: [1],
      jamCartridges: [{ id: "jam_1", title: "Enoden Noodle Orbit", topicId: "cooking", typeId: "course", modifierLabel: "Zero-G", crisisLabel: "Synth", score: 9, shellId: "teal", stickerId: "ramen", day: 10 }],
    }),
    true,
  );
});

test("kuma2d engine: active build direction, pitch score label, and launch post-mortem reflect authoritative engine bonus without false advice", () => {
  // 1. Pitch readiness pill uses "+1 Score" (not "+1★" fan symbol)
  const ready = storyEngine.computeTeamCraftReadiness({
    staff: [{ id: "founder", hired: true, design: 2, tech: 2, hype: 2 }],
    engineId: "whop_kit",
  });
  assert.equal(ready.engineLabel, "Kuma2D (+1 Score)");

  // 2. Active build direction surfaces Kuma2D when authoritative dev.engine is set, and omits it on Hand-Rolled
  const withEng = storyEngine.buildActiveBuildDirection({
    dev: {
      topicId: "cooking",
      typeId: "template_pack",
      pricePercent: 100,
      priceCents: 1900,
      engine: { id: "whop_kit", name: "TownSquare Kit Engine", scoreBonus: 1 },
    },
    typeWeights: { design: 1, tech: 2, hype: 1, priceCents: 1900 },
  });
  const engTag = withEng.tags.find((t) => t.id === "engine");
  assert.ok(engTag, "Active build direction must show Kuma2D engine tag when dev.engine is active");
  assert.match(engTag.label, /Kuma2D.*\+1/i);

  const withoutEng = storyEngine.buildActiveBuildDirection({
    dev: { topicId: "cooking", typeId: "template_pack", pricePercent: 100, priceCents: 1900, engine: null },
    typeWeights: { design: 1, tech: 2, hype: 1, priceCents: 1900 },
  });
  assert.equal(withoutEng.tags.some((t) => t.id === "engine"), false, "Hand-Rolled build must not show engine tag");

  // 3. Launch post-mortem shows Engine pill and never advises "Add Kuma2D Engine" when the release already used Kuma2D
  const pmWithEngine = japaneseTheme.computeLaunchPostMortem(
    {
      topicId: "gaming",
      typeId: "template_pack",
      design: 8,
      tech: 10,
      hype: 8,
      fit: "good",
      bugs: 0,
      review: { score: 8 },
      engine: { id: "whop_kit", name: "TownSquare Kit Engine", scoreBonus: 1 },
    },
    { typeWeights: { design: 1, tech: 2, hype: 1, devDays: 2 }, currentDay: 6 },
  );
  const pmEngPill = pmWithEngine.pills.find((p) => p.id === "engine");
  assert.ok(pmEngPill, "Post-mortem must surface Engine pill when release used Kuma2D");
  assert.match(pmEngPill.value, /Kuma2D.*\+1/i);
  assert.doesNotMatch(pmWithEngine.minaTip, /Add Kuma2D Engine|or Kuma2D Engine/i, "Mina must not advise adding Kuma2D when release already used it");
});

test("sequel tradeoff: offer copy, active build direction, and launch post-mortem reflect authoritative carry rules and never advise sequel-on-sequel", () => {
  assert.equal(typeof storyEngine.formatSequelOfferCopy, "function", "formatSequelOfferCopy must be exported");

  // High-scoring original (8/10, 3d Cozy RPG) with Kuma2D owned
  const highOffer = storyEngine.formatSequelOfferCopy({
    baseDevDays: 3,
    savedDays: 1,
    reviewScore: 8,
    patched: false,
    engineOwned: true,
  });
  assert.equal(highOffer.sequelDays, 2);
  assert.equal(highOffer.hasScoreCarry, true);
  assert.match(highOffer.buttonLabel, /Sequel.*2d.*\+1 score/i);
  assert.match(highOffer.title, /2d vs 3d.*Kuma2D/i);

  // Low-scoring original (5/10 unpatched -> +0 carry; 5/10 patched -> 6/10 -> +1 carry!)
  const lowUnpatched = storyEngine.formatSequelOfferCopy({
    baseDevDays: 2,
    savedDays: 1,
    reviewScore: 5,
    patched: false,
    engineOwned: false,
  });
  assert.equal(lowUnpatched.sequelDays, 1);
  assert.equal(lowUnpatched.hasScoreCarry, false);
  assert.match(lowUnpatched.buttonLabel, /Sequel.*1d/i);
  assert.doesNotMatch(lowUnpatched.buttonLabel, /\+1 score/i);

  const lowPatched = storyEngine.formatSequelOfferCopy({
    baseDevDays: 2,
    savedDays: 1,
    reviewScore: 5,
    patched: true,
    engineOwned: false,
  });
  assert.equal(lowPatched.hasScoreCarry, true);

  // Active build direction surfaces Sequel carry tag
  const seqDir = storyEngine.buildActiveBuildDirection({
    dev: {
      topicId: "gaming",
      typeId: "course",
      pricePercent: 100,
      priceCents: 4900,
      sequel: { isSequel: true, scoreBonus: 1, savedDays: 1 },
    },
    typeWeights: { design: 3, tech: 2, hype: 1, priceCents: 4900 },
  });
  const seqTag = seqDir.tags.find((t) => t.id === "sequel");
  assert.ok(seqTag, "Active build direction must show Sequel tag");
  assert.match(seqTag.label, /Sequel.*−1d.*\+1 score/i);

  const seqNoCarryDir = storyEngine.buildActiveBuildDirection({
    dev: {
      topicId: "gaming",
      typeId: "course",
      pricePercent: 100,
      priceCents: 4900,
      sequel: { isSequel: true, scoreBonus: 0, savedDays: 1 },
    },
    typeWeights: { design: 3, tech: 2, hype: 1, priceCents: 4900 },
  });
  const seqZeroTag = seqNoCarryDir.tags.find((t) => t.id === "sequel");
  assert.ok(seqZeroTag);
  assert.match(seqZeroTag.label, /Sequel.*−1d.*\+0 carry/i);

  // Launch post-mortem for a 9/10 sequel surfaces Sequel pill and NEVER says "Spin up a Sequel"
  const seqPm = japaneseTheme.computeLaunchPostMortem(
    {
      topicId: "gaming",
      typeId: "course",
      design: 10,
      tech: 8,
      hype: 6,
      fit: "okay",
      bugs: 0,
      review: { score: 9 },
      sequel: { isSequel: true, scoreBonus: 1, savedDays: 1 },
    },
    { typeWeights: { design: 3, tech: 2, hype: 1, devDays: 3 }, currentDay: 11 },
  );
  const seqPill = seqPm.pills.find((p) => p.id === "sequel");
  assert.ok(seqPill, "Post-mortem must show Sequel pill when sequel carried +1 score");
  assert.match(seqPill.value, /\+1 score/i);
  assert.doesNotMatch(seqPm.minaTip, /Spin up a Sequel/i, "Mina must never advise spinning up a sequel from an already-sequel release");
});

test("back-catalog: copy helper surfaces exact score payout, payday timing, 1-slot state, and payday ledger detection", () => {
  assert.equal(typeof storyEngine.formatBackCatalogCopy, "function", "formatBackCatalogCopy must be exported");
  assert.equal(typeof storyEngine.formatBackCatalogPaydayNotice, "function", "formatBackCatalogPaydayNotice must be exported");

  // 1. Unlisted comparison between 5/10 ($10) and 6/10 ($12) before Spring 28 payday
  const offer5 = storyEngine.formatBackCatalogCopy({
    reviewScore: 5,
    isListed: false,
    slotOccupiedByOther: false,
    paydayLabel: "Spring 28",
    isPaydayToday: false,
  });
  const offer6 = storyEngine.formatBackCatalogCopy({
    reviewScore: 6,
    isListed: false,
    slotOccupiedByOther: false,
    paydayLabel: "Spring 28",
    isPaydayToday: false,
  });
  assert.equal(offer5.checkCents, 1000);
  assert.equal(offer6.checkCents, 1200);
  assert.match(offer5.buttonLabel, /Back-Catalog.*\+\$10\/season/i);
  assert.match(offer6.buttonLabel, /Back-Catalog.*\+\$12\/season/i);
  assert.match(offer6.title, /Free \(\$0\).*1 slot.*Spring 28/i);

  // 2. Listing ON payday (Day 28) warns that payout starts next season (Summer 28)
  const onPayday = storyEngine.formatBackCatalogCopy({
    reviewScore: 5,
    isListed: false,
    slotOccupiedByOther: false,
    paydayLabel: "Summer 28",
    isPaydayToday: true,
  });
  assert.match(onPayday.title, /Summer 28.*payday/i);

  // 3. Listed game shows exact check + next payday; other game explains 1-slot swap cleanly
  const listed = storyEngine.formatBackCatalogCopy({
    reviewScore: 5,
    isListed: true,
    slotOccupiedByOther: false,
    paydayLabel: "Summer 28",
    isPaydayToday: true,
  });
  assert.match(listed.buttonLabel, /Back-Catalog.*\+\$10.*Summer 28.*×/i);

  const otherSlotFull = storyEngine.formatBackCatalogCopy({
    reviewScore: 6,
    isListed: false,
    slotOccupiedByOther: true,
    paydayLabel: "Spring 28",
    isPaydayToday: false,
  });
  assert.match(otherSlotFull.buttonLabel, /Back-Catalog.*\+\$12.*1 slot full/i);
  assert.match(otherSlotFull.title, /delist|×/i);

  // 4. Authoritative payday ledger detection: pays when payday rolled over on Day 28, skips when listed ON Day 28
  const paidNotice = storyEngine.formatBackCatalogPaydayNotice({
    finishedDay: 28,
    prevCatalog: { productId: "p2", checkCents: 1000, payday: "Spring 28" },
    nextCatalog: { productId: "p2", checkCents: 1000, payday: "Summer 28" },
    productTitle: "Pixel Dungeon Cozy RPG",
  });
  assert.match(paidNotice, /\+\$10.*Pixel Dungeon Cozy RPG.*next Summer 28/i);

  const sameDaySkip = storyEngine.formatBackCatalogPaydayNotice({
    finishedDay: 28,
    prevCatalog: { productId: "p2", checkCents: 1000, payday: "Summer 28" },
    nextCatalog: { productId: "p2", checkCents: 1000, payday: "Summer 28" },
    productTitle: "Pixel Dungeon Cozy RPG",
  });
  assert.equal(sameDaySkip, "", "Listing on Day 28 must not claim a Spring 28 payout");

  const nonPayday = storyEngine.formatBackCatalogPaydayNotice({
    finishedDay: 27,
    prevCatalog: { productId: "p2", checkCents: 1000, payday: "Spring 28" },
    nextCatalog: { productId: "p2", checkCents: 1000, payday: "Spring 28" },
    productTitle: "Pixel Dungeon Cozy RPG",
  });
  assert.equal(nonPayday, "");
});

test("year-end awards: Chronicle and Hall of Fame distinguish Golden Cartridge wins from Finalist honorable mentions", () => {
  assert.equal(typeof storyEngine.formatAwardHonorChip, "function", "formatAwardHonorChip must be exported");
  assert.equal(typeof storyEngine.formatAwardsSectionHeading, "function", "formatAwardsSectionHeading must be exported");

  const win = {
    id: "award_p1_y1",
    productId: "p1",
    gameTitle: "Pixel Dungeon Cozy RPG",
    topicId: "gaming",
    typeId: "course",
    score: 8,
    category: "Best Cozy Pixel Craft",
    year: 1,
    day: 29,
    won: true,
  };
  const finalist = {
    id: "award_p2_y1",
    productId: "p2",
    gameTitle: "Ramen & Café Cozy RPG",
    topicId: "cooking",
    typeId: "course",
    score: 2,
    category: "Kamakura Indie Finalist",
    year: 1,
    day: 29,
    won: false,
  };

  assert.match(storyEngine.formatAwardHonorChip(win, true), /^🏆 Best Cozy Pixel Craft: "Pixel Dungeon Cozy RPG" \(Yr 1\)$/);
  const finChip = storyEngine.formatAwardHonorChip(finalist, true);
  assert.match(finChip, /^🎖 Finalist: "Ramen & Café Cozy RPG"/);
  assert.doesNotMatch(finChip, /🏆/);

  assert.match(storyEngine.formatAwardsSectionHeading([win]), /🏆 Golden Cartridge Trophies \(1\)/);
  assert.match(storyEngine.formatAwardsSectionHeading([finalist]), /🎖 Golden Cartridge Honors \(1 Finalist\)/);
  assert.match(storyEngine.formatAwardsSectionHeading([win, finalist]), /1 Won · 1 Finalist/);
});

test("research lab: surfaces permanent Pitch unlock +6%/+12% fit benefit and active build direction shows dev.researchBonus", () => {
  const sum = storyEngine.buildBoardResearchSummary({
    rp: 4,
    lockedTopics: [{ id: "dating", name: "Shrine Romance", cost: 4, trending: true }],
    lockedTypes: [{ id: "coaching", name: "Tactics RPG", cost: 6, devDays: 3, priceCents: 7900 }],
    engineOwned: false,
    engineCanBuy: false,
  });
  assert.equal(typeof sum.benefitLine, "string", "buildBoardResearchSummary must expose benefitLine");
  assert.match(sum.benefitLine, /Permanent Pitch unlocks.*\+6%.*\+12%.*Genres/i);

  // Active build with 1 researched part (+6) and 2 researched parts (+12) vs starter (0)
  const oneRes = storyEngine.buildActiveBuildDirection({
    dev: { topicId: "dating", typeId: "course", pricePercent: 100, priceCents: 4900, researchBonus: 6 },
    typeWeights: { design: 3, tech: 1, hype: 2, priceCents: 4900 },
  });
  const tag6 = oneRes.tags.find((t) => t.id === "research");
  assert.ok(tag6, "Active build must show Researched (+6% fit) tag when researchBonus is 6");
  assert.match(tag6.label, /Researched \(\+6% fit\)/i);

  const twoRes = storyEngine.buildActiveBuildDirection({
    dev: { topicId: "dating", typeId: "coaching", pricePercent: 100, priceCents: 7900, researchBonus: 12 },
    typeWeights: { design: 2, tech: 1, hype: 2, priceCents: 7900 },
  });
  const tag12 = twoRes.tags.find((t) => t.id === "research");
  assert.ok(tag12, "Active build must show Researched (+12% fit) tag when researchBonus is 12");
  assert.match(tag12.label, /Researched \(\+12% fit\)/i);

  const starter = storyEngine.buildActiveBuildDirection({
    dev: { topicId: "gaming", typeId: "course", pricePercent: 100, priceCents: 4900, researchBonus: 0 },
    typeWeights: { design: 3, tech: 1, hype: 2, priceCents: 4900 },
  });
  assert.equal(starter.tags.some((t) => t.id === "research"), false, "Starter combo must not show Researched tag");
});

test("enoshima-expo: Taiyaki & Matcha counter approach is not occluded by backwards-sloped floor slices while railings & stage stay intact", () => {
  const manifest = JSON.parse(
    readFileSync(resolve(import.meta.dirname, "../public/dioramas/enoshima-expo/diorama.json"), "utf8"),
  );
  const stall = manifest.stations.find((s) => s.id === "expo-stall");
  assert.ok(stall, "expo-stall station must exist");

  // Sample walkable spots directly in front of the Taiyaki & Matcha counter within [E] proximity (<=58px)
  const approachSpots = [
    [214, 169],
    [220, 166],
    [230, 162],
  ];
  for (const [fx, fy] of approachSpots) {
    assert.equal(isoNav.isWalkable(fx, fy, manifest.walkablePolygons), true, `(${fx},${fy}) must be walkable`);
    assert.ok(Math.hypot(fx - stall.x, fy - stall.y) <= 58, `(${fx},${fy}) must be within [E] reach of expo-stall`);
    const blocking = manifest.occluders.filter(
      (o) => o.zY > fy && fx >= o.x && fx <= o.x + o.w && fy >= o.y && fy - 24 <= o.y + o.h,
    );
    assert.deepEqual(
      blocking.map((o) => o.id),
      [],
      `Walkable Taiyaki & Matcha approach (${fx},${fy}) must not be covered by foreground occluders`,
    );
  }

  // Genuine foreground pier railings and center synth stage occluders must stay intact
  assert.ok(manifest.occluders.some((o) => o.id.startsWith("expo_rail_se_")), "South pier railing occluders must stay intact");
  assert.ok(manifest.occluders.some((o) => o.id.startsWith("expo_synth_stage_")), "Center synth stage occluders must stay intact");
});

test("sprint recovery: resting today distinguishes recovery from Fix & End Day, handles already-armed old saves, and avoids claiming work resumes on ready builds", () => {
  // 1. Mid-build resting with 2 bugs (unarmed)
  const midRest = storyEngine.computeBuildCardGuidance({
    ready: false,
    devDays: 2,
    devDaysRequired: 3,
    bugsCount: 2,
    bugsFixing: false,
    hasPendingSpark: false,
    armedTactics: ["Resting Today ☕"],
    pivotOpen: false,
    crunchState: "resting",
  });
  assert.equal(midRest.primaryAction, "work_end_day");
  assert.match(midRest.recommendationBanner || "", /resting from Focus Sprint today.*0 personal craft.*Rest & End Day/i);
  assert.doesNotMatch(midRest.recommendationBanner || "", /arm Squash Bugs/i);

  // 2. Already-armed old save: resting + bugsFixing true (mid-build)
  const oldArmed = storyEngine.computeBuildCardGuidance({
    ready: false,
    devDays: 2,
    devDaysRequired: 3,
    bugsCount: 2,
    bugsFixing: true,
    hasPendingSpark: false,
    armedTactics: ["Resting Today ☕"],
    pivotOpen: false,
    crunchState: "resting",
  });
  assert.match(oldArmed.recommendationBanner || "", /already-armed bug pass clears 0 bugs/i);

  // 3. Ready build + resting + bugs: primaryAction stays "ship", never claims work resumes tomorrow
  const readyRest = storyEngine.computeBuildCardGuidance({
    ready: true,
    devDays: 3,
    devDaysRequired: 3,
    bugsCount: 1,
    bugsFixing: true,
    hasPendingSpark: false,
    armedTactics: ["Resting Today ☕"],
    pivotOpen: false,
    crunchState: "resting",
  });
  assert.equal(readyRest.primaryAction, "ship");
  assert.match(readyRest.recommendationBanner || "", /resting from Focus Sprint today.*Ship now/i);
  assert.doesNotMatch(readyRest.recommendationBanner || "", /work.*resumes tomorrow/i);

  // 4. Active build direction surfaces Resting Today (0 craft) tag
  const dirRest = storyEngine.buildActiveBuildDirection({
    dev: { topicId: "gaming", typeId: "course", pricePercent: 100, priceCents: 4900, crunch: { state: "resting" } },
    typeWeights: { design: 3, tech: 1, hype: 2, priceCents: 4900 },
  });
  const restTag = dirRest.tags.find((t) => t.id === "crunch-resting");
  assert.ok(restTag, "buildActiveBuildDirection must expose crunch-resting tag when resting");
  assert.match(restTag.label, /Resting Today \(0 craft\)/i);

  // 5. World cue shows calm Rest Day instead of red 2 Bugs on a mid-build resting day
  const cueBase = {
    scene: "studio",
    tier: 1,
    day: 3,
    hiredCount: 1,
    shippedCount: 0,
    isDeveloping: true,
    isReady: false,
    bugsCount: 2,
    bugsFixing: false,
    hasPendingSpark: false,
    ownedUpgrades: 0,
    hasAffordableUpgrade: false,
    matchaDoneToday: true,
    giftTokensRemaining: 0,
    devCapsulePulledToday: true,
    crunchResting: true,
  };
  assert.equal(sceneDirector.computeWorldNextActionCue(cueBase)?.label, "Rest Day");
  assert.equal(sceneDirector.computeWorldNextActionCue({ ...cueBase, isReady: true, bugsCount: 1 })?.label, "Ship Game!");
  assert.equal(sceneDirector.computeWorldNextActionCue({ ...cueBase, crunchResting: false })?.label, "2 Bugs");
});

test("neighbor recognition & chat-day guard: befriended neighbor recognizes bond/loved gift without losing seasonal lines, and gift/matcha bonus never bypasses same-day chat guard", () => {
  const mem = new Map();
  const prevLS = globalThis.window?.localStorage;
  const mockLS = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
    clear: () => mem.clear(),
  };
  globalThis.window = { ...(globalThis.window || {}), localStorage: mockLS };

  try {
    // 1. Same-day chat guard: Day 1 chat -> gift bonus -> same-day re-chat must NOT award duplicate friendly chat; Day 2 chat MUST work
    const d1Chat = japaneseTheme.recordFriendlyChat("aoi", 1, 1);
    assert.equal(d1Chat.record.talkCount, 1);
    assert.equal(d1Chat.record.lastTalkDay, 1);

    // Giving a loved gift (+2) via forceBonus must grant +2 without corrupting lastTalkDay
    const d1Gift = japaneseTheme.recordFriendlyChat("aoi", 1, 2, { forceBonus: true });
    assert.equal(d1Gift.record.talkCount, 3);
    assert.equal(d1Gift.record.hearts, 1);
    assert.equal(d1Gift.record.lastTalkDay, 1, "Gift bonus must preserve clean lastTalkDay=1 (never synthetic day*10000)");

    // Clicking Aoi again on the SAME Day 1 must NOT award a duplicate friendly chat
    const d1SecondChat = japaneseTheme.recordFriendlyChat("aoi", 1, 1);
    assert.equal(d1SecondChat.record.talkCount, 3, "Same-day chat after gift must not award duplicate talkCount");
    assert.equal(d1SecondChat.record.hearts, 1);

    // Next-day chat (Day 2) MUST still award +1 cleanly
    const d2Chat = japaneseTheme.recordFriendlyChat("aoi", 2, 1);
    assert.equal(d2Chat.record.talkCount, 4);
    assert.equal(d2Chat.record.hearts, 2);
    assert.equal(d2Chat.record.lastTalkDay, 2);

    // 2. Backward compatibility with pre-fix old saves containing synthetic lastTalkDay (14056 / 1002 / 5003)
    mockLS.setItem("sv_kamakura_hearts_v1", JSON.stringify({
      aoi: { hearts: 1, lastTalkDay: 14056, talkCount: 3 },
      mei: { hearts: 1, lastTalkDay: 1002, talkCount: 2 },
    }));
    const legacySameDay = japaneseTheme.recordFriendlyChat("aoi", 1, 1);
    assert.equal(legacySameDay.record.talkCount, 3, "Pre-fix lastTalkDay=14056 must not award duplicate Day 1 chat");
    assert.equal(legacySameDay.record.lastTalkDay, 1);
    const legacyNextDay = japaneseTheme.recordFriendlyChat("aoi", 2, 1);
    assert.equal(legacyNextDay.record.talkCount, 4, "Pre-fix save must still allow Day 2 chat");
    const legacyMatchaSameDay = japaneseTheme.recordFriendlyChat("mei", 2, 1);
    assert.equal(legacyMatchaSameDay.record.talkCount, 2, "Pre-fix lastTalkDay=1002 must not award duplicate Day 2 chat");
    const legacyMatchaNextDay = japaneseTheme.recordFriendlyChat("mei", 3, 1);
    assert.equal(legacyMatchaNextDay.record.talkCount, 3, "Pre-fix save must still allow Day 3 chat");

    // 3. Contextual recognition vs untouched stranger & seasonal variety preservation
    mem.clear();
    const baseCtx = {
      activeGameName: null,
      bugsRemaining: 0,
      lastScore: null,
      lastGameName: null,
      season: "spring",
      weather: "breeze",
      mood: "morning",
      isLunch: false,
      hearts: 0,
      hasLovedGift: false,
      completedHeartLevel: 0,
    };
    const strangerLines = new Set([
      japaneseTheme.buildCharacterDialogue("aoi", baseCtx),
      japaneseTheme.buildCharacterDialogue("aoi", baseCtx),
    ]);
    assert.ok(
      [...strangerLines].every((l) => !/personal case|Kamakura Lane—stop by/i.test(l)),
      "Untouched 0-heart stranger must not hear befriended recognition lines",
    );

    const friendCtx = { ...baseCtx, hearts: 2, hasLovedGift: true, completedHeartLevel: 2 };
    const friendLines = [
      japaneseTheme.buildCharacterDialogue("aoi", friendCtx),
      japaneseTheme.buildCharacterDialogue("aoi", friendCtx),
      japaneseTheme.buildCharacterDialogue("aoi", friendCtx),
    ];
    assert.ok(
      friendLines.some((l) => /vintage cartridge|personal case|back at the shop/i.test(l)),
      `Befriended Aoi with loved gift must surface recognition line; got: ${JSON.stringify(friendLines)}`,
    );
    assert.ok(
      friendLines.some((l) => /storefront glass|cozy RPGs/i.test(l)),
      `Seasonal lines must remain in rotation for variety; got: ${JSON.stringify(friendLines)}`,
    );
  } finally {
    if (prevLS) globalThis.window.localStorage = prevLS;
  }
});

test("kamakura-shrine: courtyard connects continuously across stone paving to southwest exit stairs and Bay View Bench without a walkable seam gap", () => {
  const manifest = JSON.parse(
    readFileSync(resolve(import.meta.dirname, "../public/dioramas/kamakura-shrine/diorama.json"), "utf8"),
  );
  const polys = manifest.walkablePolygons;
  for (const [label, tx, ty] of [
    ["shrine-to-town stairs check (220,260)", 220, 260],
    ["shrine-to-town autoEdge (196,280)", 196, 280],
    ["Bay View Bench (146,236)", 146, 236],
  ]) {
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const x = 250 + (tx - 250) * t;
      const y = 230 + (ty - 230) * t;
      assert.equal(
        isoNav.isWalkable(x, y, polys),
        true,
        `Walkable gap along courtyard -> ${label} at (${x.toFixed(1)}, ${y.toFixed(1)})`,
      );
    }
  }
});

test("studioDecor: Tier 1 mikan_lantern body is clear of higher-zIndex occluders like shoji_right_02", () => {
  const src = readFileSync(resolve(import.meta.dirname, "../src/engine/studioDecor.ts"), "utf8");
  const match = src.match(/if\s*\(set\.has\("mikan_lantern"\)\)\s*\{[\s\S]*?const\s+\[mx,\s*my\]\s*=\s*isT2\s*\?\s*\[(\d+),\s*(\d+)\]\s*:\s*\[(\d+),\s*(\d+)\]/);
  assert.ok(match, "Expected mikan_lantern placement coordinates in studioDecor.ts");
  const mx = Number(match[3]);
  const my = Number(match[4]);
  // Lantern body spans [mx..mx+7, my-5..my+7] inside propLayer (zIndex = 235)
  const lx0 = mx;
  const lx1 = mx + 7;
  const ly0 = my - 5;
  const ly1 = my + 7;

  const manifest = JSON.parse(
    readFileSync(resolve(import.meta.dirname, "../public/dioramas/tier1-seaside-studio/diorama.json"), "utf8"),
  );
  const blocking = (manifest.occluders ?? []).filter(
    (o) => Number(o.zY) > 235 && lx1 > o.x && lx0 < o.x + o.w && ly1 > o.y && ly0 < o.y + o.h,
  );
  assert.deepEqual(
    blocking.map((o) => o.id),
    [],
    `Tier 1 mikan_lantern at (${mx},${my}) must not be occluded behind higher-zIndex occluders`,
  );
});
