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
    onStationClick: (st, activeIntent) => {
      if (st.id === "dev-desks" && activeIntent === "recruit") {
        hud.openDrawer("team");
        return;
      }
      if ((st.id === "seaside-deck" || st.id === "coffee-bar") && activeIntent === "matcha") {
        hud.openMatchaRitual();
        return;
      }
      switch (st.action) {
        case "projects":
        case "team":
        case "upgrades":
        case "story":
          if (st.id === "seaside-deck") {
            hud.openCharacterDialogue("haru");
          } else if (st.id === "playtest-lounge") {
            hud.openCrtPlaytest();
          } else {
            hud.openDrawer(st.action);
          }
          break;
        case "world_map":
          hud.openWorldMap();
          break;
        case "town_coffee":
          hud.openCharacterDialogue("haru");
          break;
        case "town_shop":
          hud.openGameShop();
          break;
        case "town_shrine":
        case "shrine_omikuji":
          hud.openShrineModal();
          break;
        case "shrine_koi":
          app.burstKoiFeed();
          hud.toast("🎏 Fed the golden koi! Ripples shimmer across the Bamboo Hill pond.");
          break;
        case "shrine_bench":
          app.focusActor("founder");
          app.audio.playTeaPour();
          hud.toast("🌊 Resting on the cedar overlook bench… Kamakura Bay looks peaceful today.");
          break;
        case "expo_booth":
          hud.openExpoBooth();
          break;
        case "expo_stall":
          app.audio.playTeaPour();
          hud.toast("🍡 Hot taiyaki & iced matcha from the Enoshima pier stall! Team spirit lifted!");
          break;
        case "expo_stage":
          app.triggerPierEncore(false);
          hud.toast("🎹 Ren drops a 16-bit harbor synth encore on Enoshima Pier! ♪");
          break;
      }
    },
    onCharacterClick: (charId) => {
      hud.openCharacterDialogue(charId);
    },
    onUpgradeClick: (up) => {
      if (up.id === "studio_cat") {
        hud.toast("Mikan the studio cat purrs happily in the Kamakura sun! ♥");
      } else if (up.id === "retro_arcade" || up.id === "deck_arcade") {
        hud.openCrtPlaytest();
      } else {
        hud.openDrawer("upgrades");
      }
    },
    onSparkClick: () => {
      hud.handleSparkClick();
    },
    onBugSwat: () => {
      hud.handleBugSwat();
    },
    onVisitorClick: (visitorId) => {
      if (visitorId === "aoi" || visitorId === "kenji" || visitorId === "mei") {
        hud.openVisitorDilemma(visitorId);
      } else {
        hud.openCharacterDialogue(visitorId);
      }
    },
    onClockTick: (minuteOfDay, mood, phase) => {
      hud.onClockTick(minuteOfDay, mood, phase);
    },
    onDayReadyToEnd: () => {
      hud.onDayReadyToEnd();
    },
    onPortalTravel: (targetScene) => {
      void hud.travelToScene(targetScene);
    },
    onFieldNoteClick: (note) => {
      hud.discoverFieldNote(note.id);
    },
    onLaunchCartridgeClick: () => {
      hud.openActiveLaunchCrt();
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
