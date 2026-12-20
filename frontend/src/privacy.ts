import { useSyncExternalStore } from "react";
import { fcfa as formatFcfa, short as formatShort } from "./format";

/** Masquage des montants (consultation en public). Choix mémorisé sur l'appareil. */
const KEY = "coffre.hidden";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
const read = () => localStorage.getItem(KEY) === "1";

export function toggleHidden() {
  localStorage.setItem(KEY, read() ? "0" : "1");
  listeners.forEach((l) => l());
}

export function useHidden() {
  return useSyncExternalStore(subscribe, read, () => false);
}

export const MASK = "••••••";

/**
 * Formateurs de montants qui respectent le masquage. À appeler dans le
 * composant : `const { fcfa, short } = useMoney();` (remplace ceux de format.ts).
 */
export function useMoney() {
  const hidden = useHidden();
  return {
    hidden,
    fcfa: (n: number) => (hidden ? MASK : formatFcfa(n)),
    short: (n: number) => (hidden ? "•••" : formatShort(n)),
  };
}
