import type { Gift } from "@/lib/gifts";

// A gift's picture: our own drawing when there is one, otherwise its emoji.
export default function GiftIcon({ gift }: { gift: Gift }) {
  return <i className="lv-gi">{gift.img ? <img src={gift.img} alt="" /> : gift.icon}</i>;
}
