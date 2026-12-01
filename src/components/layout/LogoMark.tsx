import { LOGO_PATH, LOGO_VIEWBOX } from "./logoPath";

/** The TA monogram. Colour comes from `currentColor`, so it works on light and dark. */
export function LogoMark({ className = "", title }: { className?: string; title?: string }) {
  return (
    <svg viewBox={LOGO_VIEWBOX} className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} focusable="false">
      {title && <title>{title}</title>}
      <path fill="currentColor" fillRule="evenodd" d={LOGO_PATH} />
    </svg>
  );
}
