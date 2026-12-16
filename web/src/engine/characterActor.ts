import { Assets, Container, Graphics, Rectangle, Sprite, Text, TextStyle, Texture } from "pixi.js";
import { remapFounderJacketRgb, type FounderOutfitId } from "../ui/studioCrest";
import type { Facing4, Point2 } from "./types";

const CELL_W = 36;
const CELL_H = 48;
const ROW_INDEX: Record<Facing4, number> = { SE: 0, SW: 1, NW: 2, NE: 3 };

const BARK_STYLE = new TextStyle({
  fontFamily: '"Courier New", monospace',
  fontSize: 7,
  fontWeight: "bold",
  fill: 0x261a12,
});

const NAME_TAG_STYLE = new TextStyle({
  fontFamily: '"Courier New", monospace',
  fontSize: 7,
  fontWeight: "bold",
  fill: 0xfff8eb,
});

export class CharacterActor {
  readonly id: string;
  readonly name: string;
  readonly root = new Container();
  private readonly sprite: Sprite;
  private readonly shadow: Graphics;
  readonly barkBox = new Container();
  private readonly cuePin = new Container();
  private readonly hoverTag = new Container();
  private frames: Texture[][] = [];
  private seatedFrames: Texture[][] = [];
  private spriteUrl = "";
  private outfitTexCache = new Map<FounderOutfitId, { frames: Texture[][]; seatedFrames: Texture[][] }>();

  x = 0;
  y = 0;
  facing: Facing4 = "SE";
  working = false;
  seated = false;
  private arrivalFacing: Facing4 | null = null;
  private arrivalWorking = false;
  private arrivalSeated = false;
  private barkHalfWidth = 32;
  private barkOffsetX = 0;
  private barkOffsetY = 0;
  private barkViewMinX = 0;
  private barkViewMaxX = 640;
  private path: Point2[] = [];
  private speed = 56;
  private animTime = 0;
  private blinkOffset = 0;
  private barkTimer = 0;
  private barks: string[] = [];
  private barkIdx = 0;
  private patrol: Point2[] = [];
  private patrolIdx = 0;
  private patrolPause = 0;

  private constructor(id: string, name: string, frames: Texture[][], seatedFrames: Texture[][], onClick?: () => void) {
    this.id = id;
    this.name = name;
    this.frames = frames;
    this.seatedFrames = seatedFrames;
    this.blinkOffset = (id.charCodeAt(0) * 0.73) % 4.0;

    // Soft translucent elliptical contact shadow right beneath feet
    this.shadow = new Graphics();
    this.shadow.ellipse(0, 0, 8, 3.5).fill({ color: 0x1c1410, alpha: 0.34 });
    this.root.addChild(this.shadow);

    this.sprite = new Sprite(frames[0][0]);
    this.sprite.anchor.set(0.5, 45 / CELL_H);
    this.sprite.roundPixels = true;
    this.root.addChild(this.sprite);

    // Subtle Cayden-style 12x11 mini icon cue above head when working, lunching, or debugging
    this.cuePin.y = -42;
    this.cuePin.visible = false;
    this.root.addChild(this.cuePin);

    // Crisp hover name tag
    const tagTxt = new Text({ text: name, style: NAME_TAG_STYLE });
    tagTxt.resolution = 2;
    const tw = Math.ceil(tagTxt.width) + 8;
    const tagBg = new Graphics();
    tagBg.roundRect(-tw / 2, -55, tw, 11, 2).fill({ color: 0x2b1c12, alpha: 0.92 }).stroke({ color: 0xe6a94c, width: 1 });
    tagTxt.x = Math.round(-tagTxt.width / 2);
    tagTxt.y = -54;
    this.hoverTag.addChild(tagBg, tagTxt);
    this.hoverTag.visible = false;
    this.root.addChild(this.hoverTag);

    this.barkBox.visible = false;

    if (onClick) {
      this.root.eventMode = "static";
      this.root.cursor = "pointer";
      this.root.hitArea = new Rectangle(-14, -44, 28, 46);
      this.root.on("pointerover", () => {
        this.hoverTag.visible = true;
        this.sprite.tint = 0xfff6e5;
      });
      this.root.on("pointerout", () => {
        this.hoverTag.visible = false;
        this.sprite.tint = 0xffffff;
      });
      let downX = 0;
      let downY = 0;
      this.root.on("pointerdown", (ev) => {
        downX = ev.clientX;
        downY = ev.clientY;
      });
      this.root.on("pointertap", (ev) => {
        if (Math.hypot(ev.clientX - downX, ev.clientY - downY) > 10) return;
        ev.stopPropagation();
        onClick();
      });
    }
  }

  static async load(id: string, name: string, spriteUrl: string, onClick?: () => void): Promise<CharacterActor> {
    const baseTex = await Assets.load<Texture>(spriteUrl);
    baseTex.source.scaleMode = "nearest";
    const frames: Texture[][] = [];
    const seatedFrames: Texture[][] = [];
    for (let r = 0; r < 4; r++) {
      const row: Texture[] = [];
      const sRow: Texture[] = [];
      for (let c = 0; c < 6; c++) {
        const t = new Texture({
          source: baseTex.source,
          frame: new Rectangle(c * CELL_W, r * CELL_H, CELL_W, CELL_H),
        });
        // True seated desk pose: cleanly crops lower standing legs so character sits naturally in desk chair!
        const st = new Texture({
          source: baseTex.source,
          frame: new Rectangle(c * CELL_W, r * CELL_H, CELL_W, 34),
        });
        row.push(t);
        sRow.push(st);
      }
      frames.push(row);
      seatedFrames.push(sRow);
    }
    const actor = new CharacterActor(id, name, frames, seatedFrames, onClick);
    actor.spriteUrl = spriteUrl;
    actor.outfitTexCache.set("indigo", { frames, seatedFrames });
    return actor;
  }

  /** Pixel-exact offline canvas RGB jacket remap for Founder wardrobe swatches (preserves outlines/skin/hair!). */
  async applyOutfitPalette(outfitId: FounderOutfitId): Promise<void> {
    const cached = this.outfitTexCache.get(outfitId);
    if (cached) {
      this.frames = cached.frames;
      this.seatedFrames = cached.seatedFrames;
      this.sprite.texture = this.seated ? this.seatedFrames[ROW_INDEX[this.facing]][0] : this.frames[ROW_INDEX[this.facing]][0];
      return;
    }
    if (typeof document === "undefined" || typeof Image === "undefined" || !this.spriteUrl) return;
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = this.spriteUrl;
    });
    if (!img) return;
    const c = document.createElement("canvas");
    c.width = img.naturalWidth || 216;
    c.height = img.naturalHeight || 192;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0);
    const imgData = ctx.getImageData(0, 0, c.width, c.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      const [nr, ng, nb] = remapFounderJacketRgb(d[i], d[i + 1], d[i + 2], outfitId);
      d[i] = nr;
      d[i + 1] = ng;
      d[i + 2] = nb;
    }
    ctx.putImageData(imgData, 0, 0);
    const baseTex = Texture.from(c);
    baseTex.source.scaleMode = "nearest";
    const frames: Texture[][] = [];
    const seatedFrames: Texture[][] = [];
    for (let r = 0; r < 4; r++) {
      const row: Texture[] = [];
      const sRow: Texture[] = [];
      for (let col = 0; col < 6; col++) {
        row.push(new Texture({ source: baseTex.source, frame: new Rectangle(col * CELL_W, r * CELL_H, CELL_W, CELL_H) }));
        sRow.push(new Texture({ source: baseTex.source, frame: new Rectangle(col * CELL_W, r * CELL_H, CELL_W, 34) }));
      }
      frames.push(row);
      seatedFrames.push(sRow);
    }
    this.outfitTexCache.set(outfitId, { frames, seatedFrames });
    this.frames = frames;
    this.seatedFrames = seatedFrames;
    this.sprite.texture = this.seated ? this.seatedFrames[ROW_INDEX[this.facing]][0] : this.frames[ROW_INDEX[this.facing]][0];
  }

  setSeated(isSeated: boolean): void {
    this.seated = isSeated;
    this.shadow.visible = !isSeated;
  }

  private clampBarkX(anchorX = this.x): number {
    const pad = this.barkHalfWidth + 6;
    const onScreen = anchorX >= this.barkViewMinX - 16 && anchorX <= this.barkViewMaxX + 16;
    const minBound = onScreen ? Math.max(pad, this.barkViewMinX + this.barkHalfWidth + 4) : pad;
    const maxBound = onScreen ? Math.min(640 - pad, this.barkViewMaxX - this.barkHalfWidth - 4) : 640 - pad;
    if (minBound > maxBound) return Math.round((this.barkViewMinX + this.barkViewMaxX) / 2);
    return Math.round(Math.max(minBound, Math.min(maxBound, anchorX + this.barkOffsetX)));
  }

  setBarkViewportXBounds(minX: number, maxX: number): void {
    this.barkViewMinX = minX;
    this.barkViewMaxX = maxX;
    if (this.barkBox.visible) {
      this.barkBox.x = this.clampBarkX();
    }
  }

  setPosition(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.root.x = Math.round(x);
    this.root.y = Math.round(y);
    this.root.zIndex = Math.round(y);
    this.barkBox.x = this.clampBarkX(x);
    this.barkBox.y = Math.round(Math.max(28, y - 50 + this.barkOffsetY));
  }

  setPath(points: Point2[], arrivalFacing?: Facing4, arrivalWorking = false, arrivalSeated = false): void {
    this.path = points.slice();
    this.working = false;
    this.setSeated(false);
    this.arrivalFacing = arrivalFacing ?? null;
    this.arrivalWorking = arrivalWorking;
    this.arrivalSeated = arrivalSeated;
  }

  clearPath(): void {
    this.path = [];
    this.arrivalFacing = null;
  }

  isMoving(): boolean {
    return this.path.length > 0;
  }

  setPatrol(points: Point2[], barks: string[]): void {
    this.patrol = points;
    this.barks = barks;
    this.patrolIdx = points.length > 1 ? 1 : 0;
    this.speed = 30;
  }

  setMiniCue(symbol: "code" | "tea" | "bug" | "visit" | null, accent = 0x3b7a75): void {
    this.cuePin.removeChildren();
    if (!symbol) {
      this.cuePin.visible = false;
      return;
    }
    const bg = new Graphics();
    const bgCol = symbol === "visit" ? 0xf7d47c : 0xfff8eb;
    bg.roundRect(-7, -10, 14, 10, 2).fill({ color: bgCol, alpha: 0.96 }).stroke({ color: 0x3a2618, width: 1 });
    bg.poly([-2, 0, 2, 0, 0, 2]).fill({ color: 0x3a2618 });
    const icon = new Graphics();
    if (symbol === "bug") {
      icon.circle(0, -5, 2.6).fill({ color: 0xb83232 });
    } else if (symbol === "tea") {
      icon.rect(-3, -7, 5, 4).rect(2, -6, 2, 2).fill({ color: 0x5c8c4a });
    } else if (symbol === "visit") {
      icon.rect(-1, -9, 2, 4).rect(-1, -4, 2, 2).fill({ color: 0x6b2c0c });
    } else {
      icon.rect(-4, -8, 3, 1).rect(-4, -6, 5, 1).rect(-4, -4, 4, 1).fill({ color: accent, alpha: 0.95 });
    }
    this.cuePin.addChild(bg, icon);
    this.cuePin.visible = true;
  }

  triggerBark(customLine?: string, offsetX = 0, offsetY = 0): string {
    const raw = customLine ?? (this.barks.length ? this.barks[this.barkIdx++ % this.barks.length] : `${this.name}: Cozy day at the seaside studio!`);
    // Wrap long barks cleanly into at most 2 crisp lines so bubbles stay compact at 800x720 & 390x844
    let line = raw;
    if (raw.length > 28) {
      const splitIdx = raw.lastIndexOf(" ", 26);
      if (splitIdx > 10) {
        line = `${raw.slice(0, splitIdx)}\n${raw.slice(splitIdx + 1, splitIdx + 29)}`;
      }
    }
    this.barkOffsetX = offsetX;
    this.barkOffsetY = offsetY;
    this.barkBox.removeChildren();
    const txt = new Text({
      text: line,
      style: new TextStyle({
        fontFamily: '"Courier New", monospace',
        fontSize: 7,
        fontWeight: "bold",
        fill: 0x261a12,
        lineHeight: 9,
      }),
    });
    txt.resolution = 2;
    const w = Math.min(154, Math.ceil(txt.width) + 12);
    this.barkHalfWidth = Math.ceil(w / 2);
    const h = Math.ceil(txt.height) + 6;
    const bg = new Graphics();
    bg.roundRect(-w / 2, -h, w, h, 3).fill({ color: 0xfff8eb, alpha: 0.96 }).stroke({ color: 0x4a2f1d, width: 1 });
    bg.poly([-2, 0, 2, 0, 0, 3]).fill({ color: 0x4a2f1d });
    txt.x = Math.round(-txt.width / 2);
    txt.y = -h + 3;
    this.barkBox.addChild(bg, txt);
    this.barkBox.visible = true;
    this.barkBox.x = this.clampBarkX();
    this.barkBox.y = Math.round(Math.max(28, this.y - 50 + this.barkOffsetY));
    this.barkTimer = 4.0;
    this.facing = "SE";
    return raw;
  }

  faceToward(tx: number, ty: number): void {
    this.facing = this.facingFromVector(tx - this.x, ty - this.y);
  }

  private facingFromVector(dx: number, dy: number): Facing4 {
    if (dx >= 0 && dy >= 0) return "SE";
    if (dx < 0 && dy >= 0) return "SW";
    if (dx < 0 && dy < 0) return "NW";
    return "NE";
  }

  moveDirect(dx: number, dy: number, dt: number, clampFn: (nx: number, ny: number) => Point2): void {
    if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return;
    this.path = [];
    this.working = false;
    this.setSeated(false);
    this.arrivalFacing = null;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    this.facing = this.facingFromVector(ux, uy);
    const [nx, ny] = clampFn(this.x + ux * this.speed * dt, this.y + uy * this.speed * dt);
    this.setPosition(nx, ny);
    this.animTime += dt;
    const col = 2 + (Math.floor(this.animTime * 7.5) % 4);
    this.sprite.texture = this.frames[ROW_INDEX[this.facing]][col];
  }

  update(dt: number): void {
    this.animTime += dt;

    if (this.barkTimer > 0) {
      this.barkTimer = Math.max(0, this.barkTimer - dt);
      this.barkBox.visible = this.barkTimer > 0;
      this.barkBox.alpha = Math.min(1, this.barkTimer * 2);
    }

    // Patrol logic for neighborhood NPCs
    if (this.patrol.length >= 2 && this.path.length === 0 && this.barkTimer <= 0) {
      this.patrolPause += dt;
      if (this.patrolPause >= 2.6) {
        this.patrolPause = 0;
        this.path = [this.patrol[this.patrolIdx]];
        this.patrolIdx = (this.patrolIdx + 1) % this.patrol.length;
      }
    }

    let moving = false;
    if (this.path.length > 0 && this.barkTimer <= 0) {
      const [tx, ty] = this.path[0];
      const dx = tx - this.x;
      const dy = ty - this.y;
      const dist = Math.hypot(dx, dy);
      const step = this.speed * dt;
      if (dist <= Math.max(1.5, step)) {
        this.setPosition(tx, ty);
        this.path.shift();
        if (this.path.length === 0) {
          if (this.arrivalFacing) this.facing = this.arrivalFacing;
          this.working = this.arrivalWorking;
          this.setSeated(this.arrivalSeated);
          this.arrivalFacing = null;
        }
      } else {
        this.facing = this.facingFromVector(dx, dy);
        this.setPosition(this.x + (dx / dist) * step, this.y + (dy / dist) * step);
        moving = true;
      }
    }

    const row = ROW_INDEX[this.facing];
    this.sprite.scale.set(1.0, 1.0);
    if (moving) {
      this.sprite.anchor.set(0.5, 45 / CELL_H);
      const col = 2 + (Math.floor(this.animTime * 7.5) % 4);
      this.sprite.texture = this.frames[row][col];
      this.sprite.y = 0;
    } else if (this.seated) {
      // True seated upper-body sprite tucked cleanly into the desk chair
      this.sprite.anchor.set(0.5, 1.0);
      const cycle = this.working ? Math.floor(this.animTime * 5.0) % 2 : 0;
      const col = this.working ? (cycle === 0 ? 0 : 1) : ((this.animTime + this.blinkOffset) % 3.6 > 3.44 ? 1 : 0);
      this.sprite.texture = this.seatedFrames[row][col];
      this.sprite.y = -4 + (this.working && cycle === 1 ? -1 : 0);
    } else if (this.working) {
      this.sprite.anchor.set(0.5, 45 / CELL_H);
      const cycle = Math.floor(this.animTime * 5.0) % 2;
      this.sprite.texture = this.frames[row][cycle === 0 ? 0 : 1];
      this.sprite.y = cycle === 0 ? 0 : -1;
    } else {
      this.sprite.anchor.set(0.5, 45 / CELL_H);
      const t = (this.animTime + this.blinkOffset) % 3.6;
      const col = t > 3.44 ? 1 : 0;
      this.sprite.texture = this.frames[row][col];
      this.sprite.y = 0;
    }

    if (this.cuePin.visible) {
      this.cuePin.y = -42 + Math.round(Math.sin(this.animTime * 3.2) * 1.4);
    }
  }
}
