import { LogoMark } from "./LogoMark";

/** TheTobyAce logo: the TA monogram plus the name. */
export function Wordmark({ invert = false, className = "" }: { invert?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className={`h-9 w-auto shrink-0 ${invert ? "text-white" : "text-navy"}`} />
      <span className={`font-display text-[1.2rem] font-extrabold tracking-tight ${invert ? "text-white" : "text-navy"}`}>
        TheToby<span className={invert ? "text-sky" : "text-sky-deep"}>Ace</span>
      </span>
    </span>
  );
}
