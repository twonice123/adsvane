"use client";

// The row at the very bottom of the camera: CAMERA or LIVE.
export default function Modes({ on, onCamera, onLive }: { on: "camera" | "live"; onCamera?: () => void; onLive?: () => void }) {
  return (
    <div className="lv-modes" role="tablist" aria-label="Camera mode">
      <button type="button" role="tab" aria-selected={on === "camera"} className={on === "camera" ? "on" : ""} onClick={on === "camera" ? undefined : onCamera}>CAMERA</button>
      <button type="button" role="tab" aria-selected={on === "live"} className={on === "live" ? "on" : ""} onClick={on === "live" ? undefined : onLive}>LIVE</button>
    </div>
  );
}

