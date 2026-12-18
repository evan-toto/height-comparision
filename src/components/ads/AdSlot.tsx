"use client";

import { useEffect, useRef } from "react";

const ENABLED = process.env.NEXT_PUBLIC_ADS_ENABLED === "true";
const CLIENT = process.env.NEXT_PUBLIC_ADS_CLIENT;

/**
 * Ads are only rendered after AdSense approval. The slot is always separated
 * from tool controls by layout, never placed inside or beside the canvas.
 */
export function AdSlot({ slotId, label = "Advertisement" }: { slotId: string; label?: string }) {
  const ref = useRef<HTMLModElement>(null);

  useEffect(() => {
    if (!ENABLED || !CLIENT) return;
    try {
      (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle =
        (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle || [];
      (window as unknown as { adsbygoogle: unknown[] }).adsbygoogle.push({});
    } catch {
      /* ignore */
    }
  }, []);

  if (!ENABLED || !CLIENT) return null;

  return (
    <aside className="my-8" aria-label={label}>
      <p className="mb-1 text-[11px] uppercase tracking-widest text-ink-400">{label}</p>
      <ins
        ref={ref}
        className="adsbygoogle block"
        style={{ display: "block" }}
        data-ad-client={CLIENT}
        data-ad-slot={slotId}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
