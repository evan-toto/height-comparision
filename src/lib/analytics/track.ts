type Props = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    clarity?: (...args: unknown[]) => void;
  }
}

/** Fire-and-forget analytics. Silent no-op when GA4 is not configured. */
export function track(event: string, props: Props = {}): void {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.gtag === "function") {
      window.gtag("event", event, props);
    }
  } catch {
    /* analytics must never break the tool */
  }
}
