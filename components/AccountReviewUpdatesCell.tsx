"use client";

import { useEffect, useRef } from "react";
import { DatedUpdate } from "@/lib/types";
import { formatDate } from "@/lib/format";

export default function AccountReviewUpdatesCell({ updates }: { updates: DatedUpdate[] }) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (detailsRef.current && !detailsRef.current.contains(e.target as Node)) {
        detailsRef.current.open = false;
      }
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  const [latest, ...rest] = updates;

  if (!latest) {
    return <span className="text-text/40">—</span>;
  }

  return (
    <details ref={detailsRef} className="relative w-64" onClick={(e) => e.stopPropagation()}>
      <summary className="flex cursor-pointer select-none items-start gap-1.5 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0 flex-1 truncate">
          {latest.date && <span className="text-text/50 num">{formatDate(latest.date)}</span>} {latest.text}
        </div>
        {rest.length > 0 && (
          <span className="shrink-0 whitespace-nowrap text-xs text-accent hover:underline">+{rest.length} more</span>
        )}
      </summary>
      {rest.length > 0 && (
        <div className="absolute left-0 z-20 mt-1 max-h-64 w-72 overflow-y-auto rounded-md border border-border bg-panel p-2 shadow-xl">
          {rest.map((u, i) => (
            <div key={i} className="border-b border-border/60 py-1.5 text-xs last:border-0">
              {u.date && <div className="text-text/50 num">{formatDate(u.date)}</div>}
              <div className="text-text/90">{u.text}</div>
            </div>
          ))}
        </div>
      )}
    </details>
  );
}
