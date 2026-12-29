"use client";

type Events = {
  booking_step_view: { step: number };
  booking_step_done: { step: number };
  booking_suggestion_shown: { kind: "upgrade" | "video" | "staging" };
  booking_suggestion_added: { kind: "upgrade" | "video" | "staging" };
  booking_handoff: { result: "start" };
};
export function track<E extends keyof Events>(event: E, params: Events[E]): void {
  try {
    (window as Window & { gtag?: (command: string, event: string, params: Events[E]) => void }).gtag?.("event", event, params);
  } catch {
    // Analytics must never interrupt booking.
  }
}
