/* eslint-disable @typescript-eslint/no-explicit-any */
import type { StartupValleyWorkerBridge } from "../bridge";

export interface WorkerResponseEnvelope {
  kind: "response" | "event";
  id?: string;
  ok?: boolean;
  result?: any;
  error?: { code?: string; message?: string };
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

  startProject(topicId: string, typeId: string, staffIds: string[]): Promise<any> {
    return this.call("tycoon.start", { topicId, typeId, staffIds });
  }

  releaseProject(productId: string): Promise<any> {
    return this.call("tycoon.release", { productId });
  }

  buyUpgrade(id: string): Promise<any> {
    return this.call("tycoon.buyUpgrade", { id });
  }

  expandOffice(): Promise<any> {
    return this.call("tycoon.expandOffice");
  }

  endDay(day: number): Promise<any> {
    return this.call("day.end", { day });
  }

  newCompany(): Promise<any> {
    return this.call("game.new", { confirmed: true });
  }
}
