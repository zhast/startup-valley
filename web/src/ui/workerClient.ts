/* eslint-disable @typescript-eslint/no-explicit-any */
import type { StartupValleyWorkerBridge } from "../bridge";

export interface WorkerResponseEnvelope {
  kind: "response" | "event";
  id?: string;
  ok?: boolean;
  result?: any;
  error?: { code?: string; message?: string } | string;
}

export interface StartProjectParams {
  topicId: string;
  typeId: string;
  staffIds: string[];
  pricePercent?: number;
  marketing?: string;
  engine?: string;
  focus?: string;
  audience?: string;
  size?: string;
}

export class OfflineWorkerClient {
  private bridge: StartupValleyWorkerBridge;
  private reqCounter = 0;
  private inflight = new Map<string, { resolve: (v: any) => void; reject: (e: Error) => void }>();

  constructor() {
    if (!window.StartupValleyWorker) {
      throw new Error("StartupValleyWorker bridge not loaded. Ensure bridge.js is included before main.ts.");
    }
    this.bridge = window.StartupValleyWorker;
    this.bridge.onMessage((raw) => {
      try {
        const msg = JSON.parse(raw) as WorkerResponseEnvelope;
        if (msg.kind === "response" && msg.id && this.inflight.has(msg.id)) {
          const entry = this.inflight.get(msg.id)!;
          this.inflight.delete(msg.id);
          if (msg.ok) entry.resolve(msg.result);
          else {
            const errTxt = typeof msg.error === "string" ? msg.error : msg.error?.message || "Worker request failed";
            entry.reject(new Error(errTxt));
          }
        }
      } catch (err) {
        console.error("Failed parsing worker message:", err);
      }
    });
  }

  async start(): Promise<void> {
    await this.bridge.start();
  }

  call<T = any>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    const id = `web-${++this.reqCounter}`;
    const payload = JSON.stringify({ kind: "request", id, method, params });
    return new Promise<T>((resolve, reject) => {
      this.inflight.set(id, { resolve, reject });
      try {
        this.bridge.request(payload);
      } catch (err) {
        this.inflight.delete(id);
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
  }

  bootstrap(): Promise<any> {
    return this.call("bootstrap");
  }

  hire(employeeId: string): Promise<any> {
    return this.call("hiring.complete", { employeeId });
  }

  startProject(
    topicOrParams: string | StartProjectParams,
    typeId?: string,
    staffIds?: string[],
  ): Promise<any> {
    if (typeof topicOrParams === "string") {
      return this.call("tycoon.start", { topicId: topicOrParams, typeId, staffIds });
    }
    const payload: Record<string, unknown> = {
      topicId: topicOrParams.topicId,
      typeId: topicOrParams.typeId,
      staffIds: topicOrParams.staffIds,
    };
    if (topicOrParams.pricePercent !== undefined) payload.pricePercent = topicOrParams.pricePercent;
    if (topicOrParams.marketing) payload.marketing = topicOrParams.marketing;
    if (topicOrParams.engine) payload.engine = topicOrParams.engine;
    if (topicOrParams.focus) payload.focus = topicOrParams.focus;
    if (topicOrParams.audience) payload.audience = topicOrParams.audience;
    if (topicOrParams.size) payload.size = topicOrParams.size;
    return this.call("tycoon.start", payload);
  }

  releaseProject(productId: string): Promise<any> {
    return this.call("tycoon.release", { productId });
  }

  setDayPlan(stat: string): Promise<any> {
    return this.call("tycoon.setDayPlan", { stat });
  }

  fixBugs(): Promise<any> {
    return this.call("tycoon.fixBugs");
  }

  playtest(): Promise<any> {
    return this.call("tycoon.playtest");
  }

  addFeature(): Promise<any> {
    return this.call("tycoon.addFeature");
  }

  showPressDemo(): Promise<any> {
    return this.call("tycoon.showPressDemo");
  }

  crunch(): Promise<any> {
    return this.call("tycoon.crunch");
  }

  researchSpike(): Promise<any> {
    return this.call("tycoon.researchSpike");
  }

  pivot(topicId: string, typeId: string): Promise<any> {
    return this.call("tycoon.pivot", { topicId, typeId });
  }

  earlyAccess(): Promise<any> {
    return this.call("tycoon.earlyAccess");
  }

  slipDay(): Promise<any> {
    return this.call("tycoon.slipDay");
  }

  cancelBuild(): Promise<any> {
    return this.call("tycoon.cancelBuild");
  }

  salePrice(productId: string, pricePercent: number): Promise<any> {
    return this.call("tycoon.salePrice", { productId, pricePercent });
  }

  setPace(staffId: string, pace: "full" | "part"): Promise<any> {
    return this.call("tycoon.setPace", { staffId, pace });
  }

  giveRaise(staffId: string): Promise<any> {
    return this.call("tycoon.giveRaise", { staffId });
  }

  offerProfitShare(staffId: string): Promise<any> {
    return this.call("tycoon.offerProfitShare", { staffId });
  }

  acceptContract(): Promise<any> {
    return this.call("tycoon.acceptContract");
  }

  train(staffId: string, stat: string): Promise<any> {
    return this.call("tycoon.train", { staffId, stat });
  }

  patch(productId: string): Promise<any> {
    return this.call("tycoon.patch", { productId });
  }

  sequel(productId: string): Promise<any> {
    return this.call("tycoon.sequel", { productId });
  }

  award(productId: string): Promise<any> {
    return this.call("tycoon.award", { productId });
  }

  port(productId: string): Promise<any> {
    return this.call("tycoon.port", { productId });
  }

  localize(productId: string): Promise<any> {
    return this.call("tycoon.localize", { productId });
  }

  makeTrailer(productId: string): Promise<any> {
    return this.call("tycoon.makeTrailer", { productId });
  }

  writeDiary(productId: string): Promise<any> {
    return this.call("tycoon.writeDiary", { productId });
  }

  research(kind: "topic" | "type", id: string): Promise<any> {
    return this.call("tycoon.research", { kind, id });
  }

  buyEngine(id: string): Promise<any> {
    return this.call("tycoon.buyEngine", { id });
  }

  buyUpgrade(id: string): Promise<any> {
    return this.call("tycoon.buyUpgrade", { id });
  }

  expandOffice(): Promise<any> {
    return this.call("tycoon.expandOffice");
  }

  takeTownDay(): Promise<any> {
    return this.call("tycoon.takeTownDay");
  }

  bookBooth(): Promise<any> {
    return this.call("tycoon.bookBooth");
  }

  signPublisher(): Promise<any> {
    return this.call("tycoon.signPublisher");
  }

  takeLoan(): Promise<any> {
    return this.call("tycoon.takeLoan");
  }

  listCatalog(productId: string): Promise<any> {
    return this.call("tycoon.listCatalog", { productId });
  }

  delistCatalog(): Promise<any> {
    return this.call("tycoon.delistCatalog");
  }

  setClock(day: number, minuteOfDay: number, speed: number): Promise<any> {
    return this.call("clock.set", { day, minuteOfDay, speed });
  }

  endDay(day: number): Promise<any> {
    return this.call("day.end", { day });
  }

  newCompany(): Promise<any> {
    return this.call("game.new", { confirmed: true });
  }
}
