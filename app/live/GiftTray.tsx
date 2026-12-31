"use client";
import { useEffect, useRef, useState } from "react";
import { COIN_PACKS, GIFTS, coinText, money, packFor, packPrice, type Gift } from "@/lib/gifts";
import Coin from "./Coin";
import GiftIcon from "./GiftIcon";

// The gift tray: each gift costs coins. Tap a gift, then Send. Not enough coins opens Recharge,
// with the pack that covers the gift picked. Coins can't be bought yet (needs Stripe).
export default function GiftTray({ balance, onSend, onClose, open = true, start }: { balance: number; onSend?: (g: Gift) => void; onClose: () => void; open?: boolean; start?: string }) {
  const [sel, setSel] = useState<Gift | null>(GIFTS.find((g) => g.id === start) ?? null);
  const [recharge, setRecharge] = useState<number | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => {
    grid.current?.querySelector(".on")?.scrollIntoView({ block: "center" });
  }, []);
  if (!open) return null;
  const send = (g: Gift) => {
    if (!onSend || balance < g.coins) return setRecharge(packFor(g.coins - balance));
    onSend(g);
  };
  return (
    <>
      <div className="lv-sheet-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className="lv-gt" role="dialog" aria-modal="true" aria-label="Gifts">
          <div className="lv-gt-grid" ref={grid}>
            {GIFTS.map((g) => (
              <button type="button" key={g.id} className={sel?.id === g.id ? "on" : ""} onClick={() => setSel(g)} aria-pressed={sel?.id === g.id}>
                <GiftIcon gift={g} />
                {sel?.id !== g.id && <b>{g.name}</b>}
                <small>
                  <Coin size={14} />
                  {coinText(g.coins)}
                </small>
                {sel?.id === g.id && (
                  <span
                    role="button"
                    tabIndex={0}
                    className="lv-gt-send"
                    onClick={(e) => {
                      e.stopPropagation();
                      send(g);
                    }}
                  >
                    Send
                  </span>
                )}
              </button>
            ))}
          </div>
          <div className="lv-gt-bar">
            <b>Gifts</b>
            <button type="button" className="lv-gt-bal" onClick={() => setRecharge(sel ? packFor(Math.max(sel.coins - balance, 1)) : COIN_PACKS[1])}>
              <Coin size={18} />
              {coinText(balance)}
              <span aria-hidden="true">›</span>
            </button>
          </div>
        </div>
      </div>
      {recharge !== null && <Recharge pick={recharge} onClose={() => setRecharge(null)} />}
    </>
  );
}

// Buy coins: packs show coins big and the dollar price small, plus Custom for bigger amounts.
export function Recharge({ pick, onClose }: { pick: number; onClose: () => void }) {
  const [on, setOn] = useState<number | "custom">(pick);
  const [note, setNote] = useState<string | null>(null);
  return (
    <div className="lv-sheet-back lv-top" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="lv-sheet lv-rc" role="dialog" aria-modal="true" aria-label="Recharge">
        <div className="lv-grab" />
        <h3>Recharge</h3>
        <div className="lv-rc-grid">
          {COIN_PACKS.map((p) => (
            <button type="button" key={p} className={on === p ? "on" : ""} onClick={() => setOn(p)} aria-pressed={on === p}>
              <b>
                <Coin size={20} />
                {coinText(p)}
              </b>
              <small>{money(packPrice(p))}</small>
            </button>
          ))}
          <button type="button" className={on === "custom" ? "on" : ""} onClick={() => setOn("custom")} aria-pressed={on === "custom"}>
            <b className="lv-rc-custom">Custom</b>
            <small>Larger amounts</small>
          </button>
        </div>
        <p className="lv-tray-fine">Coins can only be used for gifts on Goozio. Hosts earn from the gifts they receive.</p>
        {note && <p className="lv-tray-note">{note}</p>}
        <button type="button" className="lv-go" onClick={() => setNote("Buying coins is coming soon.")}>
          Recharge{on !== "custom" ? ` · ${money(packPrice(on))}` : ""}
        </button>
      </div>
    </div>
  );
}
