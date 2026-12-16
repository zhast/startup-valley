import { Container, Graphics, Text, TextStyle } from "pixi.js";
import { computeStaggeredBubblePos } from "./sceneDirector";

export type BubbleKind = "design" | "code" | "art" | "hype" | "bug" | "ship" | "heart";

const BUBBLE_COLORS: Record<BubbleKind, { bg: number; border: number; label: string }> = {
  design: { bg: 0x3b7a75, border: 0x1d3f3c, label: "+Design" },
  code:   { bg: 0x3f6594, border: 0x1d324d, label: "+Code" },
  art:    { bg: 0xc97b3a, border: 0x5c3314, label: "+Art" },
  hype:   { bg: 0xb85334, border: 0x592214, label: "+Hype" },
  bug:    { bg: 0x993535, border: 0x451414, label: "Bug!" },
  ship:   { bg: 0xd99b26, border: 0x5c3c09, label: "SHIPPED!" },
  heart:  { bg: 0xd45b74, border: 0x6b1d30, label: "♥" },
};

interface ActiveBubble {
  node: Container;
  age: number;
  life: number;
  startY: number;
}

const STYLE = new TextStyle({
  fontFamily: '"Courier New", monospace',
  fontSize: 7,
  fontWeight: "bold",
  fill: 0xfff8eb,
});

export class TycoonBubbles {
  readonly layer = new Container();
  private active: ActiveBubble[] = [];
  onSpawn?: (kind: BubbleKind) => void;

  spawn(x: number, y: number, kind: BubbleKind, customText?: string, silent = false): void {
    const spec = BUBBLE_COLORS[kind];
    const node = new Container();
    const txt = new Text({ text: customText ?? spec.label, style: STYLE });
    txt.resolution = 2;
    const padX = 4;
    const w = Math.ceil(txt.width) + padX * 2;
    const h = 11;

    const pill = new Graphics();
    pill.roundRect(-w / 2, -h, w, h, 3).fill({ color: spec.bg, alpha: 0.94 }).stroke({ color: spec.border, width: 1 });
    txt.x = Math.round(-txt.width / 2);
    txt.y = -h + 1;

    node.addChild(pill, txt);
    const existingPts = this.active.map((b) => ({ x: b.node.x, y: b.node.y }));
    const pos = computeStaggeredBubblePos(x, y, existingPts, 32);
    node.x = pos.x;
    node.y = pos.y;
    this.layer.addChild(node);
    this.active.push({ node, age: 0, life: 1.75, startY: pos.y });
    if (!silent) this.onSpawn?.(kind);
  }

  update(dt: number): void {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const b = this.active[i];
      b.age += dt;
      const t = b.age / b.life;
      if (t >= 1) {
        this.layer.removeChild(b.node);
        b.node.destroy({ children: true });
        this.active.splice(i, 1);
        continue;
      }
      b.node.y = Math.round(b.startY - t * 22);
      b.node.alpha = t < 0.72 ? 1 : Math.max(0, 1 - (t - 0.72) / 0.28);
    }
  }

  clear(): void {
    for (const b of this.active) {
      this.layer.removeChild(b.node);
      b.node.destroy({ children: true });
    }
    this.active = [];
  }
}
