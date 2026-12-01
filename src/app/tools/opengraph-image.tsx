import { renderOgImage, ogSize } from "@/lib/og";

export const alt = "TheTobyAce — Lot size, margin & prop firm calculators.";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({ eyebrow: "Trading tools", title: "Lot size, margin & prop firm calculators." });
}
