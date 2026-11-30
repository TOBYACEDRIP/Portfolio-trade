import { renderOgImage, ogSize } from "@/lib/og";

export const alt = "TheTobyAce — Lot Size Calculator";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({ eyebrow: "Trading tools", title: "Lot Size Calculator" });
}
