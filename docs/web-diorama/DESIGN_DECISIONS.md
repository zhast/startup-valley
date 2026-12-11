# Startup Valley (Web PixiJS 8) — Architecture & Art Pipeline Decisions

## Why This Architecture Matches `@Cayden970207`'s Look
1. **True 2:1 Isometric Cutaway Diorama (`26.5°` diagonal axes)** instead of a flat orthogonal 32×32 tile box: every studio tier opens continuously through sliding shoji doors straight onto an elevated coastal cedar *engawa* deck on stilts overlooking the sea.
2. **Scene-First Pre-Rendered Layered Plates (Zero Sticker Collage)**:
   - Master plates (`1344×756` native 2× pixel blocks from `gemini-nano-banana-3`) are downsampled exactly 2× to `672×378` and center-cropped to a **locked `640×360` pixel canvas** (exact 2× integer scale to `1280×720`, zero mixels, zero non-integer stretching).
   - **No 32-color palette crunch**: preserves Nano Banana 3's rich natural ~150–250 atmospheric color palette, warm sunlight bounce, and baked ambient occlusion.
3. **16px Vertical Strip Diagonal Occluder Slicing (`tools/build_web_dioramas.py`)**:
   - Cutting diagonal foreground railings, cutaway shoji walls, coffee counters, and tables into 16px vertical strips—each assigned its exact bottom `zY` baseline—makes 2:1 isometric walk-behind Y-sort occlusion mathematically seamless along arbitrary diagonal angles (59 slices in Tier 1, 48 slices in Tier 2).
4. **In-Context Image-to-Image Diff Upgrades**:
   - Earned upgrades (sleeping ginger cat on zabuton, retro wooden arcade cabinets, walnut devkit & golden award trophy pedestal) are generated directly on top of the master diorama plate and diff-extracted with `binary_fill_holes` + 1px baked floor shadow margin—so unlocked props blend with **0px seam and 100% shared lighting**.
5. **Offline Browser Runtime Reuse (Zero Duplicated Tycoon Rules)**:
   - The PixiJS 8 frontend (`web/src/engine/` + `web/src/ui/`) talks strictly to the existing `web/src/bridge.ts` + `web/src/worker.ts` OPFS SAHPool SQLite WASM Worker powered by `harness/`.
   - Verified zero console/page errors and full OPFS SQLite persistence across full page reload (`tools/playtest_web_diorama.mjs`).
