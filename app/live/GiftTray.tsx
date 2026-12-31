"use client";
import { useState } from "react";
import { GIFTS, balanceText, money, type Gift } from "@/lib/gifts";
import { Sheet } from "./LiveStage";

export const Coin = ({ size = 18 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="lv-coin">
    <defs>
      <linearGradient id="gzcoin" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffe08a" />
        <stop offset="1" stopColor="#f5a524" />
      </linearGradient>
    </defs>
    <circle cx="12" cy="12" r="10.5" fill="url(#gzcoin)" stroke="#d98a0b" strokeWidth="1" />
    <path d="M15.6 9.2A4.2 4.2 0 1 0 16.2 13h-3.6" fill="none" stroke="#9a5b00" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

// The gift tray: pick a gift and send it from your Goozio balance. Money can't be added yet
// (needs Stripe), so for now the tray shows the gifts and says gifts are coming soon.
export default function GiftTray({ balance, onSend, onClose, open = true }: { balance: number; onSend?: (g: Gift) => void; onClose: () => void; open?: boolean }) {
  const [sel, setSel] = useState<Gift | null>(GIFTS[0]);
  const [note, setNote] = useState<string | null>(null);
  if (!open) return null;
  return (
    <Sheet onClose={onClose}>
      <div className="lv-tray-top">
        <h3>Send a gift</h3>
        <button type="button" className="lv-coins" onClick={() => setNote("Gifts are coming soon.")}>
          {balanceText(balance)} <span>Add money</span>
        </button>
      </div>
      <div className="lv-tray">
        {GIFTS.map((g) => (
          <button type="button" key={g.id} className={sel?.id === g.id ? "on" : ""} onClick={() => setSel(g)} aria-pressed={sel?.id === g.id}>
            <i>{g.icon}</i>
            <b>{g.name}</b>
            <small>{money(g.usd)}</small>
          </button>
        ))}
      </div>
      {note && <p className="lv-tray-note">{note}</p>}
      <button
        type="button"
        className="lv-go"
        disabled={!sel}
        onClick={() => {
          if (!sel) return;
          if (!onSend || balance < sel.usd) return setNote(onSend ? "Add money to send this gift." : "Gifts are coming soon.");
          onSend(sel);
        }}
      >
        {sel ? `Send ${sel.name} · ${money(sel.usd)}` : "Pick a gift"}
      </button>
      <p className="lv-tray-fine">Hosts earn from the gifts they receive. Your balance can only be used for gifts on Goozio.</p>
    </Sheet>
  );
}
