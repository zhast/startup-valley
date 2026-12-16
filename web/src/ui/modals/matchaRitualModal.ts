import {
  evaluateWhiskTap,
  gradeMatchaRitual,
  recordMatchaRitualCompleted,
  type MatchaRitualGrade,
} from "../storyEngine";
import type { ModalHost } from "./modalShell";

/**
 * Interactive 5-second Veranda Bamboo Chasen Matcha Whisk Mini-Ritual!
 * Tap Space / Click 3 times as the pulsing jade microfoam ring glides through the golden sweet spot.
 */
export function renderMatchaRitualModal(
  host: ModalHost,
  opts: { studioName: string; day: number },
  onComplete: (grade: MatchaRitualGrade) => void,
  onDismiss?: () => void,
): void {
  host.beginOpen();

  let whisks = 0;
  const maxWhisks = 3;
  const scores: number[] = [];
  let finished = false;
  let served = false;
  let completedGrade: MatchaRitualGrade | null = null;
  let elapsed = 0;
  let swishFlash = 0;
  let lastLabel = "Tap Space or Whisk when the jade ring enters the gold band!";
  let rafId: number | null = null;
  let lastTs = performance.now();

  host.overlay.innerHTML = `
    <div class="modal-card" id="matcha-ritual-modal" style="width:min(460px,95vw)">
      <div class="modal-header" style="background:linear-gradient(135deg,#2a5e44 0%,#4f3520 100%)">
        <div>
          <h3>🍵 Haru's Veranda Matcha Whisk Ritual</h3>
          <div style="font-size:11.5px;opacity:0.9;margin-top:2px">${opts.studioName} · Optional Daily Ritual · Team ✨ Inspired</div>
        </div>
        <button class="drawer-close" id="btn-matcha-close" aria-label="Close">×</button>
      </div>
      <div class="modal-body" style="align-items:center;text-align:center">
        <div class="matcha-canvas-wrap">
          <canvas id="matcha-whisk-canvas" width="220" height="150"></canvas>
        </div>
        <div class="matcha-feedback" id="matcha-feedback">${lastLabel}</div>
        <div class="matcha-pips" id="matcha-pips">
          <span class="matcha-pip">1</span>
          <span class="matcha-pip">2</span>
          <span class="matcha-pip">3</span>
        </div>
        <div class="btn-grid-2" style="width:100%" id="matcha-actions">
          <button type="button" class="action-btn amber" id="btn-matcha-whisk">🍵 Whisk (0 / 3 · Space)</button>
          <button type="button" class="action-btn soft" id="btn-matcha-skip">Maybe Later</button>
        </div>
      </div>
    </div>
  `;
  host.present("Veranda Matcha Whisk Ritual");

  const canvas = host.overlay.querySelector<HTMLCanvasElement>("#matcha-whisk-canvas")!;
  const ctx = canvas.getContext("2d")!;
  const feedbackEl = host.overlay.querySelector<HTMLElement>("#matcha-feedback")!;
  const pipsEl = host.overlay.querySelector<HTMLElement>("#matcha-pips")!;
  const whiskBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-matcha-whisk")!;
  const skipBtn = host.overlay.querySelector<HTMLButtonElement>("#btn-matcha-skip")!;

  const getRingPos = () => 0.5 + Math.sin(elapsed * 3.1) * 0.44;

  const stopLoop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    window.removeEventListener("keydown", keyHandler);
  };

  const drawFrame = () => {
    const W = canvas.width;
    const H = canvas.height;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);

    // Warm cedar veranda tabletop background
    ctx.fillStyle = "#efe0c4";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#e3cda6";
    for (let y = 0; y < H; y += 16) ctx.fillRect(0, y, W, 2);

    // Ceramic matcha chawan bowl
    const cx = W / 2;
    const cy = 68;
    ctx.fillStyle = "#3a2417";
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#593d2b";
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#386b42";
    ctx.beginPath();
    ctx.arc(cx, cy, 39, 0, Math.PI * 2);
    ctx.fill();

    // Whipped emerald microfoam swirls grow richer with each whisk!
    const foamAlpha = 0.25 + (whisks / maxWhisks) * 0.55;
    ctx.fillStyle = `rgba(130, 214, 134, ${foamAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();

    // Subtle rising pixel steam wisps
    for (let s = 0; s < 3; s++) {
      const st = (elapsed * 0.9 + s * 0.33) % 1;
      const sx = Math.round(cx - 14 + s * 14 + Math.sin(st * 5 + s) * 3);
      const sy = Math.round(cy - 18 - st * 26);
      ctx.fillStyle = `rgba(255, 250, 236, ${(Math.sin(st * Math.PI) * 0.6).toFixed(2)})`;
      ctx.fillRect(sx, sy, 3, 2);
    }

    // Bamboo chasen whisk silhouette oscillating cleanly during swishFlash
    const wx = cx + Math.round(Math.sin(elapsed * 22) * (swishFlash > 0 ? 7 : 1));
    ctx.fillStyle = "#d9b473";
    ctx.fillRect(wx - 4, cy - 22, 8, 12);
    ctx.fillStyle = "#b88f4c";
    ctx.fillRect(wx - 6, cy - 10, 12, 6);

    // Timing Gauge Bar at bottom of canvas (golden sweet spot centered at 50%)
    const barX = 18;
    const barY = 124;
    const barW = W - 36;
    const barH = 14;
    ctx.fillStyle = "#2d1d13";
    ctx.fillRect(barX - 2, barY - 2, barW + 4, barH + 4);
    ctx.fillStyle = "#486b56";
    ctx.fillRect(barX, barY, barW, barH);
    // Golden sweet-spot band (0.34 .. 0.66)
    ctx.fillStyle = "#f2c14e";
    ctx.fillRect(Math.round(barX + barW * 0.34), barY, Math.round(barW * 0.32), barH);
    ctx.fillStyle = "#fff4c2";
    ctx.fillRect(Math.round(barX + barW * 0.45), barY, Math.round(barW * 0.10), barH);

    // Moving jade microfoam cursor
    const pos = getRingPos();
    const px = Math.round(barX + pos * (barW - 8));
    ctx.fillStyle = swishFlash > 0 ? "#ffffff" : "#96f2a6";
    ctx.fillRect(px, barY - 3, 8, barH + 6);
    ctx.strokeStyle = "#1b3d26";
    ctx.lineWidth = 2;
    ctx.strokeRect(px, barY - 3, 8, barH + 6);
  };

  const triggerWhisk = () => {
    if (finished) return;
    const res = evaluateWhiskTap(getRingPos());
    scores.push(res.points);
    whisks += 1;
    swishFlash = 0.25;
    host.audio.playWhiskSwish(res.tier === "perfect");
    lastLabel = res.label;
    feedbackEl.textContent = res.label;

    const pipNodes = pipsEl.querySelectorAll<HTMLElement>(".matcha-pip");
    if (pipNodes[whisks - 1]) {
      pipNodes[whisks - 1].classList.add(res.tier === "perfect" ? "perfect" : "done");
      pipNodes[whisks - 1].textContent = res.tier === "perfect" ? "★" : "✓";
    }

    if (whisks >= maxWhisks) {
      finished = true;
      const grade = gradeMatchaRitual(scores);
      completedGrade = grade;
      recordMatchaRitualCompleted(opts.day);
      host.audio.playMilestoneFanfare();
      feedbackEl.innerHTML = `<strong style="color:#1e6638">🍵 ${grade.gradeTitle}</strong><br/><span>${grade.blurb}</span>`;
      whiskBtn.textContent = "✨ Serve Matcha to Team!";
      whiskBtn.onclick = () => {
        if (served) return;
        served = true;
        stopLoop();
        host.close();
        onComplete(grade);
      };
      skipBtn.style.display = "none";
      host.overlay.querySelector<HTMLElement>("#matcha-actions")?.style.setProperty("grid-template-columns", "1fr");
    } else {
      whiskBtn.textContent = `🍵 Whisk (${whisks} / ${maxWhisks} · Space)`;
    }
  };

  const keyHandler = (e: KeyboardEvent) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (finished) whiskBtn.click();
      else triggerWhisk();
    }
  };
  window.addEventListener("keydown", keyHandler);

  whiskBtn.addEventListener("click", () => {
    if (!finished) triggerWhisk();
  });
  const closeModal = () => {
    stopLoop();
    host.audio.playUiClick();
    host.close();
  };
  skipBtn.addEventListener("click", closeModal);
  host.overlay.querySelector("#btn-matcha-close")!.addEventListener("click", closeModal);
  host.registerCleanup(stopLoop);
  host.registerOnDismiss(() => {
    if (finished && completedGrade && !served) {
      served = true;
      onComplete(completedGrade);
    } else if (!finished) {
      onDismiss?.();
    }
  });

  const tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    if (!finished) elapsed += dt;
    if (swishFlash > 0) swishFlash = Math.max(0, swishFlash - dt);
    drawFrame();
    rafId = requestAnimationFrame(tick);
  };
  drawFrame();
  rafId = requestAnimationFrame(tick);
}
