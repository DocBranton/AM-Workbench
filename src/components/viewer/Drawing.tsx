import type { Dimension } from "@/lib/cad/types";
import { cn } from "@/lib/cn";

export function Drawing({
  sheet,
  onSheet,
  dims,
  focus,
  onFocus,
  distribution,
  title,
}: {
  sheet: number;
  onSheet: (sheet: number) => void;
  dims: Dimension[];
  focus: string | null;
  onFocus: (id: string) => void;
  distribution: string;
  title: string;
}) {
  const hot = dims.filter((d) => d.sheet === sheet && d.box.w > 0);
  return (
    <div className="overflow-hidden rounded-md border border-line bg-bg-deep">
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <p className="font-display tracking-wide text-muted">Sheet {sheet} of 2</p>
        <div className="flex gap-2">
          <button type="button" className="min-h-11 px-3 text-sm" onClick={() => onSheet(1)} disabled={sheet === 1}>Previous</button>
          <button type="button" className="min-h-11 px-3 text-sm" onClick={() => onSheet(2)} disabled={sheet === 2}>Next</button>
        </div>
      </div>
      <svg viewBox="0 0 1000 640" className="h-auto w-full bg-[#f4f7fb] text-[#102033]">
        <rect x="16" y="16" width="968" height="608" fill="none" stroke="#1e3d5c" strokeWidth="2" />
        <rect x="28" y="28" width="944" height="584" fill="none" stroke="#8eabc4" />
        {sheet === 1 ? <SheetOne /> : <SheetTwo />}
        {hot.map((dim) => (
          <rect
            key={dim.id}
            x={dim.box.x}
            y={dim.box.y}
            width={dim.box.w}
            height={dim.box.h}
            fill={focus === dim.id ? "#2f9bff33" : "transparent"}
            stroke={focus === dim.id ? "#1a7ae0" : "transparent"}
            className="cursor-pointer"
            onClick={() => onFocus(dim.id)}
          />
        ))}
        <g transform="translate(620 450)">
          <rect width="340" height="150" fill="#f4f7fb" stroke="#102033" />
          <text x="12" y="28" fontSize="18" fontFamily="Rajdhani, sans-serif" fontWeight="700">{title.slice(0, 32).toUpperCase()}</text>
          <text x="12" y="52" fontSize="13">MATL {dims.length ? "SEE CALLOUT" : "—"} · UNITS mm</text>
          <text x="12" y="74" fontSize="13">DIST {distribution}</text>
          <text x="12" y="98" fontSize="13">SHEET {sheet} OF 2</text>
          <text x="12" y="124" fontSize="12" fill="#5c7388">Drawn by Wingman · check required</text>
        </g>
        <text x="40" y="56" fontSize="14" fontFamily="Rajdhani, sans-serif" letterSpacing="1.5">
          {distribution}
        </text>
      </svg>
      <p className={cn("px-3 py-2 text-sm text-muted")}>Select a dimension to highlight its callout. Guesses live on sheet 2.</p>
    </div>
  );
}

function SheetOne() {
  return (
    <g fill="none" stroke="#102033" strokeWidth="1.6">
      <text x="120" y="78" fill="#102033" stroke="none" fontSize="14">TOP VIEW</text>
      <rect x="120" y="110" width="340" height="120" />
      <circle cx="168" cy="146" r="10" />
      <circle cx="412" cy="146" r="10" />
      <circle cx="168" cy="194" r="10" />
      <circle cx="412" cy="194" r="10" />
      <line x1="120" y1="258" x2="460" y2="258" />
      <line x1="120" y1="250" x2="120" y2="266" />
      <line x1="460" y1="250" x2="460" y2="266" />
      <text x="250" y="276" fill="#102033" stroke="none" fontSize="13">100</text>
      <line x1="78" y1="110" x2="78" y2="230" />
      <text x="58" y="176" fill="#102033" stroke="none" fontSize="13">40</text>
      <text x="250" y="176" fill="#102033" stroke="none" fontSize="12">50</text>
      <text x="400" y="138" fill="#1a7ae0" stroke="none" fontSize="12">Ø6 H7</text>
      <text x="560" y="78" fill="#102033" stroke="none" fontSize="14">FRONT VIEW</text>
      <path d="M580 240 H860 V210 H820 V120 H740 V210 H620 V240 H580 Z" />
      <path d="M740 210 A40 40 0 0 1 820 210" />
      <line x1="580" y1="286" x2="680" y2="286" />
      <text x="600" y="304" fill="#102033" stroke="none" fontSize="13">3 THK</text>
      <line x1="900" y1="90" x2="900" y2="240" />
      <text x="910" y="170" fill="#102033" stroke="none" fontSize="13">25</text>
    </g>
  );
}

function SheetTwo() {
  return (
    <g fill="#102033" stroke="none" fontSize="16">
      <text x="72" y="80" fontSize="18" fontFamily="Rajdhani, sans-serif">NOTES</text>
      <text x="72" y="120">1. Remove burrs. Break sharp edges.</text>
      <text x="72" y="156">2. Countersink noted as CSK. Angle not printed.</text>
      <text x="72" y="210">3. CSK 82° — not on the drawing. Entered value stays labeled.</text>
      <text x="72" y="258">4. Fillet 1.5 at saddle root — not on the drawing. Guess.</text>
      <text x="72" y="310">5. General tolerance ±0.2 mm unless otherwise specified.</text>
      <text x="72" y="360">6. Ø6 H7 bore. A polymer print cannot hold this fit. Ream.</text>
      <text x="72" y="410" fill="#5c7388">Section A-A is the saddle centerline. Second reader logged on the confirm list.</text>
    </g>
  );
}
