import { renderOgImage, ogSize } from "@/lib/og";

export const alt = "TheTobyAce — Margin Calculator";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return renderOgImage({ eyebrow: "Trading tools", title: "Margin Calculator" });
}
