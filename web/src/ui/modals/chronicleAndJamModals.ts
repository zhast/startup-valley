import { JUKEBOX_TRACKS, type JukeboxTrackId } from "../../engine/audio";
import type { FestivalAtmosphereId, SeasonId } from "../../engine/types";
import { isGoldBoxArt, renderBoxArtDataUrl } from "../boxArt";
import {
  loadScrapbookPhotos,
  MAX_SCRAPBOOK_PHOTOS,
  unpinScrapbookPhoto,
  updateScrapbookCaption,
  type ScrapbookPhoto,
} from "../scrapbook";
import {
  getFriendship,
  getUnlockedHeartScenes,
  staffName,
  staffPortrait,
} from "../japaneseTheme";
import {
  buildDiscoveredFieldNoteMementos,
  CAREER_MILESTONES,
  CHAPTER_CATALOG,
  computeStudioMotto,
  formatAwardHonorChip,
  formatAwardsSectionHeading,
  getActiveChapterProgress,
  getDevCapsuleProgress,
  isPierGameJamUnlocked,
  KAMAKURA_FIELD_NOTES,
  loadStoryState,
  PIER_JAM_MODIFIERS,
  recordJamCartridge,
  SEASON_ORDER,
  SEASONAL_SEALS,
  type ChapterNum,
  type CutsceneBeat,
  type JamCartridgeRecord,
  type StoryRuntimeContext,
} from "../storyEngine";
import { escAttr, type ModalHost } from "./modalShell";

export function renderStoryJournal(
  host: ModalHost,
  ctx: StoryRuntimeContext,
  onReplayChapter: (chapter: ChapterNum) => void,
  onReplayHeart: (charId: string, level: 2 | 4, title: string, beats: CutsceneBeat[]) => void,
  activeSeason?: SeasonId,
  onPreviewSeason?: (season: SeasonId) => void,
  onLaunchPierJam?: () => void,
  activeFestival?: FestivalAtmosphereId,
  onSelectFestival?: (mode: FestivalAtmosphereId) => void,
  onOpenYearAlmanac?: () => void,
  onOpenEnodenShowcase?: () => void,
): void {
  host.beginOpen();

  const storyState = loadStoryState();
  const active = getActiveChapterProgress(ctx, storyState);
  const motto = computeStudioMotto(storyState.storyFlags);
  const seenSet = new Set(storyState.seenChapters);
  const unlockedHearts = getUnlockedHeartScenes();

  const chaptersHtml = CHAPTER_CATALOG.map((ch) => {
    const seen = seenSet.has(ch.chapter);
    const isCurrent = ch.chapter === active.chapter;
    const badge = seen
      ? `<span class="badge great">✓ Experienced</span>`
      : isCurrent
      ? `<span class="badge amber">★ Active Chapter</span>`
      : `<span class="badge">🔒 Upcoming</span>`;
    return `
      <div class="journal-chapter-card ${seen ? "seen" : isCurrent ? "current" : "locked"}">
        <div class="card-title">
          <span>Ch. ${ch.chapter} · ${ch.title}</span>
          ${badge}
        </div>
        <div class="card-sub">${ch.subtitle}</div>
        <div class="journal-chapter-foot">
          <span class="journal-hint">${seen ? "Unlocked in Chronicle" : `Milestone: ${ch.milestoneHint}`}</span>
          ${
            seen
              ? `<button class="action-btn compact amber btn-replay-chapter" data-chapter="${ch.chapter}">▶ Replay Cutscene</button>`
              : ""
          }
        </div>
      </div>
    `;
  }).join("");

  const discoveredMementos = buildDiscoveredFieldNoteMementos(storyState.discoveredFieldNotes);
  const fieldNotesHtml =
    discoveredMementos.length === 0
      ? ""
      : `<div class="section-label">✦ Kamakura Field Notes Sketchbook (${discoveredMementos.length} / ${KAMAKURA_FIELD_NOTES.length} Sketched)</div>
         <div class="journal-decisions-list" id="chronicle-field-notes">${discoveredMementos
           .map(
             (m) => `
             <div class="journal-decision-row field-note-memento" data-note-id="${escAttr(m.id)}">
               <div class="journal-decision-top">
                 <strong>✦ ${escAttr(m.title)}</strong>
                 <span class="badge">${escAttr(m.placeLabel)}</span>
               </div>
               <div class="card-sub" style="margin:2px 0 0">${escAttr(m.caption)}</div>
             </div>`,
           )
           .join("")}</div>`;

  const decisionsHtml =
    storyState.decisions.length === 0
      ? `<div class="card-sub">Your defining studio decisions from Chapters 2 & 4 and afternoon veranda visitors will be inked here!</div>`
      : storyState.decisions
          .map(
            (d) => `
            <div class="journal-decision-row">
              <div class="journal-decision-top">
                <strong>${d.label}</strong>
                <span class="badge">Day ${d.day}</span>
              </div>
              <div class="card-sub" style="margin:2px 0 0">${d.summary}</div>
            </div>
          `,
          )
          .join("");

  const friendIds = ["mira", "theo", "creative", "haru", "ren", "kaito", "aoi", "kenji", "mei"];
  const friendsHtml = friendIds
    .map((id) => {
      const rec = getFriendship(id);
      const heartsStr = "♥".repeat(rec.hearts) + "♡".repeat(Math.max(0, 5 - rec.hearts));
      const replays = unlockedHearts.filter((h) => h.charId === id);
      return `
        <div class="journal-friend-card">
          <img src="${staffPortrait(id)}" alt="${staffName(id)}" />
          <div class="journal-friend-info">
            <div class="journal-friend-name">${staffName(id)}</div>
            <div class="hearts-row" style="font-size:11px">${heartsStr}</div>
            ${
              replays.length > 0
                ? `<div class="journal-heart-replays">${replays
                    .map(
                      (r) =>
                        `<button class="action-btn compact soft btn-replay-heart" data-char="${r.charId}" data-level="${r.level}">▶ ${r.level}♥ Scene</button>`,
                    )
                    .join("")}</div>`
                : ""
            }
          </div>
        </div>
      `;
    })
    .join("");

  const scrapbookPhotos = loadScrapbookPhotos();
  const scrapbookHtml =
    scrapbookPhotos.length === 0
      ? `<div class="card-sub" style="margin-bottom:4px">Press <strong>P</strong> for Photo Mode, tap <strong>📷 Save Postcard</strong>, and pin up to ${MAX_SCRAPBOOK_PHOTOS} memories right into your Kamakura Scrapbook!</div>`
      : `<div class="scrapbook-grid" id="scrapbook-gallery">${scrapbookPhotos
          .map(
            (p) => `
            <button type="button" class="scrapbook-polaroid" data-photo-id="${escAttr(p.id)}" title="Open & edit caption">
              <div class="scrapbook-thumb-wrap">
                <img src="${p.thumbDataUrl}" alt="${escAttr(p.caption)}" />
              </div>
              <div class="scrapbook-caption">${escAttr(p.caption)}</div>
              <div class="scrapbook-meta">${p.locationName} · Y${p.year} D${p.day}</div>
            </button>`,
          )
          .join("")}</div>`;

  const capsuleProg = getDevCapsuleProgress();
  const sealsHeaderHtml =
    storyState.earnedSeasonalSeals.length > 0 || capsuleProg.collectedCount > 0
      ? `<div class="chronicle-seals-row" aria-label="Seasonal Postmark Seals & Trivia">${SEASON_ORDER.filter((s) =>
          storyState.earnedSeasonalSeals.includes(s),
        )
          .map((s) => {
            const def = SEASONAL_SEALS[s];
            return `<span class="chronicle-seal-pill" style="border-color:${def.inkColor};color:${def.inkColor}">${def.icon} ${def.name}</span>`;
          })
          .join("")}<span class="chronicle-seal-pill" id="chronicle-trivia-badge" style="border-color:#2f6460;color:#2f6460">🕹 Trivia Collected (${capsuleProg.collectedCount} / ${capsuleProg.totalCount})</span></div>`
      : `<div class="chronicle-seals-row"><span class="chronicle-seal-pill" id="chronicle-trivia-badge" style="border-color:#2f6460;color:#2f6460">🕹 Trivia Collected (0 / ${capsuleProg.totalCount})</span></div>`;

  host.overlay.innerHTML = `
    <div class="modal-card wide" id="story-journal-modal">
      <div class="modal-header">
        <div>
          <h3>📖 ${ctx.studioName} — Kamakura Studio Chronicle</h3>
          <div style="font-size:11.5px;opacity:0.9;margin-top:2px">
            ${active.title} · <em>${motto}</em>
          </div>
          ${sealsHeaderHtml}
        </div>
        <button class="drawer-close" id="btn-journal-close" aria-label="Close">×</button>
      </div>
      <div class="modal-body" style="max-height:74vh;overflow-y:auto">
        ${
          storyState.scrapbookUnlocked
            ? `<div class="journal-scrapbook-banner">🏆 <strong>Kamakura Year 1 Scrapbook Keepsake Unlocked!</strong> Signed by all 10 friends under the swaying lanterns of Enoshima Pier.</div>`
            : `<div class="card-sub" style="margin-bottom:4px"><strong>Next Narrative Milestone:</strong> ${active.shortGoal}</div>`
        }

        ${
          storyState.awardTrophies.length > 0
            ? `<div class="section-label">${formatAwardsSectionHeading(storyState.awardTrophies)}</div>
               <div class="btn-row-wrap" style="margin-bottom:4px">${storyState.awardTrophies
                 .map((t) => `<span class="trophy-ribbon-chip ${t.won ? "won" : ""}">${formatAwardHonorChip(t, false)}</span>`)
                 .join("")}</div>`
            : ""
        }

        <div class="section-label" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
          <span>📷 Kamakura Photo Scrapbook (${scrapbookPhotos.length} / ${MAX_SCRAPBOOK_PHOTOS} Memories)</span>
          <div style="display:flex;gap:6px;align-items:center">
            ${onOpenEnodenShowcase ? `<button type="button" class="action-btn compact soft" id="btn-chronicle-enoden">🚃 Enoden Poster</button>` : ""}
            ${onOpenYearAlmanac ? `<button type="button" class="action-btn compact amber" id="btn-open-year-almanac">📅 Year Almanac</button>` : ""}
          </div>
        </div>
        ${scrapbookHtml}

        <div class="section-label">7-Chapter Kamakura Story Arc (${storyState.seenChapters.length} / ${CHAPTER_CATALOG.length} Chapters · ✦ ${storyState.discoveredFieldNotes.length} / ${KAMAKURA_FIELD_NOTES.length} Field Notes · 🏅 ${storyState.unlockedMilestones.length} / ${CAREER_MILESTONES.length} Milestones)</div>
        ${
          onLaunchPierJam && isPierGameJamUnlocked(storyState)
            ? `<button class="action-btn amber" id="btn-journal-pier-jam">⚡ Launch 48-Hour Enoshima Pier Game Jam (${storyState.jamCartridges.length} Jam Cart${storyState.jamCartridges.length === 1 ? "" : "s"} Built)</button>`
            : ""
        }
        <div class="journal-chapters-list">${chaptersHtml}</div>

        <div class="section-label">Key Story Decisions (${storyState.decisions.length})</div>
        <div class="journal-decisions-list">${decisionsHtml}</div>

        ${fieldNotesHtml}

        <div class="section-label">Kamakura Friendships & Heart Cutscenes (${unlockedHearts.length} Unlocked)</div>
        <div class="journal-friends-grid">${friendsHtml}</div>

        ${
          onPreviewSeason
            ? `<div class="section-label">🌸☀🍁❄ Kamakura 4-Season & Festival Sky Preview</div>
               <div class="season-preview-row">
                 ${(
                   [
                     ["spring", "🌸 Spring"],
                     ["summer", "☀ Summer"],
                     ["fall", "🍁 Fall"],
                     ["winter", "❄ Winter"],
                   ] as Array<[SeasonId, string]>
                 )
                   .map(
                     ([sid, lbl]) =>
                       `<button type="button" class="action-btn compact ${activeSeason === sid ? "amber" : "soft"} btn-preview-season" data-season="${sid}">${lbl}</button>`,
                   )
                   .join("")}
               </div>`
            : ""
        }
        ${
          onSelectFestival
            ? `<div class="season-preview-row" style="margin-top:4px">
                 ${(
                   [
                     ["none", "🌤 Clear Sky"],
                     ["sakura_night", "🌸 Sakura Night"],
                     ["summer_fireworks", "🎆 Summer Hanabi"],
                     ["tsukimi_moon", "🌕 Tsukimi Moon"],
                     ["winter_lanterns", "❄ Snow Lanterns"],
                   ] as Array<[FestivalAtmosphereId, string]>
                 )
                   .map(
                     ([fid, lbl]) =>
                       `<button type="button" class="action-btn compact ${(activeFestival ?? "none") === fid ? "amber" : "soft"} btn-preview-festival" data-festival="${fid}">${lbl}</button>`,
                   )
                   .join("")}
               </div>`
            : ""
        }

        <button class="action-btn" id="btn-journal-done">Back to Kamakura</button>
      </div>
    </div>
  `;

  host.present();
  host.audio.playUiClick();

  const closeModal = () => {
    host.audio.playUiClick();
    host.close();
  };
  host.overlay.querySelector("#btn-journal-close")!.addEventListener("click", closeModal);
  host.overlay.querySelector("#btn-journal-done")!.addEventListener("click", closeModal);

  const reopenJournal = () =>
    renderStoryJournal(
      host,
      ctx,
      onReplayChapter,
      onReplayHeart,
      activeSeason,
      onPreviewSeason,
      onLaunchPierJam,
      activeFestival,
      onSelectFestival,
      onOpenYearAlmanac,
      onOpenEnodenShowcase,
    );

  const almanacBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-open-year-almanac");
  if (almanacBtn && onOpenYearAlmanac) {
    almanacBtn.addEventListener("click", () => {
      host.audio.playUiClick();
      onOpenYearAlmanac();
    });
  }
  const enodenBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-chronicle-enoden");
  if (enodenBtn && onOpenEnodenShowcase) {
    enodenBtn.addEventListener("click", () => {
      host.audio.playUiClick();
      onOpenEnodenShowcase();
    });
  }

  host.overlay.querySelectorAll<HTMLButtonElement>(".scrapbook-polaroid").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.photoId || "";
      const photo = scrapbookPhotos.find((p) => p.id === id);
      if (photo) {
        host.audio.playUiClick();
        renderScrapbookLightbox(host, photo, reopenJournal);
      }
    });
  });

  host.overlay.querySelectorAll<HTMLButtonElement>(".btn-replay-chapter").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ch = Number(btn.dataset.chapter) as ChapterNum;
      host.close();
      onReplayChapter(ch);
    });
  });

  host.overlay.querySelectorAll<HTMLButtonElement>(".btn-replay-heart").forEach((btn) => {
    btn.addEventListener("click", () => {
      const charId = btn.dataset.char || "";
      const lvl = Number(btn.dataset.level) as 2 | 4;
      const found = unlockedHearts.find((h) => h.charId === charId && h.level === lvl);
      if (found) {
        host.close();
        onReplayHeart(found.charId, found.level, found.title, found.richBeats);
      }
    });
  });

  const jJamBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-journal-pier-jam");
  if (jJamBtn && onLaunchPierJam) {
    jJamBtn.addEventListener("click", () => {
      host.audio.playUiClick();
      host.close();
      onLaunchPierJam();
    });
  }

  if (onPreviewSeason) {
    host.overlay.querySelectorAll<HTMLButtonElement>(".btn-preview-season").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = (btn.dataset.season || "spring") as SeasonId;
        host.audio.playUiClick();
        onPreviewSeason(sid);
        host.overlay.querySelectorAll<HTMLButtonElement>(".btn-preview-season").forEach((b) => {
          const isSel = b.dataset.season === sid;
          b.classList.toggle("amber", isSel);
          b.classList.toggle("soft", !isSel);
        });
      });
    });
  }
  if (onSelectFestival) {
    host.overlay.querySelectorAll<HTMLButtonElement>(".btn-preview-festival").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fid = (btn.dataset.festival || "none") as FestivalAtmosphereId;
        host.audio.playUiClick();
        onSelectFestival(fid);
        host.overlay.querySelectorAll<HTMLButtonElement>(".btn-preview-festival").forEach((b) => {
          const isSel = b.dataset.festival === fid;
          b.classList.toggle("amber", isSel);
          b.classList.toggle("soft", !isSel);
        });
      });
    });
  }
}

export function renderPierGameJam(
  host: ModalHost,
  opts: { studioName: string; day: number },
  onComplete?: (jam: JamCartridgeRecord) => void,
  onPlayJamCrt?: (jam: JamCartridgeRecord) => void,
): void {
  host.beginOpen();

  let step: 0 | 1 | 2 = 0;
  let pickedMod = PIER_JAM_MODIFIERS[0];
  let pickedCrisis: { id: string; label: string; bonus: number; speakerId: string; reaction: string } | null = null;
  let mintedJam: JamCartridgeRecord | null = null;

  const render = (focusPrimary = false) => {
    let bodyHtml = "";
    if (step === 0) {
      bodyHtml = `
        <div class="jam-clock-pill">⏱ HOUR 00 / 48 · ENOSHIMA LANTERN PIER · FREE ($0) · 0 OFFICE DAYS</div>
        <div class="shop-keeper-note">
          <img src="${staffPortrait("mei")}" alt="Mei" />
          <div><strong>Mei (Kitsune Softworks):</strong> "Lanterns are lit and twelve CRTs are humming! It's free ($0) and takes 0 office days — your active studio build stays untouched. Draw a wild coastal jam modifier for ${opts.studioName}'s 48-hour sprint!"</div>
        </div>
        <div class="jam-choice-grid">
          ${PIER_JAM_MODIFIERS.map((m) => {
            const art = renderBoxArtDataUrl({
              topicId: m.topicId,
              typeId: m.typeId,
              title: m.title,
              shellId: m.shellId,
              stickerId: m.stickerId,
            });
            return `
              <button type="button" class="jam-choice-card" data-jam-mod="${m.id}">
                <span class="box-art-wrap"><img class="box-art-img" src="${art}" alt="${escAttr(m.title)}" /></span>
                <div style="flex:1;text-align:left">
                  <div class="jam-choice-title">${m.icon} ${m.label}</div>
                  <div class="jam-choice-sub"><strong>${m.title}</strong> — ${m.pitch}</div>
                </div>
              </button>
            `;
          }).join("")}
        </div>
      `;
    } else if (step === 1) {
      bodyHtml = `
        <div class="jam-clock-pill">🌙 HOUR 24 / 48 · MIDNIGHT RAMEN & SYNTH CRISIS</div>
        <div class="shop-keeper-note">
          <img src="${staffPortrait("mira")}" alt="Mina" />
          <div><strong>Mina & Theo:</strong> "Whoa—'${pickedMod.title}' already plays like magic, but the crowd at the taiyaki stall is peeking over our shoulders! What's our midnight finishing move?"</div>
        </div>
        <div class="jam-crisis-grid">
          <button type="button" class="jam-crisis-btn" data-crisis="synth">
            <img src="${staffPortrait("ren")}" alt="Ren" />
            <div>
              <strong>♪ Let Ren Drop a 16-Bit FM Boss Track</strong>
              <div class="card-sub">Sample the Enoden crossing bell + pier waves for unforgettable festival hype!</div>
            </div>
          </button>
          <button type="button" class="jam-crisis-btn" data-crisis="shader">
            <img src="${staffPortrait("theo")}" alt="Theo" />
            <div>
              <strong>⚡ Let Theo Write a 60fps Pixel Shader Trick</strong>
              <div class="card-sub">Lock razor-sharp scanline parallax & silky screen-shake for pure arcade feel!</div>
            </div>
          </button>
        </div>
      `;
    } else if (mintedJam) {
      const jamArt = renderBoxArtDataUrl({
        productId: mintedJam.id,
        topicId: mintedJam.topicId,
        typeId: mintedJam.typeId,
        title: mintedJam.title,
        score: mintedJam.score,
        shellId: mintedJam.shellId,
        stickerId: mintedJam.stickerId,
      });
      bodyHtml = `
        <div class="jam-clock-pill complete">🌅 HOUR 48 / 48 · PIER SHOWCASE COMPLETE!</div>
        <div class="jam-reveal-card">
          <span class="box-art-wrap ${isGoldBoxArt(mintedJam.score) ? "gold-foil" : ""}">
            <img class="box-art-img lg" src="${jamArt}" alt="${escAttr(mintedJam.title)}" />
          </span>
          <div style="flex:1">
            <div class="awards-winner-banner" style="text-align:left;padding:6px 10px;font-size:13px">
              ⚡ JAM EDITION: "${mintedJam.title}" · ★ ${mintedJam.score}/10
            </div>
            <div class="card-sub" style="margin-top:6px">
              <strong>Prompt:</strong> ${mintedJam.modifierLabel}<br/>
              <strong>Midnight Spark:</strong> ${mintedJam.crisisLabel}
            </div>
            <div class="card-sub" style="margin-top:4px;color:#1f5c31;font-weight:700">
              ✓ Permanently mounted in your Hall of Fame & playable on the 16-Bit CRT!
            </div>
          </div>
        </div>
        ${
          pickedCrisis
            ? `<div class="shop-keeper-note">
                 <img src="${staffPortrait(pickedCrisis.speakerId)}" alt="${staffName(pickedCrisis.speakerId)}" />
                 <div><strong>${staffName(pickedCrisis.speakerId)}:</strong> "${pickedCrisis.reaction}"</div>
               </div>`
            : ""
        }
        <div class="btn-grid-2">
          <button type="button" class="action-btn amber" id="btn-jam-play-crt">▶ Play Jam Cart on 16-Bit CRT</button>
          <button type="button" class="action-btn" id="btn-jam-done">Mount in Hall of Fame 🏆</button>
        </div>
      `;
    }

    host.overlay.innerHTML = `
      <div class="modal-card wide" id="pier-game-jam-modal">
        <div class="awards-stage-header" style="background:linear-gradient(135deg,#1d4547 0%,#263759 100%);border-bottom-color:#7ce8ff">
          <div>
            <div class="awards-kicker">SHONAN YEAR 2 SPECIAL EVENT · ENOSHIMA PIER</div>
            <h3>⚡ 48-Hour Enoshima Pier Game Jam</h3>
          </div>
          <button class="drawer-close" id="btn-jam-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
      </div>
    `;
    host.applyDialogAttrs("48-Hour Enoshima Pier Game Jam");

    host.overlay.querySelector("#btn-jam-close")!.addEventListener("click", () => {
      host.audio.playUiClick();
      host.close();
    });

    host.overlay.querySelectorAll<HTMLButtonElement>(".jam-choice-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        const found = PIER_JAM_MODIFIERS.find((m) => m.id === btn.dataset.jamMod);
        if (!found) return;
        pickedMod = found;
        step = 1;
        host.audio.playUiClick();
        render(true);
      });
    });

    host.overlay.querySelectorAll<HTMLButtonElement>(".jam-crisis-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kind = btn.dataset.crisis;
        pickedCrisis =
          kind === "synth"
            ? {
                id: "synth",
                label: "Ren's 16-Bit FM Boss Track",
                bonus: 1,
                speakerId: "ren",
                reaction: "Every single passerby on the pier started clapping on the downbeat! Best all-nighter in Kamakura!",
              }
            : {
                id: "shader",
                label: "Theo's 60fps Pixel Shader Trick",
                bonus: 1,
                speakerId: "theo",
                reaction: "Locked 60fps on the pier CRT with zero frame drops—Mei asked to peek at our shader notes!",
              };
        mintedJam = {
          id: `jam_${pickedMod.id}_d${opts.day}`,
          title: pickedMod.title,
          topicId: pickedMod.topicId,
          typeId: pickedMod.typeId,
          modifierLabel: pickedMod.label,
          crisisLabel: pickedCrisis.label,
          score: 9,
          shellId: pickedMod.shellId,
          stickerId: pickedMod.stickerId,
          day: opts.day,
        };
        recordJamCartridge(mintedJam);
        step = 2;
        host.audio.playMilestoneFanfare();
        onComplete?.(mintedJam);
        render(true);
      });
    });

    const playBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-jam-play-crt");
    if (playBtn && mintedJam) {
      const jamSnap = mintedJam;
      playBtn.addEventListener("click", () => {
        host.audio.playUiClick();
        host.close();
        onPlayJamCrt?.(jamSnap);
      });
    }
    const doneBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-jam-done");
    if (doneBtn) {
      doneBtn.addEventListener("click", () => {
        host.audio.playUiClick();
        host.close();
      });
    }

    if (focusPrimary) {
      const card = host.overlay.querySelector<HTMLElement>("#pier-game-jam-modal");
      const nextFocus =
        card?.querySelector<HTMLElement>("button:not([disabled]):not(.drawer-close)") ?? card;
      nextFocus?.focus({ preventScroll: true });
    }
  };

  render(false);
  host.present("48-Hour Enoshima Pier Game Jam");
  host.audio.playUiClick();
}

export function renderJukebox(host: ModalHost, onTrackChange?: (label: string) => void): void {
  host.beginOpen();

  const startEqLoop = () => {
    host.clearEqRaf();
    const tick = (nowMs: number) => {
      const canvas = host.overlay.querySelector<HTMLCanvasElement>("#jukebox-eq-canvas");
      if (!canvas || !host.isOpen()) {
        host.setEqRaf(null);
        return;
      }
      const ctx = canvas.getContext("2d");
      if (ctx) {
        const W = canvas.width;
        const H = canvas.height;
        ctx.fillStyle = "#17232c";
        ctx.fillRect(0, 0, W, H);
        const levels = host.audio.getEqLevels(nowMs / 1000);
        const barW = 8;
        const gap = 3;
        const startX = 6;
        for (let i = 0; i < levels.length; i++) {
          const x = startX + i * (barW + gap);
          const segs = Math.max(1, Math.round(levels[i] * 8));
          for (let s = 0; s < 8; s++) {
            const y = H - 5 - s * 5;
            ctx.fillStyle =
              s < segs
                ? s >= 6
                  ? "#ffcf56"
                  : s >= 3
                  ? "#53d8c4"
                  : "#2e9c92"
                : "rgba(83, 216, 196, 0.14)";
            ctx.fillRect(x, y, barW, 3);
          }
        }
      }
      host.setEqRaf(window.requestAnimationFrame(tick));
    };
    host.setEqRaf(window.requestAnimationFrame(tick));
  };

  const renderInner = () => {
    const selected = host.audio.getJukeboxTrack();
    const effective = host.audio.getEffectiveTrackMeta();
    const musicOn = host.audio.isMusicEnabled() && !host.audio.isMuted();
    const sfxOn = host.audio.isSfxEnabled() && !host.audio.isMuted();
    const volPct = Math.round(host.audio.getMasterVolume() * 100);

    host.overlay.innerHTML = `
      <div class="modal-card" id="jukebox-modal">
        <div class="modal-header" style="background:linear-gradient(135deg,#243b4a 0%,#3a2f4d 100%)">
          <div>
            <h3>♪ Ren's Coastal Jukebox</h3>
            <div style="font-size:11.5px;opacity:0.86;margin-top:2px">Pure Web Audio Coastal Synth · Zero External Files</div>
          </div>
          <button class="drawer-close" id="btn-jukebox-close" aria-label="Close">×</button>
        </div>
        <div class="modal-body">
          <div class="jukebox-now-playing">
            <img src="${staffPortrait("ren")}" alt="Ren" class="jukebox-ren-img" />
            <div style="flex:1;min-width:0">
              <div class="jukebox-np-kicker">${musicOn ? "● NOW PLAYING" : "⏸ MUSIC PAUSED"}</div>
              <div class="jukebox-np-title" id="jukebox-np-title">${effective.icon} ${effective.title}</div>
              <div class="jukebox-np-sub">${selected === "auto" ? "Auto-following current Kamakura scene" : effective.subtitle} · ${effective.bpm} BPM</div>
            </div>
            <div class="jukebox-eq-wrap">
              <canvas id="jukebox-eq-canvas" width="96" height="44"></canvas>
            </div>
          </div>

          <div class="btn-grid-2">
            <button type="button" class="action-btn compact ${musicOn ? "amber" : "soft"}" id="btn-jukebox-music">
              ${musicOn ? "♪ Music: ON" : "♪ Music: OFF"}
            </button>
            <button type="button" class="action-btn compact ${sfxOn ? "amber" : "soft"}" id="btn-jukebox-sfx">
              ${sfxOn ? "🔊 SFX: ON" : "🔇 SFX: OFF"}
            </button>
          </div>

          <div class="jukebox-volume-row">
            <label for="jukebox-volume-slider" class="jukebox-volume-label">🔊 Master Volume</label>
            <input type="range" id="jukebox-volume-slider" min="0" max="100" step="5" value="${volPct}" aria-label="Master Volume" />
            <span class="jukebox-volume-pct" id="jukebox-volume-pct">${volPct}%</span>
          </div>

          <div class="section-label">Coastal Tape Deck (6 Tracks + Auto)</div>
          <div class="jukebox-track-list" id="jukebox-track-list">
            ${JUKEBOX_TRACKS.map((t) => {
              const isActive = t.id === selected;
              return `
                <button type="button" class="jukebox-track-btn ${isActive ? "active" : ""}" data-track="${t.id}">
                  <span class="jukebox-track-ico">${t.icon}</span>
                  <span class="jukebox-track-meta">
                    <span class="jukebox-track-name">${t.title}</span>
                    <span class="jukebox-track-sub">${t.subtitle}</span>
                  </span>
                  <span class="jukebox-track-badge">${isActive ? "▶ Active" : `${t.bpm} BPM`}</span>
                </button>
              `;
            }).join("")}
          </div>
        </div>
      </div>
    `;

    host.overlay.querySelector("#btn-jukebox-close")!.addEventListener("click", () => {
      host.audio.playUiClick();
      host.close();
    });
    host.applyDialogAttrs("Ren's Coastal Jukebox");

    host.overlay.querySelector("#btn-jukebox-music")!.addEventListener("click", () => {
      if (host.audio.isMuted()) host.audio.setMuted(false);
      host.audio.setMusicEnabled(!host.audio.isMusicEnabled());
      host.audio.playUiClick();
      renderInner();
    });

    host.overlay.querySelector("#btn-jukebox-sfx")!.addEventListener("click", () => {
      if (host.audio.isMuted()) host.audio.setMuted(false);
      host.audio.setSfxEnabled(!host.audio.isSfxEnabled());
      host.audio.playUiClick();
      renderInner();
    });

    const volSlider = host.overlay.querySelector<HTMLInputElement>("#jukebox-volume-slider");
    const volPctEl = host.overlay.querySelector<HTMLElement>("#jukebox-volume-pct");
    volSlider?.addEventListener("input", () => {
      const pct = Math.max(0, Math.min(100, Number(volSlider.value)));
      const applied = host.audio.setMasterVolume(pct / 100);
      if (volPctEl) volPctEl.textContent = `${Math.round(applied * 100)}%`;
    });

    host.overlay.querySelectorAll<HTMLButtonElement>(".jukebox-track-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.track as JukeboxTrackId;
        if (host.audio.isMuted()) host.audio.setMuted(false);
        if (!host.audio.isMusicEnabled()) host.audio.setMusicEnabled(true);
        host.audio.setJukeboxTrack(id);
        host.audio.playUiClick();
        const meta = host.audio.getEffectiveTrackMeta();
        onTrackChange?.(`${meta.icon} ${meta.title}`);
        renderInner();
      });
    });

    startEqLoop();
  };

  host.present("Ren's Coastal Jukebox");
  host.audio.playUiClick();
  renderInner();
}

function renderScrapbookLightbox(
  host: ModalHost,
  photo: ScrapbookPhoto,
  onBackToChronicle: () => void,
): void {
  host.beginOpen();
  const sealsHtml =
    photo.earnedSeals.length > 0
      ? `<div class="chronicle-seals-row">${photo.earnedSeals
          .map((s) => {
            const def = SEASONAL_SEALS[s];
            return def
              ? `<span class="chronicle-seal-pill" style="border-color:${def.inkColor};color:${def.inkColor}">${def.icon} ${def.name}</span>`
              : "";
          })
          .join("")}</div>`
      : "";

  host.overlay.innerHTML = `
    <div class="modal-card wide" id="scrapbook-lightbox-modal">
      <div class="modal-header" style="background:linear-gradient(135deg,#3b2619 0%,#265150 100%)">
        <div>
          <h3>📷 Kamakura Scrapbook Memory</h3>
          <div style="font-size:11.5px;opacity:0.9;margin-top:2px">${photo.locationName} · Year ${photo.year}, Day ${photo.day}</div>
          ${sealsHtml}
        </div>
        <button class="drawer-close" id="btn-scrapbook-close" aria-label="Close">×</button>
      </div>
      <div class="modal-body">
        <div class="postcard-preview-frame">
          <img id="scrapbook-lightbox-img" src="${photo.thumbDataUrl}" alt="${escAttr(photo.caption)}" style="width:100%;display:block;height:auto" />
        </div>
        <div class="scrapbook-caption-editor">
          <label for="scrapbook-caption-input">Memory Caption</label>
          <div class="scrapbook-caption-row">
            <input type="text" id="scrapbook-caption-input" maxlength="96" value="${escAttr(photo.caption)}" placeholder="Write a 1-line Kamakura memory…" />
            <button type="button" class="action-btn compact amber" id="btn-scrapbook-save-caption">💾 Save Caption</button>
          </div>
        </div>
        <div class="postcard-actions-row">
          <button type="button" class="action-btn soft" id="btn-scrapbook-back">← Back to Chronicle</button>
          <a class="action-btn amber" id="btn-scrapbook-download" href="${photo.thumbDataUrl}" download="${escAttr(photo.filename.replace(/\.png$/i, ".jpg"))}" style="text-align:center;text-decoration:none">⬇ Download</a>
          <button type="button" class="action-btn soft" id="btn-scrapbook-unpin" style="color:#8a2626">🗑 Unpin</button>
        </div>
      </div>
    </div>
  `;
  host.present("Kamakura Scrapbook Memory");

  const input = host.overlay.querySelector<HTMLInputElement>("#scrapbook-caption-input")!;
  host.overlay.querySelector("#btn-scrapbook-save-caption")!.addEventListener("click", () => {
    const updated = updateScrapbookCaption(photo.id, input.value);
    if (updated) {
      photo.caption = updated.caption;
      host.audio.playCoin();
      onBackToChronicle();
    }
  });
  host.overlay.querySelector("#btn-scrapbook-unpin")!.addEventListener("click", () => {
    unpinScrapbookPhoto(photo.id);
    host.audio.playUiClick();
    onBackToChronicle();
  });
  host.overlay.querySelector("#btn-scrapbook-back")!.addEventListener("click", () => {
    host.audio.playUiClick();
    onBackToChronicle();
  });
  host.overlay.querySelector("#btn-scrapbook-close")!.addEventListener("click", () => {
    host.audio.playUiClick();
    host.close();
  });
}
