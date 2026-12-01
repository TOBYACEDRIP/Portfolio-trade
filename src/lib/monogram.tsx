import { ImageResponse } from "next/og";
import { LOGO_PATH, LOGO_VIEWBOX } from "@/components/layout/logoPath";

/** The TA monogram in white on a navy tile — favicon, touch icon and PWA icons. */
export async function renderMonogram(px: number) {
  const [, , vw, vh] = LOGO_VIEWBOX.split(" ").map(Number);
  const h = Math.round(px * 0.72);
  const w = Math.round((h * vw) / vh);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#101D36",
          borderRadius: px >= 128 ? 0 : Math.round(px * 0.22),
        }}
      >
        <svg width={w} height={h} viewBox={LOGO_VIEWBOX}>
          <path fill="#FFFFFF" fillRule="evenodd" d={LOGO_PATH} />
        </svg>
      </div>
    ),
    { width: px, height: px },
  );
}
