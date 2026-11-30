import { renderOgImage, ogSize } from "@/lib/og";

export const alt = "TheTobyAce — Prop Firm Pass Calculator";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({ eyebrow: "Trading tools", title: "Prop Firm Pass Calculator" });
}
