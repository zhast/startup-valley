import type { Container } from "pixi.js";
import { computeCoverProjection } from "./sceneDirector";

/**
 * Smooth pixel-snapped isometric camera + mouse/touch drag pan controller
 * clamped cleanly inside the locked 640x360 virtual diorama bounds.
 */
export class DioramaCamera {
  camX: number;
  camY: number;
  panOffsetX = 0;
  panOffsetY = 0;
  zoomTarget = 1.0;
  zoomCurrent = 1.0;
  private tourTarget: { x: number; y: number; zoom: number } | null = null;

  private draggingPan = false;
  private dragStartX = 0;
  private dragStartY = 0;
  dragMoved = false;

  constructor(
    private readonly virtualW: number,
    private readonly virtualH: number,
  ) {
    this.camX = virtualW / 2;
    this.camY = virtualH / 2;
  }

  attachPointerPan(canvas: HTMLCanvasElement, isPaused: () => boolean): void {
    canvas.addEventListener("pointerdown", (e) => {
      if (isPaused()) return;
      this.draggingPan = true;
      this.dragMoved = false;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
    });
    window.addEventListener("pointermove", (e) => {
      if (!this.draggingPan || isPaused()) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      const dragThreshold = e.pointerType === "touch" ? 12 : 6;
      if (!this.dragMoved && Math.hypot(dx, dy) > dragThreshold) this.dragMoved = true;
      if (this.dragMoved) {
        const rect = canvas.getBoundingClientRect();
        const proj = computeCoverProjection(rect, this.virtualW, this.virtualH);
        const invScale = 1 / Math.max(0.01, proj.scale * Math.max(1, this.zoomCurrent));
        this.panOffsetX = Math.max(-240, Math.min(240, this.panOffsetX - dx * invScale));
        this.panOffsetY = Math.max(-140, Math.min(140, this.panOffsetY - dy * invScale));
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
      }
    });
    window.addEventListener("pointerup", () => {
      this.draggingPan = false;
    });
  }

  resetPan(): void {
    this.panOffsetX = 0;
    this.panOffsetY = 0;
  }

  dampPan(): void {
    this.panOffsetX *= 0.85;
    this.panOffsetY *= 0.85;
  }

  toggleZoom(): number {
    this.zoomTarget = this.zoomTarget > 1.05 ? 1.0 : 1.5;
    return this.zoomTarget;
  }

  setZoom(z: number): void {
    this.zoomTarget = Math.max(1.0, Math.min(2.0, z));
  }

  focusPoint(x: number, y: number, zoom = 1.5): void {
    this.tourTarget = null;
    this.resetPan();
    this.camX = x;
    this.camY = y;
    this.zoomTarget = zoom;
  }

  setTourTarget(x: number, y: number, zoom = 1.48): void {
    this.resetPan();
    this.tourTarget = { x, y, zoom };
    this.zoomTarget = Math.max(1.0, Math.min(2.0, zoom));
  }

  clearTourTarget(restoreZoom = 1.0): void {
    this.tourTarget = null;
    this.zoomTarget = restoreZoom;
  }

  isTourActive(): boolean {
    return this.tourTarget !== null;
  }

  snapTo(root: Container, x: number, y: number): void {
    const halfW = this.virtualW / 2 / this.zoomCurrent;
    const halfH = this.virtualH / 2 / this.zoomCurrent;
    this.camX = Math.max(halfW, Math.min(this.virtualW - halfW, x));
    this.camY = Math.max(halfH, Math.min(this.virtualH - halfH, y - 16));
    this.apply(root);
  }

  update(root: Container, targetXIn: number, targetYIn: number, dt: number): void {
    this.zoomCurrent += (this.zoomTarget - this.zoomCurrent) * Math.min(1, dt * 8);
    const halfW = this.virtualW / 2 / this.zoomCurrent;
    const halfH = this.virtualH / 2 / this.zoomCurrent;
    const desiredX = this.tourTarget ? this.tourTarget.x : targetXIn + this.panOffsetX;
    const desiredY = this.tourTarget ? this.tourTarget.y : targetYIn - 16 + this.panOffsetY;
    const tx = Math.max(halfW, Math.min(this.virtualW - halfW, desiredX));
    const ty = Math.max(halfH, Math.min(this.virtualH - halfH, desiredY));
    const speed = this.tourTarget ? 5.2 : 7;
    this.camX += (tx - this.camX) * Math.min(1, dt * speed);
    this.camY += (ty - this.camY) * Math.min(1, dt * speed);
    this.apply(root);
  }

  private apply(root: Container): void {
    root.scale.set(this.zoomCurrent);
    root.x = Math.round(this.virtualW / 2 - this.camX * this.zoomCurrent);
    root.y = Math.round(this.virtualH / 2 - this.camY * this.zoomCurrent);
  }
}
