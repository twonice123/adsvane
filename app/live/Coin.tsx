// Goozio's own coin: a gold disc with a G.
export default function Coin({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" className="lv-coin">
      <defs>
        <linearGradient id="gzcoin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="1" stopColor="#f5a524" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="10.5" fill="url(#gzcoin)" stroke="#d98a0b" strokeWidth="1" />
      <circle cx="12" cy="12" r="7.6" fill="none" stroke="#fff3c4" strokeOpacity=".7" strokeWidth=".8" />
      <path d="M15.6 9.2A4.2 4.2 0 1 0 16.2 13h-3.6" fill="none" stroke="#9a5b00" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
