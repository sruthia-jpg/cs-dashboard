import { CRITICALITY_HEX, NO_CRITICALITY_HEX, criticalityBand } from "@/lib/format";

/** The sheet's own "Renewal Criticality" label, with a dot in its colour band. */
export default function CriticalityBadge({ label }: { label: string }) {
  if (!label) return <span className="text-text/50">—</span>;
  const band = criticalityBand(label);
  const color = band ? CRITICALITY_HEX[band] : NO_CRITICALITY_HEX;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs" style={{ color }}>
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden />
      {label}
    </span>
  );
}
