import { Container, Graphics, Rectangle, Text, TextStyle } from "pixi.js";
import type { FieldNoteSpec } from "../ui/storyEngine";
import type { StudioAudio } from "./audio";
import {
  findActivePortal,
  findNearestFieldNote,
  getDeskBugSpots,
  getUndiscoveredFieldNotesForDiorama,
  type WalkOffPortal,
} from "./sceneDirector";
import type { TycoonBubbles } from "./tycoonBubbles";
import type { SceneId } from "./types";

export function buildFieldNoteSparkleNode(
  spec: FieldNoteSpec,
  virtualWidth: number,
  onClick: () => void,
): {
  node: Container;
  diamond: Graphics;
  setProximityVisible: (on: boolean, viewBounds?: [number, number]) => void;
} {
  const node = new Container();
  node.x = Math.round(spec.x);
  node.y = Math.round(spec.y);

  const diamond = new Graphics();
  diamond
    .rect(0, -3, 1, 7)
    .rect(-3, 0, 7, 1)
    .rect(-1, -1, 3, 3)
    .fill({ color: 0xffdf7a, alpha: 0.96 });
  diamond.rect(0, 0, 1, 1).fill({ color: 0xffffff, alpha: 1.0 });

  const makeTip = (label: string): { box: Container; width: number } => {
    const box = new Container();
    const txt = new Text({
      text: label,
      style: new TextStyle({
        fontFamily: '"Courier New", monospace',
        fontSize: 7,
        fontWeight: "bold",
        fill: 0xfff8eb,
      }),
    });
    txt.resolution = 2;
    const width = Math.ceil(txt.width) + 10;
    const bg = new Graphics();
    bg.roundRect(-width / 2, -18, width, 11, 2).fill({ color: 0x2b1c12, alpha: 0.94 }).stroke({ color: 0xf2c94c, width: 1 });
    txt.x = Math.round(-txt.width / 2);
    txt.y = -17;
    box.addChild(bg, txt);
    box.visible = false;
    return { box, width };
  };

  const hoverTip = makeTip(`✦ ${spec.title}`);
  const proxTip = makeTip(`✦ ${spec.title} [E]`);
  let hovered = false;
  let proximityOn = false;

  const clampTipX = (box: Container, width: number, viewBounds?: [number, number]): void => {
    const boundMin = viewBounds ? Math.max(8, viewBounds[0] + 6) : 8;
    const boundMax = viewBounds ? Math.min(virtualWidth - 8, viewBounds[1] - 6) : virtualWidth - 8;
    const half = width / 2;
    const targetCenter =
      boundMax - boundMin >= width
        ? Math.max(boundMin + half, Math.min(boundMax - half, spec.x))
        : (boundMin + boundMax) / 2;
    box.x = Math.round(targetCenter - spec.x);
  };

  const syncTipVisibility = (viewBounds?: [number, number]): void => {
    proxTip.box.visible = proximityOn;
    hoverTip.box.visible = hovered && !proximityOn;
    if (proximityOn) clampTipX(proxTip.box, proxTip.width, viewBounds);
    else if (hovered) clampTipX(hoverTip.box, hoverTip.width, viewBounds);
    diamond.scale.set(hovered || proximityOn ? 1.25 : 1.0);
  };

  node.addChild(diamond, hoverTip.box, proxTip.box);
  node.eventMode = "static";
  node.cursor = "pointer";
  node.hitArea = new Rectangle(-10, -10, 20, 20);
  node.on("pointerover", () => {
    hovered = true;
    syncTipVisibility();
  });
  node.on("pointerout", () => {
    hovered = false;
    syncTipVisibility();
  });
  node.on("pointerdown", (ev) => {
    ev.stopPropagation();
    onClick();
  });

  return {
    node,
    diamond,
    setProximityVisible: (on: boolean, viewBounds?: [number, number]) => {
      proximityOn = on;
      syncTipVisibility(viewBounds);
    },
  };
}

export function buildDeskBugNode(bx: number, by: number, onSwat: (node: Container) => void): Container {
  const node = new Container();
  node.x = bx;
  node.y = by;
  const g = new Graphics();
  g.rect(-2, -3, 1, 1).rect(1, -3, 1, 1).fill({ color: 0x261412 });
  g.rect(-2, -2, 4, 4).fill({ color: 0xb83232 });
  g.rect(-1, -1, 2, 2).fill({ color: 0xf26444 });
  g.rect(-3, -1, 1, 1).rect(2, -1, 1, 1).rect(-3, 1, 1, 1).rect(2, 1, 1, 1).fill({ color: 0x261412 });
  node.addChild(g);
  node.eventMode = "static";
  node.cursor = "pointer";
  node.hitArea = new Rectangle(-9, -9, 18, 18);
  node.on("pointerdown", (ev) => {
    ev.stopPropagation();
    onSwat(node);
  });
  return node;
}

export function buildInteractiveMomentNode(
  x: number,
  y: number,
  kind: "spark" | "bug",
  onActivate: () => void,
): Container {
  const node = new Container();
  node.x = Math.round(x);
  node.y = Math.round(y);
  const isBug = kind === "bug";
  const bg = new Graphics();
  bg.roundRect(-14, -12, 28, 13, 4)
    .fill({ color: isBug ? 0xa63232 : 0xf2c14e, alpha: 0.96 })
    .stroke({ color: 0x2b1c12, width: 1 });
  const txt = new Text({
    text: isBug ? "Bug!" : "Idea!",
    style: new TextStyle({
      fontFamily: '"Courier New", monospace',
      fontSize: 7,
      fontWeight: "bold",
      fill: isBug ? 0xfff8eb : 0x2b1c12,
    }),
  });
  txt.resolution = 2;
  txt.x = Math.round(-txt.width / 2);
  txt.y = -10;
  node.addChild(bg, txt);
  node.eventMode = "static";
  node.cursor = "pointer";
  node.hitArea = new Rectangle(-18, -16, 36, 22);
  node.on("pointerdown", (ev) => {
    ev.stopPropagation();
    onActivate();
  });
  return node;
}

export function buildPortalPromptNode(
  portal: WalkOffPortal,
  virtualWidth: number,
  onTravel: () => void,
  viewBounds?: [number, number],
): Container {
  const node = new Container();
  node.x = Math.round(portal.promptX);
  node.y = Math.round(portal.promptY);
  const txt = new Text({
    text: `${portal.label} [E]`,
    style: new TextStyle({
      fontFamily: '"Courier New", monospace',
      fontSize: 7,
      fontWeight: "bold",
      fill: 0xfff8eb,
    }),
  });
  txt.resolution = 2;
  const w = Math.ceil(txt.width) + 12;
  const boundMin = viewBounds ? Math.max(8, viewBounds[0] + 6) : 8;
  const boundMax = viewBounds ? Math.min(virtualWidth - 8, viewBounds[1] - 6) : virtualWidth - 8;
  const half = w / 2;
  node.x = Math.round(
    boundMax - boundMin >= w
      ? Math.max(boundMin + half, Math.min(boundMax - half, node.x))
      : (boundMin + boundMax) / 2,
  );
  const bg = new Graphics();
  bg.roundRect(-w / 2, -13, w, 13, 3)
    .fill({ color: 0x264b48, alpha: 0.96 })
    .stroke({ color: 0xf0c26b, width: 1 });
  bg.poly([-2, 0, 2, 0, 0, 3]).fill({ color: 0xf0c26b });
  txt.x = Math.round(-txt.width / 2);
  txt.y = -11;
  node.addChild(bg, txt);
  node.eventMode = "static";
  node.cursor = "pointer";
  node.hitArea = new Rectangle(-w / 2 - 4, -17, w + 8, 22);
  node.on("pointerdown", (ev) => {
    ev.stopPropagation();
    onTravel();
  });
  return node;
}

export interface WorldWidgetCallbacks {
  onFieldNoteClick?: (spec: FieldNoteSpec) => void;
  onSparkClick?: () => void;
  onBugSwat?: () => void;
  onPortalTravel?: (target: SceneId) => void;
}

/**
 * Manages interactive PixiJS world overlays: glinting Field Notes, swattable studio desk beetles,
 * mid-day Idea/Bug spark pills, and walk-off coastal exit portal signposts.
 */
export class WorldWidgetsController {
  readonly layer = new Container();
  private readonly fieldNoteLayer = new Container();
  private readonly deskBugLayer = new Container();

  private fieldNoteNodes: Array<{
    spec: FieldNoteSpec;
    node: Container;
    diamond: Graphics;
    phase: number;
    setProximityVisible: (on: boolean, viewBounds?: [number, number]) => void;
    collect: () => void;
  }> = [];
  private nearbyFieldNoteId: string | null = null;
  private deskBugNodes: Array<{ node: Container; baseX: number; baseY: number; phase: number }> = [];
  private activeSparkNode: Container | null = null;
  private activePortal: WalkOffPortal | null = null;
  private portalPromptNode: Container | null = null;
  private portalPromptWidth = 0;
  private portalHoldSec = 0;
  private portalCooldownSec = 0;
  private sparkTimer = 0;
  private bugSwatCombo = 0;

  constructor(
    private readonly audio: StudioAudio,
    private readonly bubbles: TycoonBubbles,
    private readonly virtualWidth: number,
    private readonly callbacks: WorldWidgetCallbacks,
  ) {
    this.layer.eventMode = "passive";
    this.fieldNoteLayer.eventMode = "passive";
    this.deskBugLayer.eventMode = "passive";
    this.layer.addChild(this.fieldNoteLayer, this.deskBugLayer);
  }

  resetForScene(): void {
    this.clearSpark();
    this.clearPortal();
    this.clearDeskBugs();
    this.nearbyFieldNoteId = null;
    this.portalCooldownSec = 1.4;
  }

  refreshFieldNotes(dioramaId: string, discoveredIds: Set<string>): void {
    this.fieldNoteLayer.removeChildren();
    this.fieldNoteNodes = [];
    this.nearbyFieldNoteId = null;
    const notes = getUndiscoveredFieldNotesForDiorama(dioramaId, discoveredIds);
    for (let i = 0; i < notes.length; i++) {
      const spec = notes[i];
      const collect = () => {
        this.nearbyFieldNoteId = null;
        this.bubbles.spawn(spec.x, spec.y - 8, "art", "✦ Field Note!", true);
        this.callbacks.onFieldNoteClick?.(spec);
      };
      const { node, diamond, setProximityVisible } = buildFieldNoteSparkleNode(spec, this.virtualWidth, collect);
      this.fieldNoteLayer.addChild(node);
      this.fieldNoteNodes.push({ spec, node, diamond, phase: i * 1.4, setProximityVisible, collect });
    }
  }

  getActiveFieldNoteIds(): string[] {
    return this.fieldNoteNodes.map((n) => n.spec.id);
  }

  getNearbyFieldNoteId(): string | null {
    return this.nearbyFieldNoteId;
  }

  updateNearbyFieldNote(
    founderX: number,
    founderY: number,
    suppressed: boolean,
    viewBounds?: [number, number],
  ): string | null {
    const nearest = suppressed
      ? null
      : findNearestFieldNote(
          founderX,
          founderY,
          this.fieldNoteNodes.map((n) => n.spec),
          74,
        );
    this.nearbyFieldNoteId = nearest?.id ?? null;
    for (const fn of this.fieldNoteNodes) {
      fn.setProximityVisible(fn.spec.id === this.nearbyFieldNoteId, viewBounds);
    }
    return this.nearbyFieldNoteId;
  }

  tryTriggerNearbyFieldNoteKey(modalPaused: boolean): boolean {
    if (modalPaused || !this.nearbyFieldNoteId) return false;
    const target = this.fieldNoteNodes.find((n) => n.spec.id === this.nearbyFieldNoteId);
    if (!target) return false;
    target.collect();
    return true;
  }

  clearDeskBugs(): void {
    this.deskBugLayer.removeChildren();
    this.deskBugNodes = [];
  }

  syncDeskBugs(scene: SceneId, tier: 1 | 2, projectActive: boolean, bugsCount: number): void {
    this.clearDeskBugs();
    if (scene !== "studio" || !projectActive || bugsCount <= 0) return;
    const spots = getDeskBugSpots(tier, bugsCount);
    for (let i = 0; i < spots.length; i++) {
      const [bx, by] = spots[i];
      const node = buildDeskBugNode(bx, by, (n) => this.swatDeskBugNode(n));
      this.deskBugLayer.addChild(node);
      this.deskBugNodes.push({ node, baseX: bx, baseY: by, phase: i * 1.9 });
    }
  }

  private swatDeskBugNode(target: Container): void {
    const idx = this.deskBugNodes.findIndex((b) => b.node === target);
    if (idx < 0) return;
    const { baseX, baseY } = this.deskBugNodes[idx];
    this.deskBugNodes.splice(idx, 1);
    this.deskBugLayer.removeChild(target);
    target.destroy({ children: true });
    this.audio.playBugSplat(this.bugSwatCombo++);
    this.bubbles.spawn(baseX, baseY - 6, "code", "Swatted! 🐞", true);
    this.callbacks.onBugSwat?.();
  }

  getActiveDeskBugCount(): number {
    return this.deskBugNodes.length;
  }

  swatFirstDeskBug(): boolean {
    if (this.deskBugNodes.length === 0) return false;
    this.swatDeskBugNode(this.deskBugNodes[0].node);
    return true;
  }

  clearSpark(): void {
    if (this.activeSparkNode) {
      this.layer.removeChild(this.activeSparkNode);
      this.activeSparkNode.destroy({ children: true });
      this.activeSparkNode = null;
    }
  }

  spawnMoment(anchorX: number, anchorY: number, kind: "spark" | "bug"): void {
    this.clearSpark();
    const isBug = kind === "bug";
    const px = Math.round(anchorX + 12);
    const py = Math.round(anchorY - 46);
    const node = buildInteractiveMomentNode(px, py, kind, () => {
      this.clearSpark();
      if (isBug) {
        this.bubbles.spawn(px, py, "code", "Swatted!");
        this.callbacks.onBugSwat?.();
      } else {
        this.bubbles.spawn(px, py, "hype", "Spark! ★");
        this.callbacks.onSparkClick?.();
      }
    });
    this.layer.addChild(node);
    this.activeSparkNode = node;
  }

  clearPortal(): void {
    if (this.portalPromptNode) {
      this.layer.removeChild(this.portalPromptNode);
      this.portalPromptNode.destroy({ children: true });
      this.portalPromptNode = null;
    }
    this.activePortal = null;
    this.portalPromptWidth = 0;
    this.portalHoldSec = 0;
  }

  private positionPortalPrompt(portal: WalkOffPortal, viewBounds?: [number, number]): void {
    if (!this.portalPromptNode || this.portalPromptWidth <= 0) return;
    const w = this.portalPromptWidth;
    const boundMin = viewBounds ? Math.max(8, viewBounds[0] + 6) : 8;
    const boundMax = viewBounds ? Math.min(this.virtualWidth - 8, viewBounds[1] - 6) : this.virtualWidth - 8;
    const half = w / 2;
    this.portalPromptNode.x = Math.round(
      boundMax - boundMin >= w
        ? Math.max(boundMin + half, Math.min(boundMax - half, portal.promptX))
        : (boundMin + boundMax) / 2,
    );
  }

  private showPortal(portal: WalkOffPortal, viewBounds?: [number, number]): void {
    if (this.activePortal?.id === portal.id && this.portalPromptNode) {
      this.positionPortalPrompt(portal, viewBounds);
      return;
    }
    this.clearPortal();
    this.activePortal = portal;
    const node = buildPortalPromptNode(
      portal,
      this.virtualWidth,
      () => {
        this.triggerPortal(portal.targetScene);
      },
      viewBounds,
    );
    this.portalPromptWidth = Math.max(40, Math.round(node.width));
    this.layer.addChild(node);
    this.portalPromptNode = node;
    this.positionPortalPrompt(portal, viewBounds);
  }

  private triggerPortal(target: SceneId): void {
    this.clearPortal();
    this.portalCooldownSec = 1.6;
    this.audio.playUiClick();
    this.callbacks.onPortalTravel?.(target);
  }

  tryTriggerActivePortalKey(modalPaused: boolean): boolean {
    if (!this.activePortal || modalPaused || this.portalCooldownSec > 0) return false;
    this.triggerPortal(this.activePortal.targetScene);
    return true;
  }

  getActivePortalId(): string | null {
    return this.activePortal?.id ?? null;
  }

  getActivePortalLabel(): string | null {
    return this.activePortal?.label ?? null;
  }

  update(
    dt: number,
    worldAnimTime: number,
    calmMotion: boolean,
    ctx: {
      scene: SceneId;
      tier: 1 | 2;
      founderX: number;
      founderY: number;
      modalPaused: boolean;
      charactersPaused: boolean;
      canSpawnSpark: boolean;
      hasBugs: boolean;
      viewBounds?: [number, number];
      onAutoSpawnSpark: (kind: "spark" | "bug") => void;
    },
  ): void {
    // 1. Mid-day Spark / Bug pill bob & timer
    if (this.activeSparkNode) {
      this.activeSparkNode.y += Math.sin(performance.now() * 0.006) * (calmMotion ? 0.02 : 0.08);
    } else if (ctx.canSpawnSpark) {
      this.sparkTimer += dt;
      if (this.sparkTimer >= 8.5) {
        this.sparkTimer = 0;
        ctx.onAutoSpawnSpark(ctx.hasBugs ? "bug" : "spark");
      }
    }

    // 2. Walk-Off Scene Portals
    if (this.portalCooldownSec > 0) this.portalCooldownSec = Math.max(0, this.portalCooldownSec - dt);
    if (!ctx.modalPaused && this.portalCooldownSec <= 0) {
      const hit = findActivePortal(ctx.scene, ctx.tier, ctx.founderX, ctx.founderY);
      if (hit) {
        this.showPortal(hit, ctx.viewBounds);
        if (hit.autoEdge(ctx.founderX, ctx.founderY) && !ctx.charactersPaused) {
          this.portalHoldSec += dt;
          if (this.portalHoldSec >= 0.45) {
            this.triggerPortal(hit.targetScene);
          }
        } else {
          this.portalHoldSec = 0;
        }
      } else if (this.activePortal) {
        this.clearPortal();
      }
    }

    // 3. Field Note glint & desk beetle jitter
    for (const fn of this.fieldNoteNodes) {
      fn.diamond.alpha = calmMotion ? 0.85 : 0.65 + Math.sin(worldAnimTime * 3.4 + fn.phase) * 0.35;
      fn.node.y = Math.round(fn.spec.y + Math.sin(worldAnimTime * 2.2 + fn.phase) * (calmMotion ? 0.4 : 1.5));
    }
    for (const bug of this.deskBugNodes) {
      bug.node.x = Math.round(bug.baseX + Math.sin(worldAnimTime * 7.5 + bug.phase) * (calmMotion ? 0.7 : 2.5));
      bug.node.y = Math.round(bug.baseY + Math.cos(worldAnimTime * 9.2 + bug.phase) * (calmMotion ? 0.4 : 1.5));
    }
  }
}
