import { Assets, Container, Graphics, Rectangle, Sprite, Text, TextStyle, Texture } from "pixi.js";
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

export class CharacterActor {
  readonly id: string;
  readonly name: string;
  readonly root = new Container();
  private readonly sprite: Sprite;
  private readonly shadow: Graphics;
  private readonly barkBox = new Container();
  private readonly cuePin = new Container();
  private frames: Texture[][] = [];

  x = 0;
  y = 0;
  facing: Facing4 = "SE";
  working = false;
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

  private constructor(id: string, name: string, frames: Texture[][], onClick?: () => void) {
    this.id = id;
    this.name = name;
    this.frames = frames;
    this.blinkOffset = (id.charCodeAt(0) * 0.73) % 4.0;

    // Soft translucent elliptical contact shadow right beneath feet
    this.shadow = new Graphics();
    this.shadow.ellipse(0, 0, 8, 3.5).fill({ color: 0x1c1410, alpha: 0.34 });
    this.root.addChild(this.shadow);

    this.sprite = new Sprite(frames[0][0]);
    this.sprite.anchor.set(0.5, 45 / CELL_H);
    this.sprite.roundPixels = true;
    this.root.addChild(this.sprite);

    // Subtle Cayden-style 12x11 mini icon cue above head when working or chatting
    this.cuePin.y = -42;
    this.cuePin.visible = false;
    this.root.addChild(this.cuePin);

    this.barkBox.y = -44;
    this.barkBox.visible = false;
    this.root.addChild(this.barkBox);

    if (onClick) {
      this.root.eventMode = "static";
      this.root.cursor = "pointer";
      this.root.hitArea = new Rectangle(-12, -40, 24, 42);
      this.root.on("pointerdown", (ev) => {
        ev.stopPropagation();
        onClick();
      });
    }
  }

  static async load(id: string, name: string, spriteUrl: string, onClick?: () => void): Promise<CharacterActor> {
    const baseTex = await Assets.load<Texture>(spriteUrl);
    baseTex.source.scaleMode = "nearest";
    const frames: Texture[][] = [];
    for (let r = 0; r < 4; r++) {
      const row: Texture[] = [];
      for (let c = 0; c < 6; c++) {
        const t = new Texture({
          source: baseTex.source,
          frame: new Rectangle(c * CELL_W, r * CELL_H, CELL_W, CELL_H),
        });
        row.push(t);
      }
      frames.push(row);
    }
    return new CharacterActor(id, name, frames, onClick);
  }

  setPosition(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.root.x = Math.round(x);
    this.root.y = Math.round(y);
    this.root.zIndex = Math.round(y);
  }

  setPath(points: Point2[]): void {
    this.path = points.slice();
    this.working = false;
  }

  clearPath(): void {
    this.path = [];
  }

  isMoving(): boolean {
    return this.path.length > 0;
  }

  setPatrol(points: Point2[], barks: string[]): void {
    this.patrol = points;
    this.barks = barks;
    this.patrolIdx = points.length > 1 ? 1 : 0;
    this.speed = 32;
  }

  setMiniCue(symbol: string | null, accent = 0x3b7a75): void {
    this.cuePin.removeChildren();
    if (!symbol) {
      this.cuePin.visible = false;
      return;
    }
    const bg = new Graphics();
    bg.roundRect(-7, -10, 14, 10, 2).fill({ color: 0xfff8eb, alpha: 0.94 }).stroke({ color: 0x3a2618, width: 1 });
    bg.poly([-2, 0, 2, 0, 0, 2]).fill({ color: 0x3a2618 });
    const dot = new Graphics();
    dot.rect(-4, -7, 8, 4).fill({ color: accent, alpha: 0.9 });
    this.cuePin.addChild(bg, dot);
    this.cuePin.visible = true;
  }

  triggerBark(customLine?: string): string {
    const line = customLine ?? (this.barks.length ? this.barks[this.barkIdx++ % this.barks.length] : `${this.name}: Cozy day at the seaside studio!`);
    this.barkBox.removeChildren();
    const txt = new Text({ text: line, style: BARK_STYLE });
    txt.resolution = 2;
    const w = Math.min(220, Math.ceil(txt.width) + 10);
    const h = 13;
    const bg = new Graphics();
    bg.roundRect(-w / 2, -h, w, h, 3).fill({ color: 0xfff8eb, alpha: 0.96 }).stroke({ color: 0x4a2f1d, width: 1 });
    bg.poly([-2, 0, 2, 0, 0, 3]).fill({ color: 0x4a2f1d });
    txt.x = Math.round(-txt.width / 2);
    txt.y = -h + 2;
    this.barkBox.addChild(bg, txt);
    this.barkBox.visible = true;
    this.barkTimer = 3.8;
    this.facing = "SE";
    return line;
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
      if (this.patrolPause >= 2.4) {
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
      } else {
        this.facing = this.facingFromVector(dx, dy);
        this.setPosition(this.x + (dx / dist) * step, this.y + (dy / dist) * step);
        moving = true;
      }
    }

    const row = ROW_INDEX[this.facing];
    if (moving) {
      const col = 2 + (Math.floor(this.animTime * 7.5) % 4);
      this.sprite.texture = this.frames[row][col];
      this.sprite.y = 0;
    } else if (this.working) {
      // Subtle rhythmic desk typing motion
      const cycle = Math.floor(this.animTime * 5.0) % 2;
      this.sprite.texture = this.frames[row][cycle === 0 ? 0 : 1];
      this.sprite.y = cycle === 0 ? 0 : -1;
    } else {
      // Periodic gentle blink (brief 160ms every 3.6s)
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
