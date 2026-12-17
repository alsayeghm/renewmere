import type { EventName } from "@/lib/events";

/** First-party, cookieless conversion event. Never include personal data in props. */
export function track(name: EventName, props: Record<string, unknown> = {}): void {
  try {
    const body = JSON.stringify({ name, props });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/events", new Blob([body], { type: "application/json" }));
    } else {
      void fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
    }
  } catch {
    // analytics must never break the page
  }
}
