import type { PocketKind, VaultStatus } from "./api";

const nf = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/** 1 250 000 FCFA */
export const fcfa = (n: number) => `${nf.format(n)} FCFA`;

/** 1,25 M / 450 k — pour les espaces étroits */
export function short(n: number) {
  const a = Math.abs(n);
  if (a >= 1_000_000) return `${(n / 1_000_000).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} M`;
  if (a >= 10_000) return `${Math.round(n / 1000).toLocaleString("fr-FR")} k`;
  return nf.format(n);
}

export const signed = (n: number) => (n > 0 ? "+" : n < 0 ? "−" : "") + nf.format(Math.abs(n));

export const pct = (r: number) => `${Math.round(r * 100)} %`;

export function todayISO() {
  const d = new Date();
  return toISO(d);
}

export function toISO(d: Date) {
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

export const currentMonth = () => todayISO().slice(0, 7);

export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, "0")}`;
}

export function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  const s = new Date(y, m - 1, 1).toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function dateLabel(iso: string | null, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("fr-FR", opts);
}

export function dayHeader(iso: string) {
  const today = todayISO();
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (iso === today) return "Aujourd'hui";
  if (iso === toISO(y)) return "Hier";
  return dateLabel(iso, { weekday: "long", day: "numeric", month: "long" });
}

/** Lundi → dimanche de la semaine contenant `d`. */
export function weekBounds(d = new Date()) {
  const day = (d.getDay() + 6) % 7;
  const start = new Date(d);
  start.setDate(d.getDate() - day);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return [toISO(start), toISO(end)] as const;
}

export function monthBounds(month: string) {
  const [y, m] = month.split("-").map(Number);
  return [`${month}-01`, toISO(new Date(y, m, 0))] as const;
}

export const POCKET_KINDS: Record<PocketKind, { label: string; icon: string }> = {
  cash: { label: "Cash", icon: "cash" },
  mobile_money: { label: "Mobile money", icon: "mobile_money" },
  bank: { label: "Banque", icon: "bank" },
  investment: { label: "Investissement", icon: "investment" },
};

export const VAULT_STATUS: Record<VaultStatus, { label: string; tone: string }> = {
  en_avance: { label: "En avance", tone: "good" },
  dans_les_temps: { label: "Dans les temps", tone: "neutral" },
  en_retard: { label: "En retard", tone: "bad" },
  atteint: { label: "Atteint", tone: "good" },
  sans_plan: { label: "Sans plan mensuel", tone: "muted" },
};

/** Lit un montant saisi ("150 000", "150k", "1,5m"). */
export function parseAmount(raw: string): number {
  const s = raw.toLowerCase().replace(/\s|fcfa|f/g, "").replace(",", ".");
  const m = s.match(/^(\d+(?:\.\d+)?)([km]?)$/);
  if (!m) return NaN;
  const mult = m[2] === "k" ? 1_000 : m[2] === "m" ? 1_000_000 : 1;
  return Math.round(parseFloat(m[1]) * mult);
}

/** Identifiant visuel d'une poche : ses initiales (« Orange Money » → « OM »). */
export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
