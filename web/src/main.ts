import "./ui/hud.css";
import { DioramaApp } from "./engine/dioramaApp";
import { StudioHud } from "./ui/hud";
import { OfflineWorkerClient } from "./ui/workerClient";

declare global {
  interface Window {
    __SV_DIORAMA__?: {
      app: DioramaApp;
      hud: StudioHud;
      worker: OfflineWorkerClient;
    };
  }
}

async function boot(): Promise<void> {
  const stageMount = document.getElementById("stage-mount")!;
  const hudMount = document.getElementById("hud-mount")!;

  const worker = new OfflineWorkerClient();
  let hud!: StudioHud;

  const app = new DioramaApp({
    onStationClick: (st) => {
      if (st.id === "seaside-deck") {
        hud.openCharacterDialogue("haru");
      } else {
        hud.openDrawer(st.action);
      }
    },
    onCharacterClick: (charId) => {
      hud.openCharacterDialogue(charId);
    },
    onUpgradeClick: (up) => {
      if (up.id === "studio_cat") {
        hud.toast("Mikan the studio cat purrs happily in the Kamakura sun! ♥");
      } else if (up.id === "retro_arcade" || up.id === "deck_arcade") {
        hud.openDrawer("projects");
      } else {
        hud.openDrawer("upgrades");
      }
    },
    onClockTick: (minuteOfDay, mood, phase) => {
      hud.onClockTick(minuteOfDay, mood, phase);
    },
    onDayReadyToEnd: () => {
      hud.onDayReadyToEnd();
    },
  });

  hud = new StudioHud(hudMount, app, worker);
  window.__SV_DIORAMA__ = { app, hud, worker };

  await Promise.all([app.init(stageMount), worker.start()]);
  const initial = await worker.bootstrap();
  await hud.syncFromBootstrap(initial);
}

void boot().catch((err) => {
  console.error("Startup Valley Diorama boot failed:", err);
  const el = document.getElementById("hud-mount");
  if (el) {
    el.innerHTML = `<div style="position:fixed;inset:24px;background:#faf3e4;border:2px solid #57331e;padding:18px;border-radius:12px;max-width:480px;height:fit-content">
      <h3>Could not start Seaside Studio</h3><p style="margin-top:8px;font-size:13px">${String(err)}</p>
    </div>`;
  }
});
