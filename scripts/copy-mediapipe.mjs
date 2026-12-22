// Copies the face/background tracking engine (MediaPipe, Apache-2.0) into public/mp so the
// camera filters load it from our own site. Runs after npm install (also on Vercel).
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
const src = "node_modules/@mediapipe/tasks-vision/wasm";
const dst = "public/mp/wasm";
if (existsSync(src)) {
  mkdirSync(dst, { recursive: true });
  for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) copyFileSync(`${src}/${f}`, `${dst}/${f}`);
}
