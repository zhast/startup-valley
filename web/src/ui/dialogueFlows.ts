/* eslint-disable @typescript-eslint/no-explicit-any */
import type { DioramaApp } from "../engine/dioramaApp";
import type { PortraitDialogueBox } from "./dialogueBox";
import {
  buildCharacterDialogue,
  buildVisitorDilemma,
  consumeHeartMilestone,
  displayProductName,
  getCompletedHeartLevel,
  getFriendship,
  recordFriendlyChat,
  sanitizeText,
  staffName,
} from "./japaneseTheme";
import {
  buildChapterScene,
  claimRegionalGift,
  getActiveLaunchProduct,
  getTotalGiftsInPouch,
  giveRegionalGift,
  hasMatchaInspiredToday,
  loadStoryState,
  markChapterSeen,
  recordStoryFlag,
  REGIONAL_GIFTS,
  syncDailyGiftToken,
  type ChapterNum,
  type CutsceneBeat,
  type StoryRuntimeContext,
} from "./storyEngine";
import { fmtMoney } from "./tabs/tabContext";
import type { OfflineWorkerClient } from "./workerClient";

export interface DialogueFlowHost {
  state: any;
  studioName: string;
  app: DioramaApp;
  worker: OfflineWorkerClient;
  dialogue: PortraitDialogueBox;
  hudLayerEl: HTMLElement;
  toastEl: HTMLElement;
  sceneFadeEl: HTMLElement;
  sparkCardShownIds: Set<string>;
  onSparkResolved?: (productId: string) => void;
  isAnyModalOpen: () => boolean;
  isStoryTransitionPending?: () => boolean;
  onStoryTransitionState?: (pending: boolean) => void;
  toggleDrawer: (open: boolean) => void;
  openDrawer: (tab: "projects" | "team" | "upgrades" | "story") => void;
  openGameShop: () => void;
  openMatchaRitual?: () => void;
  openCrtPlaytest?: (product?: any) => void;
  travelToScene: (scene: "studio" | "town" | "shrine" | "expo") => Promise<void>;
  refreshChrome: () => void;
  refreshMorningMail: () => void;
  getStoryRuntimeContext: () => StoryRuntimeContext;
  handleTownDay: () => Promise<void>;
  syncFromBootstrap: (boot: any, resetDayClock?: boolean) => Promise<void>;
  checkCareerMilestones: (showToast?: boolean) => number;
  replayHeartCutscene: (charId: string, level: 2 | 4, title: string, beats: CutsceneBeat[]) => void;
  toast: (msg: string) => void;
}

export async function playChapterCutsceneFlow(
  host: DialogueFlowHost,
  chapter: ChapterNum,
  isReplay = false,
): Promise<void> {
  if (!host.state) return;
  host.onStoryTransitionState?.(true);
  host.toggleDrawer(false);
  try {
    const ctx = host.getStoryRuntimeContext();
    const storyState = loadStoryState();
    const scene = buildChapterScene(chapter, ctx, storyState.storyFlags);

    if (chapter === 5) {
      host.sceneFadeEl.classList.add("active");
      await new Promise((r) => window.setTimeout(r, 180));
      await host.app.stageFestivalFinaleCast();
      host.sceneFadeEl.classList.remove("active");
      host.refreshChrome();
    } else if (scene.stageScene && host.app.getScene() !== scene.stageScene) {
      await host.travelToScene(scene.stageScene);
    } else if (chapter === 3) {
      host.app.setMood("dusk", true);
      host.refreshChrome();
    }

    const onBeat = (beat: CutsceneBeat) => {
      if (beat.emote) host.app.spawnEmoteAt(beat.speakerId, beat.emote);
    };

    const actions = scene.choices
      ? scene.choices.map((choice) => ({
          label: choice.label,
          variant: choice.variant ?? ("amber" as const),
          onClick: () => {
            recordStoryFlag(choice.flagKey, choice.flagValue, choice.label, choice.journalSummary, ctx.day);
            markChapterSeen(chapter, Boolean(scene.unlocksKeepsake));
            host.checkCareerMilestones(false);
            host.app.audio.playCoin();
            host.refreshChrome();
            host.refreshMorningMail();
            host.dialogue.open({
              charId: choice.followUpBeats[0]?.speakerId ?? "founder",
              text: choice.followUpBeats[0]?.text ?? "",
              richBeats: choice.followUpBeats,
              chapterBanner: scene.title,
              hearts: 0,
              getHearts: (id) => getFriendship(id).hearts,
              onBeatStart: onBeat,
              actions: [
                {
                  label: isReplay ? "Close Replay" : "Onward! ▸",
                  variant: "primary",
                  onClick: () => {
                    host.dialogue.close();
                    host.toast(choice.toast);
                    host.refreshChrome();
                  },
                },
              ],
            });
          },
        }))
      : [
          {
            label:
              chapter === 1
                ? "Open the Shoji! ☀"
                : chapter === 3
                ? "Dream of the Ocean Loft ✨"
                : chapter === 5
                ? "Keep Year 1 Scrapbook 📖"
                : (chapter as number) === 7
                ? "Unlock Pier Game Jam! 🕹"
                : "Continue ▸",
            variant: "primary" as const,
            onClick: () => {
              markChapterSeen(chapter, Boolean(scene.unlocksKeepsake));
              host.checkCareerMilestones(false);
              host.dialogue.close();
              if (scene.unlocksKeepsake) {
                host.app.audio.playBubble("ship");
                host.app.burstFestivalCelebration();
                host.toast(`🏆 Unlocked ${scene.unlocksKeepsake}! Endless play continues!`);
              } else if (!isReplay) {
                host.toast(`📖 ${scene.title} recorded in your Kamakura Studio Chronicle!`);
              }
              host.refreshChrome();
            },
          },
        ];

    host.toastEl.classList.remove("visible");
    host.hudLayerEl.classList.add("dialogue-open");
    host.dialogue.open({
      charId: scene.beats[0]?.speakerId ?? "haru",
      text: scene.beats[0]?.text ?? "",
      richBeats: scene.beats,
      chapterBanner: scene.title,
      hearts: getFriendship(scene.beats[0]?.speakerId ?? "haru").hearts,
      getHearts: (id) => getFriendship(id).hearts,
      onBeatStart: onBeat,
      actions,
    });
  } finally {
    host.onStoryTransitionState?.(false);
  }
}

export function replayHeartCutsceneFlow(
  host: DialogueFlowHost,
  charId: string,
  level: 2 | 4,
  title: string,
  richBeats: CutsceneBeat[],
): void {
  host.toggleDrawer(false);
  host.hudLayerEl.classList.add("dialogue-open");
  host.dialogue.open({
    charId,
    text: richBeats[0]?.text ?? "",
    richBeats,
    chapterBanner: `${staffName(charId)} · ${level}♥ ${title}`,
    hearts: getFriendship(charId).hearts,
    getHearts: (id) => getFriendship(id).hearts,
    milestoneLevel: level,
    onBeatStart: (beat) => {
      if (beat.emote) host.app.spawnEmoteAt(beat.speakerId, beat.emote);
    },
    actions: [{ label: "Close Memory ♥", variant: "primary", onClick: () => host.dialogue.close() }],
  });
}

export function formatTeaPicnicDialogueAction(townDay: {
  costCents?: number;
  fans?: number;
  season?: string;
}): { label: string; title: string } {
  const cost = Math.max(0, Number(townDay.costCents ?? 2000));
  const fans = Math.max(1, Number(townDay.fans ?? 2));
  const season = typeof townDay.season === "string" && townDay.season.trim() ? townDay.season.trim() : "season";
  return {
    label: `Host Tea Picnic (${fmtMoney(cost)} → +${fans}★ Fans)`,
    title: `Once per ${season}: spend ${fmtMoney(cost)} for +${fans} Fans (no office day spent).`,
  };
}

export function formatTeaPicnicToast(
  townDay: { costCents?: number; fans?: number; season?: string } | null | undefined,
  scene: string,
): string {
  const cost = Math.max(0, Number(townDay?.costCents ?? 2000));
  const fans = Math.max(1, Number(townDay?.fans ?? 2));
  const season = typeof townDay?.season === "string" && townDay.season.trim() ? townDay.season.trim() : "";
  const place = scene === "town" ? "at Haru's Coffee Stand" : "on the veranda";
  const seasonPart = season ? ` · ${season}` : "";
  return `Hosted a Matcha Tea Picnic ${place}! (−${fmtMoney(cost)}, +${fans}★ Fans${seasonPart})`;
}

export function openCharacterDialogueFlow(host: DialogueFlowHost, charId: string): void {
  const journey = host.state?.journey ?? {};
  const tycoon = journey?.tycoon ?? {};
  const day = Number(host.state?.clock?.day ?? 1);
  const dev = tycoon?.developing ?? null;
  const history: any[] = tycoon?.history ?? [];
  const lastShipped = history[0] ?? null;
  const activeLaunch = getActiveLaunchProduct(history);

  const { record, heartGained } = recordFriendlyChat(charId, day, 1);
  if (heartGained) host.app.spawnHeartAt(charId);
  const milestone = consumeHeartMilestone(charId, record.hearts);

  const storySnap = loadStoryState();
  const text = milestone
    ? milestone.text
    : buildCharacterDialogue(charId, {
        activeGameName: dev ? displayProductName(dev) : null,
        liveSellingTitle: activeLaunch ? displayProductName(activeLaunch) : null,
        bugsRemaining: typeof dev?.bugs === "object" && dev?.bugs ? Number(dev.bugs.count ?? 0) : 0,
        lastScore: lastShipped?.review?.score ?? null,
        lastGameName: lastShipped ? displayProductName(lastShipped) : null,
        season: tycoon?.calendar?.season ?? "spring",
        weather: host.app.getWeather(),
        mood: host.app.getMood(),
        isLunch: host.app.getDayPhase() === "lunch",
        hearts: record.hearts,
        hasLovedGift: storySnap.lovedGiftChars.includes(charId),
        completedHeartLevel: getCompletedHeartLevel(charId),
      });

  if (milestone) {
    host.app.spawnHeartAt(charId);
    host.app.audio.playCoin();
    host.toast(milestone.giftToast);
  }

  const isTeammate = ["mira", "theo", "creative"].includes(charId);
  const actions: Array<{ label: string; title?: string; variant?: "primary" | "amber" | "soft"; onClick: () => void }> = [];

  const pouchCount = getTotalGiftsInPouch();
  actions.push({
    label: pouchCount > 0 ? `🎁 Give Gift (${pouchCount})` : "🎁 Give Gift",
    variant: "amber",
    onClick: () => openGiftPickerFlow(host, charId),
  });

  actions.push({
    label: "Share Matcha ♥",
    variant: "soft",
    onClick: () => {
      const res = recordFriendlyChat(charId, day, 1, { forceBonus: true });
      host.app.audio.playTeaPour();
      host.app.spawnHeartAt(charId);
      host.toast(`Shared warm Uji matcha with ${staffName(charId)}! (${"♥".repeat(Math.max(1, res.record.hearts))})`);
      host.dialogue.close();
    },
  });

  const cashCents = Number(host.state?.journey?.company?.cashCents ?? 0);
  if (charId === "haru" && host.openMatchaRitual) {
    const doneToday = hasMatchaInspiredToday(day);
    actions.push({
      label: doneToday ? "🍵 Whisk Studio Matcha (Done ✓)" : "🍵 Whisk Studio Matcha",
      variant: "amber",
      onClick: () => {
        host.dialogue.close();
        host.openMatchaRitual!();
      },
    });
  }
  if (charId === "haru" && activeLaunch && host.openCrtPlaytest) {
    const rawTitle = displayProductName(activeLaunch);
    const shortTitle = rawTitle.length > 20 ? `${rawTitle.slice(0, 19)}…` : rawTitle;
    actions.push({
      label: `🕹 Play "${shortTitle}" on CRT`,
      variant: "primary",
      onClick: () => {
        host.dialogue.close();
        host.openCrtPlaytest!(activeLaunch);
      },
    });
  }
  if (charId === "haru" && tycoon?.townDay && !tycoon.townDay.taken && cashCents >= Number(tycoon.townDay.costCents ?? 2000)) {
    const picnicAction = formatTeaPicnicDialogueAction(tycoon.townDay);
    actions.push({
      label: picnicAction.label,
      title: picnicAction.title,
      variant: "amber",
      onClick: () => {
        host.dialogue.close();
        void host.handleTownDay();
      },
    });
  }
  if (charId === "ren" && host.app.getScene() === "expo") {
    actions.push({
      label: "🎹 Jam Pier Encore! ♪",
      variant: "amber",
      onClick: () => {
        host.dialogue.close();
        host.app.triggerPierEncore(true);
        host.toast("🎹 Ren kicks off a 16-bit harbor synth encore on Enoshima Pier! ♪");
      },
    });
  }

  if (isTeammate) {
    actions.push({
      label: "Train / Stats",
      variant: "primary",
      onClick: () => {
        host.dialogue.close();
        host.openDrawer("team");
      },
    });
  } else {
    actions.push({
      label: "Close",
      variant: "primary",
      onClick: () => host.dialogue.close(),
    });
  }

  host.toggleDrawer(false);
  host.toastEl.classList.remove("visible");
  host.hudLayerEl.classList.add("dialogue-open");
  host.dialogue.open({
    charId,
    text,
    beats: milestone?.beats,
    richBeats: milestone?.richBeats,
    hearts: record.hearts,
    getHearts: (id) => getFriendship(id).hearts,
    heartGained,
    milestoneLevel: milestone?.level ?? null,
    onBeatStart: (beat) => {
      if (beat.emote) host.app.spawnEmoteAt(beat.speakerId, beat.emote);
    },
    actions,
  });
}

export function openGiftPickerFlow(host: DialogueFlowHost, charId: string): void {
  const day = Number(host.state?.clock?.day ?? 1);
  const { tokens, pouch } = syncDailyGiftToken(day);
  const held = REGIONAL_GIFTS.filter((g) => Number(pouch[g.id] ?? 0) > 0);
  const rec = getFriendship(charId);

  const giftActions: Array<{ label: string; variant?: "primary" | "amber" | "soft"; onClick: () => void }> = [];
  if (held.length > 0) {
    for (const g of held) {
      const qty = Number(pouch[g.id] ?? 0);
      giftActions.push({
        label: `${g.icon} ${g.name} (×${qty})`,
        variant: "amber",
        onClick: () => giveGiftFlow(host, charId, g.id),
      });
    }
  } else if (tokens > 0) {
    for (const g of REGIONAL_GIFTS.slice(0, 3)) {
      giftActions.push({
        label: `${g.icon} ${g.name} (Use Token)`,
        variant: "amber",
        onClick: () => {
          claimRegionalGift(g.id, day);
          giveGiftFlow(host, charId, g.id);
        },
      });
    }
  }

  giftActions.push({
    label: "Visit Gift Stall 🏮",
    variant: "soft",
    onClick: () => {
      host.dialogue.close();
      host.openGameShop();
    },
  });
  giftActions.push({
    label: "← Back",
    variant: "soft",
    onClick: () => openCharacterDialogueFlow(host, charId),
  });

  host.dialogue.open({
    charId,
    chapterBanner: `🎁 Kamakura Gift Pouch · ${tokens} Daily Token${tokens === 1 ? "" : "s"}`,
    text:
      held.length > 0
        ? `Choose a Kamakura regional gift from your pouch to share with ${staffName(charId)}! (Loved gifts award ♥♥!)`
        : tokens > 0
        ? `Your gift pouch is empty, but you have ${tokens} Daily Coastal Gift Token${tokens === 1 ? "" : "s"}! Pick a gift now or browse all 5 at Aoi's Kamakura Gift Stall.`
        : `Your gift pouch is empty for today! Visit Aoi's Kamakura Gift Stall tomorrow morning for a fresh Daily Coastal Gift Token.`,
    hearts: rec.hearts,
    actions: giftActions,
  });
}

export function giveGiftFlow(
  host: DialogueFlowHost,
  charId: string,
  giftId: string,
): { ok: boolean; loved: boolean; hearts: number } {
  const day = Number(host.state?.clock?.day ?? 1);
  const res = giveRegionalGift(giftId, charId, day);
  if (!res.ok || !res.gift) {
    return { ok: false, loved: false, hearts: getFriendship(charId).hearts };
  }
  const chatRes = recordFriendlyChat(charId, day, res.heartDelta, { forceBonus: true });
  const milestone = consumeHeartMilestone(charId, chatRes.record.hearts);

  host.app.spawnHeartAt(charId);
  if (res.loved) {
    host.app.spawnEmoteAt(charId, "✨");
    host.app.audio.playMilestoneFanfare();
  } else {
    host.app.audio.playCoin();
  }
  host.checkCareerMilestones(false);

  const badgeTitle = res.loved
    ? `🎁 LOVED GIFT! ${res.gift.icon} ${res.gift.name} (+2 ♥♥)`
    : `🎁 Liked Gift · ${res.gift.icon} ${res.gift.name} (+1 ♥)`;

  host.hudLayerEl.classList.add("dialogue-open");
  host.dialogue.open({
    charId,
    chapterBanner: badgeTitle,
    text: res.reactionText,
    richBeats: [{ speakerId: charId, text: res.reactionText, emote: res.loved ? "♥" : "✨" }],
    hearts: chatRes.record.hearts,
    heartGained: true,
    milestoneLevel: milestone?.level ?? null,
    actions: [
      {
        label: milestone ? `View ${milestone.level}♥ Cutscene ♥` : "Warm Smile ♥",
        variant: "primary",
        onClick: () => {
          if (milestone) {
            host.replayHeartCutscene(charId, milestone.level, milestone.title, milestone.richBeats);
          } else {
            host.dialogue.close();
          }
        },
      },
    ],
  });
  host.toast(
    res.loved
      ? `♥♥ ${staffName(charId)} LOVED your ${res.gift.icon} ${res.gift.name}!`
      : `♥ ${staffName(charId)} liked your ${res.gift.icon} ${res.gift.name}!`,
  );
  return { ok: true, loved: res.loved, hearts: chatRes.record.hearts };
}

export function hasResolvedVisitorDilemma(
  visitorId: "aoi" | "kenji" | "mei",
  storyFlags?: Record<string, string>,
): boolean {
  const flags = storyFlags ?? loadStoryState().storyFlags;
  return Boolean(flags[`visitor_${visitorId}`]);
}

export function openVisitorDilemmaFlow(host: DialogueFlowHost, visitorId: "aoi" | "kenji" | "mei"): void {
  if (hasResolvedVisitorDilemma(visitorId)) {
    host.app.clearVisitorMiniCue?.(visitorId);
    openCharacterDialogueFlow(host, visitorId);
    return;
  }

  const tycoon = host.state?.journey?.tycoon ?? {};
  const dev = tycoon?.developing ?? null;
  const day = Number(host.state?.clock?.day ?? 1);
  const dilemma = buildVisitorDilemma(visitorId, host.studioName, dev ? displayProductName(dev) : null);
  const rec = getFriendship(visitorId);

  const resolveChoice = (choice: { label: string; flagValue: string; summary: string; reply: string; toast: string }) => {
    if (hasResolvedVisitorDilemma(visitorId)) {
      host.app.clearVisitorMiniCue?.(visitorId);
      host.dialogue.close();
      return;
    }
    recordStoryFlag(dilemma.flagKey, choice.flagValue, choice.label, choice.summary, day);
    host.app.clearVisitorMiniCue?.(visitorId);
    const gained = recordFriendlyChat(visitorId, day, 1, { forceBonus: true });
    host.app.spawnHeartAt(visitorId);
    host.app.audio.playCoin();
    host.dialogue.open({
      charId: visitorId,
      text: choice.reply,
      hearts: gained.record.hearts,
      heartGained: gained.heartGained,
      actions: [
        {
          label: "Thanks for stopping by!",
          variant: "primary",
          onClick: () => {
            host.dialogue.close();
            host.toast(choice.toast);
          },
        },
      ],
    });
  };

  host.toggleDrawer(false);
  host.hudLayerEl.classList.add("dialogue-open");
  host.dialogue.open({
    charId: visitorId,
    text: dilemma.prompt,
    hearts: rec.hearts,
    actions: [
      {
        label: dilemma.choiceA.label,
        variant: "amber",
        onClick: () => resolveChoice(dilemma.choiceA),
      },
      {
        label: dilemma.choiceB.label,
        variant: "soft",
        onClick: () => resolveChoice(dilemma.choiceB),
      },
    ],
  });
}

export function openMidBuildSparkFlow(host: DialogueFlowHost, force = false): boolean {
  const tycoon = host.state?.journey?.tycoon;
  const dev = tycoon?.developing;
  if (!dev) {
    if (force) host.toast("💡 Start a game build in Studio → Projects to spark Creative Direction cards!");
    return false;
  }
  if (
    !force &&
    (host.sparkCardShownIds.has(dev.id) ||
      host.isAnyModalOpen() ||
      host.dialogue.isOpen() ||
      Boolean(host.isStoryTransitionPending?.()))
  ) {
    return false;
  }

  const markSparkResolvedOnce = () => {
    const pid = String(dev.id || "").trim();
    if (!pid) return;
    host.sparkCardShownIds.add(pid);
    host.onSparkResolved?.(pid);
  };

  const hiredIds: string[] = (host.state?.employees ?? []).map((e: any) => e.id);
  const title = displayProductName(dev);
  const bugsRem = typeof dev.bugs === "object" && dev.bugs ? Number(dev.bugs.count ?? 0) : 0;
  const cashCents = Number(host.state?.journey?.company?.cashCents ?? 0);
  const pressCost = Number(dev.pressDemo?.costCents ?? 3000);
  const canSideQuest = Boolean(dev.feature && !dev.feature.added);
  const canPressDemo = Boolean(dev.pressDemo && !dev.pressDemo.shown && cashCents >= pressCost);
  const canCrunch = Boolean(dev.crunch && dev.crunch.state === "idle");

  let speakerId: string = hiredIds.includes("theo") && bugsRem > 0 ? "theo" : hiredIds.includes("creative") && canPressDemo ? "creative" : hiredIds.includes("mira") ? "mira" : "haru";
  let prompt = "";
  let choiceA: { label: string; run: () => Promise<void> };
  let choiceB: { label: string; run: () => Promise<void> };

  const syncAndSparkle = async (msg: string) => {
    const boot = await host.worker.bootstrap();
    await host.syncFromBootstrap(boot);
    host.app.spawnWorkBubblesNow();
    host.toast(msg);
  };

  if (speakerId === "theo") {
    prompt = `Captain! While profiling "${title}", I spotted a slick tile-batching trick that locks us to 60fps—want me to switch today's plan to Code & squash those bugs, or arm a Focus Sprint?`;
    choiceA = {
      label: bugsRem > 0 ? "Focus Tech & Squash Bugs 🐞" : "Focus Today on Code 💻",
      run: async () => {
        if (bugsRem > 0 && !dev.bugs?.fixing) await host.worker.fixBugs();
        await host.worker.setDayPlan("tech");
        await syncAndSparkle("💻 Theo locked in Tech Focus & bug squashing!");
      },
    };
    choiceB = {
      label: canCrunch ? "Arm Focus Sprint ⚡" : "Keep Balanced Pace ⚖",
      run: async () => {
        if (canCrunch) await host.worker.crunch();
        else await host.worker.setDayPlan("even");
        await syncAndSparkle(canCrunch ? "⚡ Focus Sprint armed for extra craft burst!" : "⚖ Kept a steady balanced studio rhythm!");
      },
    };
  } else if (speakerId === "creative") {
    prompt = `Look at this alternate sunset pixel cover I painted for "${title}"! Should we preview it in a Press Demo for Famitsu Indie, or channel today's plan straight into Hype?`;
    choiceA = {
      label: canPressDemo ? `Show Press Demo (${fmtMoney(pressCost)}, +4★) 📸` : "Push Today's Hype 📣",
      run: async () => {
        if (canPressDemo) await host.worker.showPressDemo();
        else await host.worker.setDayPlan("hype");
        await syncAndSparkle(canPressDemo ? "📸 Sora's cover dazzled the Press Demo! (+4 Fans)" : "📣 Shifted today's craft focus to Hype!");
      },
    };
    choiceB = {
      label: "Refine Design & Visual Feel ✨",
      run: async () => {
        await host.worker.setDayPlan("design");
        await syncAndSparkle("🎨 Focused today's studio sprint on Design polish!");
      },
    };
  } else {
    speakerId = hiredIds.includes("mira") ? "mira" : "founder";
    prompt = `Spark of inspiration on "${title}"! I sketched a cozy seaside side-quest featuring a lost harbor cat—want to weave it in for +10% launch demand, or stay razor-focused on Design?`;
    choiceA = {
      label: canSideQuest ? "Add Cozy Side-Quest (+1d, +10%) ✨" : "Focus Today on Design 🎨",
      run: async () => {
        if (canSideQuest) await host.worker.addFeature();
        else await host.worker.setDayPlan("design");
        await syncAndSparkle(canSideQuest ? "✨ Added Mina's Cozy Side-Quest! (+10% launch demand)" : "🎨 Focused today's build on Design!");
      },
    };
    choiceB = {
      label: canCrunch ? "Arm Focus Sprint ⚡" : "Keep Balanced Craft ⚖",
      run: async () => {
        if (canCrunch) await host.worker.crunch();
        else await host.worker.setDayPlan("even");
        await syncAndSparkle(canCrunch ? "⚡ Armed Focus Sprint for tomorrow's craft burst!" : "⚖ Kept a cozy balanced schedule!");
      },
    };
  }

  host.toggleDrawer(false);
  host.toastEl.classList.remove("visible");
  host.hudLayerEl.classList.add("dialogue-open");
  host.dialogue.open({
    charId: speakerId,
    text: prompt,
    richBeats: [{ speakerId, emote: "✨", text: prompt }],
    chapterBanner: "💡 Creative Direction Spark",
    hearts: getFriendship(speakerId).hearts,
    getHearts: (id) => getFriendship(id).hearts,
    onBeatStart: (b) => {
      if (b.emote) host.app.spawnEmoteAt(b.speakerId, b.emote);
    },
    actions: [
      {
        label: choiceA.label,
        variant: "amber",
        onClick: () => {
          markSparkResolvedOnce();
          host.dialogue.close();
          void choiceA.run().catch((e: any) => host.toast(sanitizeText(e.message || "Action unavailable")));
        },
      },
      {
        label: choiceB.label,
        variant: "soft",
        onClick: () => {
          markSparkResolvedOnce();
          host.dialogue.close();
          void choiceB.run().catch((e: any) => host.toast(sanitizeText(e.message || "Action unavailable")));
        },
      },
    ],
  });
  return true;
}
