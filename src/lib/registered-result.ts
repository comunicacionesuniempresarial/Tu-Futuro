import type { ScoringPipelineResult } from "@/lib/scoring/pipeline";

const key = "tufuturo-registered-result";
const changed = "tufuturo-result-change";
let inMemory: string | null = null;

export function getRegisteredResult(): string | null {
  if (inMemory) return inMemory;
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function saveRegisteredResult(result: ScoringPipelineResult) {
  inMemory = JSON.stringify(result);
  try {
    sessionStorage.setItem(key, inMemory);
  } catch {
    // Keep the result available during client-side navigation.
  }
  window.dispatchEvent(new Event(changed));
}

export function clearRegisteredResult() {
  inMemory = null;
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Storage can be unavailable in this browser.
  }
  if (typeof window !== "undefined") window.dispatchEvent(new Event(changed));
}

export function subscribeToRegisteredResult(listener: () => void) {
  window.addEventListener(changed, listener);
  window.addEventListener("pageshow", listener);
  return () => {
    window.removeEventListener(changed, listener);
    window.removeEventListener("pageshow", listener);
  };
}
