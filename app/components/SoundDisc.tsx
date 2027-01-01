"use client";
// The round spinning record that stands for a video's sound (the business picture in the middle).
export default function SoundDisc({ pic, name, spin = true, small = false }: { pic: string | null; name: string; spin?: boolean; small?: boolean }) {
  return (
    <span className={`sdisc${small ? " sm" : ""}${spin ? " turn" : ""}`} aria-hidden="true">
      <span className="sdisc-in">
        {pic ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pic} alt="" />
        ) : (
          <b>{name.slice(0, 1).toUpperCase()}</b>
        )}
      </span>
    </span>
  );
}
